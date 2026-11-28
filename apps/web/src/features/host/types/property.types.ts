


export type PropertyStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "CHANGES_REQUESTED"
  | "REJECTED"
  | "PUBLISHED";

export interface PropertyImage {
  id: string;
  imageUrl: string;
  publicId: string;
  uploadedAt: string;
}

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
  };
}

export interface PropertyPricing {
  pricePerNight: number;
  cleaningFee: number;
  currency: string;
}

export interface PropertyData {
  id: string | null;
  hostId: string;
  basicDetails: PropertyBasicDetails;
  location: PropertyLocation;
  amenities: string[];
  pricing: PropertyPricing;
  images: PropertyImage[];
  status: PropertyStatus;
  review?: PropertyReview | null;
  createdAt: string;
  updatedAt: string;
}

// The backend serializes the Property entity with its data under props.
export interface PropertyRecord {
  props: PropertyData;
}

export interface PropertyRequest {
  basicDetails: PropertyBasicDetails;
  location: PropertyLocation;
  amenities: string[];
  pricing: PropertyPricing;
}

export interface GetMyPropertiesResponse {
  properties: PropertyRecord[];
  total: number;
}

export interface GetPropertyResponse {
  property: PropertyRecord;
}

export interface CreatePropertyResponse {
  message: string;
  property: PropertyRecord;
}

export interface PropertyImageResponse {
  message: string;
  images: PropertyImage[];
}
export interface PropertyReview {
  reviewedByUserId: string;
  reviewedAt: string;
  reviewNote: string | null;
}

export interface PublicPropertyFilters {
  city?: string;
  propertyType?: string;
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
  amenities?: string[];
}

export interface GetPublishedPropertiesResponse {
  properties: PropertyRecord[];
  total: number;
}

export interface GetPublishedPropertyResponse {
  property: PropertyRecord;
}