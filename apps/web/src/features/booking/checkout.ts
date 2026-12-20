import { z } from "zod";
import type { BookingAvailability } from "../../services/api/bookingApi";

const count = z.coerce.number().int().positive();
const selection = z.object({
  propertyId: z.string().regex(/^[a-f0-9]{24}$/i),
  checkIn: z.iso.date(),
  checkOut: z.iso.date(),
  guestCount: count,
  quantity: count.default(1),
  roomTypeId: z.uuid().optional(),
}).refine(stay => stay.checkOut > stay.checkIn && (stay.roomTypeId || stay.quantity === 1));

const minor = z.int().nonnegative();
export const quotedPricing = z.object({
  currency: z.string().regex(/^[A-Z]{3}$/),
  subtotalMinor: minor,
  cleaningFeeMinor: minor,
  totalAmountMinor: minor,
});

type Quote = Pick<BookingAvailability,
  "propertyId" | "checkIn" | "checkOut" | "guestCount" | "quantity" | "roomTypeId" | "isAvailable"
> & { pricing: z.infer<typeof quotedPricing> };

export function checkoutPath(quote: Quote) {
  if (!quote.isAvailable || quote.roomTypeId === undefined) return null;
  const parsed = selection.safeParse({ ...quote, roomTypeId: quote.roomTypeId ?? undefined });
  if (!parsed.success) return null;
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(parsed.data)) {
    if (value !== undefined) params.set(name, String(value));
  }
  return "/checkout?" + params.toString();
}

export function parseCheckout(params: URLSearchParams) {
  const parsed = selection.safeParse(Object.fromEntries(params));
  if (!parsed.success) return null;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  return parsed.data.checkIn < today ? null : parsed.data;
}

export function priceChanged(quote: z.infer<typeof quotedPricing>, live: BookingAvailability["pricing"]) {
  return quote.currency !== live.currency || quote.totalAmountMinor !== live.totalAmountMinor ||
    quote.subtotalMinor !== live.subtotalMinor || quote.cleaningFeeMinor !== live.cleaningFeeMinor;
}
