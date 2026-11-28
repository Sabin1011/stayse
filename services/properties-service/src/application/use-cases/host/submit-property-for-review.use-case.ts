import type { PropertyRepository } from "../../interfaces/property.repository.js";

import { Property } from "../../../domain/entities/property.entity.js";

export class SubmitPropertyForReviewUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute(input: {
    propertyId: string;
    hostId: string;
  }): Promise<Property | null> {
    const property =
      await this.propertyRepository.findByIdAndHostId(
        input.propertyId,
        input.hostId,
      );

    if (!property) {
      return null;
    }

    property.submitForReview();

    return this.propertyRepository.update(property);
  }
}