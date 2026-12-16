import axiosInstance from "./axiosInstance";
import type { PropertyRecord } from "../../features/host/types/property.types";

const endpoint = "/properties/favorites";

export async function getFavorites(signal: AbortSignal) {
  const { data } = await axiosInstance.get<{ properties: PropertyRecord[] }>(endpoint, { signal });
  if (!Array.isArray(data.properties)) throw new Error("Invalid favorites response");
  return data.properties;
}

export async function saveFavorite(id: string) {
  await axiosInstance.put(`${endpoint}/${encodeURIComponent(id)}`);
}

export async function removeFavorite(id: string) {
  await axiosInstance.delete(`${endpoint}/${encodeURIComponent(id)}`);
}
