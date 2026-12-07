export interface HostPropertySummary {
  propertyId: string;
  hostId: string;
  title: string;
  city: string;
  state: string;
  coverImageUrl: string | null;
}

export interface HostPropertiesGateway {
  getMyProperties(
    hostId: string,
    authorization: string,
  ): Promise<HostPropertySummary[]>;
}