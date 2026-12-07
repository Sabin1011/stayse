
import type { PropertyRepository } from "../../interfaces/property.repository.js";
import { PropertyStatus } from "../../../domain/enums/property-status.enum.js";
import { PropertyError } from "../../../domain/errors/property.error.js";
import type { UpdatePropertyDTO } from "../../dto/create-property.dto.js";

export class UpdatePropertyUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute(input: {
    propertyId: string;
    hostId: string;
    data: UpdatePropertyDTO;
    expectedUpdatedAt?: string;
  }) {
    const property =
      await this.propertyRepository.findByIdAndHostId(
        input.propertyId,
        input.hostId,
      );

    if (!property) {
      return null;
    }

    const expectedUpdatedAt = property.props.updatedAt;
    if (input.expectedUpdatedAt && input.expectedUpdatedAt !== expectedUpdatedAt.toISOString()) {
      throw new PropertyError("This listing changed while you were editing. Reload it before saving.");
    }

    if (property.props.status === PropertyStatus.PUBLISHED) {
      property.submitRevision(input.data);
    } else {
      property.updateDetails(input.data);
    }

    return this.propertyRepository.update(property, expectedUpdatedAt);
  }
}
