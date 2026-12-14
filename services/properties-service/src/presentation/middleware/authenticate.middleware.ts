import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";

import type { AccessTokenVerifier } from "../../application/interfaces/security/access-token-verifier.interface.js";

import type { AuthenticatedRequest } from "../types/authenticated-request.js";

export interface AuthenticatedUser {
  userId: string;
  email: string;
}

export class AuthenticateMiddleware {
  constructor(
    private readonly accessTokenVerifier: AccessTokenVerifier,
  ) {}

  handle = (
    req: Request,
    res: Response,
    next: NextFunction,
  ): void => {
    try {
      const authorizationHeader = req.headers.authorization;

      if (!authorizationHeader?.startsWith("Bearer ")) {
        res.status(HttpStatus.UNAUTHORIZED).json({
          message: HttpMessages.AUTHENTICATION_TOKEN_IS_REQUIRED,
        });
        return;
      }

      const token = authorizationHeader.substring(7).trim();

      if (!token) {
        res.status(HttpStatus.UNAUTHORIZED).json({
          message: HttpMessages.AUTHENTICATION_TOKEN_IS_REQUIRED,
        });
        return;
      }

    const user = this.accessTokenVerifier.verify(token);

    (req as AuthenticatedRequest).auth = {
      userId: user.userId,
      roles: user.roles,
    };

    next();

    } catch {
      res.status(HttpStatus.UNAUTHORIZED).json({
        message: HttpMessages.INVALID_OR_EXPIRED_ACCESS_TOKEN,
      });
    }
  };
}