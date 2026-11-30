
import dotenv from "dotenv";
dotenv.config({ path: ".env.test" });

import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { MongoPropertyRepository } from "./mongo-property.repository.js";
import { Property } from "../../domain/entities/property.entity.js";
import type { PropertyProps } from "../../domain/entities/property.entity.js";
import { PropertyStatus } from "../../domain/enums/property-status.enum.js";
import { RentalModel } from "../../domain/enums/property-type.enum.js";

const TEST_DATABASE_NAME = "stayse_properties_test";
const testUri = process.env.MONGODB_TEST_URI;

const runId = `property-test-${new mongoose.Types.ObjectId().toString()}`;
const createdHostIds: string[] = [];

const repository = new MongoPropertyRepository();

function createProperty(
  hostId: string,
  overrides: Partial<PropertyProps> = {},
): Property {
  return new Property({
    id: null,
    hostId,

    basicDetails: {
      title: "Mountain View Homestay",
      description: "A peaceful property surrounded by mountains.",
      propertyType: "HOMESTAY",
      rentalModel: RentalModel.ENTIRE_PLACE,
      guestCapacity: 4,
      bedrooms: 2,
      beds: 2,
      bathrooms: 1,
      highlights: ["Mountain View"],
    },

    location: {
      addressLine: "123 Mountain Road",
      city: "Ooty",
      state: "Tamil Nadu",
      postalCode: "643001",
      countryCode: "IN",
      coordinates: {
        latitude: 11.41,
        longitude: 76.695,
      },
      geo: {
        type: "Point",
        coordinates: [76.695, 11.41],
      },
    },

    amenities: ["WIFI", "PARKING"],

    features: {
      propertyStyles: [],
      suitableFor: [],
      surroundings: [],
    },

    connectivity: {
      wifiAvailable: true,
      workspaceAvailable: true,
    },

    accessibility: {
      wheelchairAccessible: true,
      liftAvailable: false,
      stepFreeAccess: true,
    },

    pricing: {
      pricePerNight: 2500,
      cleaningFee: 200,
      currency: "INR",
      baseGuestCount: 2,
      extraGuestFee: 500,
    },

    images: [],
    review: null,
    status: PropertyStatus.DRAFT,
    createdAt: new Date(),
    updatedAt: new Date(),

    ...overrides,
  });
}

function newHostId(label: string): string {
  const hostId = `${runId}-${label}`;
  createdHostIds.push(hostId);
  return hostId;
}

before(async () => {
  if (!testUri) {
    throw new Error(
      "MONGODB_TEST_URI is required. Check services/properties-service/.env.test.",
    );
  }

  const databaseName = decodeURIComponent(
    new URL(testUri).pathname.replace(/^\/+/, ""),
  );

  if (databaseName !== TEST_DATABASE_NAME) {
    throw new Error(
      `Integration tests must use ${TEST_DATABASE_NAME}, not ${databaseName}.`,
    );
  }

  await mongoose.connect(testUri, {
    serverSelectionTimeoutMS: 5000,
  });
});

