import type { PropertyRecord } from "../../features/host/types/property.types";

type PropertyLocation = PropertyRecord["props"]["location"];

export function getPropertyCoordinates(location: PropertyLocation): [number, number] | undefined {
  const coordinates = location.geo?.coordinates ??
    (location.coordinates && [location.coordinates.longitude, location.coordinates.latitude]);
  if (!coordinates) return undefined;

  const [lng, lat] = coordinates;
  if (Number.isFinite(lng) && Number.isFinite(lat) && Math.abs(lng) <= 180 && Math.abs(lat) <= 90) {
    return [lng, lat];
  }
}
