import { PropertyInventory } from "../../../domain/entities/property-inventory.entity.js";
import { InventoryMode } from "../../../domain/enums/inventory-mode.enum.js";
import { BookingError } from "../../../domain/errors/booking.error.js";
import type { BookableProperty } from "../../interfaces/property-booking.gateway.js";

function toMinorUnits(amount: number, fieldName: string): number {
  const minorUnits = Math.round(amount * 100);

  if (
    !Number.isFinite(amount) ||
    amount < 0 ||
    !Number.isSafeInteger(minorUnits) ||
    minorUnits / 100 !== amount
  ) {
    throw new BookingError(
      `Invalid ${fieldName} received from Properties Service`,
      "INVALID_PROPERTY_PRICING",
    );
  }

  return minorUnits;
}

export function buildInventoryFromListing(
  property: BookableProperty,
  inventoryMode: InventoryMode,
): PropertyInventory {
  const cleaningFeeMinor = toMinorUnits(
    property.cleaningFee,
    "cleaning fee",
  );

  const entirePropertyPriceMinor =
    inventoryMode === InventoryMode.ENTIRE_PROPERTY
      ? toMinorUnits(property.pricePerNight, "nightly price")
      : null;

  if (
    inventoryMode === InventoryMode.ENTIRE_PROPERTY &&
    entirePropertyPriceMinor === 0
  ) {
    throw new BookingError(
      "Property nightly price must be greater than zero",
      "INVALID_PROPERTY_PRICE",
    );
  }

  const now = new Date();

  return new PropertyInventory({
    id: null,
    propertyId: property.propertyId,
    inventoryMode,
    currency: property.currency,
    cleaningFeeMinor,
    entirePropertyPriceMinor,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
}
