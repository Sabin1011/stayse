import { Schema, model, Types } from "mongoose";

import { VerificationType } from "../../../../domain/enums/host-application.enum.js";

interface HostAccountDocument {
  _id?: Types.ObjectId;

  userId: string;
  sourceApplicationId: string;

  hostType: VerificationType;

  legalName: string;
  contactEmail: string;
  contactPhone: string;

  residentialAddress: {
    addressLine: string;
    city: string;
    state: string;
    postalCode: string;
    countryCode: string;
  };

  businessDetails?: {
    businessName: string;
    registrationNumber?: string;
  };

  createdAt?: Date;
  updatedAt?: Date;
}

const residentialAddressSchema = new Schema(
  {
    addressLine: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    countryCode: { type: String, required: true, default: "IN" },
  },
  { _id: false },
);

const businessDetailsSchema = new Schema(
  {
    businessName: { type: String, required: true, trim: true },
    registrationNumber: { type: String },
  },
  { _id: false },
);

const hostAccountSchema = new Schema<HostAccountDocument>(
  {
    userId: {
      type: String,
      required: true,
      trim: true,
    },

    sourceApplicationId: {
      type: String,
      required: true,
    },

    hostType: {
      type: String,
      enum: Object.values(VerificationType),
      required: true,
    },

    legalName: {
      type: String,
      required: true,
      trim: true,
    },

    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    contactPhone: {
      type: String,
      required: true,
    },

    residentialAddress: {
      type: residentialAddressSchema,
      required: true,
    },

    businessDetails: {
      type: businessDetailsSchema,
      required: false,
    },
  },
  {
    timestamps: true,
    collection: "host_accounts",
    versionKey: false,
  },
);

// One Host Account per user.
hostAccountSchema.index(
  { userId: 1 },
  {
    unique: true,
    name: "unique_host_account_per_user",
  },
);

// An application can only create one Host Account.
hostAccountSchema.index(
  { sourceApplicationId: 1 },
  {
    unique: true,
    name: "unique_host_account_per_application",
  },
);

export const HostAccountModel = model<HostAccountDocument>(
  "HostAccount",
  hostAccountSchema,
);