export type Decoder<T> = { parse(value: unknown): T };

export interface Cache {
  get<T>(key: string, decoder: Decoder<T>): Promise<T | undefined>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  invalidate(key: string): Promise<void>;
  getOrLoad<T>(
    key: string,
    decoder: Decoder<T>,
    ttlSeconds: number,
    load: () => Promise<T>,
  ): Promise<T>;
}
