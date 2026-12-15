
import { randomUUID } from "node:crypto";

import type { PropertyRepository } from "../../interfaces/property.repository.js";
import type { ImageStorage } from "../../interfaces/image-storage.interface.js";

export class UploadPropertyImageUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
    private readonly imageStorage: ImageStorage,
  ) {}

  async execute(input: {
    propertyId: string;
    hostId: string;
    file: Buffer;
  }) {
    const property =
      await this.propertyRepository.findByIdAndHostId(
        input.propertyId,
        input.hostId,
      );

    if (!property) {
      return null;
    }

    if (property.props.status !== "DRAFT") {
      throw new Error("Only draft properties can receive images");
    }

    if (property.props.images.length >= 20) {
      throw new Error("Maximum 20 property images allowed");
    }

    const uploaded = await this.imageStorage.upload(
      input.file,
      `stayse/properties/${input.propertyId}`,
    );

    const image = {
      id: randomUUID(),
      imageUrl: uploaded.imageUrl,
      publicId: uploaded.publicId,
      uploadedAt: new Date(),
    };

    try {
      property.addImage(image);

      return await this.propertyRepository.update(property);
    } catch (error) {
      // Roll back the external upload if database persistence fails.
      await this.imageStorage.delete(uploaded.publicId);
      throw error;
    }
  }
}
