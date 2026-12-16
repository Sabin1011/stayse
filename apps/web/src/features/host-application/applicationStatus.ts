import type { HostApplicationStatus } from "./types/hostApplication.types";

export const statusConfig: Record<
  HostApplicationStatus,
  {
    label: string;
    variant: "success" | "warning" | "error" | "info" | "neutral";
    description: string;
  }
> = {
  DRAFT: {
    label: "Draft",
    variant: "neutral",
    description: "Your application is saved as a draft.",
  },
  SUBMITTED: {
    label: "Submitted",
    variant: "info",
    description: "Your application has been submitted and is awaiting review.",
  },
  UNDER_REVIEW: {
    label: "Under review",
    variant: "warning",
    description: "Our team is currently reviewing your application.",
  },
  CHANGES_REQUESTED: {
    label: "Changes requested",
    variant: "warning",
    description: "Please review the feedback and update your application.",
  },
  APPROVED: {
    label: "Approved",
    variant: "success",
    description: "Your host application has been approved.",
  },
  REJECTED: {
    label: "Rejected",
    variant: "error",
    description: "Your host application has been rejected.",
  },
};
