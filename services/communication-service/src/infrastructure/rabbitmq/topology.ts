import type { EventType } from "@stayse/contracts";
import type { Channel } from "amqplib";

export interface Topology {
  exchange: string;
  bindings: Record<string, string[]>;
  delays: number[];
}

export const communicationTopology: Topology = {
  exchange: "stayse.events",
  bindings: {
    "communication.notifications": [
      "booking.*", "payment.*", "refund.*", "property.*", "host.application.*", "message.created",
    ],
    "communication.emails": [
      "booking.confirmed", "property.approved", "booking.cancelled", "refund.completed", "payment.failed",
      "user.registered", "user.password.changed", "host.application.approved",
      "host.application.rejected", "message.unread.reminder",
    ],
  } satisfies Record<string, (EventType | `${string}.*`)[]>,
  delays: [5000, 10000, 20000],
};

export const retryKey = (queue: string, delay: number) => `${queue}.retry.${delay}`;

export async function configureTopology(channel: Channel, topology: Topology) {
  await channel.assertExchange(topology.exchange, "topic", { durable: true });
  for (const [queue, keys] of Object.entries(topology.bindings)) {
    const dead = queue + ".dead";
    const retry = queue + ".retry";
    const delivery = queue + ".delivery";
    for (const exchange of [dead, retry, delivery]) {
      await channel.assertExchange(exchange, "direct", { durable: true });
    }
    await channel.assertQueue(queue + ".dlq", { durable: true });
    await channel.bindQueue(queue + ".dlq", dead, queue);

    const options = {
      durable: true,
      arguments: {
        "x-queue-type": "quorum",
        "x-overflow": "reject-publish",
        "x-dead-letter-strategy": "at-least-once",
      },
      deadLetterRoutingKey: queue,
    };
    await channel.assertQueue(queue, { ...options, deadLetterExchange: dead });
    await channel.bindQueue(queue, delivery, queue);
    for (const key of keys) await channel.bindQueue(queue, topology.exchange, key);

    // Expiry sends only to this consumer's queue, never back to the topic.
    for (const delay of topology.delays) {
      const name = retryKey(queue, delay);
      await channel.assertQueue(name, {
        ...options, messageTtl: delay, deadLetterExchange: delivery,
      });
      await channel.bindQueue(name, retry, name);
    }
  }
}
