import { z } from "zod";
import type { Conversation } from "../interfaces/conversation.js";
import { filters } from "./search-properties.js";

export const refinement = filters.extend({
  dates: z.string().trim().min(1).max(120).optional().describe("Dates as requested, without checking availability"),
  reset: z.boolean().optional().describe("Start over and discard previous constraints"),
  clear: z.array(filters.keyof()).optional().describe("Fields the user explicitly wants removed or replaced"),
});

export function refine(state: Conversation, input: z.infer<typeof refinement>) {
  const { dates, reset, clear, ...changes } = input;
  const previous = reset ? {} : { ...state.filters };
  for (const key of clear ?? []) delete previous[key];
  if (changes.amenities) {
    changes.amenities = [...new Set([...(previous.amenities ?? []), ...changes.amenities])];
  }
  return {
    filters: filters.parse({ ...previous, ...changes }),
    dates: dates ?? (reset ? undefined : state.dates),
  };
}
