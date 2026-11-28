
import { Types } from "mongoose";

import {
  Property,
  type PropertyProps,
  type PropertyReview,
} from "../../domain/entities/property.entity.js";

export interface PropertyPersistence {
  _id?: Types.ObjectId | string;
  hostId: string;
  basicDetails: PropertyProps["basicDetails"];
  location: PropertyProps["location"];
  amenities: string[];
  pricing: PropertyProps["pricing"];
  images: PropertyProps["images"];
  status: PropertyProps["status"];
  review?: PropertyReview | null;
  createdAt: Date;
  updatedAt: Date;
}

export type PersistedProperty =
  Omit<PropertyPersistence, "_id"> & {
    _id: Types.ObjectId | string;
  };

export class PropertyMapper {
  static toDomain(document: PersistedProperty): Property {
    return new Property({
      id: document._id.toString(),
      hostId: document.hostId,
      basicDetails: document.basicDetails,
      location: document.location,
      amenities: document.amenities,
      pricing: document.pricing,
      images: document.images,
      status: document.status,
      review: document.review ?? null,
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
      images: props.images,
      status: props.status,
      review: props.review ?? null,
    };
  }
}
