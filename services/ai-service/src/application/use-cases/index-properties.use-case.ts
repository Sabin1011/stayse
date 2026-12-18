import { createHash } from "node:crypto";
import { v5 } from "uuid";
import { dimensions, type Embedder, type PropertyGateway, type VectorStore } from "../interfaces/property-index.js";

export class IndexProperties {
  constructor(
    private readonly properties: PropertyGateway,
    private readonly model: Embedder,
    private readonly store: VectorStore,
    private readonly batchSize: number,
  ) {}

  async execute() {
    const listings = await this.properties.fetchPublished();
    const existing = await this.store.snapshot();
    const stats = { published: listings.length, added: 0, updated: 0, unchanged: 0, removed: 0 };

    for (let i = 0; i < listings.length; i += this.batchSize) {
      const changes = [];
      for (const listing of listings.slice(i, i + this.batchSize)) {
        const id = v5("stayse:property:" + listing.propertyId, v5.URL);
        const contentHash = createHash("sha256")
          .update(JSON.stringify([this.model.fingerprint, listing])).digest("hex");
        const previous = existing.get(id);
        existing.delete(id);
        if (previous === contentHash) {
          stats.unchanged++;
          continue;
        }
        if (previous === undefined) stats.added++;
        else stats.updated++;
        changes.push({ id, payload: { ...listing, contentHash } });
      }
      if (!changes.length) continue;
      const vectors = await this.model.embed(changes.map(({ payload }) => payload.text));
      if (vectors.length !== changes.length) throw new Error("Incomplete embedding batch");
      await this.store.upsert(changes.map((change, index) => {
        const vector = vectors[index];
        if (vector?.length !== dimensions || !vector.every(Number.isFinite) || !vector.some(Boolean)) {
          throw new Error("Invalid embedding for " + change.payload.propertyId);
        }
        return { ...change, vector };
      }));
    }

    // Only prune after a complete fetch and all writes have succeeded.
    const stale = [...existing.keys()];
    for (let i = 0; i < stale.length; i += 256) {
      await this.store.remove(stale.slice(i, i + 256));
    }
    stats.removed = stale.length;
    return stats;
  }
}
