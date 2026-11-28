import type { PropertyRepository } from "../../interfaces/property.repository.js";

interface SearchPublishedPropertiesInput {
  city?: string;
  propertyType?: string;
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
  amenities?: string[];
}

export class SearchPublishedPropertiesUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute(input: SearchPublishedPropertiesInput) {
    return this.propertyRepository.searchPublished(input);
  }
}