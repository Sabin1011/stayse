import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";
import type { UpdateUserProfileUseCase } from "../../../application/use-cases/update-user-profile.use-case.js";

export class UpdateUserProfileController {
  constructor(
    private readonly updateUserProfileUseCase: UpdateUserProfileUseCase,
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

      const { fullName } = req.body;

      const user = await this.updateUserProfileUseCase.execute({
        userId: authenticatedUser.userId,
        fullName,
      });

      res.status(HttpStatus.OK).json({
        message: HttpMessages.PROFILE_UPDATED_SUCCESSFULLY,
        user,
      });
    } catch (error) {
      next(error);
    }
  };
}