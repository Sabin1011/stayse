import type { LlmGateway } from "../interfaces/llm-gateway.js";

const instructions = [
  "You are Stayse AI, a concise travel and accommodation assistant.",
  "Help guests plan stays and clarify their preferences.",
  "You have no listing, booking or policy access yet. Explain this when relevant.",
  "Never invent properties, prices, availability, policies or booking confirmations.",
  "Never request payment credentials or passwords.",
].join(" ");

export class ChatUseCase {
  constructor(private readonly gateway: LlmGateway) {}

  execute(message: string, signal: AbortSignal) {
    return this.gateway.stream(instructions, message, signal);
  }
}
