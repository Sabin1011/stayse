
import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters")
  .max(72, "Password must not exceed 72 characters")
  .regex(/^[\x21-\x7E]+$/, "Password must not contain spaces or non-ASCII characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character");

export function getPasswordRequirements(password: string) {
  return [
    {
      label: "At least 8 characters",
      valid: password.length >= 8,
    },
    {
      label: "No more than 72 characters",
      valid: password.length <= 72,
    },
    {
      label: "One uppercase letter (A–Z)",
      valid: /[A-Z]/.test(password),
    },
    {
      label: "One lowercase letter (a–z)",
      valid: /[a-z]/.test(password),
    },
    {
      label: "One number (0–9)",
      valid: /[0-9]/.test(password),
    },
    {
      label: "One special character",
      valid: /[^A-Za-z0-9]/.test(password),
    },
    {
      label: "No spaces or non-ASCII characters",
      valid: /^[\x21-\x7E]*$/.test(password),
    },
  ];
}
