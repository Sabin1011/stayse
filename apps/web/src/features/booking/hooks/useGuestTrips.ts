import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { getGuestTrip, getGuestTrips, type GuestTrip } from "../../../services/api/guestTripApi";
import { getPublishedPropertyById } from "../../../services/api/propertyApi";
import type { PropertyData } from "../../host/types/property.types";

type TripResult =
  | { trips: GuestTrip[]; properties: Map<string, PropertyData> }
  | { error: string; notFound: boolean };

export function useGuestTrips(bookingId?: string) {
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{
    bookingId: string | undefined;
    attempt: number;
    result: TripResult;
  }>();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      try {
        const trips = bookingId
          ? [await getGuestTrip(bookingId, signal)]
          : await getGuestTrips(signal);
        if (signal.aborted) {
          return;
        }

        setResponse({ bookingId, attempt, result: { trips, properties: new Map() } });
        const propertyIds = [...new Set(trips.map(({ propertyId }) => propertyId))];
        await Promise.allSettled(propertyIds.map(async (id) => {
          const { property } = await getPublishedPropertyById(id, signal);
          if (!signal.aborted) {
            setResponse((current) => {
              if (!current || current.bookingId !== bookingId || current.attempt !== attempt
                || "error" in current.result) {
                return current;
              }

              const properties = new Map(current.result.properties);
              properties.set(id, property.props);
              return { ...current, result: { trips, properties } };
            });
          }
        }));
      } catch (error) {
        if (!signal.aborted) {
          const notFound = Boolean(bookingId && isAxiosError(error)
            && [400, 404].includes(error.response?.status ?? 0));
          setResponse({
            bookingId,
            attempt,
            result: {
              notFound,
              error: notFound ? "Trip not found." : "We couldn’t load your booking information.",
            },
          });
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [bookingId, attempt]);

  return {
    result: response?.bookingId === bookingId && response?.attempt === attempt
      ? response.result
      : undefined,
    retry: () => setAttempt((value) => value + 1),
  };
}
