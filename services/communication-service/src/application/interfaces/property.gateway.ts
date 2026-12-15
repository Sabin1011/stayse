export interface PropertyGateway {
  getPropertyHost(propertyId: string): Promise<{ propertyId: string; hostId: string }>;
}
