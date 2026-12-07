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
    revisionId?: string;
  }) {
    const property = await this.propertyRepository.findById(
      input.propertyId,
    );

    if (!property) {
      return null;
    }

    const expectedUpdatedAt = property.props.updatedAt;
    property.reviewByAdmin(
      input.adminUserId,
      input.action,
      input.note,
      input.revisionId,
    );

    return this.propertyRepository.updateReview(property, input.revisionId, expectedUpdatedAt);
  }
}