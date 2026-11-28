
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

  propertyType: z
    .string()
    .trim()
    .min(2, "Please select a property type.")
    .max(50, "Property type cannot exceed 50 characters."),

  guestCapacity: numericField("Guest capacity", 1, 50, true),
  bedrooms: numericField("Bedrooms", 0, 50),
  beds: numericField("Beds", 1, 50, true),
  bathrooms: numericField("Bathrooms", 0, 50),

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
    .regex(/^[A-Za-z]{2}$/, "Enter a valid two-letter country code."),

  amenities: z
    .string()
    .refine(
      (value) =>
        value.split(",").map((item) => item.trim()).filter(Boolean).length <= 50,
      "You can add a maximum of 50 amenities.",
    )
    .refine(
      (value) =>
        value.split(",").map((item) => item.trim()).filter(Boolean)
          .every((item) => item.length <= 50),
      "Each amenity must contain no more than 50 characters.",
    ),

  pricePerNight: numericField("Price per night", Number.MIN_VALUE, Number.MAX_VALUE),

  cleaningFee: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || Number.isFinite(Number(value)),
      "Enter a valid cleaning fee.",
    )
    .refine(
      (value) => value === "" || Number(value) >= 0,
      "Cleaning fee cannot be negative.",
    ),

  currency: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{3}$/, "Currency must contain exactly 3 letters."),
});

export type PropertyFormValues = z.infer<typeof propertyFormSchema>;
