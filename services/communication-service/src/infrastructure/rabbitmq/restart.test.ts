import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { setTimeout } from "node:timers/promises";
import { promisify } from "node:util";
import { connect } from "amqplib";
import { Broker, brokerOptions } from "./broker.js";

// Explicit opt-in only. This interrupts all connections to the local broker.
test("persistent delivery and consumer recovery", {
  skip: process.env.RESTART_LOCAL_RABBITMQ !== "yes",
}, async (t) => {
  const password = process.env.RABBITMQ_PASSWORD;
  assert.ok(password);
  const options = brokerOptions("127.0.0.1", Number(process.env.RABBITMQ_PORT ?? 5672), password);
  const exchange = "communication.test." + randomUUID();
  const queue = exchange + ".waiting";
  const active = exchange + ".active";
  let received = false;
  const broker = new Broker(options, [
    { queue: active, async handle() { received = true; } },
  ], { exchange, bindings: { [queue]: ["user.registered"], [active]: ["user.profile.updated"] }, delays: [] });
  t.after(async () => {
    await broker.close();
    const cleanup = await connect(options);
    try {
      const channel = await cleanup.createChannel();
      for (const name of [queue, active]) {
        await channel.deleteQueue(name);
        await channel.deleteQueue(name + ".dlq");
        for (const suffix of [".retry", ".delivery", ".dead"]) {
          await channel.deleteExchange(name + suffix);
        }
      }
      await channel.deleteExchange(exchange);
    } finally {
      await cleanup.close();
    }
  });
  broker.start();
  await waitFor(() => broker.isConnected());
  const metadata = { version: 1, occurredAt: new Date().toISOString(), correlationId: randomUUID() } as const;
  await broker.publish({ id: "persistent", type: "user.registered", ...metadata, payload: { userId: "sample" } });
  await promisify(execFile)("docker", ["compose", "restart", "rabbitmq"]);
  await waitFor(() => broker.isConnected());
  await broker.publish({ id: "recovered", type: "user.profile.updated", ...metadata, payload: { userId: "sample" } });
  await waitFor(() => received);
  const inspector = await connect(options);
  try {
    const channel = await inspector.createChannel();
    const message = await channel.get(queue, { noAck: true });
    assert.ok(message);
    assert.equal(message.properties.messageId, "persistent");
  } finally {
    await inspector.close();
  }
});

async function waitFor(condition: () => boolean) {
  for (let i = 0; i < 300; i++) {
    if (condition()) return;
    await setTimeout(200);
  }
  assert.fail("RabbitMQ did not recover within 60 seconds");
}
