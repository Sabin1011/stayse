
import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type {Request, Response, NextFunction } from "express";
import type { UserRepository } from "../../../application/interfaces/repositories/user-repository.interface.js";
import type { AuthenticatedUser } from "./authenticate.middleware.js";

export class AuthorizeRolesMiddleware {
  constructor(
    private readonly userRepository: UserRepository,
  ) {}

  require = (...allowedRoles: string[]) => {
    return async (
      _req: Request,
      res: Response,
      next: NextFunction,
    ): Promise<void> => {
      try {
        const authenticatedUser = res.locals
          .authenticatedUser as AuthenticatedUser | undefined;

        if (!authenticatedUser) {
          res.status(HttpStatus.UNAUTHORIZED).json({
            message: HttpMessages.AUTHENTICATION_REQUIRED,
          });
          return;
        }

        const userRoles =
          await this.userRepository.findRolesByUserId(
            authenticatedUser.userId,
          );

        const hasRequiredRole = userRoles.some((role) =>
          allowedRoles.includes(role),
        );

        if (!hasRequiredRole) {
          res.status(HttpStatus.FORBIDDEN).json({
            message: HttpMessages.YOU_DO_NOT_HAVE_PERMISSION_TO_ACCESS_THIS_RESOURCE,
          });
          return;
        }

        next();
      } catch {
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
          message: HttpMessages.UNABLE_TO_VERIFY_USER_PERMISSIONS,
        });
      }
    };
  };
}
