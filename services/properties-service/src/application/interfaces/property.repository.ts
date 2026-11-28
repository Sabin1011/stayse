
import type { Property } from "../../domain/entities/property.entity.js";
import type { PropertyStatus } from "../../domain/enums/property-status.enum.js";

export interface PropertyRepository {
  create(property: Property): Promise<Property>;

  update(property: Property): Promise<Property>;

  findById(id: string): Promise<Property | null>;

  findByIdAndHostId(
    id: string,
    hostId: string,
  ): Promise<Property | null>;

  findByHostId(
    hostId: string,
    status?: PropertyStatus,
  ): Promise<Property[]>;

  delete(id: string, hostId: string): Promise<boolean>;

  findByStatus(status: PropertyStatus): Promise<Property[]>;

  updateReview(property: Property): Promise<Property>;

  findPublished(): Promise<Property[]>;

findPublishedById(id: string): Promise<Property | null>;

searchPublished(filters: {
  city?: string;
  propertyType?: string;
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
  amenities?: string[];
}): Promise<Property[]>;

findByStatusPaginated(
  status: PropertyStatus,
  page: number,
  limit: number,
): Promise<{
  properties: Property[];
  total: number;
}>;

findAdminPropertiesPaginated(
  status: PropertyStatus | undefined,
  page: number,
  limit: number,
): Promise<{
  properties: Property[];
  total: number;
}>;

getAdminPropertyStatusCounts(): Promise<
  Record<
    | PropertyStatus.PENDING_REVIEW
    | PropertyStatus.PUBLISHED
    | PropertyStatus.REJECTED
    | PropertyStatus.CHANGES_REQUESTED,
    number
  >
>;

}
