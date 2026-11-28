
import type { PropertyRepository } from "../../interfaces/property.repository.js";
import type { UpdatePropertyDTO } from "../../dto/create-property.dto.js";

export class UpdatePropertyUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute(input: {
    propertyId: string;
    hostId: string;
    data: UpdatePropertyDTO;
  }) {
    const property =
      await this.propertyRepository.findByIdAndHostId(
        input.propertyId,
        input.hostId,
      );

    if (!property) {
      return null;
    }

    property.updateDetails(input.data);

    return this.propertyRepository.update(property);
  }
}
