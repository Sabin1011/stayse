import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { createApp } from "../../../app.js";

test("communication HTTP API", async (t) => {
  let ready = true;
  const server = createServer(createApp(async () => ready, () => false, () => false));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
  });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const base = `http://127.0.0.1:${address.port}`;
  const service = "stayse-communication-service";

  await t.test("reports readiness after startup", async () => {
    const response = await fetch(base + "/health/ready");
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: "ready", service, cache: "unavailable", broker: "unavailable" });
  });

  await t.test("stays live while reporting unavailable", async () => {
    ready = false;
    const response = await fetch(base + "/health/ready");
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { status: "not_ready", service, cache: "unavailable", broker: "unavailable" });
    const live = await fetch(base + "/health");
    assert.equal(live.status, 200);
    assert.deepEqual(await live.json(), { status: "ok", service });
    ready = true;
  });

  await t.test("returns JSON for unknown routes", async () => {
    const response = await fetch(base + "/missing");
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { message: "Route not found" });
  });

  await t.test("rejects malformed JSON without echoing the payload", async () => {
    const response = await fetch(base + "/health", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"private":',
    });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { message: "Invalid request body" });
  });
});
