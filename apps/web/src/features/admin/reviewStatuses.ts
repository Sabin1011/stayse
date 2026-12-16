import type { HostApplicationStatus } from "../host-application/types/hostApplication.types";

export const applicationStatuses = {
  SUBMITTED: { label: "Submitted", variant: "info" },
  UNDER_REVIEW: { label: "Under review", variant: "warning" },
  CHANGES_REQUESTED: { label: "Changes requested", variant: "warning" },
  APPROVED: { label: "Approved", variant: "success" },
  REJECTED: { label: "Rejected", variant: "error" },
  DRAFT: { label: "Draft", variant: "neutral" },
} as const satisfies Record<HostApplicationStatus, { label: string; variant: string }>;

export const propertyStatuses = {
  PENDING_REVIEW: { label: "Pending review", variant: "warning" },
  PUBLISHED: { label: "Approved", variant: "success" },
  CHANGES_REQUESTED: { label: "Changes requested", variant: "info" },
  REJECTED: { label: "Rejected", variant: "error" },
  DRAFT: { label: "Draft", variant: "neutral" },
} as const;
