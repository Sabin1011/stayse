
import axiosInstance from "./axiosInstance";

import type {
  PropertyRecord,
} from "../../features/host/types/property.types";

const BASE_URL = "/admin/properties";

export type AdminPropertyStatus =
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "REJECTED"
  | "CHANGES_REQUESTED";

export type AdminPropertyFilter =
  | AdminPropertyStatus
  | "ALL";

export interface AdminPropertyCounts {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  changesRequested: number;
}

export interface AdminPropertiesResponse {
  properties: PropertyRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  counts: AdminPropertyCounts;
}

export interface AdminPropertyResponse {
  property: PropertyRecord;
}

export type AdminPropertyReviewAction =
  | "approve"
  | "request-changes"
  | "reject";

export const getAdminProperties = async (
  page = 1,
  limit = 10,
  status: AdminPropertyFilter = "PENDING_REVIEW",
  signal?: AbortSignal,
): Promise<AdminPropertiesResponse> => {
  const response = await axiosInstance.get<AdminPropertiesResponse>(
    BASE_URL,
    {
      signal,
      params: {
        page,
        limit,
        status,
      },
    },
  );

  return response.data;
};

export const getAdminPropertyById = async (
  propertyId: string,
): Promise<AdminPropertyResponse> => {
  const response =
    await axiosInstance.get<AdminPropertyResponse>(
      `${BASE_URL}/${propertyId}`,
    );

  return response.data;
};

export const reviewAdminProperty = async (
  propertyId: string,
  action: AdminPropertyReviewAction,
  note?: string,
  revisionId?: string,
): Promise<AdminPropertyResponse> => {
  const response =
    await axiosInstance.patch<AdminPropertyResponse>(
      `${BASE_URL}/${propertyId}/${action}`,
      { note: note || undefined, revisionId },
    );

  return response.data;
};
