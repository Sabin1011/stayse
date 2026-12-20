import assert from "node:assert/strict";
import test from "node:test";
import { PropertyInventory } from "../../../domain/entities/property-inventory.entity.js";
import { RoomType } from "../../../domain/entities/room-type.entity.js";
import { InventoryMode } from "../../../domain/enums/inventory-mode.enum.js";
import { BookingStatus } from "../../../domain/enums/booking-status.enum.js";
import { CreateBookingUseCase } from "./create-booking.use-case.js";

const propertyId = "a".repeat(24);
const roomTypeId = "ac407f44-eb54-4f44-88a7-8b33735d1193";
const selection = {
  propertyId, guestId: "guest", checkIn: "2031-01-10", checkOut: "2031-01-12",
  guestCount: 4, quantity: 2, roomTypeId,
};
const expectedPricing = {
  currency: "INR", nightlyPriceMinor: 10000, subtotalMinor: 40000,
  cleaningFeeMinor: 5000, totalAmountMinor: 45000,
};

function setup() {
  let writes = 0;
  const service = new CreateBookingUseCase(
    { getBookableProperty: async () => ({
      propertyId, hostId: "host", isPublished: true, maxGuests: 6,
      pricePerNight: 100, cleaningFee: 50, currency: "INR",
    }) },
    { execute: async () => new PropertyInventory({
      id: "inventory", propertyId, inventoryMode: InventoryMode.ROOM_TYPES, currency: "INR",
      cleaningFeeMinor: 5000, entirePropertyPriceMinor: null, isActive: true,
      createdAt: new Date(), updatedAt: new Date(),
    }) },
    { findById: async id => new RoomType({
      id, name: "Suite", description: null, inventoryId: "inventory", isActive: true,
      maxGuests: 2, quantity: 3, pricePerNightMinor: 10000, currency: "INR",
      createdAt: new Date(), updatedAt: new Date(),
    }) },
    { async createIfAvailable(booking) { writes++; return booking; } },
  );
  return { service, writes: () => writes };
}

test("changed currency, price or fees prevent a hold even when the overall total is the same", async () => {
  const { service, writes } = setup();
  for (const changed of [
    { currency: "USD" }, { totalAmountMinor: 44000 }, { nightlyPriceMinor: 9000 },
    { subtotalMinor: 41000, cleaningFeeMinor: 4000 },
  ]) {
    await assert.rejects(service.execute({
      ...selection, expectedPricing: { ...expectedPricing, ...changed },
    }), { code: "PRICE_CHANGED" });
  }
  assert.equal(writes(), 0);
});

test("matching two-room quote creates one pending hold at the server price", async () => {
  const { service, writes } = setup();
  const result = await service.execute({ ...selection, expectedPricing });
  assert.equal(writes(), 1);
  assert.equal(result.props.status, BookingStatus.PENDING_PAYMENT);
  assert.equal(result.props.quantity, 2);
  assert.equal(result.props.roomTypeId, roomTypeId);
  assert.equal(result.props.totalAmountMinor, 45000);
});
