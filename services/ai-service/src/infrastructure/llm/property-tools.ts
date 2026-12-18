import { generateText, type LanguageModel } from "ai";
import { z } from "zod";
import { conversation, type Conversation } from "../../application/interfaces/conversation.js";
import { refine, refinement } from "../../application/use-cases/conversation-search.js";
import { lookup, type SearchProperties } from "../../application/use-cases/search-properties.js";

const tools = {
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

async function planTurn(model: LanguageModel, message: string, state: Conversation, signal: AbortSignal) {
  // A single explicit list reference needs no model call or inferred listing ID.
  const references = [...message.matchAll(/\b(first|second|third|fourth|fifth|\d+(?:st|nd|rd|th))\s+(?:one|property|stay|listing|option|result)\b/gi)];
  if (references.length === 1) {
    const word = references[0]![1]!.toLowerCase();
    const ordinal = ["first", "second", "third", "fourth", "fifth"].indexOf(word) + 1;
    return { toolName: "previousProperty" as const, input: { position: ordinal || Number.parseInt(word, 10) } };
  }
  const plan = await generateText({
    model, tools, toolChoice: "required", maxRetries: 0, abortSignal: signal,
    system: "Select exactly one tool. Never invent filters. Pass numbers as numbers. Use searchProperties for recommendations, even without a destination. Use getPropertyDetails for a named stay. Use previousProperty for ordinal references even if no results exist. Use searchProperties for short filter changes like under 5000 or with pool. Supply only changes. Preserve earlier filters unless explicitly removed.",
    prompt: JSON.stringify({
      previousFilters: state.filters, dates: state.dates, resultCount: state.ids.length,
      hasSelection: Boolean(state.selected), message,
    }),
  });
  return plan.staticToolCalls[0];
}

export async function retrieve(
  model: LanguageModel, search: SearchProperties, message: string, signal: AbortSignal,
  state: Conversation = conversation.parse({}),
) {
  const call = await planTurn(model, message, state, signal);
  if (!call || call.toolName === "general") return null;
  try {
    if (call.toolName === "searchProperties") {
      const next = refine(state, call.input);
      const rows = await search.search(next.filters, signal);
      Object.assign(state, next, { ids: rows.map(row => row.propertyId), selected: undefined });
      return rows;
    }
    if (call.toolName === "previousProperty") {
      const { position } = call.input;
      const id = position !== undefined ? state.ids[position - 1] : state.selected ?? (state.ids.length === 1 ? state.ids[0] : undefined);
      if (!id) return "clarify";
      const rows = await search.details(id, signal);
      state.selected = rows[0]?.propertyId;
      return rows;
    }
    const rows = await search.details(call.input.titleOrId, signal);
    state.ids = rows.map(row => row.propertyId);
    state.selected = rows.length === 1 ? rows[0]?.propertyId : undefined;
    return rows;
  } catch {
    signal.throwIfAborted();
    return "unavailable";
  }
}
