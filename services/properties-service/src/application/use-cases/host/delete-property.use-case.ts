
import type { PropertyRepository } from "../../interfaces/property.repository.js";

import type { ImageStorage } from "../../interfaces/image-storage.interface.js";

export class DeletePropertyUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
    private readonly imageStorage: ImageStorage,
  ) {}

  async execute(input: {
    propertyId: string;
    hostId: string;
  }): Promise<boolean> {
    const property =
      await this.propertyRepository.findByIdAndHostId(
        input.propertyId,
        input.hostId,
      );

    if (!property) {
      return false;
    }

    if (property.props.status !== "DRAFT") {
      throw new Error("Only draft properties can be deleted");
    }

    // Remove Cloudinary images before deleting the database record.
    for (const image of property.props.images) {
      await this.imageStorage.delete(image.publicId);
    }

    return this.propertyRepository.delete(
      input.propertyId,
      input.hostId,
    );
  }
}
