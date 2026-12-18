import { generateText, type LanguageModel } from "ai";
import { z } from "zod";
import { filters, lookup, type SearchProperties } from "../../application/use-cases/search-properties.js";

const tools = {
  searchProperties: {
    description: "Find stays. Extract explicit requirements. Use preferences for atmosphere and surroundings only. Use INR for rupees. Omit unspecified fields.",
    inputSchema: filters,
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

export async function retrieve(model: LanguageModel, search: SearchProperties, message: string, signal: AbortSignal) {
  const plan = await generateText({
    model, tools, toolChoice: "required", maxRetries: 0, abortSignal: signal,
    system: "Select exactly one tool. Never invent filters. Pass numbers as numbers. Use searchProperties for recommendations, even without a destination. Use getPropertyDetails for a named stay.",
    prompt: message,
  });
  const call = plan.staticToolCalls[0];
  if (!call || call.toolName === "general") return null;
  try {
    return call.toolName === "searchProperties"
      ? await search.search(call.input, signal)
      : await search.details(call.input.titleOrId, signal);
  } catch {
    signal.throwIfAborted();
    return "unavailable";
  }
}
