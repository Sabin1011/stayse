import type { Request, Response, NextFunction } from "express";

import type { VerifyEmailChangeOtp } from "../../../application/use-cases/verify-email-change-otp.use-case.js";

import { verifyEmailChangeOtpSchema } from "../validators/verify-email-change-otp.validator.js";

export class VerifyEmailChangeOtpController {
  constructor(
    private readonly verifyEmailChangeOtp: VerifyEmailChangeOtp,
  ) {}

  handle = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const validation = verifyEmailChangeOtpSchema.safeParse(req.body);

    if (!validation.success) {
      res.status(400).json({
        message: "Validation failed",
        errors: validation.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      });
      return;
    }

    try {
      const authenticatedUser = res.locals.authenticatedUser as {
        userId: string;
        email: string;
      };

      await this.verifyEmailChangeOtp.execute({
        userId: authenticatedUser.userId,
        newEmail: validation.data.newEmail,
        otp: validation.data.otp,
      });

      res.status(200).json({
        message:
          "Email address changed successfully. Please sign in again.",
      });
    } catch (error) {
      next(error);
    }
  };
}