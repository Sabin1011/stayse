
import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import multer from "multer";
import type { RequestHandler } from "express";

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (_req, file, callback) => {
    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      callback(
        new Error(HttpMessages.UNSUPPORTED_DOCUMENT_FORMAT),
      );
      return;
    }

    callback(null, true);
  },
});

export const uploadHostDocument: RequestHandler = (
  req,
  res,
  next,
) => {
  upload.single("document")(req, res, (error: unknown) => {
    if (error) {
      const message =
        error instanceof Error
          ? error.message
          : HttpMessages.FILE_UPLOAD_FAILED;

      res.status(HttpStatus.BAD_REQUEST).json({
        success: false,
        message,
      });

      return;
    }

    next();
  });
};
