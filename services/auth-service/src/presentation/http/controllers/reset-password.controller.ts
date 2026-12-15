import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";

import type { ResetPassword } from "../../../application/use-cases/reset-password.use-case.js";

import { resetPasswordSchema } from "../validators/reset-password.validator.js";

export class ResetPasswordController {
  constructor(
    private readonly resetPassword: ResetPassword,
  ) {}

  handle = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const validation = resetPasswordSchema.safeParse(req.body);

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
      await this.resetPassword.execute(validation.data);

      res.status(HttpStatus.OK).json({
        message: HttpMessages.PASSWORD_RESET_SIGN_IN_AGAIN,
      });
    } catch (error) {
      next(error);
    }
  };
}