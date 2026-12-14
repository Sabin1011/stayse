
import { HttpMessages } from "../../../shared/http-messages.constants.js";
import multer from "multer";

export const uploadImageMiddleware = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },

  fileFilter: (_req, file, callback) => {
    const allowedMimeTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      callback(
        new Error(HttpMessages.UNSUPPORTED_IMAGE_FORMAT),
      );
      return;
    }

    callback(null, true);
  },
});
