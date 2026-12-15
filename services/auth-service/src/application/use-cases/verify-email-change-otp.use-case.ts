import type { UserRepository } from "../interfaces/repositories/user-repository.interface.js";
import type { VerificationChallengeRepository } from "../interfaces/repositories/verification-challenge-repository.interface.js";
import type { EmailChangeRepository } from "../interfaces/repositories/email-change-repository.interface.js";
import type { RefreshSessionRepository } from "../interfaces/repositories/refresh-session-repository.interface.js";
import type { OtpHasher } from "../interfaces/security/otp-hasher.interface.js";

import { AppError } from "../errors/app-error.js";
import type { ExternalIdentityRepository } from "../interfaces/repositories/external-identity-repository.interface.js";

export interface VerifyEmailChangeOtpInput {
  userId: string;
  newEmail: string;
  otp: string;
}

export class VerifyEmailChangeOtp {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly challengeRepository: VerificationChallengeRepository,
    private readonly emailChangeRepository: EmailChangeRepository,
    private readonly refreshSessionRepository: RefreshSessionRepository,
    private readonly otpHasher: OtpHasher,
    private readonly externalIdentityRepository: ExternalIdentityRepository,
  ) {}

  async execute(input: VerifyEmailChangeOtpInput): Promise<void> {
    const googleIdentity =
      await this.externalIdentityRepository.findByUserId(
        input.userId,
        "GOOGLE",
      );

    if (googleIdentity) {
      throw new AppError(
        "Email address cannot be changed for Google-linked accounts",
        "GOOGLE_EMAIL_CHANGE_NOT_ALLOWED",
      );
    }
    const newEmail = input.newEmail.trim().toLowerCase();

    const challenge =
      await this.challengeRepository.findActiveByTargetAndType(
        newEmail,
        "email_change",
      );

    if (!challenge || challenge.userId !== input.userId) {
      throw new AppError(
        "Invalid or expired email change code",
        "INVALID_OR_EXPIRED_OTP",
      );
    }

    const isValid = this.otpHasher.verify(
      input.otp,
      challenge.tokenHash,
    );

    if (!isValid) {
      await this.challengeRepository.incrementAttemptCount(
        challenge.id!,
      );

      throw new AppError(
        "Incorrect verification code",
        "INVALID_OTP",
      );
    }

    const user = await this.userRepository.findById(input.userId);

    if (!user) {
      throw new AppError("User not found", "USER_NOT_FOUND");
    }

    if (user.status !== "active" || !user.isEmailVerified) {
      throw new AppError(
        "This account is not eligible to change its email",
        "EMAIL_CHANGE_NOT_ALLOWED",
      );
    }

    user.changeEmail(newEmail);

    try {
      const completed =
        await this.emailChangeRepository.completeEmailChange(
          user,
          challenge.id!,
        );

      if (!completed) {
        throw new AppError(
          "This email change code is no longer valid",
          "INVALID_OR_EXPIRED_OTP",
        );
      }
    } catch (error) {
      // PostgreSQL unique_violation: another account may have
      // registered this email after the initial availability check.
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "23505"
      ) {
        throw new AppError(
          "This email address is already registered",
          "EMAIL_ALREADY_EXISTS",
        );
      }

      throw error;
    }

    // Force sign-in again after changing the account email.
    await this.refreshSessionRepository.revokeAllForUser(input.userId);
  }
}