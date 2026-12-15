import { Types } from "mongoose";

import { HostAccount } from "../../domain/entities/host-account.entity.js";
import type { HostAccountProps } from "../../domain/entities/host-account.entity.js";

export interface PersistedHostAccount
  extends Omit<HostAccountProps, "id"> {
  _id: Types.ObjectId | string;
}

export class HostAccountMapper {
  static toDomain(
    document: PersistedHostAccount,
  ): HostAccount {
    return new HostAccount({
      id: document._id.toString(),
      userId: document.userId,
      sourceApplicationId: document.sourceApplicationId,
      hostType: document.hostType,

      legalName: document.legalName,
      contactEmail: document.contactEmail,
      contactPhone: document.contactPhone,

      residentialAddress: {
        ...document.residentialAddress,
      },

      ...(document.businessDetails
        ? {
            businessDetails: {
              ...document.businessDetails,
            },
          }
        : {}),

      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    });
  }

  static toPersistence(
    account: HostAccount,
  ): Omit<HostAccountProps, "id"> {
    const {
      id: _id,
      ...persistenceData
    } = account.props;

    return persistenceData;
  }
}