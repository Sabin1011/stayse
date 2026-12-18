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
