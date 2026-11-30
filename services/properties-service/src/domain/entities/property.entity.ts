import { PropertyStatus } from "../enums/property-status.enum.js";
import { PropertyError } from "../errors/property.error.js";

import type { PropertyType } from "../enums/property-type.enum.js";
import type { RentalModel } from "../enums/property-type.enum.js";
import type { PropertyStyle } from "../enums/property-type.enum.js";
import type { SuitableFor } from "../enums/property-type.enum.js";
import type { SurroundingFeature } from "../enums/property-type.enum.js";

export interface PropertyBasicDetails {
  title: string;
  description: string;
  propertyType: PropertyType | string;
  rentalModel?: RentalModel | undefined;
  guestCapacity: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  highlights?: string[] | undefined;
}

export interface GeoJSONPoint {
  type: "Point";
  coordinates: [number, number]; // [longitude, latitude]
}

export interface PropertyLocation {
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;

  // Legacy format: retained for existing records.
  coordinates?: {
    latitude: number;
    longitude: number;
  } | undefined;

  // New canonical format.
  geo?: GeoJSONPoint | undefined ;
}

export interface PropertyFeatures {
  propertyStyles: PropertyStyle[];
  suitableFor: SuitableFor[];
  surroundings: SurroundingFeature[];
}

export interface PropertyConnectivity {
  wifiAvailable?: boolean | undefined;
  workspaceAvailable?: boolean | undefined;
}

export interface PropertyAccessibility {
  wheelchairAccessible?: boolean | undefined;
  liftAvailable?: boolean | undefined;
  stepFreeAccess?: boolean | undefined;
}

export interface PropertyPricing {
  pricePerNight: number;
  cleaningFee: number;
  currency: string;
  baseGuestCount?: number | undefined;
  extraGuestFee?: number | undefined;
}

export interface PropertyImage {
  id: string;
  imageUrl: string;
  publicId: string;
  uploadedAt: Date;
  caption?: string | undefined;
  category?: string | undefined;
  displayOrder?: number | undefined;
  isPrimary?: boolean | undefined;
}

export interface PropertyReview {
  reviewedByUserId: string;
  reviewedAt: Date;
  reviewNote: string | null;
}

export interface PropertyProps {
  id: string | null;
  hostId: string;

  basicDetails: PropertyBasicDetails;
  location: PropertyLocation;
  amenities: string[];
  features?: PropertyFeatures;
  connectivity?: PropertyConnectivity;
  accessibility?: PropertyAccessibility;
  pricing: PropertyPricing;
  images: PropertyImage[];

  review?: PropertyReview | null;
  status: PropertyStatus;

  createdAt: Date;
  updatedAt: Date;
}

export class Property {
  constructor(public readonly props: PropertyProps) {}

  private ensureEditable(): void {
    if (
      this.props.status !== PropertyStatus.DRAFT &&
      this.props.status !== PropertyStatus.CHANGES_REQUESTED
    ) {
      throw new PropertyError(
        "Only draft or changes-requested properties can be modified",
      );
    }
  }

updateDetails(input: {
  basicDetails: PropertyBasicDetails;
  location: PropertyLocation;
  amenities: string[];
  features?: PropertyFeatures;
  connectivity?: PropertyConnectivity;
  accessibility?: PropertyAccessibility;
  pricing: PropertyPricing;
}): void {
  this.ensureEditable();

  this.props.basicDetails = input.basicDetails;
  this.props.location = input.location;
  this.props.amenities = input.amenities;

  // Preserve existing values when optional fields are omitted.
  // Explicit empty arrays are accepted and can clear selections.
  this.props.features =
    input.features ??
    this.props.features ?? {
      propertyStyles: [],
      suitableFor: [],
      surroundings: [],
    };

  // Preserve existing connectivity settings.
  // Explicit false values are retained.
  this.props.connectivity = input.connectivity
    ? {
        ...this.props.connectivity,
        ...input.connectivity,
      }
    : this.props.connectivity ?? {};

  this.props.accessibility = input.accessibility
    ? {
        ...this.props.accessibility,
        ...input.accessibility,
      }
    : this.props.accessibility ?? {};

  this.props.pricing = input.pricing;

  this.props.updatedAt = new Date();
}

