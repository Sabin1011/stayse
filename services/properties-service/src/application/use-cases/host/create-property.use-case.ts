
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

      ...(input.data.features !== undefined && {
        features: input.data.features,
      }),

      ...(input.data.connectivity !== undefined && {
        connectivity: input.data.connectivity,
      }),

      ...(input.data.accessibility !== undefined && {
        accessibility: input.data.accessibility,
      }),

      pricing: input.data.pricing,
      houseRules: input.data.houseRules,
      complaintPolicies: input.data.complaintPolicies,

      images: [],

      status: PropertyStatus.DRAFT,

      createdAt: now,
      updatedAt: now,
    });

    return this.propertyRepository.create(property);
  }
}
