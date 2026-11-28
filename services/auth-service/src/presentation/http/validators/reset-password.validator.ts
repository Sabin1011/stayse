import { z } from "zod";
import { passwordSchema } from "./password.schema.js";

export const resetPasswordSchema = z.object({
  resetToken: z
    .string()
    .regex(/^[a-f0-9]{64}$/i, "Invalid password reset authorization"),

  newPassword: passwordSchema,
});