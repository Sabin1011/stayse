import { Router } from "express";

import { hostApplicationController, getMyHostApplicationController } from "../../infrastructure/di/container.js";

import { authenticateMiddleware } from "../../infrastructure/di/container.js";

import { validateRequest } from "../middleware/validate-request.middleware.js";

import { submitHostApplicationSchema } from "../validators/host-application.validator.js";

import { uploadHostDocument } from "../middleware/upload-host-document.middleware.js";

import {
  hostApplicationDocumentController,
} from "../../infrastructure/di/container.js";

import { requireRole } from "../middleware/authorize-roles.middleware.js";

const router = Router();
router.use(authenticateMiddleware.handle);

router.get(
  "/me",
  requireRole("guest", "host"),
  getMyHostApplicationController.getMine,
);

router.patch(
  "/me",
  requireRole("guest"),
  validateRequest(submitHostApplicationSchema),
  hostApplicationController.updateAndResubmit,
);

router.post(
  "/",
  requireRole("guest"),
  validateRequest(submitHostApplicationSchema),
  hostApplicationController.submit,
);

// Upload host application document
router.post(
  "/documents",
  requireRole("guest"),
  uploadHostDocument,
  hostApplicationDocumentController.upload,
);

// Download host application document
router.get(
  "/documents/:reference",
  requireRole("guest", "host"),
  hostApplicationDocumentController.download,
);

export default router;
