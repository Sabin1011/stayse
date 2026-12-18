import { Router } from "express";
import type { ChatUseCase } from "../../application/use-cases/chat.use-case.js";
import { chatController } from "../controllers/chat.controller.js";

export function aiRoutes(chat?: ChatUseCase) {
  const router = Router();
  router.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  router.get("/health/ready", (_req, res) => {
    res.status(chat ? 200 : 503).json({ ready: Boolean(chat) });
  });
  router.post("/chat", chatController(chat));
  return router;
}
