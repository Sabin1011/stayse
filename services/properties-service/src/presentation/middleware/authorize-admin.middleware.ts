import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";

import type { AuthenticatedRequest } from "../types/authenticated-request.js";

export class AuthorizeAdminMiddleware {
  handle = (
    req: Request,
    res: Response,
    next: NextFunction,
  ): void => {
    const authenticatedRequest = req as AuthenticatedRequest;

    if (!authenticatedRequest.auth) {
      res.status(HttpStatus.UNAUTHORIZED).json({
        message: HttpMessages.AUTHENTICATION_IS_REQUIRED,
      });
      return;
    }

    const isAdmin = authenticatedRequest.auth.roles.some(
      (role) => role.toLowerCase() === "admin",
    );

    if (!isAdmin) {
      res.status(HttpStatus.FORBIDDEN).json({
        message: HttpMessages.ADMIN_ACCESS_REQUIRED,
      });
      return;
    }

    next();
  };
}