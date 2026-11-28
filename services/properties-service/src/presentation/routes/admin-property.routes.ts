import { Router } from "express";

import {
  authenticateMiddleware,
  authorizeAdminMiddleware,
  adminPropertyController,
} from "../../infrastructure/di/container.js";

const router = Router();

router.use(
  authenticateMiddleware.handle,
  authorizeAdminMiddleware.handle,
);

router.get(
  "/",
  adminPropertyController.listPending,
);

router.get(
  "/:propertyId",
  adminPropertyController.getById,
);

router.patch(
  "/:propertyId/approve",
  adminPropertyController.approve,
);

router.patch(
  "/:propertyId/request-changes",
  adminPropertyController.requestChanges,
);

router.patch(
  "/:propertyId/reject",
  adminPropertyController.reject,
);

export default router;