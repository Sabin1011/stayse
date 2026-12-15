
import test from "node:test";
import assert from "node:assert/strict";
import { Types } from "mongoose";

import { PropertyMapper, type PersistedProperty } from "./property.mapper.js";
import { Property } from "../../domain/entities/property.entity.js";
import { PropertyStatus } from "../../domain/enums/property-status.enum.js";

import { RentalModel } from "../../domain/enums/property-type.enum.js";

const createdAt = new Date("2026-01-01T10:00:00.000Z");
const updatedAt = new Date("2026-01-02T10:00:00.000Z");

function createPersistedProperty(
  overrides: Partial<PersistedProperty> = {},
): PersistedProperty {
  return {
    _id: new Types.ObjectId("507f1f77bcf86cd799439011"),
    hostId: "host-123",

    basicDetails: {
      title: "Mountain View Homestay",
      description: "A peaceful accommodation surrounded by mountains.",
      propertyType: "HOMESTAY",
      rentalModel: RentalModel.ENTIRE_PLACE,
      guestCapacity: 4,
      bedrooms: 2,  
      beds: 2,
      bathrooms: 1,
      highlights: ["Mountain View", "Peaceful Location"],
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
      wheelchairAccessible: false,
      liftAvailable: false,
      stepFreeAccess: false,
    },

    pricing: {
      pricePerNight: 2500,
      cleaningFee: 200,
      currency: "INR",
      baseGuestCount: 2,
      extraGuestFee: 500,
    },

    images: [
      {
        id: "image-1",
        imageUrl: "https://example.com/property.jpg",
        publicId: "stayse/property/image-1",
        uploadedAt: createdAt,
        caption: "Mountain view",
        category: "EXTERIOR",
        displayOrder: 0,
        isPrimary: true,
      },
    ],

    review: null,
    status: PropertyStatus.DRAFT,
    createdAt,
    updatedAt,

    ...overrides,
  };
}

test("Property Mapper", async (t) => {
  await t.test("converts MongoDB document into a domain entity", () => {
    const document = createPersistedProperty();

    const property = PropertyMapper.toDomain(document);

    assert.ok(property instanceof Property);
    assert.equal(property.props.id, document._id.toString());
    assert.equal(property.props.hostId, "host-123");
    assert.equal(property.props.basicDetails.title, "Mountain View Homestay");
    assert.equal(property.props.basicDetails.rentalModel, "ENTIRE_PLACE");
    assert.equal(property.props.location.city, "Ooty");
    assert.deepEqual(property.props.location.geo, {
      type: "Point",
      coordinates: [76.695, 11.41],
    });
    assert.deepEqual(property.props.amenities, ["WIFI", "PARKING"]);
    assert.equal(property.props.pricing.extraGuestFee, 500);
    assert.equal(property.props.images[0]?.caption, "Mountain view");
    assert.equal(property.props.images[0]?.isPrimary, true);
    assert.equal(property.props.status, PropertyStatus.DRAFT);
  });

  await t.test("preserves features, connectivity and accessibility", () => {
    const document = createPersistedProperty({
      features: {
        propertyStyles: ["MODERN"] as never[],
        suitableFor: ["FAMILIES"] as never[],
        surroundings: ["MOUNTAINS"] as never[],
      },
      connectivity: {
        wifiAvailable: true,
        workspaceAvailable: false,
      },
      accessibility: {
        wheelchairAccessible: true,
        liftAvailable: false,
        stepFreeAccess: true,
      },
    });

    const property = PropertyMapper.toDomain(document);

    assert.deepEqual(property.props.features, document.features);
    assert.deepEqual(property.props.connectivity, document.connectivity);
    assert.deepEqual(property.props.accessibility, document.accessibility);
  });

  await t.test("provides defaults for older documents without expanded fields", () => {
    const document = createPersistedProperty({
      features: undefined,
      connectivity: undefined,
      accessibility: undefined,
    });

    const property = PropertyMapper.toDomain(document);

    assert.deepEqual(property.props.features, {
      propertyStyles: [],
      suitableFor: [],
      surroundings: [],
    });

    assert.deepEqual(property.props.connectivity, {});
    assert.deepEqual(property.props.accessibility, {});
  });

  await t.test("preserves legacy coordinates when converting to domain", () => {
    const document = createPersistedProperty({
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
      },
    });

    const property = PropertyMapper.toDomain(document);

    assert.deepEqual(property.props.location.coordinates, {
      latitude: 11.41,
      longitude: 76.695,
    });
    assert.equal(property.props.location.geo, undefined);
  });

  await t.test("converts domain entity into persistence data", () => {
    const document = createPersistedProperty();
    const property = PropertyMapper.toDomain(document);

    const persistence = PropertyMapper.toPersistence(property);

    assert.equal(persistence.hostId, "host-123");
    assert.equal(persistence.basicDetails.title, "Mountain View Homestay");
    assert.equal(persistence.location.city, "Ooty");
    assert.deepEqual(persistence.amenities, ["WIFI", "PARKING"]);
    assert.equal(persistence.pricing.extraGuestFee, 500);
    assert.deepEqual(persistence.features, document.features);
    assert.deepEqual(persistence.connectivity, document.connectivity);
    assert.deepEqual(persistence.accessibility, document.accessibility);
    assert.equal(persistence.status, PropertyStatus.DRAFT);
    assert.equal(persistence.images[0]?.isPrimary, true);
  });

  await t.test("preserves GeoJSON coordinates during persistence mapping", () => {
    const property = PropertyMapper.toDomain(
      createPersistedProperty(),
    );

    const persistence = PropertyMapper.toPersistence(property);

    assert.deepEqual(persistence.location.geo, {
      type: "Point",
      coordinates: [76.695, 11.41],
    });
  });

  await t.test("preserves review information", () => {
    const review = {
      reviewedByUserId: "admin-123",
      reviewedAt: updatedAt,
      reviewNote: "Approved",
    };

    const property = PropertyMapper.toDomain(
      createPersistedProperty({
        review,
        status: PropertyStatus.PUBLISHED,
      }),
    );

    const persistence = PropertyMapper.toPersistence(property);

    assert.deepEqual(property.props.review, review);
    assert.deepEqual(persistence.review, review);
  });

     await t.test("normalizes missing review to null", () => {
    const document = createPersistedProperty();

    delete document.review;

    const property = PropertyMapper.toDomain(document);

    assert.equal(property.props.review, null);

    const persistence = PropertyMapper.toPersistence(property);

    assert.equal(persistence.review, null);
  });

  await t.test("preserves creation and update timestamps in domain", () => {
    const document = createPersistedProperty();

    const property = PropertyMapper.toDomain(document);

    assert.equal(property.props.createdAt, createdAt);
    assert.equal(property.props.updatedAt, updatedAt);
  });
});
