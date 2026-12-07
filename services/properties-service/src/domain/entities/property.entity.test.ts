
import test from "node:test";
import assert from "node:assert/strict";

import {
  Property,
  type PropertyProps,
  type PropertyImage,
} from "./property.entity.js";

import { PropertyStatus } from "../enums/property-status.enum.js";

function createProperty(
  overrides: Partial<PropertyProps> = {},
): Property {
  return new Property({
    id: null,
    hostId: "host-123",

    basicDetails: {
      title: "Mountain View Homestay",
      description: "A peaceful property surrounded by beautiful mountains.",
      propertyType: "HOMESTAY",
      guestCapacity: 4,
      bedrooms: 2,
      beds: 2,
      bathrooms: 1,
      highlights: [],
    },

    location: {
      addressLine: "123 Mountain Road",
      city: "Ooty",
      state: "Tamil Nadu",
      postalCode: "643001",
      countryCode: "IN",
    },

    amenities: ["WIFI"],

    pricing: {
      pricePerNight: 2500,
      cleaningFee: 200,
      currency: "INR",
    },

    images: [],

    status: PropertyStatus.DRAFT,

    createdAt: new Date(),
    updatedAt: new Date(),

    ...overrides,
  });
}

function createImage(id: string): PropertyImage {
  return {
    id,
    imageUrl: `https://example.com/${id}.jpg`,
    publicId: `stayse/${id}`,
    uploadedAt: new Date(),
  };
}

test("Property Entity", async (t) => {
  await t.test("creates a property with initial details", () => {
    const property = createProperty();

    assert.equal(property.props.hostId, "host-123");
    assert.equal(property.props.basicDetails.title, "Mountain View Homestay");
    assert.equal(property.props.status, PropertyStatus.DRAFT);
    assert.equal(property.props.images.length, 0);
  });

  await t.test("updates property details", () => {
    const property = createProperty();

    property.updateDetails({
      basicDetails: {
        ...property.props.basicDetails,
        title: "Updated Mountain Homestay",
        rentalModel: "ENTIRE_PLACE" as PropertyProps["basicDetails"]["rentalModel"],
      },
      location: {
        ...property.props.location,
        city: "Coonoor",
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
        wheelchairAccessible: false,
      },
      pricing: {
        pricePerNight: 3000,
        cleaningFee: 250,
        currency: "INR",
      },
    });

    assert.equal(
      property.props.basicDetails.title,
      "Updated Mountain Homestay",
    );
    assert.equal(property.props.location.city, "Coonoor");
    assert.equal(property.props.pricing.pricePerNight, 3000);
    assert.equal(property.props.connectivity?.workspaceAvailable, true);
  });


  await t.test("preserves optional fields when omitted during update", () => {
    const property = createProperty({
      features: {
        propertyStyles: ["LUXURY"] as never[],
        suitableFor: ["FAMILIES"] as never[],
        surroundings: ["MOUNTAINS"] as never[],
      },
      connectivity: {
        wifiAvailable: true,
        workspaceAvailable: true,
      },
      accessibility: {
        wheelchairAccessible: true,
        liftAvailable: true,
        stepFreeAccess: true,
      },
    });

    property.updateDetails({
      basicDetails: {
        ...property.props.basicDetails,
        title: "Updated Homestay",
      },
      location: property.props.location,
      amenities: ["WIFI", "PARKING"],
      pricing: {
        ...property.props.pricing,
        pricePerNight: 3000,
      },
    });

    assert.deepEqual(property.props.features, {
      propertyStyles: ["LUXURY"],
      suitableFor: ["FAMILIES"],
      surroundings: ["MOUNTAINS"],
    });

    assert.deepEqual(property.props.connectivity, {
      wifiAvailable: true,
      workspaceAvailable: true,
    });

    assert.deepEqual(property.props.accessibility, {
      wheelchairAccessible: true,
      liftAvailable: true,
      stepFreeAccess: true,
    });
  });

  await t.test("allows explicitly clearing feature selections", () => {
    const property = createProperty({
      features: {
        propertyStyles: ["LUXURY"] as never[],
        suitableFor: ["FAMILIES"] as never[],
        surroundings: ["MOUNTAINS"] as never[],
      },
    });

    property.updateDetails({
      basicDetails: property.props.basicDetails,
      location: property.props.location,
      amenities: property.props.amenities,
      features: {
        propertyStyles: [],
        suitableFor: [],
        surroundings: [],
      },
      pricing: property.props.pricing,
    });

    assert.deepEqual(property.props.features, {
      propertyStyles: [],
      suitableFor: [],
      surroundings: [],
    });
  });

  await t.test("preserves explicitly supplied false values", () => {
    const property = createProperty({
      connectivity: {
        wifiAvailable: true,
        workspaceAvailable: true,
      },
      accessibility: {
        wheelchairAccessible: true,
        liftAvailable: true,
        stepFreeAccess: true,
      },
    });

    property.updateDetails({
      basicDetails: property.props.basicDetails,
      location: property.props.location,
      amenities: property.props.amenities,
      connectivity: {
        wifiAvailable: false,
        workspaceAvailable: false,
      },
      accessibility: {
        wheelchairAccessible: false,
        liftAvailable: false,
        stepFreeAccess: false,
      },
      pricing: property.props.pricing,
    });

    assert.deepEqual(property.props.connectivity, {
      wifiAvailable: false,
      workspaceAvailable: false,
    });

    assert.deepEqual(property.props.accessibility, {
      wheelchairAccessible: false,
      liftAvailable: false,
      stepFreeAccess: false,
    });
  });

  await t.test("provides defaults for optional fields when none exist", () => {
    const property = createProperty();

    property.updateDetails({
      basicDetails: property.props.basicDetails,
      location: property.props.location,
      amenities: property.props.amenities,
      pricing: property.props.pricing,
    });

    assert.deepEqual(property.props.features, {
      propertyStyles: [],
      suitableFor: [],
      surroundings: [],
    });

    assert.deepEqual(property.props.connectivity, {});
    assert.deepEqual(property.props.accessibility, {});
  });


  await t.test("adds the first image as primary", () => {
    const property = createProperty();

    property.addImage(createImage("image-1"));

    assert.equal(property.props.images.length, 1);
    assert.equal(property.props.images[0]?.displayOrder, 0);
    assert.equal(property.props.images[0]?.isPrimary, true);
  });

  await t.test("adds subsequent images without making them primary", () => {
    const property = createProperty();

    property.addImage(createImage("image-1"));
    property.addImage(createImage("image-2"));

    assert.equal(property.props.images.length, 2);
    assert.equal(property.props.images[0]?.isPrimary, true);
    assert.equal(property.props.images[1]?.isPrimary, false);
    assert.equal(property.props.images[1]?.displayOrder, 1);
  });

  await t.test("does not allow more than 20 images", () => {
    const property = createProperty();

    for (let i = 1; i <= 20; i++) {
      property.addImage(createImage(`image-${i}`));
    }

    assert.equal(property.props.images.length, 20);

    assert.throws(
      () => property.addImage(createImage("image-21")),
      /Maximum 20 property images allowed/,
    );
  });

  await t.test("removes an image and reorders remaining images", () => {
    const property = createProperty();

    property.addImage(createImage("image-1"));
    property.addImage(createImage("image-2"));
    property.addImage(createImage("image-3"));

    const removed = property.removeImage("image-1");

    assert.equal(removed.id, "image-1");
    assert.equal(property.props.images.length, 2);

    assert.equal(property.props.images[0]?.id, "image-2");
    assert.equal(property.props.images[0]?.displayOrder, 0);
    assert.equal(property.props.images[0]?.isPrimary, true);

    assert.equal(property.props.images[1]?.id, "image-3");
    assert.equal(property.props.images[1]?.displayOrder, 1);
    assert.equal(property.props.images[1]?.isPrimary, false);
  });

  await t.test("throws when removing an image that does not exist", () => {
    const property = createProperty();

    assert.throws(
      () => property.removeImage("missing-image"),
      /Property image not found/,
    );
  });

  await t.test("submits a valid property for admin review", () => {
    const property = createProperty();

    property.addImage(createImage("image-1"));
    property.submitForReview();

    assert.equal(
      property.props.status,
      PropertyStatus.PENDING_REVIEW,
    );
  });

  await t.test("does not submit a property without images", () => {
    const property = createProperty();

    assert.throws(
      () => property.submitForReview(),
      /Upload at least one property image/,
    );
  });

  await t.test("approves a property through admin review", () => {
    const property = createProperty({
      status: PropertyStatus.PENDING_REVIEW,
    });

    property.reviewByAdmin("admin-123", "APPROVE");

    assert.equal(property.props.status, PropertyStatus.PUBLISHED);
    assert.equal(property.props.review?.reviewedByUserId, "admin-123");
    assert.equal(property.props.review?.reviewNote, null);
  });

  await t.test("requires a review note when requesting changes", () => {
    const property = createProperty({
      status: PropertyStatus.PENDING_REVIEW,
    });

    assert.throws(
      () => property.reviewByAdmin("admin-123", "REQUEST_CHANGES"),
      /A review note is required/,
    );
  });

  await t.test("requests changes with an admin note", () => {
    const property = createProperty({
      status: PropertyStatus.PENDING_REVIEW,
    });

    property.reviewByAdmin(
      "admin-123",
      "REQUEST_CHANGES",
      "Please upload better property images.",
    );

    assert.equal(
      property.props.status,
      PropertyStatus.CHANGES_REQUESTED,
    );

    assert.equal(
      property.props.review?.reviewNote,
      "Please upload better property images.",
    );
  });

  await t.test("does not allow adding images to a published property", () => {
    const property = createProperty({
      status: PropertyStatus.PUBLISHED,
    });

    assert.throws(
      () => property.addImage(createImage("image-1")),
      /Only draft or changes-requested properties can be modified/,
    );
  });
});

