import type { Channel, ConsumeMessage } from "amqplib";
import { z } from "zod";
import { PermanentEventError, type Subscription } from "../../application/interfaces/event-bus.js";
import { retryKey } from "./topology.js";
import type { Publisher } from "./publisher.js";

export const envelope = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  payload: z.json(),
});

export async function deliver(
  channel: Channel,
  publisher: Publisher,
  subscription: Subscription,
  message: ConsumeMessage,
  delays: number[],
) {
  const { queue } = subscription;
  const attempt = message.properties.headers?.["x-attempt"] ?? 0;
  let event;
  try {
    event = envelope.parse(JSON.parse(message.content.toString()));
  } catch {
    channel.nack(message, false, false);
    return;
  }
  try {
    await subscription.handle(event);
  } catch (error) {
    const delay = delays[attempt];
    if (error instanceof PermanentEventError || !Number.isInteger(attempt) || !delay) {
      channel.nack(message, false, false);
      return;
    }
    // If publishing fails, let the supervisor close the channel and requeue.
    await publisher.send(queue + ".retry", retryKey(queue, delay), event, attempt + 1);
  }
  channel.ack(message);
}
