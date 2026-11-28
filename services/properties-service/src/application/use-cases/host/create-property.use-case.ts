
import type { PropertyRepository } from "../../interfaces/property.repository.js";
import type { CreatePropertyDTO } from "../../dto/create-property.dto.js";

import { Property } from "../../../domain/entities/property.entity.js";
import { PropertyStatus } from "../../../domain/enums/property-status.enum.js";

export class CreatePropertyUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute(input: {
    hostId: string;
    data: CreatePropertyDTO;
  }): Promise<Property> {
    const now = new Date();

    const property = new Property({
      id: null,
      hostId: input.hostId,

      basicDetails: input.data.basicDetails,
      location: input.data.location,
      amenities: input.data.amenities,
      pricing: input.data.pricing,

      images: [],

      status: PropertyStatus.DRAFT,

      createdAt: now,
      updatedAt: now,
    });

    return this.propertyRepository.create(property);
  }
}
