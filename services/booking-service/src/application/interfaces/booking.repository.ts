
import type { Booking } from "../../domain/entities/booking.entity.js";
import type { AvailabilityReservation } from "../../domain/services/availability.service.js";

import type { BookingStatus } from "../../domain/enums/booking-status.enum.js";

export interface HostBookingSummary {
  all: number;
  confirmed: number;
  pending: number;
  revenue: { currency: string; amountMinor: number }[];
}

export interface HostBookingPage {
  items: { propertyId: string; booking: Booking }[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  summary: HostBookingSummary;
}

export interface GuestBooking {
  booking: Booking;
  propertyId: string;
  roomTypeName: string | null;
}

export interface BookingRepository {
  findGuestBookings(guestId: string, bookingId?: string): Promise<GuestBooking[]>;

  create(booking: Booking): Promise<Booking>;

  findById(id: string): Promise<Booking | null>;

  findByReference(reference: string): Promise<Booking | null>;

  findByGuestId(guestId: string): Promise<Booking[]>;

  findOverlappingReservations(input: {
    inventoryId: string;
    roomTypeId: string | null;
    checkIn: string;
    checkOut: string;
    now: Date;
  }): Promise<AvailabilityReservation[]>;

  createIfAvailable(booking: Booking, now: Date): Promise<Booking>;
  findByHostPropertyIds(
    propertyIds: string[],
  ): Promise<
    Array<{
      propertyId: string;
      booking: Booking;
    }>
  >;
  findHostBookingById(
    bookingId: string,
    propertyIds: string[],
  ): Promise<{ propertyId: string; booking: Booking } | null>;
  findHostBookingPage(input: {
    propertyIds: string[];
    matchingPropertyIds: string[];
    status?: BookingStatus;
    search: string;
    page: number;
    limit: number;
  }): Promise<HostBookingPage>;
}
