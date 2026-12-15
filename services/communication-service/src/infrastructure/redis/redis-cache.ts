import { Redis } from "ioredis";
import type { Cache, Decoder } from "../../application/interfaces/cache.js";

export class RedisCache implements Cache {
  private readonly client: Redis;

  constructor(options: { host: string; port: number; password: string }) {
    this.client = new Redis({
      ...options,
      username: "communication",
      keyPrefix: "communication:",
      connectTimeout: 1000,
      commandTimeout: 500,
      enableOfflineQueue: false,
      enableReadyCheck: false,
      maxRetriesPerRequest: 0,
      retryStrategy: (attempt) => Math.min(attempt * 500, 10000),
    });

    let unavailable = false;
    this.client.on("error", (error) => {
      if (!unavailable) console.warn("Redis cache unavailable:", error.message);
      unavailable = true;
    });
    this.client.on("ready", () => {
      unavailable = false;
      console.log("Redis cache connected");
    });
  }

  isConnected(): boolean {
    return this.client.status === "ready";
  }

  async get<T>(key: string, decoder: Decoder<T>): Promise<T | undefined> {
    if (!this.isConnected()) return undefined;
    try {
      const raw = await this.client.get(key);
      return raw === null ? undefined : decoder.parse(JSON.parse(raw));
    } catch {
      // Stale schemas and failed reads are both cache misses.
      return undefined;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
      throw new RangeError("Cache TTL must be a positive integer in seconds");
    }
    if (!this.isConnected()) return;
    const raw = JSON.stringify(value);
    await this.client.set(key, raw, "EX", ttlSeconds).catch(() => {
      console.warn("Redis cache write failed");
    });
  }

  async invalidate(key: string): Promise<void> {
    if (!this.isConnected()) return;
    await this.client.del(key).catch(() => {
      console.warn("Redis cache invalidation failed");
    });
  }

  async getOrLoad<T>(
    key: string,
    decoder: Decoder<T>,
    ttlSeconds: number,
    load: () => Promise<T>,
  ): Promise<T> {
    const cached = await this.get(key, decoder);
    if (cached !== undefined) return cached;
    const value = await load();
    await this.set(key, value, ttlSeconds);
    return value;
  }

  close(): void {
    this.client.disconnect();
  }
}
