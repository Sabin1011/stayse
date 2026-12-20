import { randomUUID } from "node:crypto";

import { Booking } from "../../../domain/entities/booking.entity.js";
import { InventoryMode } from "../../../domain/enums/inventory-mode.enum.js";
import { BookingResourceType } from "../../../domain/enums/booking-resource-type.enum.js";
import { BookingStatus } from "../../../domain/enums/booking-status.enum.js";
import { BookingError } from "../../../domain/errors/booking.error.js";

import type { ResolvePropertyInventoryUseCase } from "../inventory/resolve-property-inventory.use-case.js";
import type { RoomTypeRepository } from "../../interfaces/room-type.repository.js";
import type { BookingRepository } from "../../interfaces/booking.repository.js";
import type { PropertyBookingGateway } from "../../interfaces/property-booking.gateway.js";

export interface CreateBookingInput {
  propertyId: string;
  guestId: string;
  checkIn: string;
  checkOut: string;
  guestCount: number;
  quantity: number;
  roomTypeId?: string;
  expectedPricing?: {
    currency: string;
    nightlyPriceMinor: number;
    subtotalMinor: number;
    cleaningFeeMinor: number;
    totalAmountMinor: number;
  };
}

function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00.000Z`);
  const end = new Date(`${checkOut}T00:00:00.000Z`);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    start.toISOString().slice(0, 10) !== checkIn ||
    end.toISOString().slice(0, 10) !== checkOut ||
    end <= start
  ) {
    throw new BookingError("Invalid booking dates", "INVALID_DATES");
  }

  return (end.getTime() - start.getTime()) / 86_400_000;
}

export class CreateBookingUseCase {
  constructor(
    private readonly propertyGateway: PropertyBookingGateway,
    private readonly resolveInventory: Pick<ResolvePropertyInventoryUseCase, "execute">,
    private readonly roomTypeRepository: Pick<RoomTypeRepository, "findById">,
    private readonly bookingRepository: Pick<BookingRepository, "createIfAvailable">,
    private readonly paymentHoldMinutes = 15,
  ) {}

  async execute(input: CreateBookingInput): Promise<Booking> {
    const property = await this.propertyGateway.getBookableProperty(
      input.propertyId,
    );

    if (!property || !property.isPublished) {
      throw new BookingError(
        "Property is not available for booking",
        "PROPERTY_NOT_BOOKABLE",
      );
    }

    if (input.guestCount > property.maxGuests) {
      throw new BookingError(
        "Guest count exceeds property capacity",
        "GUEST_CAPACITY_EXCEEDED",
      );
    }

    if (!Number.isSafeInteger(input.quantity) || input.quantity < 1) {
      throw new BookingError("Invalid booking quantity", "INVALID_QUANTITY");
    }

    const nights = calculateNights(input.checkIn, input.checkOut);
    const inventory = await this.resolveInventory.execute(property);

    let resourceType: BookingResourceType;
    let roomTypeId: string | null = null;
    let nightlyPriceMinor: number;

    if (inventory.props.inventoryMode === InventoryMode.ENTIRE_PROPERTY) {
      if (input.roomTypeId || input.quantity !== 1) {
        throw new BookingError(
          "Entire-property bookings must have quantity 1",
          "INVALID_BOOKING_QUANTITY",
        );
      }

      resourceType = BookingResourceType.ENTIRE_PROPERTY;
      nightlyPriceMinor = inventory.props.entirePropertyPriceMinor!;
    } else {
      if (!input.roomTypeId) {
        throw new BookingError("Room type is required", "ROOM_TYPE_REQUIRED");
      }

      const roomType = await this.roomTypeRepository.findById(
        input.roomTypeId,
      );

      if (
        !roomType ||
        roomType.props.inventoryId !== inventory.props.id ||
        !roomType.props.isActive
      ) {
        throw new BookingError("Active room type not found", "ROOM_TYPE_NOT_FOUND");
      }

      if (input.guestCount > roomType.props.maxGuests * input.quantity) {
        throw new BookingError(
          "Guest count exceeds selected room capacity",
          "GUEST_CAPACITY_EXCEEDED",
        );
      }

      if (input.quantity > roomType.props.quantity) {
        throw new BookingError(
          "Requested quantity exceeds room inventory",
          "INSUFFICIENT_INVENTORY",
        );
      }

      resourceType = BookingResourceType.ROOM_TYPE;
      roomTypeId = input.roomTypeId;
      nightlyPriceMinor = roomType.props.pricePerNightMinor;
    }

    const subtotalMinor = nightlyPriceMinor * input.quantity * nights;
    const cleaningFeeMinor = inventory.props.cleaningFeeMinor;

    if (
      !Number.isSafeInteger(subtotalMinor) ||
      !Number.isSafeInteger(subtotalMinor + cleaningFeeMinor)
    ) {
      throw new BookingError("Booking amount is too large", "INVALID_AMOUNT");
    }

    // Compare against current inventory before placing the hold. The server owns the amounts.
    const expected = input.expectedPricing;
    if (expected && (expected.currency !== inventory.props.currency ||
      expected.nightlyPriceMinor !== nightlyPriceMinor || expected.subtotalMinor !== subtotalMinor ||
      expected.cleaningFeeMinor !== cleaningFeeMinor || expected.totalAmountMinor !== subtotalMinor + cleaningFeeMinor)) {
      throw new BookingError("The price has changed. Refresh checkout to review it.", "PRICE_CHANGED");
    }

    const now = new Date();
    const expiresAt = new Date(
      now.getTime() + this.paymentHoldMinutes * 60_000,
    );

    const booking = new Booking({
      id: null,
      bookingReference: `STY-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
      guestId: input.guestId,
      inventoryId: inventory.props.id!,
      status: BookingStatus.PENDING_PAYMENT,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      guestCount: input.guestCount,
      resourceType,
      roomTypeId,
      quantity: input.quantity,
      nightlyPriceMinor,
      currency: inventory.props.currency,
      subtotalMinor,
      cleaningFeeMinor,
      totalAmountMinor: subtotalMinor + cleaningFeeMinor,
      expiresAt,
      createdAt: now,
      updatedAt: now,
    });

    return this.bookingRepository.createIfAvailable(booking, now);
  }
}