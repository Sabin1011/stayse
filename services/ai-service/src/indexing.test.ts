import assert from "node:assert/strict";
import { test } from "node:test";
import type { Embedder, IndexedPoint, VectorStore } from "./application/interfaces/property-index.js";
import { IndexProperties } from "./application/use-cases/index-properties.use-case.js";
import { parseSnapshot } from "./infrastructure/gateways/property.gateway.js";

const property = {
  id: "a".repeat(24),
  status: "PUBLISHED",
  location: { city: "Munnar", state: "Kerala", addressLine: "private" },
  basicDetails: {
    title: "Hill Villa", description: "Tea gardens", propertyType: "villa",
    guestCapacity: 4, beds: 2, bedrooms: 2, bathrooms: 1,
  },
  features: { surroundings: ["pine_forest"] },
  connectivity: { workspaceAvailable: true },
  hostId: "private",
  review: { reviewNote: "private" },
  pricing: { pricePerNight: 9999 },
};

const listings = parseSnapshot({ total: 1, properties: [{ props: property }] });

test("indexes public search fields and omits private or volatile fields", () => {
  assert.match(listings[0]!.text, /pine forest.*workspace.*Tea gardens/);
  assert.doesNotMatch(JSON.stringify(listings), /private|9999/);
});

test("rejects incomplete, duplicate, draft or malformed responses before syncing", () => {
  for (const properties of [[property], [property, property], [property, { ...property, status: "DRAFT" }], [property, {}]]) {
    assert.throws(() => parseSnapshot({ total: 2, properties: properties.map((props) => ({ props })) }));
  }
});

function setup() {
  const rows = [...listings];
  const points = new Map<string, IndexedPoint>();
  let calls = 0;
  const model: Embedder = {
    fingerprint: "v1",
    async embed(texts) {
      calls++;
      return texts.map(() => Array(384).fill(0.1));
    },
  };
  const store: VectorStore = {
    async snapshot() {
      return new Map([...points].map(([id, point]) => [id, point.payload.contentHash]));
    },
    async upsert(batch) {
      for (const point of batch) points.set(point.id, point);
    },
    async remove(ids) {
      for (const id of ids) points.delete(id);
    },
  };
  const job = new IndexProperties({ fetchPublished: async () => rows }, model, store, 1);
  return { rows, points, model, store, job, calls: () => calls };
}

test("stable IDs, skip unchanged records, refresh changed content or model, prune stale records", async () => {
  const { job, rows, points, calls, model } = setup();
  assert.equal((await job.execute()).added, 1);
  const ids = [...points.keys()];
  assert.equal((await job.execute()).unchanged, 1);
  assert.equal(calls(), 1);
  rows[0] = { ...rows[0]!, text: "Updated listing" };
  assert.equal((await job.execute()).updated, 1);
  model.fingerprint = "v2";
  assert.equal((await job.execute()).updated, 1);
  assert.deepEqual([...points.keys()], ids);
  rows.length = 0;
  assert.equal((await job.execute()).removed, 1);
  assert.equal(points.size, 0);
});

test("bad vectors and failed writes never trigger stale cleanup", async () => {
  for (const vector of [[1], Array(384).fill(NaN), Array(384).fill(0), null]) {
    const { job, rows, points, model, store } = setup();
    await job.execute();
    rows[0] = { ...rows[0]!, propertyId: "b".repeat(24) };
    if (vector) model.embed = async () => [vector];
    else store.upsert = async () => { throw new Error("Write failed"); };
    await assert.rejects(job.execute());
    assert.equal(points.size, 1);
    assert.equal([...points.values()][0]!.payload.propertyId, property.id);
  }
});

test("a retry after a partial sync reuses completed batches and only then removes stale points", async () => {
  const { job, rows, points, model } = setup();
  await job.execute();
  const [originalId] = points.keys();
  rows.splice(0, 1, ...["b", "c"].map((key) => ({
    ...listings[0]!, propertyId: key.repeat(24),
  })));

  const embed = model.embed;
  let batches = 0;
  model.embed = async (texts) => {
    if (++batches === 2) throw new Error("Embedding interrupted");
    return embed(texts);
  };
  await assert.rejects(job.execute(), /Embedding interrupted/);
  assert.equal(points.size, 2);
  assert.ok(points.has(originalId!));

  assert.deepEqual(await job.execute(), {
    published: 2, added: 1, updated: 0, unchanged: 1, removed: 1,
  });
  assert.equal(batches, 3);
  assert.equal(points.size, 2);
  assert.ok(!points.has(originalId!));
});
