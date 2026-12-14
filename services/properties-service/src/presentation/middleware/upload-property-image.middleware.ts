
import { HttpMessages } from "../../shared/http-messages.constants.js";
import multer from "multer";

export const uploadPropertyImage = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (_req, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      callback(
        new Error(HttpMessages.UNSUPPORTED_IMAGE_FORMAT),
      );
      return;
    }

    callback(null, true);
  },
}).single("image");
