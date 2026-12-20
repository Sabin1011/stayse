import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { setTimeout } from "node:timers/promises";
import { connect } from "amqplib";
import { Pool } from "pg";
import type { EmailEvent } from "@stayse/contracts/transactional-email";
import { emailSubscription } from "../email-subscription.js";
import { Broker, brokerOptions } from "./broker.js";
import { communicationTopology, retryKey } from "./topology.js";

test("three transactional emails, retry and duplicate suppression", {
  skip: !process.env.EMAIL_TEST_DATABASE_URL,
}, async (t) => {
  const pool = new Pool({ connectionString: process.env.EMAIL_TEST_DATABASE_URL, max: 1, idleTimeoutMillis: 0, options: "-c search_path=pg_temp" });
  t.after(() => pool.end());
  await pool.query("CREATE TEMP TABLE email_deliveries (LIKE public.email_deliveries INCLUDING ALL)");
  const opts = brokerOptions("127.0.0.1", Number(process.env.RABBITMQ_PORT ?? 5672), process.env.RABBITMQ_PASSWORD!);
  const connection = await connect(opts);
  const channel = await connection.createChannel();
  const exchange = "communication.test." + randomUUID();
  const queue = exchange + ".emails";
  const sent: string[] = [];
  let fail = true;
  const subscription = emailSubscription(pool, async (event) => {
    if (fail) {
      fail = false;
      throw new Error("simulated SMTP failure");
    }
    sent.push(event.type);
  });
  const broker = new Broker(opts, [{ ...subscription, queue }], {
    exchange, bindings: { [queue]: communicationTopology.bindings[subscription.queue]! }, delays: [100],
  });
  t.after(async () => {
    await broker.close();
    try {
      for (const name of [queue, retryKey(queue, 100), queue + ".dlq"]) await channel.deleteQueue(name);
      for (const suffix of [".dead", ".retry", ".delivery"]) await channel.deleteExchange(queue + suffix);
      await channel.deleteExchange(exchange);
    } finally {
      await connection.close();
    }
  });
  broker.start();
  for (let i = 0; i < 100 && !broker.isConnected(); i++) await setTimeout(100);
  const base = { version: 1, correlationId: randomUUID(), occurredAt: new Date().toISOString() } as const;
  const events: EmailEvent[] = [
    { ...base, id: "booking", type: "booking.confirmed", payload: {
      bookingId: randomUUID(), bookingReference: "ABC", guestId: "guest", hostId: "host",
      propertyId: "listing", propertyName: "Lake House", checkIn: "2027-01-01",
      checkOut: "2027-01-03", totalAmountMinor: 450000, currency: "INR",
    } },
    { ...base, id: "property", type: "property.approved", payload: { hostId: "owner", propertyId: "listing" } },
    { ...base, id: "host", type: "host.application.approved", payload: { userId: "applicant", applicationId: "app" } },
  ];
  for (const event of events) await broker.publish(event);
  for (let i = 0; i < 100 && sent.length < 3; i++) await setTimeout(100);
  for (const event of events) await subscription.handle(event);
  assert.deepEqual(sent.sort(), events.map((event) => event.type).sort());
  const { rows } = await pool.query("SELECT recipient, attempts, status FROM pg_temp.email_deliveries");
  assert.deepEqual(rows.map((row) => row.recipient).sort(), ["applicant", "guest", "owner"]);
  assert.ok(rows.every((row) => row.status === "sent"));
  assert.equal(rows.reduce((sum, row) => sum + row.attempts, 0), 4);
});
