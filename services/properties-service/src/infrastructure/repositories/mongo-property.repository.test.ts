
import dotenv from "dotenv";
dotenv.config({ path: ".env.test" });

import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";

import { ReviewPropertyUseCase } from "../../application/use-cases/admin/review-property.use-case.js";
import { UpdatePropertyUseCase } from "../../application/use-cases/host/update-property.use-case.js";
import { MongoPropertyRepository } from "./mongo-property.repository.js";
import { MongoFavoriteRepository } from "./mongo-favorite.repository.js";
import { FavoritesUseCase } from "../../application/use-cases/favorites.use-case.js";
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

  await t.test("reloads a moved pin and finds the published property within map bounds", async () => {
    const hostId = newHostId("map");
    const draft = await repository.create(createProperty(hostId));
    const pin = { type: "Point" as const, coordinates: [76.72, 11.48] as [number, number] };

    const id = draft.props.id!;
    await new UpdatePropertyUseCase(repository).execute({
      hostId,
      propertyId: id,
      data: {
        ...draft.props,
        location: { ...draft.props.location, geo: pin },
      },
    });

    assert.deepEqual((await repository.findByIdAndHostId(id, hostId))?.props.location.geo, pin);

    const bounds = { west: 76.71, south: 11.47, east: 76.73, north: 11.49 };
    assert.ok(!(await repository.searchPublished({ bounds })).some(({ props }) => props.id === id));

    await mongoose.connection.collection("properties").updateOne(
      { _id: new mongoose.Types.ObjectId(id) },
      { $set: { status: PropertyStatus.PUBLISHED } },
    );

    assert.deepEqual((await repository.findPublishedById(id))?.props.location.geo, pin);
    assert.ok((await repository.searchPublished({ bounds, guests: 4 })).some(({ props }) => props.id === id));
    assert.ok(!(await repository.searchPublished({ bounds, guests: 5 })).some(({ props }) => props.id === id));
    assert.ok(!(await repository.searchPublished({
      bounds: { ...bounds, south: 11.49, north: 11.5 },
    })).some(({ props }) => props.id === id));
  });

  await t.test("finds typed destinations and scopes a selected destination to its map area", async () => {
    const hostId = newHostId("destination");
    const draft = createProperty(hostId);
    const location = { ...draft.props.location, city: "Testville", state: "Test Hills" };
    const legacy = await repository.create(createProperty(hostId, {
      status: PropertyStatus.PUBLISHED,
      location: {
        addressLine: location.addressLine,
        city: location.city,
        state: location.state,
        postalCode: location.postalCode,
        countryCode: location.countryCode,
      },
    }));
    const pinned = await repository.create(createProperty(hostId, {
      status: PropertyStatus.PUBLISHED,
      location,
    }));

    const typed = await repository.searchPublished({ destination: "test hill" });
    assert.ok(typed.some(({ props }) => props.id === legacy.props.id));
    assert.ok(typed.some(({ props }) => props.id === pinned.props.id));
    assert.deepEqual(await repository.searchPublished({ destination: "Test.*Hills" }), []);

    const selected = await repository.searchPublished({
      destination: "Testville",
      countryCode: "IN",
      placeBounds: { west: 75, south: 10, east: 76, north: 11 },
    });
    assert.ok(selected.some(({ props }) => props.id === legacy.props.id));
    assert.ok(!selected.some(({ props }) => props.id === pinned.props.id));
  });

  await t.test("reviews published listing revisions without exposing them to guests", async () => {
    const hostId = newHostId("published-edit");
    const draft = createProperty(hostId, {
      houseRules: { checkInFrom: "14:00", petsAllowed: false },
      complaintPolicies: [{ category: "SAFETY", allowedActions: ["ESCALATE_TO_ADMIN"] }],
    });
    draft.addImage({
      id: "photo",
      imageUrl: "https://example.com/stay.jpg",
      publicId: "stay",
      uploadedAt: new Date(),
    });
    const published = await repository.create(new Property({
      ...draft.props,
      status: PropertyStatus.PUBLISHED,
    }));
    const id = published.props.id!;
    const update = new UpdatePropertyUseCase(repository);
    const review = new ReviewPropertyUseCase(repository);
    const changes = {
      basicDetails: { ...published.props.basicDetails, description: "Updated description" },
      location: published.props.location,
      amenities: ["WIFI", "POOL"],
      pricing: { ...published.props.pricing, pricePerNight: 3200 },
    };

    const submitted = await update.execute({ hostId, propertyId: id, data: changes });
    const revision = submitted?.props.revision;
    assert.ok(revision);
    assert.equal(revision.status, PropertyStatus.PENDING_REVIEW);
    assert.equal(revision.details.basicDetails.description, "Updated description");
    assert.deepEqual(revision.details.amenities, changes.amenities);
    assert.equal(revision.details.pricing.pricePerNight, 3200);
    assert.deepEqual(revision.details.houseRules, draft.props.houseRules);
    assert.deepEqual(revision.details.complaintPolicies, draft.props.complaintPolicies);

    const publicProperty = await repository.findPublishedById(id);
    assert.deepEqual(publicProperty?.props.basicDetails, published.props.basicDetails);
    assert.deepEqual(publicProperty?.props.amenities, published.props.amenities);
    assert.equal(publicProperty?.props.pricing.pricePerNight, 2500);
    assert.equal(publicProperty?.props.revision, undefined);
    assert.deepEqual(publicProperty?.props.houseRules, draft.props.houseRules);
    assert.equal(publicProperty?.props.complaintPolicies, undefined);
    const pending = await repository.findAdminPropertiesPaginated(PropertyStatus.PENDING_REVIEW, 1, 50);
    assert.ok(pending.properties.some(({ props }) => props.id === id));

    await assert.rejects(
      update.execute({ hostId, propertyId: id, data: changes }),
      /already has changes pending review/,
    );

    await review.execute({
      propertyId: id,
      adminUserId: "admin",
      action: "REQUEST_CHANGES",
      note: "Verify the new pin.",
      revisionId: revision.id,
    });
    const afterRequest = await repository.findByIdAndHostId(id, hostId);
    assert.equal(afterRequest?.props.status, PropertyStatus.PUBLISHED);
    assert.equal(afterRequest?.props.revision?.status, PropertyStatus.CHANGES_REQUESTED);
    assert.deepEqual(afterRequest?.props.revision?.details.amenities, changes.amenities);
    assert.equal(afterRequest?.props.revisionReview?.reviewNote, "Verify the new pin.");
    assert.equal((await repository.findPublishedById(id))?.props.revisionReview, undefined);

    const proposedLocation = {
      ...published.props.location,
      addressLine: "456 Mountain Road",
      geo: { type: "Point" as const, coordinates: [76.72, 11.48] as [number, number] },
    };
    const houseRules = { checkInFrom: "16:00", petsAllowed: true };
    const complaintPolicies: PropertyProps["complaintPolicies"] = [{
      category: "MISSING_AMENITY",
      allowedActions: ["FIX_ISSUE", "PARTIAL_REFUND"],
      maxRefundMinor: 50_000,
    }];
    const resubmitted = await update.execute({
      hostId,
      propertyId: id,
      data: { ...changes, location: proposedLocation, houseRules, complaintPolicies },
    });
    const revised = resubmitted?.props.revision;
    assert.ok(revised);
    assert.deepEqual(revised.details.houseRules, houseRules);
    assert.deepEqual((await repository.findPublishedById(id))?.props.houseRules, draft.props.houseRules);
    await assert.rejects(
      review.execute({
        propertyId: id,
        adminUserId: "admin",
        action: "APPROVE",
        revisionId: revision.id,
      }),
      /listing revision has changed/,
    );

    await review.execute({
      propertyId: id,
      adminUserId: "admin",
      action: "APPROVE",
      revisionId: revised.id,
    });
    const approved = await repository.findPublishedById(id);
    assert.equal(approved?.props.status, PropertyStatus.PUBLISHED);
    assert.deepEqual(approved?.props.location, proposedLocation);
    assert.equal(approved?.props.basicDetails.description, "Updated description");
    assert.equal(approved?.props.pricing.pricePerNight, 3200);
    assert.deepEqual(approved?.props.amenities, changes.amenities);
    assert.deepEqual(approved?.props.houseRules, houseRules);
    assert.equal(approved?.props.complaintPolicies, undefined);
    assert.ok((await repository.findPublished()).every(({ props }) => props.complaintPolicies === undefined));
    assert.ok((await repository.searchPublished({ city: "Ooty" })).every(({ props }) => props.complaintPolicies === undefined));
    const hostCopy = await repository.findByIdAndHostId(id, hostId);
    assert.deepEqual(hostCopy?.props.complaintPolicies, complaintPolicies);
    assert.equal(hostCopy?.props.revision, undefined);

    const search = await repository.searchPublished({
      bounds: { west: 76.71, south: 11.47, east: 76.73, north: 11.49 },
    });
    assert.ok(search.some(({ props }) => props.id === id));

    const replacement = await update.execute({
      hostId,
      propertyId: id,
      data: { ...changes, amenities: ["PARKING"] },
    });
    assert.ok(replacement?.props.revision);
    await review.execute({
      propertyId: id,
      adminUserId: "admin",
      action: "REJECT",
      note: "Amenities could not be confirmed.",
      revisionId: replacement.props.revision.id,
    });
    assert.equal((await repository.findByIdAndHostId(id, hostId))?.props.revision, undefined);
    assert.deepEqual((await repository.findPublishedById(id))?.props.amenities, changes.amenities);
  });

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

  await t.test("paginates a host's listings with counts across all statuses", async () => {
    const hostId = newHostId("host-page");
    const draft = await repository.create(createProperty(hostId));
    const published = await repository.create(createProperty(hostId, { status: PropertyStatus.PUBLISHED }));
    await repository.create(createProperty(newHostId("other-page")));

    const first = await repository.findHostPropertyPage({ hostId, page: 1, limit: 1 });
    const last = await repository.findHostPropertyPage({ hostId, page: 90, limit: 1 });
    assert.deepEqual(new Set([first.properties[0]?.props.id, last.properties[0]?.props.id]), new Set([draft.props.id, published.props.id]));
    assert.equal(last.page, 2);
    assert.deepEqual(first.counts, { all: 2, drafts: 1, published: 1 });

    const filtered = await repository.findHostPropertyPage({ hostId, page: 1, limit: 5, status: PropertyStatus.PUBLISHED });
    assert.equal(filtered.total, 1);
    assert.equal(filtered.properties[0]?.props.id, published.props.id);
    assert.deepEqual(filtered.counts, first.counts);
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

test("favorites are unique, private, newest first and limited to published stays", async (t) => {
  const hostId = newHostId("favorites");
  const viewer = `${runId}-viewer`;
  const favorites = new FavoritesUseCase(new MongoFavoriteRepository(), repository);
  t.after(async () => {
    await mongoose.connection.collection<{ _id: string }>("favorites").deleteOne({ _id: viewer });
  });

  const first = await repository.create(createProperty(hostId, { status: PropertyStatus.PUBLISHED }));
  const second = await repository.create(createProperty(hostId, { status: PropertyStatus.PUBLISHED }));
  const draft = await repository.create(createProperty(hostId));
  const firstId = first.props.id!;
  const secondId = second.props.id!;
  assert.equal(await favorites.add(viewer, draft.props.id!), false);
  assert.equal(await favorites.add(viewer, firstId), true);
  await favorites.add(viewer, firstId);
  await favorites.add(viewer, secondId);
  assert.deepEqual((await favorites.list(viewer)).map(({ props }) => props.id), [secondId, firstId]);
  assert.deepEqual(await favorites.list(hostId), []);
  await favorites.remove(hostId, firstId);
  await favorites.remove(viewer, secondId);
  assert.deepEqual((await favorites.list(viewer)).map(({ props }) => props.id), [firstId]);
  await favorites.remove(viewer, firstId);
  assert.deepEqual(await favorites.list(viewer), []);
});
