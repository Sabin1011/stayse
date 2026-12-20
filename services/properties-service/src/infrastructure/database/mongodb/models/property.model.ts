
import { Schema, model } from "mongoose";

import type { PropertyRevision } from "../../../../domain/entities/property.entity.js";
import { PropertyStatus } from "../../../../domain/enums/property-status.enum.js";
import {
  complaintActions,
  complaintCategories,
  type ComplaintPolicy,
  type HouseRules,
} from "../../../../domain/policies/property-policy.js";

interface PropertyDocument {
  houseRules?: HouseRules | null | undefined;
  complaintPolicies?: ComplaintPolicy[] | undefined;
  approvalPendingAt?: Date;
  hostId: string;

  basicDetails: {
    title: string;
    description: string;
    propertyType: string;
    rentalModel?: string | undefined;
    guestCapacity: number;
    bedrooms: number;
    beds: number;
    bathrooms: number;
    highlights?: string[] | undefined;
  };

  location: {
    addressLine: string;
    city: string;
    state: string;
    postalCode: string;
    countryCode: string;

    // Legacy coordinates.
    coordinates?: {
      latitude: number;
      longitude: number;
    } | undefined;

    // GeoJSON coordinates: [longitude, latitude].
    geo?: {
      type: "Point";
      coordinates: [number, number];
    } | undefined;
  };

  pendingLocationChange?: {
    id: string;
    location: PropertyDocument["location"];
  } | null;

  amenities: string[];

  features?: {
    propertyStyles: string[];
    suitableFor: string[];
    surroundings: string[];
  } | undefined;

  connectivity?: {
    wifiAvailable?: boolean | undefined;
    workspaceAvailable?: boolean | undefined;
  } | undefined;

  accessibility?: {
    wheelchairAccessible?: boolean | undefined;
    liftAvailable?: boolean | undefined;
    stepFreeAccess?: boolean | undefined;
  } | undefined;

  pricing: {
    pricePerNight: number;
    cleaningFee: number;
    currency: string;
    baseGuestCount?: number | undefined;
    extraGuestFee?: number | undefined;
  };

  images: {
    id: string;
    imageUrl: string;
    publicId: string;
    uploadedAt: Date;
    caption?: string | undefined;
    category?: string | undefined;
    displayOrder?: number | undefined;
    isPrimary?: boolean | undefined;
  }[];

  review?: {
    reviewedByUserId: string;
    reviewedAt: Date;
    reviewNote: string | null;
  } | null | undefined;

  locationReview?: PropertyDocument["review"];
  revision?: PropertyRevision | null;
  revisionReview?: PropertyDocument["review"];

  status: PropertyStatus;

  createdAt: Date;
  updatedAt: Date;
}


const basicDetailsSchema = new Schema(
  {
    
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    propertyType: {
      type: String,
      required: true,
    },
    guestCapacity: {
      type: Number,
      required: true,
      min: 1,
    },
    bedrooms: {
      type: Number,
      required: true,
      min: 0,
    },
    beds: {
      type: Number,
      required: true,
      min: 1,
    },
    bathrooms: {
      type: Number,
      required: true,
      min: 0,
    },
    rentalModel: {
      type: String,
      enum: [
        "ENTIRE_PLACE",
        "PRIVATE_ROOM",
        "SHARED_ROOM",
      ],
    },
    highlights: {
      type: [String],
      default: [],
    },
  },
  { _id: false },
);


const geoJSONPointSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["Point"],
      required: true,
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: (value: number[]) =>
          Array.isArray(value) &&
          value.length === 2 &&
          typeof value[0] === "number" &&
          typeof value[1] === "number" &&
          Number.isFinite(value[0]) &&
          Number.isFinite(value[1]) &&
          value[0] >= -180 &&
          value[0] <= 180 &&
          value[1] >= -90 &&
          value[1] <= 90,
        message:
          "Coordinates must be [longitude, latitude] with valid geographic values.",
      },
    },
  },
  { _id: false },
);


const locationSchema = new Schema(
  {
    addressLine: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    countryCode: {
      type: String,
      required: true,
      default: "IN",
    },
    coordinates: {
      latitude: Number,
      longitude: Number,
    },
    geo: {
      type: geoJSONPointSchema,
      required: false,
    },
  },
  { _id: false },
);

const pendingLocationChangeSchema = new Schema(
  {
    id: { type: String, required: true },
    location: { type: locationSchema, required: true },
  },
  { _id: false },
);

const pricingSchema = new Schema(
  {
    pricePerNight: {
      type: Number,
      required: true,
      min: 1,
    },
    cleaningFee: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    currency: {
      type: String,
      required: true,
      default: "INR",
    },
    baseGuestCount: {
      type: Number,
      min: 1,
    },
    extraGuestFee: {
      type: Number,
      min: 0,
    },
  },
  { _id: false },
);

