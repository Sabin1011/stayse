import type { Property } from "../../domain/entities/property.entity.js";
import type { PropertyStatus } from "../../domain/enums/property-status.enum.js";

export interface PropertySearchBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface PublishedPropertyFilters {
  city?: string;
  destination?: string;
  placeBounds?: PropertySearchBounds;
  countryCode?: string;
  propertyType?: string;
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
  amenities?: string[];
  bounds?: PropertySearchBounds;
}

export interface HostPropertyPage {
  properties: Property[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  counts: { all: number; drafts: number; published: number };
}

export interface PropertyRepository {
  create(property: Property): Promise<Property>;

  update(property: Property, expectedUpdatedAt?: Date): Promise<Property>;

  findById(id: string): Promise<Property | null>;

  findByIdAndHostId(
    id: string,
    hostId: string,
  ): Promise<Property | null>;

  findByHostId(
    hostId: string,
    status?: PropertyStatus,
  ): Promise<Property[]>;

  findHostPropertyPage(input: {
    hostId: string;
    status?: PropertyStatus;
    page: number;
    limit: number;
  }): Promise<HostPropertyPage>;

  delete(id: string, hostId: string): Promise<boolean>;

  findByStatus(status: PropertyStatus): Promise<Property[]>;

  updateReview(property: Property, revisionId?: string, expectedUpdatedAt?: Date): Promise<Property>;

  findPublished(ids?: string[]): Promise<Property[]>;

findPublishedById(id: string): Promise<Property | null>;

searchPublished(filters: PublishedPropertyFilters): Promise<Property[]>;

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
