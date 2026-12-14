import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";

import type { RequestEmailChangeOtp } from "../../../application/use-cases/request-email-change-otp.use-case.js";

import { requestEmailChangeOtpSchema } from "../validators/request-email-change-otp.validator.js";

export class RequestEmailChangeOtpController {
  constructor(
    private readonly requestEmailChangeOtp: RequestEmailChangeOtp,
  ) {}

  handle = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const validation = requestEmailChangeOtpSchema.safeParse(req.body);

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

      await this.requestEmailChangeOtp.execute({
        userId: authenticatedUser.userId,
        currentPassword: validation.data.currentPassword,
        newEmail: validation.data.newEmail,
      });

      res.status(HttpStatus.OK).json({
        message: HttpMessages.EMAIL_CHANGE_CODE_SENT,
      });
    } catch (error) {
      next(error);
    }
  };
}