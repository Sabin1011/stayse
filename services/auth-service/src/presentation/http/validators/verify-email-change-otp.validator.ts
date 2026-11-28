import { z } from "zod";

export const verifyEmailChangeOtpSchema = z.object({
  newEmail: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(255, "Email address is too long"),

  otp: z
    .string()
    .regex(/^\d{6}$/, "OTP must contain exactly 6 digits"),
});