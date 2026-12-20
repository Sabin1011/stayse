import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { conversation } from "./application/interfaces/conversation.js";
import type { BookingGateway } from "./application/interfaces/booking.js";
import { checkStay } from "./application/use-cases/check-stay.js";
import { SearchProperties } from "./application/use-cases/search-properties.js";
import { createBookingGateway } from "./infrastructure/gateways/booking.gateway.js";
import { createGroqGateway } from "./infrastructure/llm/groq.gateway.js";

const propertyId = "b".repeat(24);
const signal = new AbortController().signal;
const search = new SearchProperties({
  async search() { return []; },
  async details(id) {
    return id === propertyId ? {
      propertyId, title: "Garden View", propertyType: "Villa", guestCapacity: 5,
      pricePerNight: 100, currency: "INR", city: "Munnar", state: "Kerala", amenities: [], text: "",
    } : null;
  },
}, async () => []);
const dates = { checkIn: "2031-01-10", checkOut: "2031-01-12" };
const today = "2031-01-09";
const room = { id: "ac407f44-eb54-4f44-88a7-8b33735d1193", name: "Suite", maxGuests: 2, quantity: 2 };
const pricing = {
  currency: "INR", nightlyPriceMinor: 11000, subtotalMinor: 22000, cleaningFeeMinor: 1250, totalAmountMinor: 23250,
};
const booking: BookingGateway = {
  async options() { return { propertyId, inventory: { inventoryMode: "ENTIRE_PROPERTY" }, roomTypes: [] }; },
  async check(input) {
    return { ...input, roomTypeId: input.roomTypeId ?? null, nights: 2, availableQuantity: 1, isAvailable: true, pricing };
  },
};

test("invalid or missing dates, guest counts and quantities never reach inventory", async () => {
  let reads = 0;
  const gateway = { ...booking, options: async () => { reads++; return booking.options(propertyId, signal); } };
  for (const change of [
    { checkIn: "2031-02-30" }, { checkIn: "2030-12-31" }, { checkOut: dates.checkIn },
    { guestCount: 0 }, { guestCount: 6 }, { quantity: 0 }, { checkIn: "" },
  ]) {
    const state = conversation.parse({ ids: [propertyId] });
    const result = await checkStay({ ...dates, guestCount: 2, ...change }, state, search, gateway, signal, today);
    assert.equal(result.quote, undefined);
  }
  const state = conversation.parse({ ids: [propertyId] });
  assert.match((await checkStay({}, state, search, gateway, signal, today)).reply, /guest count/);
  assert.equal(reads, 0);
});

test("room choices persist, capacity is enforced and sold-out results suppress pricing", async () => {
  const state = conversation.parse({ ids: [propertyId] });
  let checks = 0;
  const gateway: BookingGateway = {
    async options() { return { propertyId, inventory: { inventoryMode: "ROOM_TYPES" }, roomTypes: [room] }; },
    async check(input) {
      checks++;
      assert.equal(input.roomTypeId, room.id);
      assert.equal(input.quantity, 2);
      return { ...await booking.check(input, signal), availableQuantity: 2, isAvailable: true,
        pricing: { ...pricing, subtotalMinor: 44000, totalAmountMinor: 45250 } };
    },
  };
  const turn = (input: Parameters<typeof checkStay>[0]) => checkStay(input, state, search, gateway, signal, today);
  assert.match((await turn({ ...dates, guestCount: 3 })).reply, /Suite/);
  assert.match((await turn({ roomName: "suite", quantity: 1 })).reply, /up to 2/);
  assert.equal(checks, 0);
  assert.equal((await turn({ quantity: 2 })).quote?.pricing.totalAmountMinor, 45250);
  gateway.check = async input => ({ ...await booking.check(input, signal), isAvailable: false, availableQuantity: 0 });
  const sold = await turn({ guestCount: 4 });
  assert.match(sold.reply, /unavailable/);
  assert.doesNotMatch(sold.reply, /INR/);
  assert.equal(sold.quote, undefined);
});

test("agent resolves ordinal, streams verified totals and refreshes guest changes via GET only", async t => {
  const reads: string[] = [];
  const server = createServer((req, res) => {
    const url = new URL(req.url!, "http://localhost");
    reads.push(req.method + " " + url.pathname);
    const guestCount = Number(url.searchParams.get("guestCount"));
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(url.pathname.includes("inventory")
      ? { bookingOptions: { propertyId, inventory: { inventoryMode: "ENTIRE_PROPERTY" }, roomTypes: [] } }
      : { availability: { ...dates, propertyId, guestCount, quantity: 1, roomTypeId: null,
        nights: 2, availableQuantity: 1, isAvailable: true, pricing } }));
  }).listen(0, "127.0.0.1");
  t.after(() => { server.close(); });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const gateway = createBookingGateway("http://127.0.0.1:" + address.port);
  const calls = [{ position: 2, ...dates, guestCount: 2 }, { guestCount: 4 }];
  const agent = createGroqGateway("dummy", "openai/gpt-oss-20b", async (_, init) => {
    assert.match(String(init?.body), /checkAvailability/);
    return Response.json({ choices: [{ index: 0, finish_reason: "tool_calls", message: {
      role: "assistant", content: null, tool_calls: [{
        id: "call", type: "function", function: { name: "checkAvailability", arguments: JSON.stringify(calls.shift()) },
      }],
    } }] });
  }, search, gateway);
  const state = conversation.parse({ ids: ["a".repeat(24), propertyId] });
  for (const guests of [2, 4]) {
    const message = guests === 2 ? "Is the second one available Jan 10-12 2031 for two?" : "For four instead";
    const parts = [];
    for await (const part of agent.stream("Help", message, signal, state)) parts.push(part);
    const first = parts[0];
    assert.ok(first && typeof first !== "string" && "quote" in first);
    assert.equal(first.quote.guestCount, guests);
    assert.equal(first.quote.pricing.totalAmountMinor, 23250);
    assert.match(String(parts[1]), /232.50/);
  }
  const expected = ["GET /bookings/inventory/" + propertyId, "GET /bookings/availability"];
  assert.deepEqual(reads, [...expected, ...expected]);
});

test("dates and guest count survive a request to select a listing", async () => {
  const state = conversation.parse({ ids: ["a".repeat(24), propertyId] });
  const input = { checkIn: "tomorrow", checkOut: dates.checkOut, guestCount: 2 };
  const prompt = await checkStay(input, state, search, booking, signal, today);
  assert.match(prompt.reply, /Which stay/);
  const result = await checkStay({ position: 2 }, conversation.parse(state), search, booking, signal, today);
  assert.equal(result.quote?.checkIn, dates.checkIn);
  assert.equal(result.quote?.guestCount, 2);
});
