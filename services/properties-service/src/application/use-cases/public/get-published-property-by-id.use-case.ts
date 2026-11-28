import type { PropertyRepository } from "../../interfaces/property.repository.js";

export class GetPublishedPropertyByIdUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute(propertyId: string) {
    return this.propertyRepository.findPublishedById(propertyId);
  }
}