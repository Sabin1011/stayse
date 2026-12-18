import { QdrantClient } from "@qdrant/js-client-rest";
import { dimensions, type VectorStore } from "../../application/interfaces/property-index.js";

export function createVectorStore(url: string, collection: string): VectorStore {
  const client = new QdrantClient({ url });
  return {
    async snapshot() {
      if (!(await client.collectionExists(collection)).exists) {
        await client.createCollection(collection, {
          vectors: { size: dimensions, distance: "Cosine" },
        });
      }
      const { config } = await client.getCollection(collection);
      const vectors = config.params.vectors;
      if (vectors?.size !== dimensions || vectors.distance !== "Cosine") {
        throw new Error("Expected an unnamed 384-dimensional cosine collection");
      }

      const hashes = new Map<string, string>();
      let offset: string | number | undefined;
      do {
        const page = await client.scroll(collection, {
          limit: 256,
          ...(offset === undefined ? {} : { offset }),
          with_vector: false,
          with_payload: ["contentHash", "propertyId"],
        });
        for (const point of page.points) {
          if (typeof point.id !== "string" || typeof point.payload?.propertyId !== "string"
              || typeof point.payload.contentHash !== "string") {
            throw new Error("Unexpected point in property collection. Refusing to overwrite.");
          }
          hashes.set(point.id, point.payload.contentHash);
        }
        if (typeof page.next_page_offset === "object" && page.next_page_offset !== null) {
          throw new Error("Invalid Qdrant scroll cursor");
        }
        offset = page.next_page_offset ?? undefined;
      } while (offset !== undefined);
      return hashes;
    },
    async upsert(points) {
      await client.upsert(collection, {
        wait: true,
        points: points.map(({ id, vector, payload }) => ({ id, vector, payload: { ...payload } })),
      });
    },
    async remove(points) {
      await client.delete(collection, { wait: true, points });
    },
  };
}

export function createRanker(url: string, collection: string) {
  const client = new QdrantClient({ url, timeout: 4000 });
  return async (vector: number[], ids: string[]) => {
    const hits = await client.search(collection, {
      vector,
      filter: { must: [{ key: "propertyId", match: { any: ids } }] },
      limit: 10,
      with_payload: ["propertyId"],
    });
    return hits.flatMap(({ payload }) =>
      typeof payload?.propertyId === "string" ? [payload.propertyId] : []);
  };
}
