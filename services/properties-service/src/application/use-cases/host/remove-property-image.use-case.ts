
import type { PropertyRepository } from "../../interfaces/property.repository.js";
import type { ImageStorage } from "../../interfaces/image-storage.interface.js";

export class RemovePropertyImageUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
    private readonly imageStorage: ImageStorage,
  ) {}

  async execute(input: {
    propertyId: string;
    imageId: string;
    hostId: string;
  }) {
    const property =
      await this.propertyRepository.findByIdAndHostId(
        input.propertyId,
        input.hostId,
      );

    if (!property) {
      return null;
    }

    const image = property.props.images.find(
      (item) => item.id === input.imageId,
    );

    if (!image) {
      return null;
    }

    // Remove the reference from MongoDB first.
    property.removeImage(input.imageId);

    await this.propertyRepository.update(property);

    // Then remove the physical image.
    await this.imageStorage.delete(image.publicId);

    return true;
  }
}
