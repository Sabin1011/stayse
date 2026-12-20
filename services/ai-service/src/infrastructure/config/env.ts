import { z } from "zod";

export const env = z.object({
  REDIS_HOST: z.string().default("localhost"),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  AI_REDIS_PASSWORD: z.string().default(""),
  BOOKING_SERVICE_URL: z.url().default("http://booking-service:3002"),
  AUTH_SERVICE_URL: z.url().default("http://auth-service:3000"),
  AI_SERVICE_PORT: z.coerce.number().int().min(1).max(65535).default(3004),
  GROQ_API_KEY: z.string().trim().default(""),
  GROQ_MODEL: z.string().trim().min(1).default("openai/gpt-oss-20b"),
}).parse(process.env);

// Indexing is a separate CLI. Chat startup does not require the model or vector store.
export function indexingConfig() {
  return z.object({
    PROPERTIES_SERVICE_URL: z.url().default("http://properties-service:3001"),
    QDRANT_URL: z.url().default("http://qdrant:6333"),
    QDRANT_COLLECTION: z.string().min(1).default("stayse_properties"),
    EMBEDDING_MODEL: z.string().min(1).default("Xenova/bge-small-en-v1.5"),
    EMBEDDING_CACHE_DIR: z.string().min(1).default(".cache/models"),
    INDEXING_BATCH_SIZE: z.coerce.number().int().min(1).max(64).default(16),
  }).parse(process.env);
}
