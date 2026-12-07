import Card from "../../../components/ui/Card";
import FormField from "../../../components/ui/FormField";
import Input from "../../../components/ui/Input";
import {
  complaintActions,
  complaintCategories,
  housePermissionFields,
  type PolicyFormState,
} from "../propertyPolicies";
import type { ComplaintAction, ComplaintCategory } from "../types/property.types";

interface Props {
  value: PolicyFormState;
  onChange: (value: PolicyFormState) => void;
  currency: string;
  disabled: boolean;
}

export default function PropertyPolicyFields({ value, onChange, currency, disabled }: Props) {
  function updateComplaint(category: ComplaintCategory, rule: NonNullable<PolicyFormState["complaints"][ComplaintCategory]>) {
    onChange({ ...value, complaints: { ...value.complaints, [category]: rule } });
  }

  return (
    <>
      <Card>
        <h2 className="mb-5 font-bold text-text">House rules</h2>
        <fieldset disabled={disabled} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            {([["checkInFrom", "Check-in from"], ["checkOutBy", "Check-out by"]] as const).map(([field, label]) => (
              <FormField key={field} name={field} label={label}>
                <Input
                  id={field}
                  type="time"
                  value={value.houseRules[field] ?? ""}
                  onChange={(event) => onChange({
                    ...value, houseRules: { ...value.houseRules, [field]: event.target.value },
                  })}
                />
              </FormField>
            ))}
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            {housePermissionFields.map(([field, label]) => (
              <FormField key={field} name={field} label={label}>
                <select
                  id={field}
                  className="w-full rounded-xl border border-border bg-surface px-3 py-3 text-sm"
                  value={String(value.houseRules[field] ?? "")}
                  onChange={(event) => {
                    const houseRules = { ...value.houseRules };
                    const choice = event.target.value;
                    if (choice) houseRules[field] = choice === "true";
                    else delete houseRules[field];
                    onChange({ ...value, houseRules });
                  }}
                >
                  <option value="">Not specified</option>
                  <option value="true">Allowed</option>
                  <option value="false">Not allowed</option>
                </select>
              </FormField>
            ))}
          </div>
          <FormField name="additionalRules" label="Additional rules">
            <textarea
              id="additionalRules"
              rows={4}
              value={value.additionalRules}
              onChange={(event) => onChange({ ...value, additionalRules: event.target.value })}
              className="w-full rounded-xl border border-border bg-surface px-3 py-3 text-sm"
              aria-describedby="additional-rules-help"
            />
            <p id="additional-rules-help" className="text-sm text-text-secondary">Enter one rule per line, up to 10 rules.</p>
          </FormField>
        </fieldset>
      </Card>

      <Card>
        <h2 className="font-bold text-text">Complaint policies</h2>
        <p className="mb-5 mt-2 text-sm text-text-secondary">
          Choose the remedies you allow for each category. Only you and admins can view these settings. Safety complaints can only be escalated.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {(Object.entries(complaintCategories) as [ComplaintCategory, string][]).map(([category, label]) => {
            const rule = value.complaints[category] ?? { actions: [], refundLimit: "" };
            const actions: ComplaintAction[] = category === "SAFETY"
              ? ["ESCALATE_TO_ADMIN"]
              : Object.keys(complaintActions) as ComplaintAction[];

            return (
              <fieldset key={category} disabled={disabled} className="space-y-3 rounded-xl border border-border px-4 pb-4 pt-2">
                <legend className="px-1 text-sm font-semibold">{label}</legend>
                {actions.map((action) => (
                  <label key={action} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-primary"
                      checked={rule.actions.includes(action)}
                      onChange={(event) => updateComplaint(category, {
                        ...rule,
                        actions: event.target.checked ? [...rule.actions, action] : rule.actions.filter((item) => item !== action),
                      })}
                    />
                    {complaintActions[action]}
                  </label>
                ))}
                {rule.actions.includes("PARTIAL_REFUND") && (
                  <FormField name={`refund-${category}`} label={`Maximum refund (${currency.toUpperCase()})`} required>
                    <Input
                      id={`refund-${category}`}
                      inputMode="decimal"
                      value={rule.refundLimit}
                      onChange={(event) => updateComplaint(category, { ...rule, refundLimit: event.target.value })}
                    />
                  </FormField>
                )}
              </fieldset>
            );
          })}
        </div>
      </Card>
    </>
  );
}
