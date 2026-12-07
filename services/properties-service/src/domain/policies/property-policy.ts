import { PropertyError } from "../errors/property.error.js";

export interface HouseRules {
  checkInFrom?: string | undefined;
  checkOutBy?: string | undefined;
  petsAllowed?: boolean | undefined;
  smokingAllowed?: boolean | undefined;
  partiesAllowed?: boolean | undefined;
  additionalRules?: string[] | undefined;
}

export const complaintCategories = [
  "CLEANLINESS",
  "MISSING_AMENITY",
  "CHECK_IN",
  "NOISE",
  "SAFETY",
  "OTHER",
] as const;

export const complaintActions = [
  "FIX_ISSUE",
  "PARTIAL_REFUND",
  "ESCALATE_TO_ADMIN",
] as const;

export interface ComplaintPolicy {
  category: (typeof complaintCategories)[number];
  allowedActions: (typeof complaintActions)[number][];
  maxRefundMinor?: number | undefined;
}

export function validateComplaintPolicies(policies: ComplaintPolicy[] = []): void {
  const categories = new Set<ComplaintPolicy["category"]>();

  for (const { category, allowedActions, maxRefundMinor } of policies) {
    if (categories.has(category)) {
      throw new PropertyError("Only one complaint policy is allowed per category.");
    }
    categories.add(category);

    const actions = new Set(allowedActions);
    if (!actions.size || actions.size !== allowedActions.length) {
      throw new PropertyError("Select at least one action per complaint policy without duplicates.");
    }
    if (category === "SAFETY" && (actions.size !== 1 || !actions.has("ESCALATE_TO_ADMIN"))) {
      throw new PropertyError("Safety complaints can only be escalated to an admin.");
    }

    if (actions.has("PARTIAL_REFUND")) {
      if (maxRefundMinor === undefined || !Number.isSafeInteger(maxRefundMinor) || maxRefundMinor <= 0) {
        throw new PropertyError("Partial refunds require a positive integer refund cap in minor units.");
      }
    } else if (maxRefundMinor !== undefined) {
      throw new PropertyError("A refund cap is only allowed when partial refunds are enabled.");
    }
  }
}
