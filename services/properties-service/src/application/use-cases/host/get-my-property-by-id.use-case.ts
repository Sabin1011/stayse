
import type { PropertyRepository } from "../../interfaces/property.repository.js";

export class GetMyPropertyByIdUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute(input: {
    propertyId: string;
    hostId: string;
  }) {
    return this.propertyRepository.findByIdAndHostId(
      input.propertyId,
      input.hostId,
    );
  }
}
