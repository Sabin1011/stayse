import type { PropertyRepository } from "../../interfaces/property.repository.js";
import { PropertyStatus } from "../../../domain/enums/property-status.enum.js";

interface GetPendingPropertiesInput {
  page: number;
  limit: number;
}

export class GetPendingPropertiesUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute({ page, limit }: GetPendingPropertiesInput) {
    const result = await this.propertyRepository.findByStatusPaginated(
      PropertyStatus.PENDING_REVIEW,
      page,
      limit,
    );

    return {
      properties: result.properties,
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit),
    };
  }
}