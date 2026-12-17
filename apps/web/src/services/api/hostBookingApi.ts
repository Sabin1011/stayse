
import axiosInstance from "./axiosInstance";

export type HostBookingStatus =
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "PAYMENT_FAILED"
  | "EXPIRED"
  | "CANCELLED";

export type HostPaymentStatus =
  | "PENDING"
  | "SUCCEEDED"
  | "FAILED"
  | "REFUNDED";

export interface HostBookingRecord {
  id: string;
  bookingReference: string;
  status: HostBookingStatus;
  guestId: string;
  guestCount: number;
  checkIn: string;
  checkOut: string;
  currency: string;
  subtotalMinor: number;
  cleaningFeeMinor: number;
  totalAmountMinor: number;
  createdAt: string;

  property: {
    id: string;
    title: string;
    city: string;
    state: string;
    coverImageUrl: string | null;
  };

  payment: {
    id: string;
    provider: "RAZORPAY";
    status: HostPaymentStatus;
    amountMinor: number;
    currency: string;
    providerOrderId: string | null;
    providerPaymentId: string | null;
    createdAt: string;
  } | null;
}

export interface GetHostBookingsResponse {
  bookings: HostBookingRecord[];
  total: number;
  pagination: { page: number; limit: number; totalPages: number };
  summary: {
    all: number;
    confirmed: number;
    pending: number;
    revenue: { currency: string; amountMinor: number }[];
  };
}

export async function getHostBookings(
  params: { page: number; limit: number; search?: string; status?: HostBookingStatus },
  signal?: AbortSignal,
): Promise<GetHostBookingsResponse> {
  const response = await axiosInstance.get<GetHostBookingsResponse>(
    "/bookings/host",
    { params, signal },
  );

  return response.data;
}

export async function getHostBooking(
  bookingId: string,
  signal?: AbortSignal,
): Promise<HostBookingRecord> {
  const response = await axiosInstance.get<{ booking: HostBookingRecord }>(
    `/bookings/host/${encodeURIComponent(bookingId)}`,
    { signal },
  );

  return response.data.booking;
}

// Omitting pagination returns the host's full history for cross-booking metrics.
export async function getHostBookingHistory(signal: AbortSignal) {
  const { data } = await axiosInstance.get<Pick<GetHostBookingsResponse, "bookings" | "total">>(
    "/bookings/host", { signal },
  );
  return data.bookings;
}
