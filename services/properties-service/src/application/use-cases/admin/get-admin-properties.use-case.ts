import type { PropertyRepository } from "../../interfaces/property.repository.js";
import type { PropertyStatus } from "../../../domain/enums/property-status.enum.js";

interface GetAdminPropertiesInput {
  status?: PropertyStatus;
  page: number;
  limit: number;
}

export class GetAdminPropertiesUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute({
    status,
    page,
    limit,
  }: GetAdminPropertiesInput) {
    const [result, counts] = await Promise.all([
      this.propertyRepository.findAdminPropertiesPaginated(
        status,
        page,
        limit,
      ),
      this.propertyRepository.getAdminPropertyStatusCounts(),
    ]);

    const totalProperties = Object.values(counts).reduce(
      (sum, count) => sum + count,
      0,
    );

    return {
      properties: result.properties,
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit),
      counts: {
        total: totalProperties,
        pending: counts.PENDING_REVIEW,
        approved: counts.PUBLISHED,
        rejected: counts.REJECTED,
        changesRequested: counts.CHANGES_REQUESTED,
      },
    };
  }
}