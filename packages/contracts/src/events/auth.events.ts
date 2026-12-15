import { z } from "zod";
import { defineEvent, identifier } from "./base-event.js";

const user = z.object({ userId: identifier });

export const authEvents = [
  defineEvent("user.registered", user),
  defineEvent("user.profile.updated", user),
  defineEvent("user.password.changed", user),
] as const;
