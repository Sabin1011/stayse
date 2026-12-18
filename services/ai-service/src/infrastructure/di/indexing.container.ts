import { IndexProperties } from "../../application/use-cases/index-properties.use-case.js";
import { indexingConfig } from "../config/env.js";
import { createEmbedder } from "../embeddings/transformers-embedding.gateway.js";
import { createPropertyGateway } from "../gateways/property.gateway.js";
import { createVectorStore } from "../vector-store/qdrant.vector-store.js";

export function createIndexer() {
  const config = indexingConfig();
  return new IndexProperties(
    createPropertyGateway(config.PROPERTIES_SERVICE_URL),
    createEmbedder(config.EMBEDDING_MODEL, config.EMBEDDING_CACHE_DIR),
    createVectorStore(config.QDRANT_URL, config.QDRANT_COLLECTION),
    config.INDEXING_BATCH_SIZE,
  );
}
