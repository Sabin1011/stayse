import axiosInstance from "./axiosInstance";
import type { applicationStatuses, propertyStatuses } from "../../features/admin/reviewStatuses";

export const accountStatuses = {
  active: { label: "Active", variant: "success" },
  suspended: { label: "Suspended", variant: "error" },
  pending_verification: { label: "Pending verification", variant: "warning" },
  deleted: { label: "Deleted", variant: "neutral" },
} as const;

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  profileImageUrl: string | null;
  roles: string[];
  status: keyof typeof accountStatuses;
  createdAt: string;
  updatedAt: string;
  emailVerifiedAt: string | null;
}

interface Page {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UserPage extends Page {
  users: AdminUser[];
}

export interface Hosting extends Page {
  properties: {
    id: string; title: string; city: string; createdAt: string; status: keyof typeof propertyStatuses;
  }[];
  applications: {
    id: string; verificationType: string; createdAt: string; submittedAt: string | null;
    status: keyof typeof applicationStatuses;
  }[];
}

export async function getUsers(params: URLSearchParams, signal: AbortSignal) {
  return (await axiosInstance.get<UserPage>("/auth/admin/users", { params, signal })).data;
}

export async function getUser(id: string, signal: AbortSignal) {
  return (await axiosInstance.get<AdminUser>(`/auth/admin/users/${encodeURIComponent(id)}`, { signal })).data;
}

export async function setAccountStatus(id: string, status: "active" | "suspended") {
  await axiosInstance.patch(`/auth/admin/users/${id}/status`, { status });
}

export async function getHosting(id: string, page: number, limit: number, signal: AbortSignal) {
  return (await axiosInstance.get<Hosting>(`/admin/properties/host/${id}`, { params: { page, limit }, signal })).data;
}
