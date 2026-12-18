import { ChatUseCase } from "../../application/use-cases/chat.use-case.js";
import { env } from "../config/env.js";
import { createGroqGateway } from "../llm/groq.gateway.js";

export const chat = env.GROQ_API_KEY
  ? new ChatUseCase(createGroqGateway(env.GROQ_API_KEY, env.GROQ_MODEL))
  : undefined;
