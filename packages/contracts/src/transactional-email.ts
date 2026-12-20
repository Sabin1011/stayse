import { eventSchema, type EventMessage } from "./index.js";

export type EmailEvent = Extract<EventMessage, {
  type: "booking.confirmed" | "property.approved" | "host.application.approved";
}>;

export function parseEmailEvent(input: unknown): EmailEvent | undefined {
  const event = eventSchema.safeParse(input).data;
  if (event?.type === "booking.confirmed" || event?.type === "property.approved"
    || event?.type === "host.application.approved") return event;
}

export async function publishEmailEvent(event: EmailEvent) {
  const base = process.env.COMMUNICATION_SERVICE_URL ?? "http://communication-service:3003";
  const response = await fetch(base + "/internal/events", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-internal-service-secret": process.env.INTERNAL_SERVICE_SECRET ?? "",
    },
    body: JSON.stringify(eventSchema.parse(event)),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("Event publication failed: " + response.status);
}

export function startRelay(flush: () => Promise<void>) {
  let running: Promise<void> | undefined;
  const timer = setInterval(() => {
    running ??= flush().catch((error) => {
      console.error("Event relay failed", error instanceof Error ? error.message : "unknown");
    }).finally(() => { running = undefined; });
  }, 5000);
  return async () => {
    clearInterval(timer);
    await running;
  };
}

export function recipientId(event: EmailEvent) {
  switch (event.type) {
    case "booking.confirmed": return event.payload.guestId;
    case "property.approved": return event.payload.hostId;
    case "host.application.approved": return event.payload.userId;
  }
}
