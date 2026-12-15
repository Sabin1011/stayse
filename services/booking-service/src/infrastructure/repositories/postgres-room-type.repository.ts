import type { Pool } from "pg";

import type { RoomTypeRepository } from "../../application/interfaces/room-type.repository.js";
import { RoomType } from "../../domain/entities/room-type.entity.js";

export class PostgresRoomTypeRepository implements RoomTypeRepository {
  constructor(private readonly pool: Pool) {}

  private map(row: Record<string, any>): RoomType {
    return new RoomType({
      id: row.id,
      inventoryId: row.inventory_id,
      name: row.name,
      description: row.description,
      quantity: row.quantity,
      maxGuests: row.max_guests,
      pricePerNightMinor: Number(row.price_per_night_minor),
      currency: row.currency,
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  }

  async create(roomType: RoomType): Promise<RoomType> {
    const { props } = roomType;

    const result = await this.pool.query(
      `INSERT INTO room_types (
        inventory_id, name, description, quantity,
        max_guests, price_per_night_minor, currency, is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        props.inventoryId,
        props.name,
        props.description,
        props.quantity,
        props.maxGuests,
        props.pricePerNightMinor,
        props.currency,
        props.isActive,
      ],
    );

    return this.map(result.rows[0]);
  }

  async findById(id: string): Promise<RoomType | null> {
    const result = await this.pool.query(
      "SELECT * FROM room_types WHERE id = $1",
      [id],
    );

    return result.rows[0] ? this.map(result.rows[0]) : null;
  }

  async findByInventoryId(inventoryId: string): Promise<RoomType[]> {
    const result = await this.pool.query(
      `SELECT * FROM room_types
       WHERE inventory_id = $1
       ORDER BY created_at DESC`,
      [inventoryId],
    );

    return result.rows.map((row) => this.map(row));
  }

  async update(roomType: RoomType): Promise<RoomType> {
    if (!roomType.props.id) {
      throw new Error("Room type ID is required for update");
    }

    const { props } = roomType;

    const result = await this.pool.query(
      `UPDATE room_types
       SET name = $2,
           description = $3,
           quantity = $4,
           max_guests = $5,
           price_per_night_minor = $6,
           currency = $7,
           is_active = $8,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        props.id,
        props.name,
        props.description,
        props.quantity,
        props.maxGuests,
        props.pricePerNightMinor,
        props.currency,
        props.isActive,
      ],
    );

    if (!result.rows[0]) {
      throw new Error("Room type not found");
    }

    return this.map(result.rows[0]);
  }
}