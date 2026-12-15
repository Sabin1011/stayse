import { z } from "zod";
import { defineEvent, identifier } from "./base-event.js";

const message = z.object({
  conversationId: z.uuid(),
  messageId: z.uuid(),
  senderId: identifier,
  recipientId: identifier,
});

export const communicationEvents = [
  defineEvent("message.created", message),
  defineEvent("message.unread.reminder", message),
] as const;
