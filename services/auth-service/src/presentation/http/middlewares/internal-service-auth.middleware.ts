import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import crypto from "node:crypto";

export function internalServiceAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const expectedSecret = process.env.INTERNAL_SERVICE_SECRET;
  const receivedSecret = req.headers["x-internal-service-secret"];

  if (
    !expectedSecret ||
    typeof receivedSecret !== "string"
  ) {
    res.status(HttpStatus.UNAUTHORIZED).json({
      message: HttpMessages.UNAUTHORIZED_INTERNAL_SERVICE_REQUEST,
    });
    return;
  }

  const expected = Buffer.from(expectedSecret);
  const received = Buffer.from(receivedSecret);

  if (
    expected.length !== received.length ||
    !crypto.timingSafeEqual(expected, received)
  ) {
    res.status(HttpStatus.UNAUTHORIZED).json({
      message: HttpMessages.UNAUTHORIZED_INTERNAL_SERVICE_REQUEST,
    });
    return;
  }

  next();
}