import axiosInstance from "./axiosInstance";

export interface GuestTrip {
  id: string;
  bookingReference: string;
  status: "PENDING_PAYMENT" | "CONFIRMED" | "PAYMENT_FAILED" | "EXPIRED" | "CANCELLED";
  propertyId: string;
  roomTypeName: string | null;
  resourceType: "ENTIRE_PROPERTY" | "ROOM_TYPE";
  quantity: number;
  guestCount: number;
  checkIn: string;
  checkOut: string;
  currency: string;
  subtotalMinor: number;
  cleaningFeeMinor: number;
  totalAmountMinor: number;
  expiresAt: string | null;
  payment: {
    status: "PENDING" | "SUCCEEDED" | "FAILED" | "REFUNDED";
    amountMinor: number;
    currency: string;
    reference: string | null;
  } | null;
}

export async function getGuestTrips(signal: AbortSignal) {
  const { data } = await axiosInstance.get<{ trips: GuestTrip[] }>("/bookings/trips", { signal });
  return data.trips;
}

export async function getGuestTrip(bookingId: string, signal: AbortSignal) {
  const { data } = await axiosInstance.get<{ trip: GuestTrip }>(
    `/bookings/trips/${encodeURIComponent(bookingId)}`,
    { signal },
  );
  return data.trip;
}
