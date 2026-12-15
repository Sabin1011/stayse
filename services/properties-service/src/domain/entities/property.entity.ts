import { randomUUID } from "node:crypto";

import { PropertyStatus } from "../enums/property-status.enum.js";
import { PropertyError } from "../errors/property.error.js";
import {
  validateComplaintPolicies,
  type ComplaintPolicy,
  type HouseRules,
} from "../policies/property-policy.js";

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

export interface PropertyDetails {
  basicDetails: PropertyBasicDetails;
  location: PropertyLocation;
  amenities: string[];
  features?: PropertyFeatures;
  connectivity?: PropertyConnectivity;
  accessibility?: PropertyAccessibility;
  pricing: PropertyPricing;
  houseRules?: HouseRules | null | undefined;
  complaintPolicies?: ComplaintPolicy[] | undefined;
}

export interface PropertyRevision {
  id: string;
  status: PropertyStatus.PENDING_REVIEW | PropertyStatus.CHANGES_REQUESTED;
  details: PropertyDetails;
}

function sameAddress(left: PropertyLocation, right: PropertyLocation): boolean {
  return left.addressLine.trim() === right.addressLine.trim() &&
    left.city.trim() === right.city.trim() &&
    left.state.trim() === right.state.trim() &&
    left.postalCode.trim() === right.postalCode.trim() &&
    left.countryCode.toUpperCase() === right.countryCode.toUpperCase();
}

function locationPoint(location: PropertyLocation) {
  return location.geo?.coordinates ??
    (location.coordinates && [location.coordinates.longitude, location.coordinates.latitude]);
}

export interface PropertyProps extends PropertyDetails {
  id: string | null;
  hostId: string;
  images: PropertyImage[];

  review?: PropertyReview | null;
  revision?: PropertyRevision | null;
  revisionReview?: PropertyReview | null;
  status: PropertyStatus;

  createdAt: Date;
  updatedAt: Date;
}

export class Property {
  constructor(public readonly props: PropertyProps) {
    validateComplaintPolicies(props.complaintPolicies);
  }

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

  updateDetails(input: PropertyDetails): void {
    this.ensureEditable();
    Object.assign(this.props, this.mergeDetails(input, this.props));
    this.props.updatedAt = new Date();
  }

  submitRevision(input: PropertyDetails): void {
    if (this.props.status !== PropertyStatus.PUBLISHED) {
      throw new PropertyError("Only published properties can submit revisions");
    }
    if (this.props.revision?.status === PropertyStatus.PENDING_REVIEW) {
      throw new PropertyError("This listing already has changes pending review");
    }

    const previous = this.props.revision?.details ?? this.props;
    const location = !locationPoint(input.location) && sameAddress(input.location, previous.location)
      ? previous.location
      : input.location;
    const details = this.mergeDetails({ ...input, location }, previous);
    this.validateSubmission(details);

    this.props.revision = { id: randomUUID(), status: PropertyStatus.PENDING_REVIEW, details };
    this.props.revisionReview = null;
    this.props.updatedAt = new Date();
  }

  private mergeDetails(input: PropertyDetails, previous: PropertyDetails): PropertyDetails {
    const complaintPolicies = input.complaintPolicies ?? previous.complaintPolicies;
    if (input.complaintPolicies === undefined
      && input.pricing.currency !== previous.pricing.currency
      && complaintPolicies?.some(({ maxRefundMinor }) => maxRefundMinor !== undefined)) {
      throw new PropertyError("Set the complaint refund caps again when changing the property currency.");
    }

    validateComplaintPolicies(complaintPolicies);
    return {
      basicDetails: input.basicDetails,
      location: input.location,
      amenities: input.amenities,
      features: input.features ?? previous.features ?? {
        propertyStyles: [],
        suitableFor: [],
        surroundings: [],
      },
      connectivity: { ...previous.connectivity, ...input.connectivity },
      accessibility: { ...previous.accessibility, ...input.accessibility },
      pricing: input.pricing,
      houseRules: input.houseRules === undefined ? previous.houseRules : input.houseRules,
      complaintPolicies,
    };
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

    this.validateSubmission(this.props);
    this.props.status = PropertyStatus.PENDING_REVIEW;
    this.props.updatedAt = new Date();
  }

  private validateSubmission({ basicDetails, location, pricing }: PropertyDetails): void {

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

    if (this.props.images.length === 0) {
      throw new PropertyError(
        "Upload at least one property image before submission",
      );
    }

  }

  reviewByAdmin(
    adminUserId: string,
    action: "APPROVE" | "REQUEST_CHANGES" | "REJECT",
    note?: string,
    revisionId?: string,
  ): void {
    const revision = this.props.revision;
    if (revisionId && (
      this.props.status !== PropertyStatus.PUBLISHED ||
      revision?.status !== PropertyStatus.PENDING_REVIEW ||
      revision.id !== revisionId
    )) {
      throw new PropertyError("The listing revision has changed. Reload the property before reviewing it.");
    }

    if (!revisionId && this.props.status !== PropertyStatus.PENDING_REVIEW) {
      throw new PropertyError("Only properties pending review can be reviewed");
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

    if (revisionId && revision) {
      if (action === "APPROVE") Object.assign(this.props, revision.details);
      this.props.revision = action === "REQUEST_CHANGES"
        ? { ...revision, status: PropertyStatus.CHANGES_REQUESTED }
        : null;
    } else {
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
    }

    const review = {
      reviewedByUserId: adminUserId,
      reviewedAt: new Date(),
      reviewNote: note?.trim() || null,
    };

    if (revisionId) this.props.revisionReview = review;
    else this.props.review = review;

    this.props.updatedAt = new Date();
  }
}