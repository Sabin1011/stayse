import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { parseEmailEvent, recipientId } from "@stayse/contracts/transactional-email";
import { composeEmail } from "./transactional-email.js";

const base = { version: 1, id: randomUUID(), occurredAt: new Date().toISOString(), correlationId: randomUUID() };

test("booking email addresses the guest with dates, reference and INR amount", () => {
  const event = parseEmailEvent({ ...base, type: "booking.confirmed", payload: {
    bookingId: randomUUID(), guestId: "guest", hostId: "host", propertyId: "listing",
    bookingReference: "ST123", propertyName: "Lake House", checkIn: "2027-01-02",
    checkOut: "2027-01-03", totalAmountMinor: 123456, currency: "INR",
  } });
  assert.ok(event);
  assert.equal(recipientId(event), "guest");
  const { body } = composeEmail(event);
  for (const text of ["Lake House", "2027-01-02", "2027-01-03", "ST123", "₹1,234.56"]) {
    assert.ok(body.includes(text));
  }
});

test("approval emails address the owner or applicant and exclude rejections", () => {
  const listing = { ...base, type: "property.approved", payload: { hostId: "owner", propertyId: "listing123" } };
  const host = { ...base, type: "host.application.approved", payload: { userId: "applicant", applicationId: "app" } };
  const propertyEvent = parseEmailEvent(listing);
  const hostEvent = parseEmailEvent(host);
  assert.ok(propertyEvent && hostEvent);
  assert.equal(recipientId(propertyEvent), "owner");
  assert.match(composeEmail(propertyEvent).body, /listing123/);
  assert.equal(recipientId(hostEvent), "applicant");
  assert.match(composeEmail(hostEvent).body, /approved your host application/);
  assert.equal(parseEmailEvent({ ...listing, type: "property.rejected" }), undefined);
  assert.equal(parseEmailEvent({ ...host, type: "host.application.rejected" }), undefined);
});