test("enforces complaint compensation rules on creation and edits", () => {
  assert.throws(() => createProperty({
    complaintPolicies: [{ category: "SAFETY", allowedActions: ["FIX_ISSUE"] }],
  }), /only be escalated/);

  const property = createProperty({
    complaintPolicies: [{
      category: "CLEANLINESS",
      allowedActions: ["PARTIAL_REFUND"],
      maxRefundMinor: 10_000,
    }],
  });
  const { complaintPolicies, ...details } = property.props;
  assert.ok(complaintPolicies);
  const [policy] = complaintPolicies;
  assert.ok(policy);

  assert.throws(() => property.updateDetails({
    ...details, complaintPolicies: [policy, policy],
  }), /one complaint policy/);
  assert.throws(() => property.updateDetails({
    ...details, complaintPolicies: [{ ...policy, maxRefundMinor: undefined }],
  }), /positive integer refund cap/);
  assert.throws(() => property.updateDetails({
    ...details, complaintPolicies: [{ ...policy, allowedActions: ["FIX_ISSUE"] }],
  }), /only allowed when partial refunds are enabled/);
  assert.throws(() => property.updateDetails({
    ...details, pricing: { ...details.pricing, currency: "USD" },
  }), /changing the property currency/);

  property.updateDetails({ ...details, houseRules: null, complaintPolicies: [] });
  assert.equal(property.props.houseRules, null);
  assert.deepEqual(property.props.complaintPolicies, []);
});
