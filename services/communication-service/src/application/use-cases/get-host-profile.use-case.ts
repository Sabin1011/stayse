import type { PropertyGateway } from "../interfaces/property.gateway.js";
import type { UserGateway } from "../interfaces/user.gateway.js";

export class GetHostProfile {
  constructor(
    private readonly properties: PropertyGateway,
    private readonly users: UserGateway,
  ) {}

  async execute(propertyId: string) {
    const { hostId } = await this.properties.getPropertyHost(propertyId);
    return this.users.getUserById(hostId);
  }
}
