/// <reference types="node" />
import assert from "node:assert/strict";
import test from "node:test";
import type { HostBookingRecord } from "../../../services/api/hostBookingApi";
import { filterCustomers, summarize } from "./metrics.ts";

const today = "2026-12-16";
function booking(overrides: Partial<HostBookingRecord> = {}): HostBookingRecord {
  return {
    id: "1", guestId: "guest-A", bookingReference: "ST-001", guestCount: 2,
    status: "CONFIRMED", checkIn: today, checkOut: "2026-12-18", createdAt: "2026-12-10",
    subtotalMinor: 10000, cleaningFeeMinor: 0, totalAmountMinor: 10000, currency: "INR",
    property: { id: "home", title: "Home", city: "", state: "", coverImageUrl: null },
    payment: null, ...overrides,
  };
}

test("today includes arrivals overnight and excludes departures and cancelled stays", () => {
  const arrival = booking();
  const departure = booking({ id: "2", checkIn: "2026-12-15", checkOut: today });
  const ongoing = booking({ id: "3", checkIn: "2026-12-15" });
  const { stays, movements } = summarize([arrival, departure, ongoing, booking({ status: "CANCELLED" })], today);
  assert.deepEqual(stays.arrivals, [arrival]);
  assert.deepEqual(stays.departures, [departure]);
  assert.deepEqual(stays.tonight, [arrival, ongoing]);
  assert.deepEqual(movements.map(({ date }) => date), ["2026-12-18", "2026-12-18"]);
});

test("older references find the full repeat customer record", () => {
  const history = [
    booking(),
    booking({ id: "2", bookingReference: "ST-002", createdAt: "2026-12-11" }),
    booking({ id: "3", bookingReference: "ST-003", guestId: "guest-B" }),
    booking({ id: "4", bookingReference: "ST-004", status: "EXPIRED" }),
  ];
  const { customers } = summarize(history, today);
  const results = filterCustomers(customers, history, " st-001 ", true);
  assert.equal(results.length, 1);
  assert.equal(results[0].count, 2);
  assert.equal(results[0].latest.id, "2");
  assert.equal(filterCustomers(customers, history, "guest-b", true).length, 0);
  assert.equal(filterCustomers(customers, history, "ST-004", false).length, 0);
});
