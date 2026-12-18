export interface LlmGateway {
  stream(system: string, message: string, signal: AbortSignal): AsyncIterable<string>;
}

export class RateLimitError extends Error {}
