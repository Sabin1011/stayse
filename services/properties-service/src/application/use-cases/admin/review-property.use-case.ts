import type { PropertyRepository } from "../../interfaces/property.repository.js";

export type PropertyReviewAction =
  | "APPROVE"
  | "REQUEST_CHANGES"
  | "REJECT";

export class ReviewPropertyUseCase {
  constructor(
    private readonly propertyRepository: PropertyRepository,
  ) {}

  async execute(input: {
    propertyId: string;
    adminUserId: string;
    action: PropertyReviewAction;
    note?: string;
  }) {
    const property = await this.propertyRepository.findById(
      input.propertyId,
    );

    if (!property) {
      return null;
    }

    property.reviewByAdmin(
      input.adminUserId,
      input.action,
      input.note,
    );

    return this.propertyRepository.updateReview(property);
  }
}