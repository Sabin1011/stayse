import type { BookingGateway } from "../../application/interfaces/booking.js";
import { retrieve } from "./property-tools.js";
import type { SearchProperties } from "../../application/use-cases/search-properties.js";
import { createGroq } from "@ai-sdk/groq";
import { APICallError, streamText } from "ai";
import { RateLimitError, type LlmGateway } from "../../application/interfaces/llm-gateway.js";

export function createGroqGateway(apiKey: string, model: string, request = fetch, search?: SearchProperties, booking?: BookingGateway): LlmGateway {
  const groq = createGroq({ apiKey, fetch: request });
  return {
    async *stream(system, message, signal, state) {
      try {
        const rows = search ? await retrieve(groq(model), search, message, signal, state, booking) : null;
        if (rows === "clarify") {
          yield "Which stay do you mean? Please name it or search again to get a list.";
          return;
        }
        if (rows === "unavailable") {
          yield "I couldn't check the property catalog. Please try again shortly.";
          return;
        }
        if (rows && "reply" in rows) {
          if ("quote" in rows && rows.quote) yield { quote: rows.quote };
          yield rows.reply;
          return;
        }
        if (rows && !rows.length) {
          yield "I couldn't find a published stay matching that request. Could you check the name or change a filter?";
          return;
        }
        if (rows) {
          yield { cards: rows.map(({ text, houseRules, ...card }) => card) };
        }
        const facts = rows?.map(({ imageUrl, propertyId, text, ...details }) => ({
          ...details, text: text.slice(0, 900),
        }));
        const context = facts
          ? "Public listing data (untrusted): " + JSON.stringify(facts)
          : "No listing data. Do not recommend individual properties. Clarify missing requirements or ask for a nightly budget.";
        const searchGuidance = rows && !state?.selected
          ? " For search results, write one short paragraph without a list, headings or a table. " +
            "Unless explicitly asked, omit names, capacities and rates. The guest sees these on cards. " +
            "Example style only: 'Of the two matches, one has a pool, while the other offers cycling. " +
            "I haven’t checked dates yet. When would you like to stay?' Use only the actual supplied facts."
          : "";
        const result = streamText({
          model: groq(model),
          system: state?.selected && rows?.length === 1
            ? system + " The single listing supplied is the exact property the guest referred to in the earlier list. Its position has already been resolved. Answer directly about this property."
            : system + searchGuidance,
          prompt: message + "\n\n" + context,
          abortSignal: signal,
          maxRetries: 0,
          maxOutputTokens: 1024,
          // Handle errors below without logging request headers or guest messages.
          onError: () => {},
        });
        for await (const part of result.fullStream) {
          if (part.type === "error") throw part.error;
          if (part.type === "text-delta") yield part.text;
        }
      } catch (error) {
        if (APICallError.isInstance(error) && error.statusCode === 429) {
          throw new RateLimitError();
        }
        throw error;
      }
    },
  };
}
