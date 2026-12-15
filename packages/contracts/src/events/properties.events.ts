import { z } from "zod";
import { defineEvent, identifier } from "./base-event.js";

const property = z.object({ propertyId: identifier, hostId: identifier });
const application = z.object({ applicationId: identifier, userId: identifier });

export const propertyEvents = [
  defineEvent("property.updated", property),
  defineEvent("property.approved", property),
  defineEvent("property.rejected", property),
  defineEvent("host.application.submitted", application),
  defineEvent("host.application.approved", application),
  defineEvent("host.application.rejected", application),
] as const;
