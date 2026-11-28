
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
      res.status(401).json({
        message: "Authentication is required",
      });
      return;
    }

    const isHost = authenticatedRequest.auth.roles.some(
      (role) => role.toLowerCase() === "host",
    );

    if (!isHost) {
      res.status(403).json({
        message: "Host access required",
      });
      return;
    }

    next();
  };
}