const imageSchema = new Schema(
  {
    id: { type: String, required: true },
    imageUrl: { type: String, required: true },
    publicId: { type: String, required: true },
    uploadedAt: { type: Date, required: true },
    caption: {
      type: String,
      maxlength: 200,
    },
    category: {
      type: String,
    },
    displayOrder: {
      type: Number,
      min: 0,
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);

const propertyReviewSchema = new Schema(
  {
    reviewedByUserId: {
      type: String,
      required: true,
    },
    reviewedAt: {
      type: Date,
      required: true,
    },
    reviewNote: {
      type: String,
      default: null,
    },
  },
  { _id: false },
);


const featuresSchema = new Schema(
  {
    propertyStyles: { type: [String], default: [] },
    suitableFor: { type: [String], default: [] },
    surroundings: { type: [String], default: [] },
  },
  { _id: false },
);

const connectivitySchema = new Schema(
  {
    wifiAvailable: Boolean,
    workspaceAvailable: Boolean,
  },
  { _id: false },
);

const accessibilitySchema = new Schema(
  {
    wheelchairAccessible: Boolean,
    liftAvailable: Boolean,
    stepFreeAccess: Boolean,
  },
  { _id: false },
);

const houseRulesSchema = new Schema<HouseRules>(
  {
    checkInFrom: String,
    checkOutBy: String,
    petsAllowed: Boolean,
    smokingAllowed: Boolean,
    partiesAllowed: Boolean,
    additionalRules: { type: [String], default: undefined },
  },
  { _id: false },
);

const complaintPolicySchema = new Schema<ComplaintPolicy>(
  {
    category: { type: String, enum: complaintCategories, required: true },
    allowedActions: { type: [String], enum: complaintActions, required: true },
    maxRefundMinor: Number,
  },
  { _id: false },
);

const policyFields = {
  houseRules: houseRulesSchema,
  complaintPolicies: { type: [complaintPolicySchema], default: undefined },
};

const revisionDetailsSchema = new Schema(
  {
    basicDetails: { type: basicDetailsSchema, required: true },
    location: { type: locationSchema, required: true },
    amenities: { type: [String], default: [] },
    features: featuresSchema,
    connectivity: connectivitySchema,
    accessibility: accessibilitySchema,
    pricing: { type: pricingSchema, required: true },
    ...policyFields,
  },
  { _id: false },
);

const propertyRevisionSchema = new Schema(
  {
    id: { type: String, required: true },
    status: {
      type: String,
      enum: [PropertyStatus.PENDING_REVIEW, PropertyStatus.CHANGES_REQUESTED],
      required: true,
    },
    details: { type: revisionDetailsSchema, required: true },
  },
  { _id: false },
);

const propertySchema = new Schema(
  {
    approvalPendingAt: { type: Date, sparse: true, index: true, select: false },
    hostId: {
      type: String,
      required: true,
      index: false,
    },

    basicDetails: {
      type: basicDetailsSchema,
      required: true,
    },

    location: {
      type: locationSchema,
      required: true,
    },

    pendingLocationChange: {
      type: pendingLocationChangeSchema,
    },

    amenities: {
      type: [String],
      default: [],
    },

    pricing: {
      type: pricingSchema,
      required: true,
    },

    ...policyFields,

    images: {
      type: [imageSchema],
      default: [],
    },
    review: {
        type: propertyReviewSchema,
        default: null,
    },

    locationReview: {
      type: propertyReviewSchema,
    },

    revision: { type: propertyRevisionSchema },
    revisionReview: { type: propertyReviewSchema },

    status: {
      type: String,
      enum: Object.values(PropertyStatus),
      required: true,
      default: PropertyStatus.DRAFT,
    },
    features: {
      type: featuresSchema,
      default: () => ({
        propertyStyles: [],
        suitableFor: [],
        surroundings: [],
      }),
    },

    connectivity: {
      type: connectivitySchema,
      default: () => ({}),
    },

    accessibility: {
      type: accessibilitySchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    collection: "properties",
    versionKey: false,
  },
);

// Host dashboard queries.
propertySchema.index(
  { hostId: 1, createdAt: -1 },
  { name: "host_properties_created_at" },
);

// Host dashboard status filters.
propertySchema.index(
  { hostId: 1, status: 1, createdAt: -1 },
  { name: "host_properties_status" },
);

// Guest discovery will use this later.
propertySchema.index(
  { status: 1, "location.city": 1, "pricing.pricePerNight": 1 },
  { name: "published_property_search" },
);

propertySchema.index(
  { "location.geo": "2dsphere" },
  { name: "property_location_geo_2dsphere" },
);

export const PropertyModel = model<PropertyDocument>(
  "Property",
  propertySchema,
  "properties",
);