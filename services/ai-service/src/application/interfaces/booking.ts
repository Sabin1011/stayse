import { z } from "zod";

export const stay = z.object({
  checkIn: z.iso.date(),
  checkOut: z.iso.date(),
  guestCount: z.int().positive(),
  quantity: z.int().positive(),
  roomTypeId: z.uuid().optional(),
});
export const draft = stay.partial().extend({ roomName: z.string().max(150).optional() });
export type Stay = z.infer<typeof stay> & { propertyId: string };

const minor = z.int().nonnegative();
export const inventory = z.object({
  propertyId: z.string(),
  inventory: z.object({ inventoryMode: z.enum(["ENTIRE_PROPERTY", "ROOM_TYPES"]) }),
  roomTypes: z.array(z.object({
    id: z.uuid(), name: z.string(), quantity: z.int().nonnegative(), maxGuests: z.int().positive(),
  })),
});
export const availability = stay.extend({
  propertyId: z.string(),
  roomTypeId: z.uuid().nullable(),
  nights: z.int().positive(),
  availableQuantity: z.int().nonnegative(),
  isAvailable: z.boolean(),
  pricing: z.object({
    currency: z.string().regex(/^[A-Z]{3}$/),
    nightlyPriceMinor: minor, subtotalMinor: minor, cleaningFeeMinor: minor, totalAmountMinor: minor,
  }),
});
export type Quote = z.infer<typeof availability> & { title: string; roomName: string | null };
export interface BookingGateway {
  options(propertyId: string, signal: AbortSignal): Promise<z.infer<typeof inventory>>;
  check(input: Stay, signal: AbortSignal): Promise<z.infer<typeof availability>>;
}
