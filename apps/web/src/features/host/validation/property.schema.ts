
import { z } from "zod";

const numericField = (
  label: string,
  min: number,
  max: number,
  integer = false,
) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .refine(
      (value) => Number.isFinite(Number(value)),
      `Enter a valid ${label.toLowerCase()}.`,
    )
    .refine(
      (value) => Number(value) >= min,
      `${label} must be at least ${min}.`,
    )
    .refine(
      (value) => Number(value) <= max,
      `${label} cannot exceed ${max}.`,
    )
    .refine(
      (value) => !integer || Number.isInteger(Number(value)),
      `${label} must be a whole number.`,
    );

export const propertyFormSchema = z.object({
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().min(20).max(5000),

  propertyType: z.enum([
    "APARTMENT",
    "HOUSE",
    "VILLA",
    "HOMESTAY",
    "HOTEL",
    "RESORT",
    "CABIN",
    "COTTAGE",
    "GUESTHOUSE",
  ]),

  rentalModel: z.enum([
    "ENTIRE_PLACE",
    "PRIVATE_ROOM",
    "SHARED_ROOM",
  ]),

  guestCapacity: numericField("Guest capacity", 1, 50, true),
  bedrooms: numericField("Bedrooms", 0, 50),
  beds: numericField("Beds", 1, 50, true),
  bathrooms: numericField("Bathrooms", 0, 50),

  highlights: z.string(),
  addressLine: z.string().trim().min(5).max(200),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(4).max(12),
  countryCode: z.string().length(2),

  amenities: z.string(),
  propertyStyles: z.array(z.string()),
  suitableFor: z.array(z.string()),
  surroundings: z.array(z.string()),

  wifiAvailable: z.boolean(),
  workspaceAvailable: z.boolean(),
  wheelchairAccessible: z.boolean(),
  liftAvailable: z.boolean(),
  stepFreeAccess: z.boolean(),

  pricePerNight: numericField("Price per night", 1, 10000000),
  cleaningFee: numericField("Cleaning fee", 0, 10000000),
  currency: z.string().length(3),
  baseGuestCount: numericField("Base guest count", 1, 50, true),
  extraGuestFee: numericField("Extra guest fee", 0, 10000000),
});
