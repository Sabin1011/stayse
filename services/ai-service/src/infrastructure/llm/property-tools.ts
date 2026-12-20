import { bookingInput, bookingToday, checkStay } from "../../application/use-cases/check-stay.js";
import type { BookingGateway } from "../../application/interfaces/booking.js";
import { generateText, type LanguageModel } from "ai";
import { z } from "zod";
import { conversation, type Conversation } from "../../application/interfaces/conversation.js";
import { refine, refinement } from "../../application/use-cases/conversation-search.js";
import { lookup, type SearchProperties } from "../../application/use-cases/search-properties.js";

const tools = {
  checkAvailability: {
    description: "Check live availability AND total price for one stay. Use for quote follow-ups including dates, guest changes and room choices. Omit unknown fields.",
    inputSchema: bookingInput,
  },
  searchProperties: {
    description: "Find stays. Extract explicit requirements. Use preferences for atmosphere and surroundings only. Use INR for rupees. Omit unspecified fields.",
    inputSchema: refinement,
  },
  previousProperty: {
    description: "A question or selection referring to an earlier result. Use 1 for first, 2 for second, etc. Omit position for the selected property.",
    inputSchema: z.strictObject({ position: z.number().int().positive().optional() }),
  },
  getPropertyDetails: {
    description: "Answer a question about a specific property by its quoted title or exact ID. Do not use a generic type as a title.",
    inputSchema: lookup,
  },
  general: {
    description: "Greeting, general help, or clarification needed. Use for total-trip budgets without a nightly limit.",
    inputSchema: z.object({}),
  },
};

async function planTurn(model: LanguageModel, message: string, state: Conversation, signal: AbortSignal, today: string) {
  const plan = await generateText({
    model, tools, toolChoice: "required", maxRetries: 0, abortSignal: signal,
    system: "Select exactly one tool. Never invent filters. Pass numbers as numbers. Use searchProperties for recommendations, even without a destination. Use getPropertyDetails for a named stay. For availability or a total quote use checkAvailability, including for ordinal references. Use position for ordinals and titleOrId only for explicit listing names. Resolve relative dates using today and previous dates. Never guess dates, guest count or room quantity. Use checkAvailability for replies to pending booking questions, including a listing choice. Supply only changes. If dates exist only in previous search filters, convert them to explicit dates for the first check. For other ordinal questions use previousProperty. Use searchProperties for short filter changes like under 5000 or with pool. Supply only changes. Preserve earlier filters unless explicitly removed.",
    prompt: JSON.stringify({
      today, previousFilters: state.filters, dates: state.dates, booking: state.booking, resultCount: state.ids.length,
      hasSelection: Boolean(state.selected), message,
    }),
  });
  return plan.staticToolCalls[0];
}

export async function retrieve(
  model: LanguageModel, search: SearchProperties, message: string, signal: AbortSignal,
  state: Conversation = conversation.parse({}), booking?: BookingGateway,
) {
  const today = bookingToday();
  const call = await planTurn(model, message, state, signal, today);
  if (!call || call.toolName === "general") return null;
  try {
    if (call.toolName === "checkAvailability") {
      if (!booking) return { reply: "Live quotes are unavailable." };
      return await checkStay(call.input, state, search, booking, signal, today);
    }
    if (call.toolName === "searchProperties") {
      const next = refine(state, call.input);
      const rows = await search.search(next.filters, signal);
      Object.assign(state, next, { booking: undefined, ids: rows.map(row => row.propertyId), selected: undefined });
      return rows;
    }
    if (call.toolName === "previousProperty") {
      const { position } = call.input;
      const id = position !== undefined ? state.ids[position - 1] : state.selected ?? (state.ids.length === 1 ? state.ids[0] : undefined);
      if (!id) return "clarify";
      const rows = await search.details(id, signal);
      if (state.selected !== id) delete state.booking;
      state.selected = rows[0]?.propertyId;
      return rows;
    }
    const rows = await search.details(call.input.titleOrId, signal);
    delete state.booking;
    state.ids = rows.map(row => row.propertyId);
    state.selected = rows.length === 1 ? rows[0]?.propertyId : undefined;
    return rows;
  } catch {
    signal.throwIfAborted();
    if (call.toolName === "checkAvailability") return { reply: "I couldn’t verify availability or pricing. Please try again." };
    return "unavailable";
  }
}
