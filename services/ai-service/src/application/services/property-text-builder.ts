import { z } from "zod";
import type { Listing } from "../interfaces/property-index.js";

const tags = z.array(z.string()).default([]);
const flag = z.boolean().nullish();

// Parse an allowlist. The public response also contains host and review fields.
export const publishedProperty = z.object({
  id: z.string().regex(/^[a-f0-9]{24}$/i),
  status: z.literal("PUBLISHED"),
  location: z.object({ city: z.string(), state: z.string() }),
  basicDetails: z.object({
    title: z.string().trim().min(1),
    description: z.string(),
    propertyType: z.string(),
    rentalModel: z.string().nullish(),
    guestCapacity: z.number().int().positive(),
    bedrooms: z.number(),
    beds: z.number(),
    bathrooms: z.number(),
    highlights: tags,
  }),
  amenities: tags,
  features: z.object({ propertyStyles: tags, suitableFor: tags, surroundings: tags }).nullish(),
  connectivity: z.object({ wifiAvailable: flag, workspaceAvailable: flag }).nullish(),
  accessibility: z.object({
    wheelchairAccessible: flag,
    stepFreeAccess: flag,
    liftAvailable: flag,
  }).nullish(),
});

export function buildListing(property: z.infer<typeof publishedProperty>): Listing {
  const { basicDetails: details, location, features, connectivity, accessibility } = property;
  const { title, propertyType, guestCapacity } = details;
  const amenities = [...new Set([
    ...property.amenities,
    ...(connectivity?.wifiAvailable ? ["Wi-Fi"] : []),
    ...(connectivity?.workspaceAvailable ? ["workspace"] : []),
    ...(accessibility?.wheelchairAccessible ? ["wheelchair accessible"] : []),
    ...(accessibility?.liftAvailable ? ["lift"] : []),
    ...(accessibility?.stepFreeAccess ? ["step-free access"] : []),
  ])].sort();
  const describe = (label: string, values?: string[]) =>
    values?.length ? `${label}: ${values.join(", ").replaceAll("_", " ")}.` : "";

  const text = [
    `${title} in ${location.city}, ${location.state}.`,
    describe("Stay", [propertyType, details.rentalModel ?? ""].filter(Boolean)),
    `${guestCapacity} guests, ${details.bedrooms} bedrooms, ${details.beds} beds, ${details.bathrooms} bathrooms.`,
    describe("Surroundings", features?.surroundings),
    describe("Suitable for", features?.suitableFor),
    describe("Style", features?.propertyStyles),
    describe("Highlights", details.highlights),
    describe("Amenities", amenities),
    details.description,
  ].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();

  return { propertyId: property.id, title, ...location, propertyType, guestCapacity, amenities, text };
}
