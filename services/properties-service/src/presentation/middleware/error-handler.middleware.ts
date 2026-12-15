import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { ErrorRequestHandler } from "express";

import { HostApplicationError } from "../../domain/errors/host-application.error.js";

import { ActiveHostApplicationExistsError } from "../../domain/errors/active-host-application-exists.error.js";

import { InvalidHostDocumentReferenceError } from "../../domain/errors/invalid-host-document-reference.error.js";

import { PropertyError } from "../../domain/errors/property.error.js";

import multer from "multer";

export const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  next,
): void => {
  // Do not attempt to send another response if headers were already sent.
  if (res.headersSent) {
    next(error);
    return;
  }

  // An active application already exists.
  if (error instanceof ActiveHostApplicationExistsError) {
    res.status(HttpStatus.CONFLICT).json({
      message: error.message,
    });
    return;
  }

  // Invalid document references or references belonging to another user.
  if (error instanceof InvalidHostDocumentReferenceError) {
    res.status(HttpStatus.BAD_REQUEST).json({
      message: error.message,
    });
    return;
  }

  // Host application business-rule errors.
  if (error instanceof HostApplicationError) {
    const isStateConflict = error.message.startsWith(
      "Operation not allowed while application is",
    );

    res.status(isStateConflict ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST).json({
      message: error.message,
    });
    return;
  }

  // Malformed JSON request body.
  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === HttpStatus.BAD_REQUEST
  ) {
    res.status(HttpStatus.BAD_REQUEST).json({
      message: HttpMessages.INVALID_JSON_REQUEST_BODY,
    });
    return;
  }

  if (error instanceof PropertyError) {
    const isStateConflict = error.message.startsWith(
      "Only draft properties can be modified",
    );

    res.status(isStateConflict ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST).json({
      message: error.message,
    });

    return;
  }

  if (error instanceof multer.MulterError) {
    res.status(HttpStatus.BAD_REQUEST).json({
      message: error.message,
    });
    return;
  }

  if (
    error instanceof Error &&
    error.message.startsWith("Only JPEG, PNG and WebP")
  ) {
    res.status(HttpStatus.BAD_REQUEST).json({
      message: error.message,
    });
    return;
  }

  // Unexpected server errors.
  console.error("Unexpected Properties Service error:", error);

  res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
    message: HttpMessages.INTERNAL_SERVER_ERROR,
  });
};