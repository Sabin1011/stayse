import type {
  HostPropertiesGateway,
  HostPropertySummary,
} from "../../application/interfaces/host-properties.gateway.js";

import { BookingError } from "../../domain/errors/booking.error.js";

interface PropertiesApiResponse {
  properties?: Array<{
    props?: {
      id?: string | null;
      hostId?: string;
      basicDetails?: {
        title?: string;
      };
      location?: {
        city?: string;
        state?: string;
      };
      images?: Array<{
        imageUrl?: string;
      }>;
    };
  }>;
  total?: number;
}

export class HttpHostPropertiesGateway
  implements HostPropertiesGateway
{
  constructor(
    private readonly baseUrl =
      process.env.PROPERTIES_SERVICE_URL ??
      "http://properties-service:3001",
    private readonly timeoutMs = 5000,
  ) {}

  async getMyProperties(
    hostId: string,
    authorization: string,
  ): Promise<HostPropertySummary[]> {
    let response: Response;

    try {
      response = await fetch(
        `${this.baseUrl.replace(/\/+$/, "")}/properties/me`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
            Authorization: authorization,
          },
          signal: AbortSignal.timeout(this.timeoutMs),
        },
      );
    } catch {
      throw new BookingError(
        "Properties Service is currently unavailable",
        "PROPERTY_SERVICE_UNAVAILABLE",
      );
    }

    if (!response.ok) {
      throw new BookingError(
        "Unable to retrieve host properties from Properties Service",
        "PROPERTY_SERVICE_ERROR",
      );
    }

    let body: PropertiesApiResponse;

    try {
      body = (await response.json()) as PropertiesApiResponse;
    } catch {
      throw new BookingError(
        "Invalid response received from Properties Service",
        "INVALID_PROPERTY_RESPONSE",
      );
    }

    if (!Array.isArray(body.properties)) {
      throw new BookingError(
        "Properties Service returned an invalid properties list",
        "INVALID_PROPERTY_RESPONSE",
      );
    }

    return body.properties.map((record) => {
      const property = record.props;

      if (
        !property ||
        typeof property.id !== "string" ||
        typeof property.hostId !== "string" ||
        typeof property.basicDetails?.title !== "string" ||
        typeof property.location?.city !== "string" ||
        typeof property.location?.state !== "string"
      ) {
        throw new BookingError(
          "Properties Service returned incomplete property data",
          "INVALID_PROPERTY_RESPONSE",
        );
      }

      // Do not accept properties belonging to another host.
      if (property.hostId !== hostId) {
        throw new BookingError(
          "Properties Service returned a property with invalid ownership",
          "INVALID_PROPERTY_RESPONSE",
        );
      }

      return {
        propertyId: property.id,
        hostId: property.hostId,
        title: property.basicDetails.title,
        city: property.location.city,
        state: property.location.state,
        coverImageUrl:
          typeof property.images?.[0]?.imageUrl === "string"
            ? property.images[0].imageUrl
            : null,
      };
    });
  }
}