  addImage(image: PropertyImage): void {
    this.ensureEditable();

    if (this.props.images.length >= 20) {
      throw new PropertyError("Maximum 20 property images allowed");
    }

    const displayOrder = this.props.images.length;

    this.props.images.push({
      ...image,
      displayOrder,
      isPrimary: this.props.images.length === 0,
    });

    this.props.updatedAt = new Date();
  }

  removeImage(imageId: string): PropertyImage {
    this.ensureEditable();

    const imageIndex = this.props.images.findIndex(
      (image) => image.id === imageId,
    );

    if (imageIndex === -1) {
      throw new PropertyError("Property image not found");
    }

    const [removedImage] = this.props.images.splice(imageIndex, 1);

    if (!removedImage) {
      throw new Error("Property image not found");
    }

    this.props.images.forEach((image, index) => {
      image.displayOrder = index;
      image.isPrimary = index === 0;
    });

    this.props.updatedAt = new Date();

    return removedImage;
  }

  submitForReview(): void {
    this.ensureEditable();

    const { basicDetails, location, pricing, images } = this.props;

    if (
      !basicDetails.title.trim() ||
      !basicDetails.description.trim() ||
      !basicDetails.propertyType.trim()
    ) {
      throw new PropertyError(
        "Complete all basic property details before submission",
      );
    }

    if (
      basicDetails.guestCapacity < 1 ||
      basicDetails.guestCapacity > 50 ||
      basicDetails.bedrooms < 0 ||
      basicDetails.beds < 1 ||
      basicDetails.bathrooms < 0
    ) {
      throw new PropertyError(
        "Enter valid guest capacity, bedrooms, beds and bathrooms",
      );
    }

    if (
      !location.addressLine.trim() ||
      !location.city.trim() ||
      !location.state.trim() ||
      !location.postalCode.trim() ||
      !location.countryCode.trim()
    ) {
      throw new PropertyError(
        "Complete the property location before submission",
      );
    }

    if (
      !Number.isFinite(pricing.pricePerNight) ||
      pricing.pricePerNight <= 0 ||
      !Number.isFinite(pricing.cleaningFee) ||
      pricing.cleaningFee < 0 ||
      (pricing.extraGuestFee !== undefined &&
        pricing.extraGuestFee < 0)
    ) {
      throw new PropertyError(
        "Enter valid property pricing before submission",
      );
    }

    if (images.length === 0) {
      throw new PropertyError(
        "Upload at least one property image before submission",
      );
    }

    this.props.status = PropertyStatus.PENDING_REVIEW;
    this.props.updatedAt = new Date();
  }

  reviewByAdmin(
    adminUserId: string,
    action: "APPROVE" | "REQUEST_CHANGES" | "REJECT",
    note?: string,
  ): void {
    if (this.props.status !== PropertyStatus.PENDING_REVIEW) {
      throw new PropertyError(
        "Only properties pending review can be reviewed",
      );
    }

    if (!adminUserId.trim()) {
      throw new PropertyError("Admin user ID is required");
    }

    if (
      (action === "REQUEST_CHANGES" || action === "REJECT") &&
      !note?.trim()
    ) {
      throw new PropertyError(
        "A review note is required for this action",
      );
    }

    switch (action) {
      case "APPROVE":
        this.props.status = PropertyStatus.PUBLISHED;
        break;
      case "REQUEST_CHANGES":
        this.props.status = PropertyStatus.CHANGES_REQUESTED;
        break;
      case "REJECT":
        this.props.status = PropertyStatus.REJECTED;
        break;
    }

    this.props.review = {
      reviewedByUserId: adminUserId,
      reviewedAt: new Date(),
      reviewNote: note?.trim() || null,
    };

    this.props.updatedAt = new Date();
  }
}