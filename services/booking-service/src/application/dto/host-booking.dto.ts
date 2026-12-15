import type { BookingStatus } from "../../domain/enums/booking-status.enum.js";
import type { PaymentStatus } from "../../domain/enums/payment-status.enum.js";

export interface HostBookingDto {
  id: string;
  bookingReference: string;
  status: BookingStatus;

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
    status: PaymentStatus;
    amountMinor: number;
    currency: string;
    providerOrderId: string | null;
    providerPaymentId: string | null;
    createdAt: string;
  } | null;
}