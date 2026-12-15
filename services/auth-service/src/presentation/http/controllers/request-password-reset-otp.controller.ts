import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";

import type { RequestPasswordResetOtp } from "../../../application/use-cases/request-password-reset-otp.use-case.js";

import { requestPasswordResetOtpSchema } from "../validators/request-password-reset-otp.validator.js";

export class RequestPasswordResetOtpController {
  constructor(
    private readonly requestPasswordResetOtp: RequestPasswordResetOtp,
  ) {}

  handle = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const validation = requestPasswordResetOtpSchema.safeParse(req.body);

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
      await this.requestPasswordResetOtp.execute(validation.data);

      res.status(HttpStatus.OK).json({
        message: HttpMessages.PASSWORD_RESET_CODE_REQUESTED,
      });
    } catch (error) {
      next(error);
    }
  };
}