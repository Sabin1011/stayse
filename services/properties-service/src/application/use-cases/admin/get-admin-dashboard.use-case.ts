import type { HostApplicationRepository } from "../../interfaces/host-application.repository.js";
import type { PropertyRepository } from "../../interfaces/property.repository.js";

export class GetAdminDashboardUseCase {
  constructor(
    private readonly hostApplications: Pick<HostApplicationRepository, "getStatusCounts">,
    private readonly properties: Pick<PropertyRepository, "getAdminPropertyStatusCounts">,
  ) {}

  async execute() {
    const [hostApplications, propertyReviews] = await Promise.all([
      this.hostApplications.getStatusCounts(),
      this.properties.getAdminPropertyStatusCounts(),
    ]);

    return { hostApplications, propertyReviews };
  }
}
