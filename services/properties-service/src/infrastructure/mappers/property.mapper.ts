
import { Types } from "mongoose";

import {
  Property,
  type PropertyProps,
  type PropertyReview,
  type PropertyRevision,
} from "../../domain/entities/property.entity.js";

import { PropertyStatus } from "../../domain/enums/property-status.enum.js";

export interface PropertyPersistence {
  _id?: Types.ObjectId | string;
  hostId: string;
  basicDetails: PropertyProps["basicDetails"];
  location: PropertyProps["location"];
  amenities: string[];
  pricing: PropertyProps["pricing"];
  houseRules?: PropertyProps["houseRules"];
  complaintPolicies?: PropertyProps["complaintPolicies"];
  images: PropertyProps["images"];
  status: PropertyProps["status"];
  review?: PropertyReview | null;
  revision?: PropertyRevision | null;
  revisionReview?: PropertyReview | null;
  pendingLocationChange?: { id: string; location: PropertyProps["location"] } | null;
  locationReview?: PropertyReview | null;
  features?: PropertyProps["features"];
  connectivity?: PropertyProps["connectivity"];
  accessibility?: PropertyProps["accessibility"];
  createdAt: Date;
  updatedAt: Date;
}

export type PersistedProperty =
  Omit<PropertyPersistence, "_id"> & {
    _id: Types.ObjectId | string;
  };

export class PropertyMapper {
  static toDomain(document: PersistedProperty): Property {
    const details = {
      basicDetails: document.basicDetails,
      location: document.location,
      amenities: document.amenities,
      pricing: document.pricing,
      ...(document.houseRules !== undefined && { houseRules: document.houseRules }),
      ...(document.complaintPolicies !== undefined && { complaintPolicies: document.complaintPolicies }),
      features: document.features ?? { propertyStyles: [], suitableFor: [], surroundings: [] },
      connectivity: document.connectivity ?? {},
      accessibility: document.accessibility ?? {},
    };
    const legacyProposal = document.pendingLocationChange;
    const revision = document.revision ?? (legacyProposal && {
      id: legacyProposal.id,
      status: PropertyStatus.PENDING_REVIEW as const,
      details: { ...details, location: legacyProposal.location },
    });
    const revisionReview = document.revisionReview === undefined
      ? document.locationReview
      : document.revisionReview;

    return new Property({
      ...details,
      id: document._id.toString(),
      hostId: document.hostId,
      images: document.images,
      status: document.status,
      review: document.review ?? null,
      ...(revision && { revision }),
      ...(revisionReview && { revisionReview }),
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    });
  }

  static toPersistence(
    property: Property,
  ): Omit<PropertyPersistence, "_id" | "createdAt" | "updatedAt"> {
    const props = property.props;

    return {
      hostId: props.hostId,
      basicDetails: props.basicDetails,
      location: props.location,
      amenities: props.amenities,
      pricing: props.pricing,
      ...(props.houseRules !== undefined && { houseRules: props.houseRules }),
      ...(props.complaintPolicies !== undefined && { complaintPolicies: props.complaintPolicies }),
      images: props.images,
      status: props.status,
      review: props.review ?? null,
      ...(props.revision !== undefined && { revision: props.revision }),
      ...(props.revisionReview !== undefined && { revisionReview: props.revisionReview }),
      features: props.features ?? {
        propertyStyles: [],
        suitableFor: [],
        surroundings: [],
      },
      connectivity: props.connectivity ?? {},
      accessibility: props.accessibility ?? {},
    };
  }
}
