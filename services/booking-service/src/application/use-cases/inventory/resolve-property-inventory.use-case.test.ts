import assert from "node:assert/strict";
import test from "node:test";

import { PropertyInventory } from "../../../domain/entities/property-inventory.entity.js";
import { InventoryMode } from "../../../domain/enums/inventory-mode.enum.js";
import { BookingError } from "../../../domain/errors/booking.error.js";
import type { PropertyInventoryRepository } from "../../interfaces/property-inventory.repository.js";
import { buildInventoryFromListing } from "./build-inventory-from-listing.js";
import { ResolvePropertyInventoryUseCase } from "./resolve-property-inventory.use-case.js";

const listing = {
  propertyId: "507f1f77bcf86cd799439011",
  hostId: "host-1",
  isPublished: true,
  maxGuests: 3,
  pricePerNight: 899.99,
  cleaningFee: 12.34,
  currency: "INR",
};
const inventoryId = "617e3e16-9ab7-487f-8ec6-975cf014d4da";

function setup(initial?: PropertyInventory) {
  let saved = initial ?? null;
  let successfulInserts = 0;
  const repository: PropertyInventoryRepository = {
    async create(inventory) {
      if (saved) throw new BookingError("Inventory exists", "INVENTORY_ALREADY_EXISTS");

      successfulInserts++;
      saved = new PropertyInventory({ ...inventory.props, id: inventoryId });
      return saved;
    },
    async findById() { return saved; },
    async findByPropertyId() { return saved; },
    async update() { throw new Error("Inventory resolution must not update stored inventory"); },
  };

  return {
    resolver: new ResolvePropertyInventoryUseCase(repository),
    countInserts: () => successfulInserts,
  };
}

test("provisions one inventory row when concurrent guests check the same published listing", async () => {
  const { resolver, countInserts } = setup();

  const [first, second] = await Promise.all([resolver.execute(listing), resolver.execute(listing)]);

  assert.equal(countInserts(), 1);
  assert.equal(first.props.id, inventoryId);
  assert.equal(second.props.id, inventoryId);
  assert.equal(first.props.inventoryMode, InventoryMode.ENTIRE_PROPERTY);
  assert.equal(first.props.entirePropertyPriceMinor, 89999);
  assert.equal(first.props.cleaningFeeMinor, 1234);

  const afterPriceChange = await resolver.execute({ ...listing, pricePerNight: 999 });
  assert.equal(afterPriceChange.props.id, inventoryId);
  assert.equal(afterPriceChange.props.entirePropertyPriceMinor, 99900);
  assert.equal(countInserts(), 1);
});

test("preserves configured room inventory and refuses to reactivate disabled inventory", async () => {
  const inventory = new PropertyInventory({
    ...buildInventoryFromListing(listing, InventoryMode.ROOM_TYPES).props,
    id: inventoryId,
  });
  const { resolver, countInserts } = setup(inventory);
  assert.equal(await resolver.execute({ ...listing, cleaningFee: 30 }), inventory);

  inventory.deactivate();
  await assert.rejects(resolver.execute(listing), { code: "INVENTORY_NOT_FOUND" });
  assert.equal(countInserts(), 0);
});

test("leaves unpublished listings without inventory", async () => {
  const { resolver, countInserts } = setup();

  await assert.rejects(resolver.execute({ ...listing, isPublished: false }), {
    code: "PROPERTY_NOT_BOOKABLE",
  });
  assert.equal(countInserts(), 0);
});
