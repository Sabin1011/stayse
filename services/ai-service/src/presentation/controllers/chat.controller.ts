import { randomBytes } from "node:crypto";
import { InvalidSession, MemoryUnavailable, sessionSeconds } from "../../application/interfaces/conversation.js";
import { createUIMessageStream, pipeUIMessageStreamToResponse } from "ai";
import type { RequestHandler } from "express";
import { RateLimitError, type ChatPart } from "../../application/interfaces/llm-gateway.js";
import type { ChatUseCase } from "../../application/use-cases/chat.use-case.js";
import { chatSchema } from "../validators/chat.schema.js";

export function chatController(chat?: ChatUseCase): RequestHandler {
  return async (req, res) => {
    const input = chatSchema.safeParse(req.body);
    if (!input.success) {
      res.status(400).json({ error: "Send a message of 1 to 2000 characters." });
      return;
    }
    if (!chat) {
      res.status(503).json({ error: "Chat is not configured." });
      return;
    }

    const client = new AbortController();
    res.once("close", () => client.abort());
    const signal = AbortSignal.any([client.signal, AbortSignal.timeout(45000)]);
    // Wait for the first token so upstream failures can still set an HTTP status.
    const cookie = req.headers.cookie?.match(/(?:^|; *)stayse_ai=([a-f0-9]{64})(?:;|$)/)?.[1];
    const session = cookie ?? randomBytes(32).toString("hex");
    const tokens = chat.execute(input.data.message, signal, session, req.headers.authorization)[Symbol.asyncIterator]();
    try {
      const first = await tokens.next();
      if (first.done || signal.aborted) throw new Error("No response");
      res.cookie("stayse_ai", session, {
        httpOnly: true, sameSite: "lax", path: "/api/ai", maxAge: sessionSeconds * 1000,
        secure: req.secure || req.get("x-forwarded-proto") === "https",
      });
      res.set("Cache-Control", "private, no-store");
      const stream = createUIMessageStream({
        async execute({ writer }) {
          writer.write({ type: "start" });
          writer.write({ type: "text-start", id: "reply" });
          let token: IteratorResult<ChatPart> = first;
          while (!token.done) {
            if (typeof token.value === "string") {
              writer.write({ type: "text-delta", id: "reply", delta: token.value });
            } else if ("quote" in token.value) {
              writer.write({ type: "data-quote", data: token.value.quote });
            } else {
              writer.write({ type: "data-properties", data: token.value.cards });
            }
            token = await tokens.next();
          }
          if (signal.aborted) throw new Error("Interrupted");
          writer.write({ type: "text-end", id: "reply" });
          writer.write({ type: "finish" });
        },
        onError: () => "Response interrupted. Please try again.",
      });
      pipeUIMessageStreamToResponse({ response: res, stream });
    } catch (error) {
      if (client.signal.aborted) return;
      if (error instanceof InvalidSession) {
        res.status(401).json({ error: "Please sign in again." });
        return;
      }
      if (error instanceof MemoryUnavailable) {
        res.status(503).json({ error: "Conversation temporarily unavailable." });
        return;
      }
      const limited = error instanceof RateLimitError;
      res.status(limited ? 429 : signal.aborted ? 504 : 502).json({
        error: limited ? "Chat rate limit reached. Try again later." : "Chat temporarily unavailable.",
      });
    }
  };
}
