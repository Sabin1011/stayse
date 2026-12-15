import type { EventMessage } from "@stayse/contracts";
export type { EventMessage } from "@stayse/contracts";

export interface EventPublisher {
  publish(event: EventMessage): Promise<void>;
}

export interface Subscription {
  queue: string;
  handle(event: EventMessage): Promise<void>;
}

// Use for invalid events that cannot succeed on a later attempt.
export class PermanentEventError extends Error {}
