import { createBookingGateway } from "../gateways/booking.gateway.js";
import { createConversationStore } from "../conversation-store.js";
import { createGuestResolver } from "../gateways/guest.gateway.js";
import type { Embedder } from "../../application/interfaces/property-index.js";
import { SearchProperties } from "../../application/use-cases/search-properties.js";
import { createCatalog } from "../gateways/property.gateway.js";
import { createRanker } from "../vector-store/qdrant.vector-store.js";
import { ChatUseCase } from "../../application/use-cases/chat.use-case.js";
import { env, indexingConfig } from "../config/env.js";
import { createGroqGateway } from "../llm/groq.gateway.js";

export const chat = env.GROQ_API_KEY && env.AI_REDIS_PASSWORD
  ? new ChatUseCase(
    createGroqGateway(env.GROQ_API_KEY, env.GROQ_MODEL, fetch, createSearch(), createBookingGateway(env.BOOKING_SERVICE_URL)),
    createConversationStore(env.REDIS_HOST, env.REDIS_PORT, env.AI_REDIS_PASSWORD),
    createGuestResolver(env.AUTH_SERVICE_URL),
  )
  : undefined;

function createSearch() {
  const config = indexingConfig();
  const rank = createRanker(config.QDRANT_URL, config.QDRANT_COLLECTION);
  return new SearchProperties(createCatalog(config.PROPERTIES_SERVICE_URL), async (query, ids) => {
    const model = await embeddingModel();
    const [vector] = await model.embed([query]);
    if (!vector) throw new Error("No query embedding");
    return rank(vector, ids);
  });
}

let embedder: Embedder | undefined;
async function embeddingModel() {
  const config = indexingConfig();
  const { createEmbedder } = await import("../embeddings/transformers-embedding.gateway.js");
  return embedder ??= createEmbedder(config.EMBEDDING_MODEL, config.EMBEDDING_CACHE_DIR);
}
