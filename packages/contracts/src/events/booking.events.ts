import { z } from "zod";
import { defineEvent, identifier } from "./base-event.js";

const reservation = z.object({
  bookingId: z.uuid(),
  guestId: identifier,
  hostId: identifier,
  propertyId: identifier,
});

const payment = reservation.pick({ bookingId: true, guestId: true }).extend({
  paymentId: identifier,
});

const currency = z.string().regex(/^[A-Z]{3}$/);

export const bookingConfirmedPayloadSchema = reservation.extend({
  bookingReference: identifier,
  propertyName: z.string().trim().min(1),
  checkIn: z.iso.date(),
  checkOut: z.iso.date(),
  totalAmountMinor: z.int().nonnegative(),
  currency,
}).refine((stay) => stay.checkOut > stay.checkIn, {
  message: "Check-out must follow check-in",
  path: ["checkOut"],
});

export const bookingEvents = [
  defineEvent("booking.confirmed", bookingConfirmedPayloadSchema),
  defineEvent("booking.cancelled", reservation),
  defineEvent("payment.failed", payment),
  defineEvent("refund.completed", payment.extend({
    refundId: identifier,
    amountMinor: z.int().positive(),
    currency,
  })),
] as const;
