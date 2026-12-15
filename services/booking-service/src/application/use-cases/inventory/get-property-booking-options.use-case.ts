import { InventoryMode } from "../../../domain/enums/inventory-mode.enum.js";
import { BookingError } from "../../../domain/errors/booking.error.js";

import type { ResolvePropertyInventoryUseCase } from "./resolve-property-inventory.use-case.js";
import type { RoomTypeRepository } from "../../interfaces/room-type.repository.js";
import type { PropertyBookingGateway } from "../../interfaces/property-booking.gateway.js";

export class GetPropertyBookingOptionsUseCase {
  constructor(
    private readonly propertyGateway: PropertyBookingGateway,
    private readonly resolveInventory: ResolvePropertyInventoryUseCase,
    private readonly roomTypeRepository: RoomTypeRepository,
  ) {}

  async execute(propertyId: string) {
    const property = await this.propertyGateway.getBookableProperty(
      propertyId,
    );

    if (!property || !property.isPublished) {
      throw new BookingError(
        "Property is not available for booking",
        "PROPERTY_NOT_BOOKABLE",
      );
    }

    const inventory = await this.resolveInventory.execute(property);

    const roomTypes =
      inventory.props.inventoryMode === InventoryMode.ROOM_TYPES
        ? await this.roomTypeRepository.findByInventoryId(
            inventory.props.id!,
          )
        : [];

    return {
      propertyId,
      inventory: {
        id: inventory.props.id,
        inventoryMode: inventory.props.inventoryMode,
        currency: inventory.props.currency,
        cleaningFeeMinor: inventory.props.cleaningFeeMinor,
        entirePropertyPriceMinor:
          inventory.props.entirePropertyPriceMinor,
      },
      roomTypes: roomTypes
        .filter((room) => room.props.isActive)
        .map(({ props }) => ({
          id: props.id,
          name: props.name,
          description: props.description,
          quantity: props.quantity,
          maxGuests: props.maxGuests,
          pricePerNightMinor: props.pricePerNightMinor,
          currency: props.currency,
        })),
    };
  }
}