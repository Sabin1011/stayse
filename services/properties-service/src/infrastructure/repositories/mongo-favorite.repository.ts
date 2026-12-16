import { model, Schema } from "mongoose";
import type { FavoriteRepository } from "../../application/interfaces/favorite.repository.js";

const favorites = model("Favorites", new Schema({
  _id: { type: String, required: true },
  propertyIds: [String],
}));

export class MongoFavoriteRepository implements FavoriteRepository {
  async list(userId: string) {
    const record = await favorites.findById(userId).lean().exec();
    return record?.propertyIds ?? [];
  }

  async add(userId: string, propertyId: string) {
    await favorites.updateOne(
      { _id: userId },
      { $addToSet: { propertyIds: propertyId } },
      { upsert: true },
    ).exec();
  }

  async remove(userId: string, propertyId: string) {
    await favorites.updateOne(
      { _id: userId },
      { $pull: { propertyIds: propertyId } },
    ).exec();
  }
}
