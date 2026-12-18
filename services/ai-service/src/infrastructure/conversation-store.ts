import { Redis } from "ioredis";
import { conversation, sessionSeconds, type ConversationStore } from "../application/interfaces/conversation.js";

export function createConversationStore(host: string, port: number, password: string): ConversationStore {
  const redis = new Redis({
    host, port, username: "ai", password, keyPrefix: "ai:conversation:",
    enableReadyCheck: false, maxRetriesPerRequest: 1, commandTimeout: 2500,
    connectTimeout: 2000, lazyConnect: true,
  });
  redis.on("error", () => console.warn("AI conversation storage unavailable"));
  return {
    async load(key) {
      const value = await redis.get(key);
      return conversation.parse(value ? JSON.parse(value) : {});
    },
    async save(key, state) {
      await redis.set(key, JSON.stringify(conversation.parse(state)), "EX", sessionSeconds);
    },
  };
}
