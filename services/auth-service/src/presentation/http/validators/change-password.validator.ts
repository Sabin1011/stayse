import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { z } from "zod";
import { passwordSchema } from "./password.schema.js";

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required"),

    newPassword: passwordSchema,
  })
  .refine(
    (data) => data.currentPassword !== data.newPassword,
    {
      message: HttpMessages.NEW_PASSWORD_MUST_BE_DIFFERENT_FROM_CURRENT_PASSWORD,
      path: ["newPassword"],
    },
  );