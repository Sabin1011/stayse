import { Router } from "express";
import {
  authenticateMiddleware,
  authorizeAdminMiddleware,
  getAdminDashboardUseCase,
} from "../../infrastructure/di/container.js";
import { HttpStatus } from "../../shared/http-status.enum.js";

const router = Router();

router.get("/", authenticateMiddleware.handle, authorizeAdminMiddleware.handle, async (_req, res) => {
  const summary = await getAdminDashboardUseCase.execute();
  res.status(HttpStatus.OK).json(summary);
});

export default router;
