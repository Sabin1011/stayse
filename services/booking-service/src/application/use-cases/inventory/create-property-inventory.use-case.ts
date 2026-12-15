import type { PropertyInventory } from "../../../domain/entities/property-inventory.entity.js";
import type { InventoryMode } from "../../../domain/enums/inventory-mode.enum.js";
import { BookingError } from "../../../domain/errors/booking.error.js";

import type { PropertyInventoryRepository } from "../../interfaces/property-inventory.repository.js";
import type { PropertyBookingGateway } from "../../interfaces/property-booking.gateway.js";

import { buildInventoryFromListing } from "./build-inventory-from-listing.js";

export interface CreatePropertyInventoryInput {
  propertyId: string;
  hostId: string;
  inventoryMode: InventoryMode;
}

export class CreatePropertyInventoryUseCase {
  constructor(
    private readonly propertyGateway: PropertyBookingGateway,
    private readonly inventoryRepository: PropertyInventoryRepository,
  ) {}

  async execute(
    input: CreatePropertyInventoryInput,
  ): Promise<PropertyInventory> {
    const property = await this.propertyGateway.getBookableProperty(
      input.propertyId,
    );

    if (!property || !property.isPublished) {
      throw new BookingError(
        "Property is not published or does not exist",
        "PROPERTY_NOT_BOOKABLE",
      );
    }

    if (property.hostId !== input.hostId) {
      throw new BookingError(
        "You are not authorized to configure this property's inventory",
        "PROPERTY_NOT_OWNED",
      );
    }

    const existing = await this.inventoryRepository.findByPropertyId(
      input.propertyId,
    );

    if (existing) {
      throw new BookingError(
        "Inventory already exists for this property",
        "INVENTORY_ALREADY_EXISTS",
      );
    }

    return this.inventoryRepository.create(buildInventoryFromListing(property, input.inventoryMode));
  }
}