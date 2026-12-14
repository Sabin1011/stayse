import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { Request, Response } from "express";
import { z } from "zod";

const demoEndpoint = "https://photon.komoot.io/api/";
const featureSchema = z.object({
  geometry: z.object({
    type: z.literal("Point"),
    coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
  }),
  properties: z.object({
    osm_id: z.number(),
    osm_type: z.string(),
    name: z.string().trim().min(1),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    countrycode: z.string().regex(/^[A-Za-z]{2}$/).optional(),
    extent: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
  }),
});
const collectionSchema = z.object({ features: z.array(z.unknown()) });

interface DestinationSuggestion {
  id: string;
  name: string;
  label: string;
  bounds: string;
  countryCode?: string;
}

const cache = new Map<string, { expiresAt: number; results: DestinationSuggestion[] }>();
let activeRequests = 0;
let nextDemoRequest = 0;

function toSuggestion(feature: z.infer<typeof featureSchema>): DestinationSuggestion {
  const { properties, geometry } = feature;
  const [longitude, latitude] = geometry.coordinates;
  // Photon orders the extent as west, north, east, south.
  const [west, north, east, south] = properties.extent ?? [];
  const bounds = west !== undefined && north !== undefined && east !== undefined && south !== undefined &&
    Math.abs(west) <= 180 && Math.abs(east) <= 180 && west !== east &&
    Math.abs(north) <= 90 && Math.abs(south) <= 90 && south < north
    ? [west, south, east, north]
    : [
        Math.max(-180, longitude - 0.05),
        Math.max(-90, latitude - 0.05),
        Math.min(180, longitude + 0.05),
        Math.min(90, latitude + 0.05),
      ];

  return {
    id: `${properties.osm_type}:${properties.osm_id}`,
    name: properties.name,
    label: [...new Set([properties.name, properties.city, properties.state, properties.country])]
      .filter(Boolean).join(", "),
    bounds: bounds.join(","),
    ...(properties.countrycode && { countryCode: properties.countrycode.toUpperCase() }),
  };
}

export async function searchDestinations(req: Request, res: Response): Promise<void> {
  const query = z.string().trim().min(3).max(200).safeParse(req.query.q);
  if (!query.success) {
    res.status(HttpStatus.BAD_REQUEST).json({ message: HttpMessages.INVALID_DESTINATION_QUERY });
    return;
  }

  const key = query.data.toLowerCase();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    res.json({ results: cached.results });
    return;
  }
  cache.delete(key);

  const endpoint = process.env.DESTINATION_GEOCODER_SEARCH_URL || demoEndpoint;
  const usingDemo = endpoint === demoEndpoint;
  if (activeRequests >= 4 || (usingDemo && Date.now() < nextDemoRequest)) {
    res.setHeader("Retry-After", "1");
    res.status(HttpStatus.TOO_MANY_REQUESTS).json({ message: HttpMessages.DESTINATION_SEARCH_BUSY });
    return;
  }

  const controller = new AbortController();
  const cancel = () => controller.abort();
  res.once("close", cancel);
  activeRequests++;
  if (usingDemo) nextDemoRequest = Date.now() + 500;

  try {
    const url = new URL(endpoint);
    url.searchParams.set("q", query.data);
    url.searchParams.set("limit", "5");

    const response = await fetch(url, {
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(4500)]),
      redirect: "error",
    });
    if (!response.ok) throw new Error("Geocoder request failed");

    const { features } = collectionSchema.parse(await response.json());
    const results: DestinationSuggestion[] = [];
    for (const candidate of features.slice(0, 5)) {
      const feature = featureSchema.safeParse(candidate);
      if (!feature.success) continue;

      const suggestion = toSuggestion(feature.data);
      if (!results.some((item) => item.id === suggestion.id || item.label === suggestion.label)) {
        results.push(suggestion);
      }
    }

    cache.set(key, { results, expiresAt: Date.now() + 5 * 60_000 });
    if (cache.size > 200) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }

    res.json({ results });
  } catch {
    if (!controller.signal.aborted) {
      res.status(HttpStatus.BAD_GATEWAY).json({ message: HttpMessages.DESTINATION_SEARCH_FAILED });
    }
  } finally {
    res.off("close", cancel);
    activeRequests--;
  }
}
