import { conversation } from "./application/interfaces/conversation.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { SearchProperties, type PropertyFacts } from "./application/use-cases/search-properties.js";
import { createGroqGateway } from "./infrastructure/llm/groq.gateway.js";

const signal = new AbortController().signal;
const listing: PropertyFacts = {
  propertyId: "a".repeat(24), title: "Garden View", propertyType: "APARTMENT",
  city: "Munnar", state: "Kerala", guestCapacity: 4, pricePerNight: 4000,
  currency: "INR", amenities: ["Wi-Fi", "swimming_pool"], text: "By a forest",
};
const second = { ...listing, propertyId: "b".repeat(24), title: "Green Hills" };
const catalog = {
  async search() { return [listing, second]; },
  async details(id: string) { return [listing, second].find(row => row.propertyId === id) ?? null; },
};

test("rank only eligible IDs, recheck prices and discard unpublished or stale matches", async () => {
  const service = new SearchProperties({
    ...catalog,
    async details(id) {
      return id === listing.propertyId ? null : { ...second, pricePerNight: 5000 };
    },
  }, async () => ["stale", second.propertyId, listing.propertyId]);
  assert.deepEqual(await service.search({ preferences: "quiet", maxPrice: 4000 }, signal), []);
});

test("normalize amenities and types, enforce hard filters, preserve semantic order", async () => {
  const service = new SearchProperties(catalog, async () => ["stale", second.propertyId]);
  assert.deepEqual(await service.search({
    propertyType: "apartment", amenities: ["wifi", "pool"], destination: "munnar",
    preferences: "quiet", guests: 4, maxPrice: 4000,
  }, signal), [second, listing]);
  for (const input of [{ guests: 5 }, { maxPrice: 3999 }, { amenities: ["lift"] },
    { destination: "Ooty" }, { propertyType: "villa" }, { currency: "USD" }]) {
    assert.deepEqual(await service.search(input, signal), []);
  }
});

test("vector outage preserves structured search and named lookup", async () => {
  const service = new SearchProperties(catalog, async () => { throw new Error("offline"); });
  assert.deepEqual(await service.search({ preferences: "forest" }, signal), [listing, second]);
  assert.deepEqual(await service.details("garden view", signal), [listing]);
  assert.deepEqual(await service.details("unknown", signal), []);
});

test("Groq detail tool receives current facts and streams cards without internal context", async () => {
  let requests = 0;
  const gateway = createGroqGateway("dummy", "openai/gpt-oss-20b", async (_, init) => {
    requests++;
    if (requests === 1) {
      return Response.json({ choices: [{ index: 0, finish_reason: "tool_calls", message: {
        role: "assistant", content: null, tool_calls: [{
          id: "lookup", type: "function", function: {
            name: "getPropertyDetails", arguments: JSON.stringify({ titleOrId: "Garden View" }),
          },
        }],
      } }] });
    }
    assert.match(String(init?.body), /By a forest/);
    assert.doesNotMatch(String(init?.body), /Green Hills/);
    const chunk = { choices: [{ index: 0, delta: { content: "Lift access is unknown." }, finish_reason: null }] };
    return new Response("data: " + JSON.stringify(chunk) + "\n\ndata: [DONE]\n\n", {
      headers: { "Content-Type": "text/event-stream" },
    });
  }, new SearchProperties(catalog, async () => []));
  const parts = [];
  for await (const part of gateway.stream("Help guests", "Is there a lift at Garden View?", signal)) {
    parts.push(part);
  }
  const { text, ...card } = listing;
  assert.deepEqual(parts, [{ cards: [card] }, "Lift access is unknown."]);
  assert.equal(requests, 2);
});

test("follow-ups retain constraints, refresh ordered selections and clear stale results", async () => {
  const calls: [string, object][] = [
    ["searchProperties", { destination: "Munnar", preferences: "quiet", dates: "next weekend" }],
    ["searchProperties", { maxPrice: 5000 }],
    ["searchProperties", { amenities: ["pool"] }],
    ["previousProperty", { position: 2 }],
    ["previousProperty", {}],
    ["searchProperties", { maxPrice: 10 }],
    ["previousProperty", { position: 2 }],
    ["searchProperties", { reset: true, guests: 2 }],
  ];
  let requests = 0;
  const gateway = createGroqGateway("dummy", "openai/gpt-oss-20b", async (_, init) => {
    requests++;
    const body = JSON.parse(String(init?.body));
    if (body.stream) {
      if (String(init?.body).includes("second one")) assert.match(String(init?.body), /already been resolved/);
      const chunk = { choices: [{ index: 0, delta: { content: "Reply" }, finish_reason: null }] };
      return new Response("data: " + JSON.stringify(chunk) + "\n\ndata: [DONE]\n\n", {
        headers: { "Content-Type": "text/event-stream" },
      });
    }
    const [name, args] = calls.shift()!;
    return Response.json({ choices: [{ index: 0, finish_reason: "tool_calls", message: {
      role: "assistant", content: null, tool_calls: [{
        id: "call", type: "function", function: { name, arguments: JSON.stringify(args) },
      }],
    } }] });
  }, new SearchProperties(catalog, async () => [second.propertyId]));
  const state = conversation.parse({});
  async function turn(message: string) {
    const parts = [];
    for await (const part of gateway.stream("Help", message, signal, state)) parts.push(part);
    return parts[0];
  }
  await turn("quiet stays in Munnar next weekend");
  await turn("under 5000");
  const cards = await turn("with a pool");
  assert.ok(cards && typeof cards !== "string" && "cards" in cards);
  assert.deepEqual(state.ids, cards.cards.map(card => card.propertyId));
  assert.deepEqual(state.ids, [second.propertyId, listing.propertyId]);
  assert.deepEqual(state.filters, { destination: "Munnar", preferences: "quiet", maxPrice: 5000, amenities: ["pool"] });
  assert.equal(state.dates, "next weekend");
  await turn("Does the second one have Wi-Fi?");
  assert.equal(state.selected, listing.propertyId);
  await turn("what about parking there?");
  assert.equal(state.selected, listing.propertyId);
  await turn("under 10");
  assert.deepEqual(state.ids, []);
  assert.equal(state.selected, undefined);
  assert.match(String(await turn("the second one?")), /Which stay/);
  await turn("start over for two");
  assert.deepEqual(state.filters, { guests: 2 });
  assert.equal(state.dates, undefined);
  assert.equal(requests, 14);
});
