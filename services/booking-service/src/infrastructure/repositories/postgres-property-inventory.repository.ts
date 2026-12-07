import type { Pool } from "pg";

import type { PropertyInventoryRepository } from "../../application/interfaces/property-inventory.repository.js";
import { PropertyInventory } from "../../domain/entities/property-inventory.entity.js";
import { InventoryMode } from "../../domain/enums/inventory-mode.enum.js";
import { BookingError } from "../../domain/errors/booking.error.js";

export class PostgresPropertyInventoryRepository
  implements PropertyInventoryRepository
{
  constructor(private readonly pool: Pool) {}

  private map(row: Record<string, any>): PropertyInventory {
    return new PropertyInventory({
      id: row.id,
      propertyId: row.property_id,
      inventoryMode: row.inventory_mode as InventoryMode,
      currency: row.currency,
      cleaningFeeMinor: Number(row.cleaning_fee_minor),
      entirePropertyPriceMinor:
        row.entire_property_price_minor === null
          ? null
          : Number(row.entire_property_price_minor),
      isActive: row.is_active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  }

async create(inventory: PropertyInventory): Promise<PropertyInventory> {
  const { props } = inventory;

  try {
    const result = await this.pool.query(
      `INSERT INTO property_inventory (
        property_id,
        inventory_mode,
        currency,
        cleaning_fee_minor,
        entire_property_price_minor,
        is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
      [
        props.propertyId,
        props.inventoryMode,
        props.currency,
        props.cleaningFeeMinor,
        props.entirePropertyPriceMinor,
        props.isActive,
      ],
    );

    return this.map(result.rows[0]);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new BookingError(
        "Inventory already exists for this property",
        "INVENTORY_ALREADY_EXISTS",
      );
    }

    throw error;
  }
}

  async findById(id: string): Promise<PropertyInventory | null> {
    const result = await this.pool.query(
      "SELECT * FROM property_inventory WHERE id = $1",
      [id],
    );

    return result.rows[0] ? this.map(result.rows[0]) : null;
  }

  async findByPropertyId(
    propertyId: string,
  ): Promise<PropertyInventory | null> {
    const result = await this.pool.query(
      "SELECT * FROM property_inventory WHERE property_id = $1",
      [propertyId],
    );

    return result.rows[0] ? this.map(result.rows[0]) : null;
  }

  async update(inventory: PropertyInventory): Promise<PropertyInventory> {
    if (!inventory.props.id) {
      throw new Error("Inventory ID is required for update");
    }

    const { props } = inventory;

    const result = await this.pool.query(
      `UPDATE property_inventory
       SET inventory_mode = $2,
           currency = $3,
           cleaning_fee_minor = $4,
           entire_property_price_minor = $5,
           is_active = $6,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        props.id,
        props.inventoryMode,
        props.currency,
        props.cleaningFeeMinor,
        props.entirePropertyPriceMinor,
        props.isActive,
      ],
    );

    if (!result.rows[0]) {
      throw new Error("Property inventory not found");
    }

    return this.map(result.rows[0]);
  }
}