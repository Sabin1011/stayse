
import test from "node:test";
import assert from "node:assert/strict";

import {
  createPropertySchema,
} from "./property.validator.js";

const validPropertyRequest = {
  basicDetails: {
    title: "Mountain View Homestay",
    description:
      "A peaceful accommodation surrounded by beautiful mountains.",
    propertyType: "HOMESTAY",
    guestCapacity: 4,
    bedrooms: 2,
    beds: 2,
    bathrooms: 1,
  },

  location: {
    addressLine: "123 Mountain Road",
    city: "Ooty",
    state: "Tamil Nadu",
    postalCode: "643001",
    countryCode: "IN",
  },

  amenities: ["WIFI", "PARKING"],

  pricing: {
    pricePerNight: 2500,
    cleaningFee: 200,
    currency: "INR",
  },
};

test("Property Validator", async (t) => {
  await t.test("accepts a valid property request", () => {
    const result = createPropertySchema.safeParse(
      validPropertyRequest,
    );

    assert.equal(result.success, true);
  });

  await t.test("allows rentalModel to be omitted", () => {
    const result = createPropertySchema.safeParse(
      validPropertyRequest,
    );

    assert.equal(result.success, true);

    if (result.success) {
      assert.equal(
        result.data.basicDetails.rentalModel,
        undefined,
      );
    }
  });

  await t.test("applies default values to optional fields", () => {
    const result = createPropertySchema.safeParse(
      validPropertyRequest,
    );

    assert.equal(result.success, true);

    if (result.success) {
      assert.deepEqual(
        result.data.basicDetails.highlights,
        [],
      );

      assert.deepEqual(result.data.features, {
        propertyStyles: [],
        suitableFor: [],
        surroundings: [],
      });

      assert.deepEqual(result.data.connectivity, {});
      assert.deepEqual(result.data.accessibility, {});
    }
  });

  await t.test("accepts valid GeoJSON coordinates", () => {
    const result = createPropertySchema.safeParse({
      ...validPropertyRequest,
      location: {
        ...validPropertyRequest.location,
        geo: {
          type: "Point",
          coordinates: [76.695, 11.41],
        },
      },
    });

    assert.equal(result.success, true);
  });

  await t.test("rejects invalid GeoJSON longitude", () => {
    const result = createPropertySchema.safeParse({
      ...validPropertyRequest,
      location: {
        ...validPropertyRequest.location,
        geo: {
          type: "Point",
          coordinates: [190, 11.41],
        },
      },
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects invalid GeoJSON latitude", () => {
    const result = createPropertySchema.safeParse({
      ...validPropertyRequest,
      location: {
        ...validPropertyRequest.location,
        geo: {
          type: "Point",
          coordinates: [76.695, 95],
        },
      },
    });

    assert.equal(result.success, false);
  });

  await t.test("accepts legacy coordinates", () => {
    const result = createPropertySchema.safeParse({
      ...validPropertyRequest,
      location: {
        ...validPropertyRequest.location,
        coordinates: {
          latitude: 11.41,
          longitude: 76.695,
        },
      },
    });

    assert.equal(result.success, true);
  });

  await t.test("rejects a title shorter than five characters", () => {
    const result = createPropertySchema.safeParse({
      ...validPropertyRequest,
      basicDetails: {
        ...validPropertyRequest.basicDetails,
        title: "Home",
      },
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects an invalid rental model", () => {
    const result = createPropertySchema.safeParse({
      ...validPropertyRequest,
      basicDetails: {
        ...validPropertyRequest.basicDetails,
        rentalModel: "SHARED_DORM",
      },
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects zero or negative nightly pricing", () => {
    const result = createPropertySchema.safeParse({
      ...validPropertyRequest,
      pricing: {
        ...validPropertyRequest.pricing,
        pricePerNight: 0,
      },
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects negative cleaning fees", () => {
    const result = createPropertySchema.safeParse({
      ...validPropertyRequest,
      pricing: {
        ...validPropertyRequest.pricing,
        cleaningFee: -100,
      },
    });

    assert.equal(result.success, false);
  });

  await t.test("rejects invalid guest capacity", () => {
    const result = createPropertySchema.safeParse({
      ...validPropertyRequest,
      basicDetails: {
        ...validPropertyRequest.basicDetails,
        guestCapacity: 0,
      },
    });

    assert.equal(result.success, false);
  });
});

test("validates and preserves optional property policy fields", () => {
  const houseRules = { checkInFrom: "14:00", checkOutBy: "11:00", petsAllowed: false };
  const complaintPolicies = [{
    category: "NOISE",
    allowedActions: ["PARTIAL_REFUND"],
    maxRefundMinor: 50_000,
  }];

  const parsed = createPropertySchema.parse({ ...validPropertyRequest, houseRules, complaintPolicies });
  assert.deepEqual(parsed.houseRules, houseRules);
  assert.deepEqual(parsed.complaintPolicies, complaintPolicies);
  assert.equal(createPropertySchema.parse(validPropertyRequest).houseRules, undefined);
  assert.equal(createPropertySchema.parse(validPropertyRequest).complaintPolicies, undefined);
  assert.equal(createPropertySchema.safeParse({
    ...validPropertyRequest,
    houseRules: { checkInFrom: "24:00" },
  }).success, false);
  assert.equal(createPropertySchema.safeParse({
    ...validPropertyRequest,
    complaintPolicies: [{ ...complaintPolicies[0], category: "CUSTOM" }],
  }).success, false);
});
