import { pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";
import type { Embedder } from "../../application/interfaces/property-index.js";

export function createEmbedder(model: string, cacheDir: string): Embedder {
  let extractor: Promise<FeatureExtractionPipeline> | undefined;
  return {
    fingerprint: `${model}:q8:cls:normalized:v1`,
    async embed(texts) {
      extractor ??= pipeline<"feature-extraction">("feature-extraction", model, { dtype: "q8", cache_dir: cacheDir });
      const extract = await extractor;
      const output = await extract(texts, { pooling: "cls", normalize: true });
      return output.tolist();
    },
  };
}
