import { HttpStatus } from "../../shared/http-status.enum.js";
import type {
  PropertyBookingGateway,
  BookableProperty,
} from "../../application/interfaces/property-booking.gateway.js";

import { BookingError } from "../../domain/errors/booking.error.js";

interface PropertyApiResponse {
  property?: {
    props?: {
      id?: string | null;
      hostId?: string;
      status?: string;
      basicDetails?: {
        guestCapacity?: number;
      };
      pricing?: {
        pricePerNight?: number;
        cleaningFee?: number;
        currency?: string;
      };
    };
    id?: string | null;
    hostId?: string;
    status?: string;
    basicDetails?: {
      guestCapacity?: number;
    };
    pricing?: {
      pricePerNight?: number;
      cleaningFee?: number;
      currency?: string;
    };
  };
}

export class HttpPropertyBookingGateway implements PropertyBookingGateway {
  constructor(
    private readonly baseUrl =
      process.env.PROPERTIES_SERVICE_URL ?? "http://properties-service:3001",
    private readonly timeoutMs = 5000,
  ) {}

  async getBookableProperty(
    propertyId: string,
  ): Promise<BookableProperty | null> {
    let response: Response;

    try {
      response = await fetch(
        `${this.baseUrl.replace(/\/+$/, "")}/properties/public/${encodeURIComponent(propertyId)}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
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

    if (response.status === HttpStatus.NOT_FOUND) {
      return null;
    }

    if (!response.ok) {
      throw new BookingError(
        "Properties Service returned an unsuccessful response",
        "PROPERTY_SERVICE_ERROR",
      );
    }

    let body: PropertyApiResponse;

    try {
      body = (await response.json()) as PropertyApiResponse;
    } catch {
      throw new BookingError(
        "Invalid response received from Properties Service",
        "INVALID_PROPERTY_RESPONSE",
      );
    }

    const property = body.property;
    const propertyData = property?.props ?? property;

    if (
      !propertyData ||
      typeof propertyData.id !== "string" ||
      propertyData.id !== propertyId ||
      typeof propertyData.hostId !== "string" ||
      typeof propertyData.status !== "string" ||
      typeof propertyData.basicDetails?.guestCapacity !== "number" ||
      typeof propertyData.pricing?.pricePerNight !== "number" ||
      typeof propertyData.pricing?.cleaningFee !== "number" ||
      typeof propertyData.pricing?.currency !== "string"
    ) {
      throw new BookingError(
        "Properties Service returned incomplete property data",
        "INVALID_PROPERTY_RESPONSE",
      );
    }

    return {
      propertyId: propertyData.id,
      hostId: propertyData.hostId,
      isPublished: propertyData.status === "PUBLISHED",
      maxGuests: propertyData.basicDetails.guestCapacity,
      pricePerNight: propertyData.pricing.pricePerNight,
      cleaningFee: propertyData.pricing.cleaningFee,
      currency: propertyData.pricing.currency,
    };
  }
}