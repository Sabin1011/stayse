import type { HostApplication } from "./host-application.entity.js";
import { VerificationType } from "../enums/host-application.enum.js";
import { HostAccountError } from "../errors/host-account.error.js";

export interface HostAccountProps {
  id: string | null;
  userId: string;
  sourceApplicationId: string;

  hostType: VerificationType;

  legalName: string;
  contactEmail: string;
  contactPhone: string;

  residentialAddress: {
    addressLine: string;
    city: string;
    state: string;
    postalCode: string;
    countryCode: string;
  };

  businessDetails?: {
    businessName: string;
    registrationNumber?: string | undefined;
  };

  createdAt: Date;
  updatedAt: Date;
}

export class HostAccount {
  constructor(public readonly props: HostAccountProps) {}

  get id(): string | null {
    return this.props.id;
  }

  static createFromApprovedApplication(
      application: HostApplication,
    ): HostAccount {
    const props = application.props;

    if (!props.id) {
      throw new HostAccountError(
        "Cannot create a Host Account from an unsaved application",
      );
    }

    if (!props.hostId) {
      throw new HostAccountError(
        "Host user ID is required",
      );
    }

    if (!props.review.reviewedAt) {
      throw new HostAccountError(
        "Application must be approved before creating a Host Account",
      );
    }

    const now = new Date();

    return new HostAccount({
      id: null,
      userId: props.hostId,
      sourceApplicationId: props.id,
      hostType: props.verificationType,

      legalName: props.applicantDetails.legalName,
      contactEmail: props.applicantDetails.contactEmail,
      contactPhone: props.applicantDetails.contactPhone,

      residentialAddress: {
        ...props.applicantDetails.residentialAddress,
      },

      ...(props.businessDetails
        ? {
            businessDetails: {
              ...props.businessDetails,
            },
          }
        : {}),

      createdAt: now,
      updatedAt: now,
    });
  }
}