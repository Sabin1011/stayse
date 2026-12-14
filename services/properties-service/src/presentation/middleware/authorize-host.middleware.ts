
import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";

import type { AuthenticatedRequest } from "../types/authenticated-request.js";

export class AuthorizeHostMiddleware {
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

    const isHost = authenticatedRequest.auth.roles.some(
      (role) => role.toLowerCase() === "host",
    );

    if (!isHost) {
      res.status(HttpStatus.FORBIDDEN).json({
        message: HttpMessages.HOST_ACCESS_REQUIRED,
      });
      return;
    }

    next();
  };
}
