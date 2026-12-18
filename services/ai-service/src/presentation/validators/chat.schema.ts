import { z } from "zod";

export const chatSchema = z.strictObject({
  message: z.string().trim().min(1).max(2000),
});
