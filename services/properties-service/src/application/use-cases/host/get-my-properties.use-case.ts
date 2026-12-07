import type { PropertyRepository } from "../../interfaces/property.repository.js";
import type { PropertyStatus } from "../../../domain/enums/property-status.enum.js";

export class GetMyPropertiesUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute(input: {
    hostId: string;
    status?: PropertyStatus;
  }) {
    return this.propertyRepository.findByHostId(
      input.hostId,
      input.status,
    );
  }

  async getPage(input: {
    hostId: string;
    status?: PropertyStatus;
    page: number;
    limit: number;
  }) {
    return this.propertyRepository.findHostPropertyPage(input);
  }
}