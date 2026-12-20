import type { HostApplicationRepository } from "../../interfaces/host-application.repository.js";
import type { PropertyRepository } from "../../interfaces/property.repository.js";

export class GetUserHosting {
  constructor(
    private readonly properties: PropertyRepository,
    private readonly applications: HostApplicationRepository,
  ) {}

  async execute(hostId: string, page: number, limit: number) {
    const [listings, applications] = await Promise.all([
      this.properties.findHostPropertyPage({ hostId, page, limit }),
      this.applications.findByHostId(hostId),
    ]);
    return {
      ...listings,
      properties: listings.properties.map(({ props }) => ({
        id: props.id, title: props.basicDetails.title, city: props.location.city,
        status: props.status, createdAt: props.createdAt,
      })),
      applications: applications.map(({ props }) => ({
        id: props.id, status: props.status, createdAt: props.createdAt,
        submittedAt: props.submittedAt, verificationType: props.verificationType,
      })),
    };
  }
}
