import type { FavoriteRepository } from "../interfaces/favorite.repository.js";
import type { PropertyRepository } from "../interfaces/property.repository.js";

export class FavoritesUseCase {
  constructor(
    private readonly favorites: FavoriteRepository,
    private readonly properties: Pick<PropertyRepository, "findPublished" | "findPublishedById">,
  ) {}

  async list(userId: string) {
    const ids = await this.favorites.list(userId);
    if (!ids.length) return [];
    const published = await this.properties.findPublished(ids);
    const byId = new Map(published.map((property) => [property.props.id, property]));
    return ids.reverse().flatMap((id) => byId.get(id) ?? []);
  }

  async add(userId: string, propertyId: string) {
    const property = await this.properties.findPublishedById(propertyId);
    if (!property?.props.id) return false;
    await this.favorites.add(userId, property.props.id);
    return true;
  }

  remove(userId: string, propertyId: string) {
    return this.favorites.remove(userId, propertyId);
  }
}
