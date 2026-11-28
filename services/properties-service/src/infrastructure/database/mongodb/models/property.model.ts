
import { Schema, model } from "mongoose";

import { PropertyStatus } from "../../../../domain/enums/property-status.enum.js";

interface PropertyDocument {
  hostId: string;

  basicDetails: {
    title: string;
    description: string;
    propertyType: string;
    guestCapacity: number;
    bedrooms: number;
    beds: number;
    bathrooms: number;
  };

  location: {
    addressLine: string;
    city: string;
    state: string;
    postalCode: string;
    countryCode: string;
    coordinates?: {
      latitude: number;
      longitude: number;
    };
  };

  amenities: string[];

  pricing: {
    pricePerNight: number;
    cleaningFee: number;
    currency: string;
  };

  images: {
    id: string;
    imageUrl: string;
    publicId: string;
    uploadedAt: Date;
  }[];

  review?: {
  reviewedByUserId: string;
  reviewedAt: Date;
  reviewNote: string | null;
} | null;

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
  },
  { _id: false },
);

const imageSchema = new Schema(
  {
    id: { type: String, required: true },
    imageUrl: { type: String, required: true },
    publicId: { type: String, required: true },
    uploadedAt: { type: Date, required: true },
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

const propertySchema = new Schema(
  {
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

    amenities: {
      type: [String],
      default: [],
    },

    pricing: {
      type: pricingSchema,
      required: true,
    },

    images: {
      type: [imageSchema],
      default: [],
    },
    review: {
        type: propertyReviewSchema,
        default: null,
    },

    status: {
      type: String,
      enum: Object.values(PropertyStatus),
      required: true,
      default: PropertyStatus.DRAFT,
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

export const PropertyModel = model<PropertyDocument>(
  "Property",
  propertySchema,
  "properties",
);