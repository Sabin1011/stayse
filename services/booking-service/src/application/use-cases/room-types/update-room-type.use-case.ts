import { BookingError } from "../../../domain/errors/booking.error.js";
import type { RoomTypeRepository } from "../../interfaces/room-type.repository.js";

export interface UpdateRoomTypeInput {
  roomTypeId: string;
  name?: string;
  description?: string | null;
  maxGuests?: number;
  quantity?: number;
  pricePerNightMinor?: number;
}

export class UpdateRoomTypeUseCase {
  constructor(
    private readonly roomTypeRepository: RoomTypeRepository,
  ) {}

  async execute(input: UpdateRoomTypeInput) {
    const roomType = await this.roomTypeRepository.findById(
      input.roomTypeId,
    );

    if (!roomType) {
      throw new BookingError("Room type not found", "ROOM_TYPE_NOT_FOUND");
    }

    if (
      input.name !== undefined ||
      input.description !== undefined ||
      input.maxGuests !== undefined
    ) {
      roomType.updateDetails({
        name: input.name ?? roomType.props.name,
        description:
          input.description === undefined
            ? roomType.props.description
            : input.description,
        maxGuests: input.maxGuests ?? roomType.props.maxGuests,
      });
    }

    if (input.quantity !== undefined) {
      roomType.updateQuantity(input.quantity);
    }

    if (input.pricePerNightMinor !== undefined) {
      roomType.updatePrice(input.pricePerNightMinor);
    }

    return this.roomTypeRepository.update(roomType);
  }
}