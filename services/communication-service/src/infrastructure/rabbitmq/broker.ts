import { connect, type Options } from "amqplib";
import { setTimeout } from "node:timers/promises";
import type { EventMessage, EventPublisher, Subscription } from "../../application/interfaces/event-bus.js";
import { eventSchema } from "@stayse/contracts";
import { deliver } from "./consumer.js";
import { Publisher } from "./publisher.js";
import { communicationTopology, configureTopology, type Topology } from "./topology.js";

export function brokerOptions(hostname: string, port: number, password: string) {
  return { hostname, port, password, username: "communication", vhost: "stayse", heartbeat: 15 };
}

export class Broker implements EventPublisher {
  private publisher: Publisher | undefined;
  private readonly stop = new AbortController();
  private running?: Promise<void>;

  constructor(
    private readonly options: Options.Connect,
    private readonly subscriptions: Subscription[] = [],
    private readonly topology: Topology = communicationTopology,
  ) {}

  start() {
    this.running ??= this.supervise();
  }

  isConnected() {
    return Boolean(this.publisher);
  }

  async publish(event: EventMessage) {
    if (!this.publisher) throw new Error("RabbitMQ unavailable");
    await this.publisher.send(this.topology.exchange, event.type, eventSchema.parse(event));
  }

  async close() {
    this.stop.abort();
    await this.running;
  }

  private async supervise() {
    const { signal } = this.stop;
    let delay = 500;
    while (!signal.aborted) {
      try {
        const started = Date.now();
        await this.session(signal);
        if (Date.now() - started > 30000) delay = 500;
      } catch (error) {
        if (!signal.aborted) console.warn("RabbitMQ session failed", (error as Error).message);
      }
      if (signal.aborted) break;
      await setTimeout(delay, undefined, { signal }).catch(() => {});
      delay = Math.min(delay * 2, 10000);
    }
  }

  private async session(signal: AbortSignal) {
    const connection = await connect(this.options, { timeout: 5000 });
    const tasks = new Set<Promise<void>>();
    let finish!: () => void;
    const ended = new Promise<void>((resolve) => { finish = resolve; });
    signal.addEventListener("abort", finish);
    connection.on("error", finish).on("close", finish);
    try {
      if (signal.aborted) return;
      const outbound = await connection.createConfirmChannel();
      outbound.on("error", finish).on("close", finish);
      await configureTopology(outbound, this.topology);
      const publisher = new Publisher(outbound);
      const inbound = await connection.createChannel();
      inbound.on("error", finish).on("close", finish);
      await inbound.prefetch(10);
      const tags: string[] = [];
      for (const subscription of this.subscriptions) {
        const { consumerTag } = await inbound.consume(subscription.queue, (message) => {
          if (!message) return finish();
          const task = deliver(inbound, publisher, subscription, message, this.topology.delays);
          tasks.add(task);
          void task.catch(finish).finally(() => tasks.delete(task));
        }, { noAck: false });
        tags.push(consumerTag);
      }
      this.publisher = publisher;
      await ended;
      if (signal.aborted) {
        await Promise.allSettled(tags.map((tag) => inbound.cancel(tag)));
        await Promise.allSettled(tasks);
      }
    } finally {
      this.publisher = undefined;
      signal.removeEventListener("abort", finish);
      await connection.close().catch(() => {});
    }
  }
}
