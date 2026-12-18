import assert from "node:assert/strict";
import { once } from "node:events";
import { test, type TestContext } from "node:test";
import { createApp } from "./app.js";
import { ChatUseCase } from "./application/use-cases/chat.use-case.js";
import { createGroqGateway } from "./infrastructure/llm/groq.gateway.js";

async function start(t: TestContext, request?: typeof fetch) {
  const chat = request && new ChatUseCase(createGroqGateway("secret", "openai/gpt-oss-20b", request));
  const server = createApp(chat).listen(0, "127.0.0.1");
  t.after(() => { server.close(); });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const url = `http://127.0.0.1:${address.port}/ai`;
  return {
    get: (path: string) => fetch(url + path),
    post: (body: string) => fetch(url + "/chat", {
      method: "POST", headers: { "Content-Type": "application/json" }, body,
    }),
  };
}

const message = JSON.stringify({ message: "Hello" });

test("liveness, readiness and missing key", async (t) => {
  const api = await start(t);
  assert.equal((await api.get("/health")).status, 200);
  assert.equal((await api.get("/health/ready")).status, 503);
  assert.equal((await api.post(message)).status, 503);
});

test("rejects malformed, empty and oversized input", async (t) => {
  const api = await start(t);
  for (const body of ["{", "{}", '{"message":" "}', JSON.stringify({ message: "a".repeat(2001) })]) {
    assert.equal((await api.post(body)).status, 400);
  }
  assert.equal((await api.post(JSON.stringify({ message: "a".repeat(17000) }))).status, 413);
});

test("converts Groq deltas to AI SDK UI message events", async (t) => {
  const api = await start(t, async () => {
    const data = ["Hello", " guest"].map((content) =>
      JSON.stringify({ choices: [{ index: 0, delta: { content }, finish_reason: null }] }));
    return new Response([...data, "[DONE]"].map((part) => `data: ${part}\n\n`).join(""), {
      headers: { "Content-Type": "text/event-stream" },
    });
  });
  assert.equal((await api.get("/health/ready")).status, 200);
  const response = await api.post(message);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-vercel-ai-ui-message-stream"), "v1");
  const body = await response.text();
  assert.match(body, /text-start.*Hello.* guest.*text-end.*finish.*\[DONE\]/s);
  assert.doesNotMatch(body, /secret/);
});

for (const status of [401, 429]) {
  test(`sanitizes upstream ${status}`, async (t) => {
    const api = await start(t, async () => Response.json({ error: { message: "secret" } }, { status }));
    const result = await api.post(message);
    assert.equal(result.status, status === 429 ? 429 : 502);
    assert.doesNotMatch(await result.text(), /secret/);
  });
}
