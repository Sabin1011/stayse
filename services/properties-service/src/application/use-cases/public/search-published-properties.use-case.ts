import type { PropertyRepository, PublishedPropertyFilters } from "../../interfaces/property.repository.js";

export class SearchPublishedPropertiesUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute(input: PublishedPropertyFilters) {
    return this.propertyRepository.searchPublished(input);
  }
}