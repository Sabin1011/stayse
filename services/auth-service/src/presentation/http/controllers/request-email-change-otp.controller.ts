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

      await this.requestEmailChangeOtp.execute({
        userId: authenticatedUser.userId,
        currentPassword: validation.data.currentPassword,
        newEmail: validation.data.newEmail,
      });

      res.status(200).json({
        message:
          "A verification code has been sent to your new email address.",
      });
    } catch (error) {
      next(error);
    }
  };
}