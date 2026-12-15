import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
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
      res.status(HttpStatus.BAD_REQUEST).json({
        message: HttpMessages.VALIDATION_FAILED,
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

      res.status(HttpStatus.OK).json({
        message: HttpMessages.EMAIL_CHANGED_SIGN_IN_AGAIN,
      });
    } catch (error) {
      next(error);
    }
  };
}