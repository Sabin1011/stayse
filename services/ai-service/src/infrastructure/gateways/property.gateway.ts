import type { Catalog } from "../../application/use-cases/search-properties.js";
import axios from "axios";
import { z } from "zod";
import type { PropertyGateway } from "../../application/interfaces/property-index.js";
import { buildListing, publishedProperty } from "../../application/services/property-text-builder.js";

const response = z.object({
  total: z.number().int().nonnegative(),
  properties: z.array(z.object({ props: publishedProperty })),
});

export function parseSnapshot(data: unknown) {
  const { total, properties } = response.parse(data);
  if (properties.length !== total || new Set(properties.map(({ props }) => props.id)).size !== total) {
    throw new Error("Incomplete or duplicate published property snapshot");
  }
  return properties.map(({ props }) => buildListing(props));
}

export function createPropertyGateway(baseURL: string): PropertyGateway {
  return {
    async fetchPublished() {
      const { data } = await axios.get("/properties/public", { baseURL, timeout: 15000 });
      return parseSnapshot(data);
    },
  };
}

const liveProperty = publishedProperty.extend({
  pricing: z.object({ pricePerNight: z.number().nonnegative(), currency: z.string() }),
  images: z.array(z.object({ imageUrl: z.string(), isPrimary: z.boolean().optional() })).default([]),
  houseRules: z.object({
    checkInFrom: z.string().nullish(),
    checkOutBy: z.string().nullish(),
    petsAllowed: z.boolean().nullish(),
    smokingAllowed: z.boolean().nullish(),
    partiesAllowed: z.boolean().nullish(),
    additionalRules: z.array(z.string()).optional(),
  }).nullish(),
}).transform(row => ({
  ...buildListing(row),
  ...row.pricing,
  houseRules: row.houseRules,
  imageUrl: (row.images.find(image => image.isPrimary) ?? row.images[0])?.imageUrl,
}));

export function createCatalog(baseURL: string): Catalog {
  const api = axios.create({ baseURL, timeout: 8000 });
  return {
    async search({ destination, minPrice, maxPrice, guests }, signal) {
      // Existing listings mix upper/lowercase types and amenity spellings.
      // Reconcile those in the use case instead of Mongo's exact string filters.
      const { data } = await api.get("/properties/public/search", {
        params: { destination, minPrice, maxPrice, guests }, signal,
      });
      return z.array(z.object({ props: liveProperty })).parse(data.properties).map(row => row.props);
    },
    async details(id, signal) {
      const result = await api.get("/properties/public/" + encodeURIComponent(id), {
        signal, validateStatus: status => status === 200 || status === 404,
      });
      if (result.status === 404) return null;
      const row = liveProperty.parse(result.data.property.props);
      return row.propertyId === id ? row : null;
    },
  };
}
