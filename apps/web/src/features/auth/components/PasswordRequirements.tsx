
import { Check, Circle } from "lucide-react";
import { getPasswordRequirements } from "../validation/password.schema";

interface PasswordRequirementsProps {
  password: string;
}

export default function PasswordRequirements({
  password,
}: PasswordRequirementsProps) {
  const requirements = getPasswordRequirements(password);

  return (
    <div className="mt-3 rounded-xl bg-surface-secondary p-3">
      <p className="mb-2 text-xs font-semibold text-text">
        Your password must contain:
      </p>

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {requirements.map((requirement) => (
          <li
            key={requirement.label}
            className={`flex items-center gap-2 text-xs ${
              requirement.valid
                ? "text-green-600"
                : "text-text-secondary"
            }`}
          >
            {requirement.valid ? (
              <Check size={14} className="shrink-0" />
            ) : (
              <Circle size={12} className="shrink-0" />
            )}

            {requirement.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
