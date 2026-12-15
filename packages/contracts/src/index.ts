import { z } from "zod";
import { authEvents } from "./events/auth.events.js";
import { bookingEvents } from "./events/booking.events.js";
import { communicationEvents } from "./events/communication.events.js";
import { propertyEvents } from "./events/properties.events.js";

export { baseEventSchema } from "./events/base-event.js";
export { bookingConfirmedPayloadSchema } from "./events/booking.events.js";

export const eventSchema = z.discriminatedUnion("type", [
  ...authEvents,
  ...bookingEvents,
  ...propertyEvents,
  ...communicationEvents,
]);

export type EventMessage = z.infer<typeof eventSchema>;
export type EventType = EventMessage["type"];
export type EventPayload<T extends EventType> = Extract<EventMessage, { type: T }>["payload"];
export const routingKeys = eventSchema.options.map((schema) => schema.shape.type.value);
