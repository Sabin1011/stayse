
import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";

import type { UploadProfileImageUseCase } from "../../../application/use-cases/upload-profile-image.use-case.js";

export class UploadProfileImageController {
  constructor(
    private readonly uploadProfileImageUseCase: UploadProfileImageUseCase,
  ) {}

  handle = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const authenticatedUser = res.locals.authenticatedUser as {
        userId: string;
        email: string;
      };

      if (!req.file) {
        res.status(HttpStatus.BAD_REQUEST).json({
          message: HttpMessages.PROFILE_IMAGE_IS_REQUIRED,
        });
        return;
      }

      const user = await this.uploadProfileImageUseCase.execute({
        userId: authenticatedUser.userId,
        file: req.file.buffer,
      });

      res.status(HttpStatus.OK).json({
        message: HttpMessages.PROFILE_IMAGE_UPLOADED_SUCCESSFULLY,
        user,
      });
    } catch (error) {
      next(error);
    }
  };
}
