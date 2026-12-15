import type { PropertyRepository } from "../../interfaces/property.repository.js";

export class GetPublishedPropertiesUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute() {
    return this.propertyRepository.findPublished();
  }
}