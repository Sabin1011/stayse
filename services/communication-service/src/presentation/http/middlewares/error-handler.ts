import type { NextFunction, Request, Response } from "express";
import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof Error && "status" in error &&
      (error.status === HttpStatus.BAD_REQUEST ||
       error.status === HttpStatus.PAYLOAD_TOO_LARGE ||
       error.status === HttpStatus.UNSUPPORTED_MEDIA_TYPE)) {
    res.status(error.status).json({ message: HttpMessages.INVALID_REQUEST });
    return;
  }

  console.error("Unhandled communication service error", error);
  res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
    message: HttpMessages.INTERNAL_SERVER_ERROR,
  });
}
