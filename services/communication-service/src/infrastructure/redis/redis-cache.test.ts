import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { setTimeout } from "node:timers/promises";
import { z } from "zod";
import { RedisCache } from "./redis-cache.js";

test("communication cache against local Redis", async (t) => {
  const password = process.env.REDIS_PASSWORD;
  assert.ok(password);
  const cache = new RedisCache({
    host: "127.0.0.1",
    port: Number(process.env.REDIS_PORT ?? 6379),
    password,
  });
  const key = "test:" + randomUUID();
  const decoder = z.number();
  t.after(async () => {
    await cache.invalidate(key);
    cache.close();
  });

  for (let i = 0; i < 50 && !cache.isConnected(); i++) await setTimeout(100);
  assert.ok(cache.isConnected());
  await assert.rejects(cache.set(key, 1, 0), RangeError);
  assert.equal(await cache.getOrLoad(key, decoder, 30, async () => 0), 0);
  assert.equal(await cache.getOrLoad(key, decoder, 30, async () => 2), 0);
  await cache.invalidate(key);
  assert.equal(await cache.get(key, decoder), undefined);
  await assert.rejects(cache.getOrLoad(key, decoder, 30, async () => {
    throw new Error("source failed");
  }), /source failed/);

  await cache.set(key, "obsolete", 30);
  assert.equal(await cache.getOrLoad(key, decoder, 1, async () => 3), 3);
  assert.equal(await cache.get(key, decoder), 3);
  await setTimeout(1200);
  assert.equal(await cache.get(key, decoder), undefined);
  assert.ok(cache.isConnected());

  cache.close();
  await setTimeout(20);
  assert.equal(await cache.getOrLoad(key, decoder, 30, async () => 4), 4);
});
