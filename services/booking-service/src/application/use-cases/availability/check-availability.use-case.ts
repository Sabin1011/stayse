
import { AvailabilityService } from "../../../domain/services/availability.service.js";
import { InventoryMode } from "../../../domain/enums/inventory-mode.enum.js";
import { BookingResourceType } from "../../../domain/enums/booking-resource-type.enum.js";
import { BookingError } from "../../../domain/errors/booking.error.js";

import type { ResolvePropertyInventoryUseCase } from "../inventory/resolve-property-inventory.use-case.js";
import type { RoomTypeRepository } from "../../interfaces/room-type.repository.js";
import type { BookingRepository } from "../../interfaces/booking.repository.js";
import type { PropertyBookingGateway } from "../../interfaces/property-booking.gateway.js";

export interface CheckAvailabilityInput {
  propertyId: string;
  checkIn: string;
  checkOut: string;
  guestCount: number;
  quantity: number;
  roomTypeId?: string;
}

function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00.000Z`);
  const end = new Date(`${checkOut}T00:00:00.000Z`);

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(checkIn) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(checkOut) ||
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    start.toISOString().slice(0, 10) !== checkIn ||
    end.toISOString().slice(0, 10) !== checkOut ||
    end <= start
  ) {
    throw new BookingError("Invalid availability dates", "INVALID_DATES");
  }

  return (end.getTime() - start.getTime()) / 86_400_000;
}

export class CheckAvailabilityUseCase {
  constructor(
    private readonly propertyGateway: PropertyBookingGateway,
    private readonly resolveInventory: ResolvePropertyInventoryUseCase,
    private readonly roomTypeRepository: RoomTypeRepository,
    private readonly bookingRepository: BookingRepository,
  ) {}

  async execute(input: CheckAvailabilityInput) {
    const property = await this.propertyGateway.getBookableProperty(
      input.propertyId,
    );

    if (!property || !property.isPublished) {
      throw new BookingError(
        "Property is not available for booking",
        "PROPERTY_NOT_BOOKABLE",
      );
    }

    if (
      !Number.isSafeInteger(input.guestCount) ||
      input.guestCount < 1 ||
      input.guestCount > property.maxGuests
    ) {
      throw new BookingError(
        "Guest count exceeds property capacity or is invalid",
        "GUEST_CAPACITY_EXCEEDED",
      );
    }

    if (!Number.isSafeInteger(input.quantity) || input.quantity < 1) {
      throw new BookingError(
        "Invalid booking quantity",
        "INVALID_QUANTITY",
      );
    }

    const nights = calculateNights(input.checkIn, input.checkOut);

    const inventory = await this.resolveInventory.execute(property);

    let totalQuantity: number;
    let roomTypeId: string | null = null;
    let resourceType: BookingResourceType;
    let nightlyPriceMinor: number;

    if (inventory.props.inventoryMode === InventoryMode.ENTIRE_PROPERTY) {
      if (input.roomTypeId || input.quantity !== 1) {
        throw new BookingError(
          "Entire-property bookings must have quantity 1 and no room type",
          "INVALID_BOOKING_QUANTITY",
        );
      }

      const price = inventory.props.entirePropertyPriceMinor;

      if (price === null) {
        throw new BookingError(
          "Entire-property price is not configured",
          "INVALID_PROPERTY_PRICING",
        );
      }

      totalQuantity = 1;
      nightlyPriceMinor = price;
      resourceType = BookingResourceType.ENTIRE_PROPERTY;
    } else {
      if (!input.roomTypeId) {
        throw new BookingError(
          "Room type is required",
          "ROOM_TYPE_REQUIRED",
        );
      }

      const roomType = await this.roomTypeRepository.findById(
        input.roomTypeId,
      );

      if (
        !roomType ||
        roomType.props.inventoryId !== inventory.props.id ||
        !roomType.props.isActive
      ) {
        throw new BookingError(
          "Active room type not found",
          "ROOM_TYPE_NOT_FOUND",
        );
      }

      if (input.guestCount > roomType.props.maxGuests * input.quantity) {
        throw new BookingError(
          "Guest count exceeds selected room capacity",
          "GUEST_CAPACITY_EXCEEDED",
        );
      }

      totalQuantity = roomType.props.quantity;
      nightlyPriceMinor = roomType.props.pricePerNightMinor;
      roomTypeId = input.roomTypeId;
      resourceType = BookingResourceType.ROOM_TYPE;
    }

    const now = new Date();

    const reservations =
      await this.bookingRepository.findOverlappingReservations({
        inventoryId: inventory.props.id!,
        roomTypeId,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        now,
      });

    const availableQuantity = AvailabilityService.calculate({
      totalQuantity,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      reservations,
      now,
    });

    const subtotalMinor =
      nightlyPriceMinor * input.quantity * nights;

    const cleaningFeeMinor = inventory.props.cleaningFeeMinor;
    const totalAmountMinor = subtotalMinor + cleaningFeeMinor;

    if (
      !Number.isSafeInteger(subtotalMinor) ||
      !Number.isSafeInteger(totalAmountMinor)
    ) {
      throw new BookingError(
        "Booking amount is too large",
        "INVALID_AMOUNT",
      );
    }

    return {
      propertyId: input.propertyId,
      inventoryId: inventory.props.id,
      roomTypeId,
      resourceType,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      guestCount: input.guestCount,
      quantity: input.quantity,
      nights,
      totalQuantity,
      availableQuantity,
      isAvailable: availableQuantity >= input.quantity,
      pricing: {
        currency: inventory.props.currency,
        nightlyPriceMinor,
        subtotalMinor,
        cleaningFeeMinor,
        totalAmountMinor,
      },
    };
  }
}
