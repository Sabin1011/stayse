import axiosInstance from "./axiosInstance";

import type {
  CreatePropertyResponse,
  GetMyPropertiesResponse,
  GetPropertyResponse,
  PropertyImageResponse,
  PropertyRequest,
  PublicPropertyFilters,
  GetPublishedPropertiesResponse,
  GetPublishedPropertyResponse,
} from "../../features/host/types/property.types";

export const getMyProperties =
  async (): Promise<GetMyPropertiesResponse> => {
    const response =
      await axiosInstance.get<GetMyPropertiesResponse>(
        "/properties/me",
      );

    return response.data;
  };

export const getMyPropertyById =
  async (propertyId: string): Promise<GetPropertyResponse> => {
    const response =
      await axiosInstance.get<GetPropertyResponse>(
        `/properties/${propertyId}`,
      );

    return response.data;
  };

export const createProperty =
  async (data: PropertyRequest): Promise<CreatePropertyResponse> => {
    const response =
      await axiosInstance.post<CreatePropertyResponse>(
        "/properties",
        data,
      );

    return response.data;
  };

export const updateProperty = async (
  propertyId: string,
  data: PropertyRequest,
): Promise<CreatePropertyResponse> => {
  const response =
    await axiosInstance.patch<CreatePropertyResponse>(
      `/properties/${propertyId}`,
      data,
    );

  return response.data;
};

export const deleteProperty = async (
  propertyId: string,
): Promise<void> => {
  await axiosInstance.delete(`/properties/${propertyId}`);
};

export const uploadPropertyImage = async (
  propertyId: string,
  file: File,
): Promise<PropertyImageResponse> => {
  const formData = new FormData();

  // This must match multer.single("image") in the backend.
  formData.append("image", file);

  const response =
    await axiosInstance.post<PropertyImageResponse>(
      `/properties/${propertyId}/images`,
      formData,
      {
        headers: {
          "Content-Type": undefined,
        },
      },
    );

  return response.data;
};

export const removePropertyImage = async (
  propertyId: string,
  imageId: string,
): Promise<void> => {
  await axiosInstance.delete(
    `/properties/${propertyId}/images/${imageId}`,
  );
};

export const submitPropertyForReview = async (
  propertyId: string,
): Promise<CreatePropertyResponse> => {
  const response =
    await axiosInstance.post<CreatePropertyResponse>(
      `/properties/${propertyId}/submit`,
    );

  return response.data;
};

// Get all published properties for guest-facing pages.
export const getPublishedProperties =
  async (): Promise<GetPublishedPropertiesResponse> => {
    const response =
      await axiosInstance.get<GetPublishedPropertiesResponse>(
        "/properties/public",
      );

    return response.data;
  };

// Search published properties using supported backend filters.
export const searchPublishedProperties = async (
  filters: PublicPropertyFilters,
): Promise<GetPublishedPropertiesResponse> => {
  const response =
    await axiosInstance.get<GetPublishedPropertiesResponse>(
      "/properties/public/search",
      {
        params: filters,
        paramsSerializer: {
          indexes: null,
        },
      },
    );

  return response.data;
};

// Get one published property by ID.
export const getPublishedPropertyById = async (
  propertyId: string,
): Promise<GetPublishedPropertyResponse> => {
  const response =
    await axiosInstance.get<GetPublishedPropertyResponse>(
      `/properties/public/${propertyId}`,
    );

  return response.data;
};