
import type { HostAccountRepository } from "../../application/interfaces/host-account.repository.js";

import { HostAccount } from "../../domain/entities/host-account.entity.js";

import { HostAccountError } from "../../domain/errors/host-account.error.js";

import { HostAccountModel } from "../database/mongodb/models/host-account.model.js";

import {
  HostAccountMapper,
  type PersistedHostAccount,
} from "../mappers/host-account.mapper.js";

export class MongoHostAccountRepository
  implements HostAccountRepository
{
  async findByUserId(
    userId: string,
  ): Promise<HostAccount | null> {
    const document = await HostAccountModel.findOne({
      userId,
    }).exec();

    if (!document) {
      return null;
    }

    return HostAccountMapper.toDomain(
      document.toObject() as unknown as PersistedHostAccount,
    );
  }

  async create(
    hostAccount: HostAccount,
  ): Promise<HostAccount> {
    const persistenceData =
      HostAccountMapper.toPersistence(hostAccount);

    try {
      const document = new HostAccountModel({
        ...persistenceData,
        ...(persistenceData.businessDetails
          ? {
              businessDetails: {
                businessName:
                  persistenceData.businessDetails.businessName,
                ...(persistenceData.businessDetails.registrationNumber
                  ? {
                      registrationNumber:
                        persistenceData.businessDetails.registrationNumber,
                    }
                  : {}),
              },
            }
          : {}),
      });

      const savedDocument = await document.save();

      return HostAccountMapper.toDomain(
        savedDocument.toObject() as unknown as PersistedHostAccount,
      );
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
      ) {
        throw new HostAccountError(
          "A Host Account already exists for this user or application",
        );
      }

      throw error;
    }
  }
}
