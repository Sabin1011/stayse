export interface FavoriteRepository {
  list(userId: string): Promise<string[]>;
  add(userId: string, propertyId: string): Promise<void>;
  remove(userId: string, propertyId: string): Promise<void>;
}
