
import type {
  PropertyBasicDetails,
  PropertyLocation,
  PropertyPricing,
  PropertyFeatures,
  PropertyConnectivity,
  PropertyAccessibility,
} from "../../domain/entities/property.entity.js";

export type CreatePropertyDTO = {
  basicDetails: PropertyBasicDetails;
  location: PropertyLocation;
  amenities: string[];
  features?: PropertyFeatures;
  connectivity?: PropertyConnectivity;
  accessibility?: PropertyAccessibility;
  pricing: PropertyPricing;
};

export type UpdatePropertyDTO = CreatePropertyDTO;
