import { z } from "zod";

export const identifier = z.string().min(1).regex(/^\S+$/);

export const baseEventSchema = z.object({
  id: identifier,
  version: z.literal(1),
  occurredAt: z.iso.datetime({ offset: true }),
  correlationId: identifier,
});

export function defineEvent<const T extends string, P extends z.ZodType>(
  type: T,
  payload: P,
) {
  return baseEventSchema.extend({ type: z.literal(type), payload });
}
