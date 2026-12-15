import { z } from "zod";

import {
  PropertyType,
  RentalModel,
  PropertyStyle,
  SuitableFor,
  SurroundingFeature,
} from "../../domain/enums/property-type.enum.js";

import { PropertyAmenity } from "../../domain/enums/property-amenity.enum.js";

import { complaintActions, complaintCategories } from "../../domain/policies/property-policy.js";

const localTimeSchema = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const houseRulesSchema = z.object({
  checkInFrom: localTimeSchema.optional(),
  checkOutBy: localTimeSchema.optional(),
  petsAllowed: z.boolean().optional(),
  smokingAllowed: z.boolean().optional(),
  partiesAllowed: z.boolean().optional(),
  additionalRules: z.array(z.string().trim().min(1).max(300)).max(10).optional(),
});

const complaintPolicySchema = z.object({
  category: z.enum(complaintCategories),
  allowedActions: z.array(z.enum(complaintActions)).min(1).max(complaintActions.length),
  maxRefundMinor: z.number().int().positive().optional(),
});

const basicDetailsSchema = z.object({
  title: z.string().trim().min(5).max(150),
  description: z.string().trim().min(20).max(5000),

  propertyType: z.nativeEnum(PropertyType).or(
    z.string().trim().min(2).max(50),
  ),

  rentalModel: z.nativeEnum(RentalModel).optional(),

  guestCapacity: z.number().int().min(1).max(50),
  bedrooms: z.number().min(0).max(50),
  beds: z.number().int().min(1).max(50),
  bathrooms: z.number().min(0).max(50),

  highlights: z.array(z.string().trim().min(1).max(80))
    .max(10)
    .default([]),
});

const locationSchema = z.object({
  addressLine: z.string().trim().min(5).max(200),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(4).max(12),
  countryCode: z.string().length(2).default("IN"),

  // Legacy support.
  coordinates: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }).optional(),

  // New GeoJSON format.
  geo: z.object({
    type: z.literal("Point"),
    coordinates: z.tuple([
      z.number().min(-180).max(180),
      z.number().min(-90).max(90),
    ]),
  }).optional(),
});

const featuresSchema = z.object({
  propertyStyles: z.array(z.nativeEnum(PropertyStyle)).max(20).default([]),
  suitableFor: z.array(z.nativeEnum(SuitableFor)).max(20).default([]),
  surroundings: z.array(z.nativeEnum(SurroundingFeature)).max(20).default([]),
}).default({
  propertyStyles: [],
  suitableFor: [],
  surroundings: [],
});

const connectivitySchema = z.object({
  wifiAvailable: z.boolean().optional(),
  workspaceAvailable: z.boolean().optional(),
}).default({});

const accessibilitySchema = z.object({
  wheelchairAccessible: z.boolean().optional(),
  liftAvailable: z.boolean().optional(),
  stepFreeAccess: z.boolean().optional(),
}).default({});

const pricingSchema = z.object({
  pricePerNight: z.number().positive(),
  cleaningFee: z.number().min(0).default(0),
  currency: z.string().length(3).default("INR"),
  baseGuestCount: z.number().int().min(1).max(50).optional(),
  extraGuestFee: z.number().min(0).optional(),
});

export const createPropertySchema = z.object({
  basicDetails: basicDetailsSchema,
  location: locationSchema,

  amenities: z.array(
    z.string().trim().min(1).max(50),
  ).max(50).default([]),

  features: featuresSchema,
  connectivity: connectivitySchema,
  accessibility: accessibilitySchema,
  pricing: pricingSchema,
  houseRules: houseRulesSchema.nullable().optional(),
  complaintPolicies: z.array(complaintPolicySchema).max(complaintCategories.length).optional(),
});

export const updatePropertySchema = createPropertySchema.extend({
  expectedUpdatedAt: z.string().datetime().optional(),
});

export type CreatePropertyRequest = z.infer<
  typeof createPropertySchema
>;