after(async () => {
  try {
    if (
      mongoose.connection.readyState === 1 &&
      createdHostIds.length > 0
    ) {
      await mongoose.connection
        .collection("properties")
        .deleteMany({
          hostId: { $in: createdHostIds },
        });
    }
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
});

test("Mongo Property Repository Integration", async (t) => {
  await t.test("creates a property and persists expanded fields", async () => {
    const hostId = newHostId("create");
    const created = await repository.create(createProperty(hostId));

    assert.ok(created.props.id);
    assert.equal(created.props.hostId, hostId);
    assert.equal(
      created.props.basicDetails.rentalModel,
      RentalModel.ENTIRE_PLACE,
    );
    assert.equal(created.props.pricing.extraGuestFee, 500);

    assert.deepEqual(created.props.location.geo, {
      type: "Point",
      coordinates: [76.695, 11.41],
    });

    assert.deepEqual(created.props.connectivity, {
      wifiAvailable: true,
      workspaceAvailable: true,
    });

    assert.deepEqual(created.props.accessibility, {
      wheelchairAccessible: true,
      liftAvailable: false,
      stepFreeAccess: true,
    });
  });

  await t.test("retrieves a property by ID", async () => {
    const hostId = newHostId("find-by-id");
    const created = await repository.create(createProperty(hostId));

    const found = await repository.findById(created.props.id!);

    assert.ok(found);
    assert.equal(found.props.id, created.props.id);
    assert.equal(found.props.hostId, hostId);
    assert.equal(found.props.location.city, "Ooty");
  });

  await t.test("returns null for invalid or missing IDs", async () => {
    assert.equal(await repository.findById("invalid-id"), null);

    const missingId = new mongoose.Types.ObjectId().toString();

    assert.equal(await repository.findById(missingId), null);
  });

  await t.test("finds a property only for the matching host", async () => {
    const hostId = newHostId("host-ownership");
    const created = await repository.create(createProperty(hostId));

    const found = await repository.findByIdAndHostId(
      created.props.id!,
      hostId,
    );

    const wrongHost = await repository.findByIdAndHostId(
      created.props.id!,
      "another-host",
    );

    assert.ok(found);
    assert.equal(found.props.hostId, hostId);
    assert.equal(wrongHost, null);
  });

  await t.test(
    "updates a property and preserves omitted optional sections",
    async () => {
      const hostId = newHostId("update");
      const created = await repository.create(createProperty(hostId));

      created.updateDetails({
        basicDetails: {
          ...created.props.basicDetails,
          title: "Updated Mountain Homestay",
        },
        location: {
          ...created.props.location,
          city: "Coonoor",
        },
        amenities: ["WIFI", "PARKING", "POOL"],
        pricing: {
          ...created.props.pricing,
          pricePerNight: 3000,
        },
      });

      const updated = await repository.update(created);

      assert.equal(
        updated.props.basicDetails.title,
        "Updated Mountain Homestay",
      );
      assert.equal(updated.props.location.city, "Coonoor");
      assert.equal(updated.props.pricing.pricePerNight, 3000);

      assert.deepEqual(updated.props.connectivity, {
        wifiAvailable: true,
        workspaceAvailable: true,
      });

      assert.deepEqual(updated.props.accessibility, {
        wheelchairAccessible: true,
        liftAvailable: false,
        stepFreeAccess: true,
      });

      assert.deepEqual(updated.props.location.geo, {
        type: "Point",
        coordinates: [76.695, 11.41],
      });

      const retrieved = await repository.findById(created.props.id!);

      assert.ok(retrieved);
      assert.equal(
        retrieved.props.basicDetails.title,
        "Updated Mountain Homestay",
      );
      assert.equal(retrieved.props.pricing.pricePerNight, 3000);
    },
  );

  await t.test("rejects updates by a different host", async () => {
    const hostId = newHostId("wrong-owner");
    const created = await repository.create(createProperty(hostId));

    const wrongOwner = new Property({
      ...created.props,
      hostId: "another-host",
    });

    await assert.rejects(
      () => repository.update(wrongOwner),
      /Property not found or cannot be modified/,
    );
  });

  await t.test("finds properties belonging to a host", async () => {
    const hostId = newHostId("find-by-host");

    await repository.create(createProperty(hostId));
    await repository.create(createProperty(hostId));

    const properties = await repository.findByHostId(hostId);

    assert.equal(properties.length, 2);
    assert.ok(
      properties.every((property) => property.props.hostId === hostId),
    );
  });

  await t.test("deletes a draft property owned by the host", async () => {
    const hostId = newHostId("delete-draft");
    const created = await repository.create(createProperty(hostId));

    const deleted = await repository.delete(created.props.id!, hostId);
    const found = await repository.findById(created.props.id!);

    assert.equal(deleted, true);
    assert.equal(found, null);
  });

  await t.test("does not delete a published property", async () => {
    const hostId = newHostId("delete-published");

    const created = await repository.create(
      createProperty(hostId, {
        status: PropertyStatus.PUBLISHED,
      }),
    );

    const deleted = await repository.delete(created.props.id!, hostId);

    assert.equal(deleted, false);
    assert.ok(await repository.findById(created.props.id!));
  });
});
