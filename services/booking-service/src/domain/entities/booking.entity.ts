
import { BookingStatus } from "../enums/booking-status.enum.js";
import { BookingResourceType } from "../enums/booking-resource-type.enum.js";
import { BookingError } from "../errors/booking.error.js";

export interface BookingProps {
  id: string | null;
  bookingReference: string;
  guestId: string;
  inventoryId: string;

  status: BookingStatus;

  checkIn: string;
  checkOut: string;
  guestCount: number;

  resourceType: BookingResourceType;
  roomTypeId: string | null;
  quantity: number;
  nightlyPriceMinor: number;

  currency: string;
  subtotalMinor: number;
  cleaningFeeMinor: number;
  totalAmountMinor: number;

  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export class Booking {
  constructor(public readonly props: BookingProps) {
    this.validate();
  }

  private validate(): void {
    const {
      checkIn,
      checkOut,
      guestCount,
      quantity,
      nightlyPriceMinor,
      subtotalMinor,
      cleaningFeeMinor,
      totalAmountMinor,
      currency,
      resourceType,
      roomTypeId,
    } = this.props;

    if (!isValidDate(checkIn) || !isValidDate(checkOut) || checkOut <= checkIn) {
      throw new BookingError("Invalid booking date range", "INVALID_DATES");
    }

    if (!Number.isSafeInteger(guestCount) || guestCount < 1) {
      throw new BookingError("Guest count must be at least 1");
    }

    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw new BookingError("Booking quantity must be at least 1");
    }

    if (
      !Number.isSafeInteger(nightlyPriceMinor) ||
      nightlyPriceMinor <= 0
    ) {
      throw new BookingError("Invalid nightly price");
    }

    if (
      !Number.isSafeInteger(subtotalMinor) ||
      !Number.isSafeInteger(cleaningFeeMinor) ||
      !Number.isSafeInteger(totalAmountMinor) ||
      subtotalMinor <= 0 ||
      cleaningFeeMinor < 0 ||
      totalAmountMinor !== subtotalMinor + cleaningFeeMinor
    ) {
      throw new BookingError("Invalid booking amounts");
    }

    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new BookingError("Invalid booking currency");
    }

    if (
      resourceType === BookingResourceType.ENTIRE_PROPERTY &&
      (roomTypeId !== null || quantity !== 1)
    ) {
      throw new BookingError(
        "Entire-property bookings must have quantity 1 and no room type",
      );
    }

    if (
      resourceType === BookingResourceType.ROOM_TYPE &&
      roomTypeId === null
    ) {
      throw new BookingError("Room type is required for this booking");
    }
  }

  confirm(): void {
    this.ensurePendingPayment();

    this.props.status = BookingStatus.CONFIRMED;
    this.props.expiresAt = null;
    this.props.updatedAt = new Date();
  }

  markPaymentFailed(): void {
    this.ensurePendingPayment();

    this.props.status = BookingStatus.PAYMENT_FAILED;
    this.props.expiresAt = null;
    this.props.updatedAt = new Date();
  }

  expire(now: Date = new Date()): void {
    this.ensurePendingPayment();

    if (!this.props.expiresAt || this.props.expiresAt > now) {
      throw new BookingError(
        "Booking payment hold has not expired",
        "BOOKING_NOT_EXPIRED",
      );
    }

    this.props.status = BookingStatus.EXPIRED;
    this.props.expiresAt = null;
    this.props.updatedAt = now;
  }

  cancel(): void {
    if (
      this.props.status !== BookingStatus.PENDING_PAYMENT &&
      this.props.status !== BookingStatus.CONFIRMED
    ) {
      throw new BookingError(
        "Only pending or confirmed bookings can be cancelled",
        "BOOKING_CANNOT_BE_CANCELLED",
      );
    }

    this.props.status = BookingStatus.CANCELLED;
    this.props.expiresAt = null;
    this.props.updatedAt = new Date();
  }

  private ensurePendingPayment(): void {
    if (this.props.status !== BookingStatus.PENDING_PAYMENT) {
      throw new BookingError(
        "Booking is not awaiting payment",
        "INVALID_BOOKING_STATUS",
      );
    }
  }
}
