
import { InventoryMode } from "../enums/inventory-mode.enum.js";
import { BookingError } from "../errors/booking.error.js";

export interface PropertyInventoryProps {
  id: string | null;
  propertyId: string;
  inventoryMode: InventoryMode;
  currency: string;
  cleaningFeeMinor: number;
  entirePropertyPriceMinor: number | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class PropertyInventory {
  constructor(public readonly props: PropertyInventoryProps) {
    this.validate();
  }

  private validate(): void {
    const {
      propertyId,
      inventoryMode,
      currency,
      cleaningFeeMinor,
      entirePropertyPriceMinor,
    } = this.props;

    if (!/^[a-fA-F0-9]{24}$/.test(propertyId)) {
      throw new BookingError("Invalid property ID", "INVALID_PROPERTY_ID");
    }

    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new BookingError("Invalid currency", "INVALID_CURRENCY");
    }

    if (!Number.isSafeInteger(cleaningFeeMinor) || cleaningFeeMinor < 0) {
      throw new BookingError(
        "Cleaning fee must be a non-negative integer in minor units",
        "INVALID_CLEANING_FEE",
      );
    }

    if (inventoryMode === InventoryMode.ENTIRE_PROPERTY) {
      if (
        entirePropertyPriceMinor === null ||
        !Number.isSafeInteger(entirePropertyPriceMinor) ||
        entirePropertyPriceMinor <= 0
      ) {
        throw new BookingError(
          "Entire-property inventory requires a valid nightly price",
          "INVALID_PROPERTY_PRICE",
        );
      }
    }

    if (
      inventoryMode === InventoryMode.ROOM_TYPES &&
      entirePropertyPriceMinor !== null
    ) {
      throw new BookingError(
        "Room-based inventory cannot have an entire-property price",
        "UNEXPECTED_PROPERTY_PRICE",
      );
    }
  }

  deactivate(): void {
    this.props.isActive = false;
    this.props.updatedAt = new Date();
  }

  activate(): void {
    this.props.isActive = true;
    this.props.updatedAt = new Date();
  }

  updateCleaningFee(cleaningFeeMinor: number): void {
    if (!Number.isSafeInteger(cleaningFeeMinor) || cleaningFeeMinor < 0) {
      throw new BookingError(
        "Cleaning fee must be a non-negative integer",
        "INVALID_CLEANING_FEE",
      );
    }

    this.props.cleaningFeeMinor = cleaningFeeMinor;
    this.props.updatedAt = new Date();
  }
}
