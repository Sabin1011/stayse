import { z } from "zod";

export const requestEmailChangeOtpSchema = z.object({
  currentPassword: z
    .string()
    .min(1, "Current password is required")
    .max(72, "Password cannot exceed 72 characters"),

  newEmail: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(255, "Email address is too long"),
});