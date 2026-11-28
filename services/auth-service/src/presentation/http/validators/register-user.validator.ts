import { z } from "zod";
import { passwordSchema } from "./password.schema.js";

export const registerUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must contain at least 2 characters")
    .max(100, "Full name must not exceed 100 characters"),

  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .max(255, "Email must not exceed 255 characters")
    .transform((email) => email.toLowerCase()),

  password: passwordSchema,
});

export type RegisterUserRequest = z.infer<typeof registerUserSchema>;