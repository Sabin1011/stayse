import type { Quote } from "./booking.js";
import type { Conversation } from "./conversation.js";
import type { PropertyCard } from "../use-cases/search-properties.js";

export type ChatPart = string | { cards: PropertyCard[] } | { quote: Quote };

export interface LlmGateway {
  stream(system: string, message: string, signal: AbortSignal, state?: Conversation): AsyncIterable<ChatPart>;
}

export class RateLimitError extends Error {}
