import assert from "node:assert/strict";
import test from "node:test";
import { checkoutPath, parseCheckout, priceChanged } from "./checkout.ts";

const stay = {
  propertyId: "a".repeat(24), checkIn: "2099-01-10", checkOut: "2099-01-12",
  guestCount: 3, quantity: 2, roomTypeId: "ac407f44-eb54-4f44-88a7-8b33735d1193",
};
const pricing = {
  currency: "INR", nightlyPriceMinor: 20000, subtotalMinor: 80000,
  cleaningFeeMinor: 5000, totalAmountMinor: 85000,
};
const quote = { ...stay, pricing, isAvailable: true };

test("room selection survives navigation without including prices in the URL", () => {
  const path = checkoutPath(quote);
  assert.ok(path);
  const url = new URL(path, "https://example.org");
  assert.equal(url.pathname, "/checkout");
  assert.deepEqual([...url.searchParams.keys()].sort(), Object.keys(stay).sort());
  assert.deepEqual(parseCheckout(url.searchParams), stay);
});

test("rejects unavailable or ambiguous quotes, past dates and invalid room IDs", () => {
  assert.equal(checkoutPath({ ...quote, isAvailable: false }), null);
  assert.equal(checkoutPath({ ...quote, roomTypeId: null }), null);
  assert.equal(checkoutPath({ ...quote, roomTypeId: "invalid" }), null);
  const params = new URLSearchParams({
    propertyId: stay.propertyId, checkIn: stay.checkIn, checkOut: stay.checkOut, guestCount: "3",
  });
  assert.equal(parseCheckout(params)?.quantity, 1);
  params.set("checkIn", "2020-01-01");
  assert.equal(parseCheckout(params), null);
  params.set("checkIn", "2099-02-30");
  assert.equal(parseCheckout(params), null);
});

test("detects changes to fees and currency even if the total matches", () => {
  assert.equal(priceChanged(pricing, pricing), false);
  assert.ok(priceChanged(pricing, { ...pricing, currency: "USD" }));
  assert.ok(priceChanged(pricing, { ...pricing, subtotalMinor: 79000, cleaningFeeMinor: 6000 }));
});
