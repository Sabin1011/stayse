import type { User } from "../../../domain/entities/user.entity.js";

export interface EmailChangeRepository {
  completeEmailChange(
    user: User,
    challengeId: string,
  ): Promise<boolean>;
}