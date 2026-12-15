import { Router } from "express";
import type { HealthController } from "../controllers/health.controller.js";

export function createHealthRoutes(controller: HealthController) {
  const router = Router();
  router.get("/", controller.health);
  router.get("/ready", controller.readiness);
  return router;
}
