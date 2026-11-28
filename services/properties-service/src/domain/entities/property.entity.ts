
import { PropertyStatus } from "../enums/property-status.enum.js";

import { PropertyError } from "../errors/property.error.js";

export interface PropertyBasicDetails {
  title: string;
  description: string;
  propertyType: string;
  guestCapacity: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
}

export interface PropertyLocation {
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  } | undefined;
}

export interface PropertyPricing {
  pricePerNight: number;
  cleaningFee: number;
  currency: string;
}

export interface PropertyImage {
  id: string;
  imageUrl: string;
  publicId: string;
  uploadedAt: Date;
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
    pricing: PropertyPricing;
  }): void {
    this.ensureEditable();

    this.props.basicDetails = input.basicDetails;
    this.props.location = input.location;
    this.props.amenities = input.amenities;
    this.props.pricing = input.pricing;

    this.props.updatedAt = new Date();
  }

  addImage(image: PropertyImage): void {
    this.ensureEditable();

    if (this.props.images.length >= 20) {
      throw new PropertyError("Maximum 20 property images allowed");
    }

    this.props.images.push(image);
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

    const [removedImage] = this.props.images.splice(
      imageIndex,
      1,
    );

    if (!removedImage) {
      throw new Error("Property image not found");
    }

    this.props.updatedAt = new Date();

    return removedImage;
  }

submitForReview(): void {
  this.ensureEditable();

  const {
    basicDetails,
    location,
    pricing,
    images,
  } = this.props;

  // Validate basic details.
  if (
    !basicDetails.title.trim() ||
    !basicDetails.description.trim() ||
    !basicDetails.propertyType.trim()
  ) {
    throw new PropertyError(
      "Complete all basic property details before submission",
    );
  }

  // Validate guest and room details.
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

  // Validate location.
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

  // Validate pricing.
  if (
    !Number.isFinite(pricing.pricePerNight) ||
    pricing.pricePerNight <= 0 ||
    !Number.isFinite(pricing.cleaningFee) ||
    pricing.cleaningFee < 0
  ) {
    throw new PropertyError(
      "Enter valid property pricing before submission",
    );
  }

  // Require at least one image.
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
