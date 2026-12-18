export const dimensions = 384;

export type Listing = {
  propertyId: string;
  title: string;
  city: string;
  state: string;
  propertyType: string;
  guestCapacity: number;
  amenities: string[];
  text: string;
};

export interface PropertyGateway {
  fetchPublished(): Promise<Listing[]>;
}

export interface Embedder {
  fingerprint: string;
  embed(texts: string[]): Promise<number[][]>;
}

export interface IndexedPoint {
  id: string;
  vector: number[];
  payload: Listing & { contentHash: string };
}

export interface VectorStore {
  snapshot(): Promise<Map<string, string>>;
  upsert(points: IndexedPoint[]): Promise<void>;
  remove(ids: string[]): Promise<void>;
}
