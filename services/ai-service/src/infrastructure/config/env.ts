import { z } from "zod";

export const env = z.object({
  AI_SERVICE_PORT: z.coerce.number().int().min(1).max(65535).default(3004),
  GROQ_API_KEY: z.string().trim().default(""),
  GROQ_MODEL: z.string().trim().min(1).default("openai/gpt-oss-20b"),
}).parse(process.env);
