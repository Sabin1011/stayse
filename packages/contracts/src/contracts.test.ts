import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { eventSchema, routingKeys } from "./index.js";
import { UserServiceService } from "./generated/auth.js";
import { BookingServiceService } from "./generated/booking.js";
import { PropertyServiceService } from "./generated/properties.js";

const event = {
  id: randomUUID(),
  correlationId: randomUUID(),
  occurredAt: "2026-12-20T08:00:00Z",
  version: 1,
  type: "booking.confirmed",
  payload: {
    bookingId: randomUUID(), bookingReference: "ABC1", guestId: "guest",
    hostId: "host", propertyId: "property", propertyName: "Lake House",
    checkIn: "2027-01-01", checkOut: "2027-01-03",
    totalAmountMinor: 450000, currency: "INR",
  },
};

test("preserves tracing and validates event version and type", () => {
  assert.deepEqual(eventSchema.parse(event), event);
  assert.equal(new Set(routingKeys).size, 15);
  for (const change of [
    { type: "unknown" }, { version: 2 }, { correlationId: "" },
    { occurredAt: "yesterday" }, { type: "message.created" },
  ]) assert.equal(eventSchema.safeParse({ ...event, ...change }).success, false);
});

test("booking dates and minor units must be valid", () => {
  for (const change of [
    { totalAmountMinor: 1.5 }, { totalAmountMinor: -1 }, { currency: "inr" },
    { checkOut: event.payload.checkIn }, { checkIn: "2027-02-29" },
  ]) {
    const payload = { ...event.payload, ...change };
    assert.equal(eventSchema.safeParse({ ...event, payload }).success, false);
  }
});

test("all three generated services round trip request data", () => {
  const user = UserServiceService.getUsersByIds;
  const users = { userIds: ["a", "b"] };
  assert.deepEqual(user.requestDeserialize(user.requestSerialize(users)), users);
  const property = PropertyServiceService.getPropertyForBooking;
  const lookup = { propertyId: "property" };
  assert.deepEqual(property.requestDeserialize(property.requestSerialize(lookup)), lookup);
  const booking = BookingServiceService.validateBookingParticipant;
  const pair = { bookingId: randomUUID(), userId: "user" };
  assert.deepEqual(booking.requestDeserialize(booking.requestSerialize(pair)), pair);
});
