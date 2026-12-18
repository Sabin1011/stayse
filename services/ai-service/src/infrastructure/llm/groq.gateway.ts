import { createGroq } from "@ai-sdk/groq";
import { APICallError, streamText } from "ai";
import { RateLimitError, type LlmGateway } from "../../application/interfaces/llm-gateway.js";

export function createGroqGateway(apiKey: string, model: string, request = fetch): LlmGateway {
  const groq = createGroq({ apiKey, fetch: request });
  return {
    async *stream(system, message, signal) {
      const result = streamText({
        model: groq(model),
        system,
        prompt: message,
        abortSignal: signal,
        maxRetries: 0,
        maxOutputTokens: 1024,
        // Handle errors below without logging request headers or guest messages.
        onError: () => {},
      });
      try {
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
