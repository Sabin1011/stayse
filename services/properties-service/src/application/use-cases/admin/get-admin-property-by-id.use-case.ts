import type { PropertyRepository } from "../../interfaces/property.repository.js";

export class GetAdminPropertyByIdUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute(propertyId: string) {
    return this.propertyRepository.findById(propertyId);
  }
}