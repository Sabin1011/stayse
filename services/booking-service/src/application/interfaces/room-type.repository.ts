
import type { RoomType } from "../../domain/entities/room-type.entity.js";

export interface RoomTypeRepository {
  create(roomType: RoomType): Promise<RoomType>;

  findById(id: string): Promise<RoomType | null>;

  findByInventoryId(inventoryId: string): Promise<RoomType[]>;

  update(roomType: RoomType): Promise<RoomType>;
}
