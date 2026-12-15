import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { Request, Response } from "express";
import { z } from "zod";

const searchResultsSchema = z.array(z.object({
  place_id: z.number(),
  display_name: z.string(),
  lat: z.string().trim().min(1).pipe(z.coerce.number<string>().min(-90).max(90)),
  lon: z.string().trim().min(1).pipe(z.coerce.number<string>().min(-180).max(180)),
  address: z.record(z.string(), z.string()).default({}),
}));

export async function searchPropertyLocations(req: Request, res: Response) {
  const query = z.string().trim().min(3).max(200).safeParse(req.query.q);
  if (!query.success) {
    res.status(HttpStatus.BAD_REQUEST).json({ message: HttpMessages.INVALID_ADDRESS_QUERY });
    return;
  }

  const endpoint = process.env.PROPERTY_GEOCODER_SEARCH_URL;
  if (!endpoint) {
    res.status(HttpStatus.SERVICE_UNAVAILABLE).json({ message: HttpMessages.ADDRESS_SEARCH_UNAVAILABLE });
    return;
  }

  try {
    const url = new URL(endpoint);
    url.searchParams.set("q", query.data);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "5");

    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("Geocoder request failed");

    const results = searchResultsSchema.parse(await response.json()).slice(0, 5);
    res.json({
      results: results.map(({ place_id, display_name, lat, lon, address }) => ({
        id: place_id,
        label: display_name,
        point: { type: "Point", coordinates: [lon, lat] },
        address: {
          addressLine: [address.house_number, address.road].filter(Boolean).join(" ") ||
            address.neighbourhood || address.suburb,
          city: address.city || address.town || address.village || address.municipality,
          state: address.state,
          postalCode: address.postcode,
          countryCode: address.country_code?.toUpperCase(),
        },
      })),
    });
  } catch {
    res.status(HttpStatus.BAD_GATEWAY).json({ message: HttpMessages.ADDRESS_SEARCH_FAILED });
  }
}
