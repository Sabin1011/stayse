import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";

import type { VerifyPasswordResetOtp } from "../../../application/use-cases/verify-password-reset-otp.use-case.js";

import { verifyPasswordResetOtpSchema } from "../validators/verify-password-reset-otp.validator.js";

export class VerifyPasswordResetOtpController {
  constructor(
    private readonly verifyPasswordResetOtp: VerifyPasswordResetOtp,
  ) {}

  handle = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const validation = verifyPasswordResetOtpSchema.safeParse(req.body);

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
      const result = await this.verifyPasswordResetOtp.execute(
        validation.data,
      );

      res.status(HttpStatus.OK).json({
        message: HttpMessages.OTP_VERIFIED_SUCCESSFULLY,
        resetToken: result.resetToken,
      });
    } catch (error) {
      next(error);
    }
  };
}