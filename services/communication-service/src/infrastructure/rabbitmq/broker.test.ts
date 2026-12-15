import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { setTimeout } from "node:timers/promises";
import { connect } from "amqplib";
import { Broker, brokerOptions } from "./broker.js";
import { retryKey } from "./topology.js";

async function until(check: () => boolean | Promise<boolean>) {
  for (let i = 0; i < 150; i++) {
    if (await check()) return;
    await setTimeout(100);
  }
  assert.fail("Timed out waiting for RabbitMQ");
}

test("fan-out, confirmed retries, isolation and dead lettering", async (t) => {
  const password = process.env.RABBITMQ_PASSWORD;
  assert.ok(password);
  const options = brokerOptions("127.0.0.1", Number(process.env.RABBITMQ_PORT ?? 5672), password);
  const connection = await connect(options);
  const channel = await connection.createChannel();
  const exchange = "communication.test." + randomUUID();
  const email = exchange + ".email";
  const notice = exchange + ".notice";
  const delays = [100, 200];
  const bindings = { [email]: ["user.registered"], [notice]: ["user.*"] };
  const counts = new Map<string, number>();
  let notifications = 0;
  const broker = new Broker(options, [
    { queue: notice, async handle() { notifications++; } },
    { queue: email, async handle({ id }) {
      const calls = (counts.get(id) ?? 0) + 1;
      counts.set(id, calls);
      if (id === "poison" || calls === 1) throw new Error("Transient failure");
    } },
  ], { exchange, bindings, delays });
  t.after(async () => {
    await broker.close();
    try {
      for (const queue of Object.keys(bindings)) {
        for (const delay of delays) await channel.deleteQueue(retryKey(queue, delay));
        await channel.deleteQueue(queue);
        await channel.deleteQueue(queue + ".dlq");
        for (const suffix of [".retry", ".delivery", ".dead"]) {
          await channel.deleteExchange(queue + suffix);
        }
      }
      await channel.deleteExchange(exchange);
    } finally {
      await connection.close();
    }
  });

  const event = {
    id: "retry", type: "user.registered", version: 1,
    correlationId: randomUUID(), occurredAt: new Date().toISOString(),
    payload: { userId: "sample" },
  } as const;
  await assert.rejects(broker.publish(event), /unavailable/);
  broker.start();
  await until(() => broker.isConnected());
  await assert.rejects(broker.publish({ ...event, type: "host.application.submitted", payload: { userId: "sample", applicationId: "test" } }), /Unroutable/);
  await broker.publish(event);
  await broker.publish({ ...event, id: "poison" });
  await until(async () => (await channel.checkQueue(email + ".dlq")).messageCount === 1);
  const failed = await channel.get(email + ".dlq", { noAck: true });
  assert.ok(failed);
  assert.equal(failed.properties.messageId, "poison");
  assert.deepEqual(JSON.parse(failed.content.toString()), { ...event, id: "poison" });
  assert.equal(counts.get("retry"), 2);
  assert.equal(counts.get("poison"), 3);
  assert.equal(notifications, 2);
  channel.publish(exchange, "user.registered", Buffer.from("invalid"));
  await until(async () => (await channel.checkQueue(notice + ".dlq")).messageCount === 1);
});
