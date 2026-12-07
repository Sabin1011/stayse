
export type PropertyStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "CHANGES_REQUESTED"
  | "REJECTED"
  | "PUBLISHED";

export type PropertyType =
  | "APARTMENT"
  | "HOUSE"
  | "VILLA"
  | "HOMESTAY"
  | "HOTEL"
  | "RESORT"
  | "CABIN"
  | "COTTAGE"
  | "GUESTHOUSE";

export type RentalModel =
  | "ENTIRE_PLACE"
  | "PRIVATE_ROOM"
  | "SHARED_ROOM";

export type PropertyStyle =
  | "NATURE_RETREAT"
  | "LUXURY"
  | "BUDGET"
  | "FAMILY_FRIENDLY"
  | "TRADITIONAL"
  | "MODERN"
  | "FARM_STAY";

export type SuitableFor =
  | "COUPLES"
  | "FAMILIES"
  | "SOLO_TRAVELERS"
  | "GROUPS"
  | "REMOTE_WORK"
  | "PET_OWNERS";

export type SurroundingFeature =
  | "MOUNTAIN_VIEW"
  | "FOREST"
  | "BEACH"
  | "LAKE"
  | "RIVER"
  | "CITY_CENTER"
  | "QUIET_AREA"
  | "GARDEN";

export interface PropertyImage {
  id: string;
  imageUrl: string;
  publicId: string;
  uploadedAt: string;
}

export interface PropertyBasicDetails {
  title: string;
  description: string;
  propertyType: PropertyType;
  rentalModel?: RentalModel;
  guestCapacity: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  highlights: string[];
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
  geo?: PropertyPoint;
}

export interface PropertyPoint {
  type: "Point";
  coordinates: [longitude: number, latitude: number];
}

export type PropertyAddress = Pick<
  PropertyLocation,
  "addressLine" | "city" | "state" | "postalCode" | "countryCode"
>;

export interface PropertyLocationResult {
  id: number;
  label: string;
  point: PropertyPoint;
  address: Partial<PropertyAddress>;
}

export interface PropertyFeatures {
  propertyStyles: PropertyStyle[];
  suitableFor: SuitableFor[];
  surroundings: SurroundingFeature[];
}

export interface PropertyConnectivity {
  wifiAvailable?: boolean;
  workspaceAvailable?: boolean;
}

export interface PropertyAccessibility {
  wheelchairAccessible?: boolean;
  liftAvailable?: boolean;
  stepFreeAccess?: boolean;
}

export interface PropertyPricing {
  pricePerNight: number;
  cleaningFee: number;
  currency: string;
  baseGuestCount?: number;
  extraGuestFee?: number;
}

export interface HouseRules {
  checkInFrom?: string;
  checkOutBy?: string;
  petsAllowed?: boolean;
  smokingAllowed?: boolean;
  partiesAllowed?: boolean;
  additionalRules?: string[];
}

export type ComplaintCategory = "CLEANLINESS" | "MISSING_AMENITY" | "CHECK_IN" | "NOISE" | "SAFETY" | "OTHER";
export type ComplaintAction = "FIX_ISSUE" | "PARTIAL_REFUND" | "ESCALATE_TO_ADMIN";

export interface ComplaintPolicy {
  category: ComplaintCategory;
  allowedActions: ComplaintAction[];
  maxRefundMinor?: number;
}

export interface PropertyDetails {
  basicDetails: PropertyBasicDetails;
  location: PropertyLocation;
  features?: PropertyFeatures;
  connectivity?: PropertyConnectivity;
  accessibility?: PropertyAccessibility;
  amenities: string[];
  pricing: PropertyPricing;
  houseRules?: HouseRules | null;
  complaintPolicies?: ComplaintPolicy[];
}

export interface PropertyData extends PropertyDetails {
  id: string | null;
  hostId: string;
  images: PropertyImage[];
  status: PropertyStatus;
  review?: PropertyReview | null;
  revision?: {
    id: string;
    status: "PENDING_REVIEW" | "CHANGES_REQUESTED";
    details: PropertyDetails;
  } | null;
  revisionReview?: PropertyReview | null;
  createdAt: string;
  updatedAt: string;
}

export interface PropertyRecord {
  props: PropertyData;
}

export interface PropertyRequest {
  basicDetails: PropertyBasicDetails;
  location: PropertyLocation;
  features: PropertyFeatures;
  connectivity: PropertyConnectivity;
  accessibility: PropertyAccessibility;
  amenities: string[];
  pricing: PropertyPricing;
  houseRules?: HouseRules | null;
  complaintPolicies?: ComplaintPolicy[];
}

export interface PropertyReview {
  reviewedByUserId: string;
  reviewedAt: string;
  reviewNote: string | null;
}

export interface GetMyPropertiesResponse {
  properties: PropertyRecord[];
  total: number;
}

export interface GetMyPropertiesPageResponse extends GetMyPropertiesResponse {
  page: number;
  limit: number;
  totalPages: number;
  counts: { all: number; drafts: number; published: number };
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

export interface PublicPropertyFilters {
  bounds?: string;
  destination?: string;
  placeBounds?: string;
  countryCode?: string;
  city?: string;
  propertyType?: PropertyType;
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
