
import { BookingError } from "../errors/booking.error.js";

export interface RoomTypeProps {
  id: string | null;
  inventoryId: string;
  name: string;
  description: string | null;
  quantity: number;
  maxGuests: number;
  pricePerNightMinor: number;
  currency: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class RoomType {
  constructor(public readonly props: RoomTypeProps) {
    this.validate();
  }

  private validate(): void {
    const {
      name,
      quantity,
      maxGuests,
      pricePerNightMinor,
      currency,
    } = this.props;

    if (!name.trim()) {
      throw new BookingError("Room type name is required", "INVALID_ROOM_NAME");
    }

    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw new BookingError(
        "Room quantity must be at least 1",
        "INVALID_ROOM_QUANTITY",
      );
    }

    if (!Number.isSafeInteger(maxGuests) || maxGuests < 1) {
      throw new BookingError(
        "Maximum guest capacity must be at least 1",
        "INVALID_ROOM_CAPACITY",
      );
    }

    if (
      !Number.isSafeInteger(pricePerNightMinor) ||
      pricePerNightMinor <= 0
    ) {
      throw new BookingError(
        "Room price must be a positive integer in minor units",
        "INVALID_ROOM_PRICE",
      );
    }

    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new BookingError("Invalid currency", "INVALID_CURRENCY");
    }
  }

  updateDetails(input: {
    name: string;
    description: string | null;
    maxGuests: number;
  }): void {
    if (!input.name.trim()) {
      throw new BookingError("Room type name is required");
    }

    if (!Number.isSafeInteger(input.maxGuests) || input.maxGuests < 1) {
      throw new BookingError("Invalid guest capacity");
    }

    this.props.name = input.name.trim();
    this.props.description = input.description;
    this.props.maxGuests = input.maxGuests;
    this.props.updatedAt = new Date();
  }

  updateQuantity(quantity: number): void {
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw new BookingError("Room quantity must be at least 1");
    }

    this.props.quantity = quantity;
    this.props.updatedAt = new Date();
  }

  updatePrice(pricePerNightMinor: number): void {
    if (
      !Number.isSafeInteger(pricePerNightMinor) ||
      pricePerNightMinor <= 0
    ) {
      throw new BookingError("Invalid room price");
    }

    this.props.pricePerNightMinor = pricePerNightMinor;
    this.props.updatedAt = new Date();
  }

  deactivate(): void {
    this.props.isActive = false;
    this.props.updatedAt = new Date();
  }

  activate(): void {
    this.props.isActive = true;
    this.props.updatedAt = new Date();
  }
}
