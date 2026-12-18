import { z } from "zod";
import type { Listing } from "../interfaces/property-index.js";

const term = z.string().trim().min(1).max(100);
export const filters = z.strictObject({
  destination: term.optional().describe("City or state explicitly requested"),
  propertyType: term.optional().describe("Singular type such as villa or apartment"),
  guests: z.number().int().positive().optional(),
  minPrice: z.number().nonnegative().optional(),
  maxPrice: z.number().positive().optional().describe("Inclusive nightly limit only, never total budget"),
  currency: z.string().length(3).optional(),
  amenities: z.array(term).max(15).optional().describe("Required amenities only"),
  preferences: z.string().trim().max(400).optional().describe("Soft preferences such as quiet woodland"),
});
export const lookup = z.strictObject({ titleOrId: term });
export type Filters = z.infer<typeof filters>;
export type PropertyCard = Omit<Listing, "text"> & {
  pricePerNight: number;
  currency: string;
  imageUrl?: string | undefined;
};
export type PropertyFacts = PropertyCard & {
  text: string;
  houseRules?: Record<string, unknown> | null | undefined;
};
export interface Catalog {
  search(input: Filters, signal: AbortSignal): Promise<PropertyFacts[]>;
  details(id: string, signal: AbortSignal): Promise<PropertyFacts | null>;
}

const normalize = (value: string) => value.toLowerCase().replace(/[-_\s]/g, "");
function amenity(value: string) {
  const key = normalize(value);
  return key === "swimmingpool" ? "pool" : key;
}

function matches(row: PropertyFacts, f: Filters) {
  return (!f.destination || [row.city, row.state].some(place => normalize(place) === normalize(f.destination!)))
    && (!f.propertyType || normalize(row.propertyType) === normalize(f.propertyType))
    && (!f.currency || row.currency.toUpperCase() === f.currency.toUpperCase())
    && row.guestCapacity >= (f.guests ?? 1)
    && row.pricePerNight >= (f.minPrice ?? 0)
    && row.pricePerNight <= (f.maxPrice ?? Infinity)
    && (f.amenities ?? []).every(item => row.amenities.map(amenity).includes(amenity(item)));
}

export class SearchProperties {
  constructor(
    private readonly catalog: Catalog,
    private readonly rank: (text: string, ids: string[]) => Promise<string[]>,
  ) {}

  async search(input: Filters, signal: AbortSignal) {
    const eligible = (await this.catalog.search(input, signal)).filter(row => matches(row, input));
    const ids = eligible.map(row => row.propertyId);
    let ranked: string[] = [];
    if (ids.length && input.preferences) {
      try {
        ranked = await this.rank(input.preferences, ids);
      } catch {
        signal.throwIfAborted();
        // Keep live structured matches when the model or vector store is unavailable.
      }
    }
    const allowed = new Set(ids);
    const order = new Set([...ranked.filter(id => allowed.has(id)), ...ids]);
    const results: PropertyFacts[] = [];
    const candidates = [...order];
    for (let i = 0; i < candidates.length && results.length < 3; i += 3) {
      const batch = await Promise.all(candidates.slice(i, i + 3).map(id => this.catalog.details(id, signal)));
      for (const row of batch) {
        if (row && allowed.has(row.propertyId) && matches(row, input)) results.push(row);
      }
    }
    return results.slice(0, 3);
  }

  async details(titleOrId: string, signal: AbortSignal) {
    if (/^[a-f0-9]{24}$/i.test(titleOrId)) {
      const row = await this.catalog.details(titleOrId, signal);
      return row ? [row] : [];
    }
    const name = normalize(titleOrId);
    if (!name) return [];
    const listings = await this.catalog.search({}, signal);
    const exact = listings.filter(row => normalize(row.title) === name);
    const matches = exact.length ? exact : listings.filter(row => normalize(row.title).includes(name));
    const rows = await Promise.all(matches.slice(0, 3).map(row => this.catalog.details(row.propertyId, signal)));
    return rows.filter((row): row is PropertyFacts => row !== null && normalize(row.title).includes(name));
  }
}
