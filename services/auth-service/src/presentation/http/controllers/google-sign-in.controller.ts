import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";

import type { GoogleSignIn } from "../../../application/use-cases/google-sign-in.use-case.js";

import {
  REFRESH_COOKIE_NAME,
  refreshCookieOptions,
} from "../../../config/cookie.config.js";

export class GoogleSignInController {
  constructor(private readonly googleSignIn: GoogleSignIn) {}

  handle = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { idToken } = req.body;

      if (typeof idToken !== "string" || !idToken.trim()) {
        res.status(HttpStatus.BAD_REQUEST).json({
          success: false,
          message: HttpMessages.GOOGLE_ID_TOKEN_IS_REQUIRED,
        });
        return;
      }

      const result = await this.googleSignIn.execute({
        idToken,
        ...(req.get("user-agent") && {
          userAgent: req.get("user-agent")!,
        }),
        ...(req.ip && {
          ipAddress: req.ip,
        }),
      });

      res.cookie(
        REFRESH_COOKIE_NAME,
        result.refreshToken,
        refreshCookieOptions,
      );

      res.status(HttpStatus.OK).json({
        success: true,
        message: HttpMessages.GOOGLE_SIGN_IN_SUCCESSFUL,
        accessToken: result.accessToken,
      });
    } catch (error) {
      next(error);
    }
  };
}