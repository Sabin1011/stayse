import axiosInstance from "./axiosInstance";
import type { HostApplicationStatus } from "../../features/host-application/types/hostApplication.types";
import type { AdminPropertyStatus } from "./adminPropertyApi";

export interface AdminDashboardSummary {
  hostApplications: Record<HostApplicationStatus, number>;
  propertyReviews: Record<AdminPropertyStatus, number>;
}

export async function getAdminDashboard(signal?: AbortSignal): Promise<AdminDashboardSummary> {
  const response = await axiosInstance.get<AdminDashboardSummary>("/admin/dashboard", { signal });
  return response.data;
}
