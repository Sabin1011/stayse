import { PropertyInventory } from "../../../domain/entities/property-inventory.entity.js";
import { InventoryMode } from "../../../domain/enums/inventory-mode.enum.js";
import { BookingError } from "../../../domain/errors/booking.error.js";
import type { BookableProperty } from "../../interfaces/property-booking.gateway.js";
import type { PropertyInventoryRepository } from "../../interfaces/property-inventory.repository.js";
import { buildInventoryFromListing } from "./build-inventory-from-listing.js";

export class ResolvePropertyInventoryUseCase {
  constructor(private readonly inventoryRepository: PropertyInventoryRepository) {}

  async execute(property: BookableProperty): Promise<PropertyInventory> {
    if (!property.isPublished) {
      throw new BookingError("Property is not available for booking", "PROPERTY_NOT_BOOKABLE");
    }

    let inventory = await this.inventoryRepository.findByPropertyId(property.propertyId);
    if (!inventory) {
      const defaultInventory = buildInventoryFromListing(property, InventoryMode.ENTIRE_PROPERTY);

      try {
        return await this.inventoryRepository.create(defaultInventory);
      } catch (error) {
        // A simultaneous booking request or manual setup may have created the row first.
        if (!(error instanceof BookingError) || error.code !== "INVENTORY_ALREADY_EXISTS") {
          throw error;
        }

        inventory = await this.inventoryRepository.findByPropertyId(property.propertyId);
      }
    }

    if (!inventory?.props.isActive) {
      throw new BookingError("Active inventory not found", "INVENTORY_NOT_FOUND");
    }

    if (inventory.props.inventoryMode === InventoryMode.ROOM_TYPES) {
      return inventory;
    }

    // The approved listing owns single-unit prices. Bookings persist their own price snapshot.
    const { currency, cleaningFeeMinor, entirePropertyPriceMinor } =
      buildInventoryFromListing(property, InventoryMode.ENTIRE_PROPERTY).props;
    return new PropertyInventory({
      ...inventory.props,
      currency,
      cleaningFeeMinor,
      entirePropertyPriceMinor,
    });
  }
}
