import type { UserRepository } from "../interfaces/repositories/user-repository.interface.js";
import type { VerificationChallengeRepository } from "../interfaces/repositories/verification-challenge-repository.interface.js";
import type { PasswordHasher } from "../interfaces/security/password-hasher.interface.js";
import type { OtpGenerator } from "../interfaces/security/otp-generator.interface.js";
import type { OtpHasher } from "../interfaces/security/otp-hasher.interface.js";
import type { EmailSender } from "../interfaces/email/email-sender.interface.js";

import { VerificationChallenge } from "../../domain/entities/verification-challenge.entity.js";
import { EmailAddress } from "../../domain/value-objects/email-address.vo.js";

import { AppError } from "../errors/app-error.js";
import type { ExternalIdentityRepository } from "../interfaces/repositories/external-identity-repository.interface.js";

export interface RequestEmailChangeOtpInput {
  userId: string;
  currentPassword: string;
  newEmail: string;
}

export class RequestEmailChangeOtp {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly challengeRepository: VerificationChallengeRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly otpGenerator: OtpGenerator,
    private readonly otpHasher: OtpHasher,
    private readonly emailSender: EmailSender,
    private readonly externalIdentityRepository: ExternalIdentityRepository,
  ) {}

  async execute(input: RequestEmailChangeOtpInput): Promise<void> {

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

    const user = await this.userRepository.findById(input.userId);

    if (!user) {
      throw new AppError("User not found", "USER_NOT_FOUND");
    }

    if (user.status !== "active" || !user.isEmailVerified) {
      throw new AppError(
        "Only active, verified accounts can change their email",
        "EMAIL_CHANGE_NOT_ALLOWED",
      );
    }

    const passwordMatches = await this.passwordHasher.compare(
      input.currentPassword,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new AppError(
        "Current password is incorrect",
        "INVALID_CURRENT_PASSWORD",
      );
    }

    const newEmail = EmailAddress.create(input.newEmail).getValue();

    if (newEmail === user.email.getValue()) {
      throw new AppError(
        "New email must be different from your current email",
        "EMAIL_UNCHANGED",
      );
    }

    const existingUser = await this.userRepository.findByEmail(newEmail);

    if (existingUser) {
      throw new AppError(
        "This email address is already registered",
        "EMAIL_ALREADY_EXISTS",
      );
    }

    // Enforce a 30-second cooldown for this proposed email.
    const latestChallenge =
      await this.challengeRepository.findLatestByTargetAndType(
        newEmail,
        "email_change",
      );

    if (latestChallenge) {
      const elapsedMs =
        Date.now() - latestChallenge.createdAt.getTime();

      if (elapsedMs < 30_000) {
        const remainingSeconds = Math.ceil(
          (30_000 - elapsedMs) / 1000,
        );

        throw new AppError(
          `Please wait ${remainingSeconds} seconds before requesting another OTP`,
          "OTP_RESEND_COOLDOWN",
        );
      }
    }

    const otp = this.otpGenerator.generate();
    const tokenHash = this.otpHasher.hash(otp);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this.challengeRepository.invalidateActiveByTargetAndType(
      newEmail,
      "email_change",
    );

    const challenge = VerificationChallenge.create({
      userId: input.userId,
      challengeType: "email_change",
      target: newEmail,
      tokenHash,
      expiresAt,
      maxAttempts: 5,
    });

    await this.challengeRepository.create({
      userId: input.userId,
      challengeType: challenge.challengeType,
      target: challenge.target,
      tokenHash: challenge.tokenHash,
      expiresAt: challenge.expiresAt,
      maxAttempts: challenge.maxAttempts,
    });

    await this.emailSender.sendEmail(
      newEmail,
      "Confirm your new Stayse email address",
      `Your Stayse email change verification code is ${otp}. It expires in 5 minutes. If you did not request this change, you can ignore this email.`,
    );
  }
}