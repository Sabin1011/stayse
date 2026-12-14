
import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";
import type { ErrorRequestHandler } from "express";
import multer from "multer";

import { AppError } from "../../../application/errors/app-error.js";

export const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next,
) => {
  // Handle application errors
  if (error instanceof AppError) {
    const conflictErrors = new Set([
  "EMAIL_ALREADY_EXISTS",
]);

const notFoundErrors = new Set([
  "USER_NOT_FOUND",
]);

const tooManyRequestsErrors = new Set([
  "OTP_RESEND_COOLDOWN",
]);

const forbiddenErrors = new Set([
  "GOOGLE_EMAIL_CHANGE_NOT_ALLOWED",
]);

const statusCode = conflictErrors.has(error.code)
  ? HttpStatus.CONFLICT
  : notFoundErrors.has(error.code)
    ? HttpStatus.NOT_FOUND
    : tooManyRequestsErrors.has(error.code)
      ? HttpStatus.TOO_MANY_REQUESTS
      : forbiddenErrors.has(error.code)
        ? HttpStatus.FORBIDDEN
        : HttpStatus.BAD_REQUEST;
        
    res.status(statusCode).json({
      error: {
        code: error.code,
        message: error.message,
      },
    });
    return;
  }

  // Handle Multer upload errors
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      res.status(HttpStatus.PAYLOAD_TOO_LARGE).json({
        error: {
          code: "FILE_TOO_LARGE",
          message: HttpMessages.IMAGE_MUST_NOT_EXCEED_5_MB,
        },
      });
      return;
    }

    res.status(HttpStatus.BAD_REQUEST).json({
      error: {
        code: "INVALID_FILE_UPLOAD",
        message: error.message,
      },
    });
    return;
  }

  // Handle invalid file type
  if (
    error instanceof Error &&
    error.message === "Only JPEG, PNG and WebP images are allowed"
  ) {
    res.status(HttpStatus.BAD_REQUEST).json({
      error: {
        code: "INVALID_FILE_TYPE",
        message: error.message,
      },
    });
    return;
  }

  // Handle unexpected errors
  console.error("Unexpected request error:", error);

  res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: HttpMessages.AN_UNEXPECTED_ERROR_OCCURRED,
    },
  });
};
