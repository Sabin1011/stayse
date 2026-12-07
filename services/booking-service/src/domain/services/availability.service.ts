
import { BookingStatus } from "../enums/booking-status.enum.js";
import { BookingError } from "../errors/booking.error.js";

export interface AvailabilityReservation {
  checkIn: string;
  checkOut: string;
  quantity: number;
  status: BookingStatus;
  expiresAt: Date | null;
}

export interface AvailabilityInput {
  totalQuantity: number;
  checkIn: string;
  checkOut: string;
  reservations: AvailabilityReservation[];
  now?: Date;
}

export class AvailabilityService {
  static calculate(input: AvailabilityInput): number {
    const {
      totalQuantity,
      checkIn,
      checkOut,
      reservations,
      now = new Date(),
    } = input;

    if (!Number.isSafeInteger(totalQuantity) || totalQuantity < 1) {
      throw new BookingError("Invalid inventory quantity");
    }

    if (
      !this.isValidDate(checkIn) ||
      !this.isValidDate(checkOut) ||
      checkOut <= checkIn
    ) {
      throw new BookingError("Invalid availability date range");
    }

    let minimumAvailable = totalQuantity;

    for (
      let currentNight = this.parseDate(checkIn);
      currentNight < this.parseDate(checkOut);
      currentNight = this.addOneDay(currentNight)
    ) {
      const night = this.formatDate(currentNight);

      const occupiedQuantity = reservations.reduce(
        (total, reservation) => {
          if (
            !this.isValidDate(reservation.checkIn) ||
            !this.isValidDate(reservation.checkOut) ||
            reservation.checkOut <= reservation.checkIn
          ) {
            throw new BookingError("Invalid reservation date range");
          }

          const occupiesNight =
            reservation.checkIn <= night &&
            reservation.checkOut > night;

          if (!occupiesNight) {
            return total;
          }

          const confirmed =
            reservation.status === BookingStatus.CONFIRMED;

          const activeHold =
            reservation.status === BookingStatus.PENDING_PAYMENT &&
            reservation.expiresAt !== null &&
            reservation.expiresAt > now;

          if (!confirmed && !activeHold) {
            return total;
          }

          if (
            !Number.isSafeInteger(reservation.quantity) ||
            reservation.quantity < 1
          ) {
            throw new BookingError("Invalid reservation quantity");
          }

          return total + reservation.quantity;
        },
        0,
      );

      const availableTonight = Math.max(
        0,
        totalQuantity - occupiedQuantity,
      );

      minimumAvailable = Math.min(
        minimumAvailable,
        availableTonight,
      );

      if (minimumAvailable === 0) {
        return 0;
      }
    }

    return minimumAvailable;
  }

  private static isValidDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const date = this.parseDate(value);

    return this.formatDate(date) === value;
  }

  private static parseDate(value: string): Date {
    return new Date(`${value}T00:00:00.000Z`);
  }

  private static formatDate(value: Date): string {
    return value.toISOString().slice(0, 10);
  }

  private static addOneDay(value: Date): Date {
    const nextDay = new Date(value);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    return nextDay;
  }
}
