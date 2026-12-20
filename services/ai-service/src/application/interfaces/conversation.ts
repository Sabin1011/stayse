import { draft } from "./booking.js";
import { z } from "zod";
import { filters } from "../use-cases/search-properties.js";

export const conversation = z.object({
  filters: filters.default({}),
  dates: z.string().trim().min(1).max(120).optional(),
  ids: z.array(z.string().min(1)).max(3).default([]),
  selected: z.string().optional(),
  booking: draft.optional(),
});
export type Conversation = z.infer<typeof conversation>;
export const sessionSeconds = 30 * 60;

export interface ConversationStore {
  load(key: string): Promise<Conversation>;
  save(key: string, state: Conversation): Promise<void>;
}

export class InvalidSession extends Error {}
export class MemoryUnavailable extends Error {}
