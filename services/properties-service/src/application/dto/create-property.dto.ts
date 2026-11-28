import type {
  PropertyBasicDetails,
  PropertyLocation,
  PropertyPricing,
} from "../../domain/entities/property.entity.js";

export interface CreatePropertyDTO {
  basicDetails: PropertyBasicDetails;
  location: PropertyLocation;
  amenities: string[];
  pricing: PropertyPricing;
}

export type UpdatePropertyDTO = CreatePropertyDTO;