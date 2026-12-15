import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";
import { AssignUserRole } from "../../../application/use-cases/assign-user-role.use-case.js";

export class AssignUserRoleController {
  constructor(
    private readonly assignUserRole: AssignUserRole,
  ) {}

  handle = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { userId } = req.body;

      if (typeof userId !== "string" || !userId.trim()) {
        res.status(HttpStatus.BAD_REQUEST).json({
          message: HttpMessages.VALID_USERID_IS_REQUIRED,
        });
        return;
      }

      await this.assignUserRole.execute({ userId });

      res.status(HttpStatus.OK).json({
        message: HttpMessages.HOST_ROLE_ASSIGNED_SUCCESSFULLY,
      });
    } catch (error) {
      next(error);
    }
  };
}