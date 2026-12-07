import { RoomType } from "../../../domain/entities/room-type.entity.js";
import { InventoryMode } from "../../../domain/enums/inventory-mode.enum.js";
import { BookingError } from "../../../domain/errors/booking.error.js";
import type { PropertyInventoryRepository } from "../../interfaces/property-inventory.repository.js";
import type { RoomTypeRepository } from "../../interfaces/room-type.repository.js";

export interface CreateRoomTypeInput {
  inventoryId: string;
  name: string;
  description: string | null;
  quantity: number;
  maxGuests: number;
  pricePerNightMinor: number;
}

export class CreateRoomTypeUseCase {
  constructor(
    private readonly inventoryRepository: PropertyInventoryRepository,
    private readonly roomTypeRepository: RoomTypeRepository,
  ) {}

  async execute(input: CreateRoomTypeInput): Promise<RoomType> {
    const inventory = await this.inventoryRepository.findById(
      input.inventoryId,
    );

    if (!inventory) {
      throw new BookingError("Inventory not found", "INVENTORY_NOT_FOUND");
    }

    if (!inventory.props.isActive) {
      throw new BookingError("Inventory is inactive", "INVENTORY_INACTIVE");
    }

    if (inventory.props.inventoryMode !== InventoryMode.ROOM_TYPES) {
      throw new BookingError(
        "Room types can only be added to room-based inventory",
        "INVALID_INVENTORY_MODE",
      );
    }

    const now = new Date();

    const roomType = new RoomType({
      id: null,
      inventoryId: input.inventoryId,
      name: input.name,
      description: input.description,
      quantity: input.quantity,
      maxGuests: input.maxGuests,
      pricePerNightMinor: input.pricePerNightMinor,
      currency: inventory.props.currency,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    return this.roomTypeRepository.create(roomType);
  }
}