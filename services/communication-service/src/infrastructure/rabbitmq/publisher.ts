import { once } from "node:events";
import type { ConfirmChannel } from "amqplib";
import type { EventMessage } from "../../application/interfaces/event-bus.js";

export class Publisher {
  private tail = Promise.resolve();

  constructor(private readonly channel: ConfirmChannel) {}

  send(exchange: string, key: string, event: EventMessage, attempt = 0) {
    // Serialize confirms so a mandatory return belongs to exactly one send.
    const pending = this.tail.then(() => this.sendOne(exchange, key, event, attempt));
    this.tail = pending.catch(() => {});
    return pending;
  }

  private async sendOne(exchange: string, key: string, event: EventMessage, attempt: number) {
    const body = Buffer.from(JSON.stringify(event));
    const { channel } = this;
    let returned = false;
    const onReturn = () => { returned = true; };
    channel.on("return", onReturn);
    const timer = setTimeout(() => {
      void channel.close().catch(() => {});
    }, 10000);
    try {
      let writable = true;
      const confirmed = new Promise<void>((resolve, reject) => {
        writable = channel.publish(exchange, key, body, {
          persistent: true,
          mandatory: true,
          contentType: "application/json",
          messageId: event.id,
          headers: { "x-attempt": attempt },
        }, (error: Error | null) => error ? reject(error) : resolve());
      });
      await Promise.all([confirmed, writable ? undefined : once(channel, "drain")]);
      if (returned) throw new Error(`Unroutable event: ${key}`);
    } finally {
      clearTimeout(timer);
      channel.off("return", onReturn);
    }
  }
}
