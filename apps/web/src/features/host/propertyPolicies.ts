import type { ComplaintAction, ComplaintCategory, ComplaintPolicy, HouseRules } from "./types/property.types";

export const complaintCategories: Record<ComplaintCategory, string> = {
  CLEANLINESS: "Cleanliness",
  MISSING_AMENITY: "Missing amenity",
  CHECK_IN: "Check-in",
  NOISE: "Noise",
  SAFETY: "Safety",
  OTHER: "Other",
};

export const complaintActions: Record<ComplaintAction, string> = {
  FIX_ISSUE: "Fix the issue",
  PARTIAL_REFUND: "Offer a partial refund",
  ESCALATE_TO_ADMIN: "Escalate to admin",
};

export const housePermissionFields = [
  ["petsAllowed", "Pets"],
  ["smokingAllowed", "Smoking"],
  ["partiesAllowed", "Parties"],
] as const;

export interface PolicyFormState {
  houseRules: Omit<HouseRules, "additionalRules">;
  additionalRules: string;
  complaints: Partial<Record<ComplaintCategory, { actions: ComplaintAction[]; refundLimit: string }>>;
}

export function readPolicies(houseRules?: HouseRules | null, policies: ComplaintPolicy[] = []): PolicyFormState {
  const { additionalRules, ...rules } = houseRules ?? {};
  return {
    houseRules: rules,
    additionalRules: additionalRules?.join("\n") ?? "",
    complaints: Object.fromEntries(policies.map(({ category, allowedActions, maxRefundMinor }) => [
      category,
      {
        actions: allowedActions,
        refundLimit: maxRefundMinor === undefined
          ? ""
          : `${Math.trunc(maxRefundMinor / 100)}.${String(maxRefundMinor % 100).padStart(2, "0")}`,
      },
    ])),
  };
}

export function buildPolicies(form: PolicyFormState): {
  houseRules: HouseRules | null;
  complaintPolicies: ComplaintPolicy[];
} {
  const { checkInFrom, checkOutBy, ...permissions } = form.houseRules;
  const additionalRules = form.additionalRules.split("\n").map((line) => line.trim()).filter(Boolean);
  if (additionalRules.length > 10 || additionalRules.some((line) => line.length > 300)) {
    throw new Error("Enter up to 10 additional house rules, with no more than 300 characters per line.");
  }

  const houseRules: HouseRules = {
    ...permissions,
    ...(checkInFrom && { checkInFrom }),
    ...(checkOutBy && { checkOutBy }),
    ...(additionalRules.length > 0 && { additionalRules }),
  };
  const complaintPolicies: ComplaintPolicy[] = [];

  for (const category of Object.keys(complaintCategories) as ComplaintCategory[]) {
    const rule = form.complaints[category];
    if (!rule?.actions.length) continue;
    const refundLimit = rule.refundLimit.trim();
    const [whole, fraction = ""] = refundLimit.split(".");
    const maxRefundMinor = Number(`${whole}${fraction.padEnd(2, "0")}`);
    const hasRefund = rule.actions.includes("PARTIAL_REFUND");

    if (hasRefund && (
      !/^\d+(?:\.\d{1,2})?$/.test(refundLimit)
      || !Number.isSafeInteger(maxRefundMinor)
      || maxRefundMinor <= 0
    )) {
      throw new Error(`${complaintCategories[category]} needs a positive refund limit with up to two decimal places.`);
    }

    complaintPolicies.push({
      category,
      allowedActions: rule.actions,
      ...(hasRefund && { maxRefundMinor }),
    });
  }

  return { houseRules: Object.keys(houseRules).length ? houseRules : null, complaintPolicies };
}

export function describeHouseRules(houseRules?: HouseRules | null): string[] {
  if (!houseRules) return [];
  return [
    ...(houseRules.checkInFrom ? [`Check-in from ${houseRules.checkInFrom}`] : []),
    ...(houseRules.checkOutBy ? [`Check-out by ${houseRules.checkOutBy}`] : []),
    ...housePermissionFields.flatMap(([field, label]) =>
      houseRules[field] === undefined ? [] : [`${label} ${houseRules[field] ? "allowed" : "not allowed"}`]),
    ...(houseRules.additionalRules ?? []),
  ];
}

export function describeComplaintPolicies(policies: ComplaintPolicy[] = [], currency: string): string[] {
  return policies.map(({ category, allowedActions, maxRefundMinor }) => {
    const actions = allowedActions.map((action) => action === "PARTIAL_REFUND" && maxRefundMinor !== undefined
      ? `Partial refund up to ${currency} ${(maxRefundMinor / 100).toLocaleString("en-IN")}`
      : complaintActions[action]);
    return `${complaintCategories[category]}: ${actions.join(", ")}`;
  });
}
