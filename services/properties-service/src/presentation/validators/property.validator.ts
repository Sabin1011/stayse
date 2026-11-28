
import { z } from "zod";

const basicDetailsSchema = z.object({
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().min(20).max(5000),
  propertyType: z.string().trim().min(2).max(50),
  guestCapacity: z.number().int().min(1).max(50),
  bedrooms: z.number().min(0).max(50),
  beds: z.number().int().min(1).max(50),
  bathrooms: z.number().min(0).max(50),
});

const locationSchema = z.object({
  addressLine: z.string().trim().min(5).max(200),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(4).max(12),
  countryCode: z.string().length(2).default("IN"),
  coordinates: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }).optional(),
});

const pricingSchema = z.object({
  pricePerNight: z.number().positive(),
  cleaningFee: z.number().min(0).default(0),
  currency: z.string().length(3).default("INR"),
});

export const createPropertySchema = z.object({
  basicDetails: basicDetailsSchema,
  location: locationSchema,
  amenities: z.array(
    z.string().trim().min(1).max(50),
  ).max(50).default([]),
  pricing: pricingSchema,
});

export const updatePropertySchema = createPropertySchema;

export type CreatePropertyRequest = z.infer<
  typeof createPropertySchema
>;
