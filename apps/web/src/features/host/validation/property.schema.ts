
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
  title: z
    .string()
    .trim()
    .min(5, "Property title must contain at least 5 characters.")
    .max(150, "Property title cannot exceed 150 characters."),

  description: z
    .string()
    .trim()
    .min(20, "Description must contain at least 20 characters.")
    .max(5000, "Description cannot exceed 5000 characters."),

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
  bedrooms: numericField("Bedrooms", 0, 50, true),
  beds: numericField("Beds", 1, 50, true),
  bathrooms: numericField("Bathrooms", 0, 50),

  highlights: z.string(),

  addressLine: z
    .string()
    .trim()
    .min(5, "Address must contain at least 5 characters.")
    .max(200, "Address cannot exceed 200 characters."),

  city: z
    .string()
    .trim()
    .min(2, "City must contain at least 2 characters.")
    .max(100, "City cannot exceed 100 characters."),

  state: z
    .string()
    .trim()
    .min(2, "State must contain at least 2 characters.")
    .max(100, "State cannot exceed 100 characters."),

  postalCode: z
    .string()
    .trim()
    .min(4, "Postal code must contain at least 4 characters.")
    .max(12, "Postal code cannot exceed 12 characters."),

  countryCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, "Enter a valid 2-letter country code."),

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

  currency: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{3}$/, "Enter a valid 3-letter currency code."),

  baseGuestCount: numericField("Base guest count", 1, 50, true),
  extraGuestFee: numericField("Extra guest fee", 0, 10000000),
});
