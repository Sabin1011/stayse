
import type { PropertyInventory } from "../../domain/entities/property-inventory.entity.js";

export interface PropertyInventoryRepository {
  create(inventory: PropertyInventory): Promise<PropertyInventory>;

  findById(id: string): Promise<PropertyInventory | null>;

  findByPropertyId(propertyId: string): Promise<PropertyInventory | null>;

  update(inventory: PropertyInventory): Promise<PropertyInventory>;
}
