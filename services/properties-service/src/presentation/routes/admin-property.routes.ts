import { z } from "zod";
import { Router } from "express";

import {
  authenticateMiddleware,
  authorizeAdminMiddleware,
  adminPropertyController,
  getUserHosting,
} from "../../infrastructure/di/container.js";

const router = Router();

router.use(
  authenticateMiddleware.handle,
  authorizeAdminMiddleware.handle,
);

router.get("/host/:userId", async (req, res) => {
  const id = z.uuid().safeParse(req.params.userId);
  const pagination = z.object({
    page: z.coerce.number().int().positive().max(10000000).default(1),
    limit: z.coerce.number().int().positive().max(50).default(10),
  }).safeParse(req.query);
  if (!id.success || !pagination.success) return res.sendStatus(400);
  res.set("Cache-Control", "no-store");
  return res.json(await getUserHosting.execute(id.data, pagination.data.page, pagination.data.limit));
});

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