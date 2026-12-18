import express, { type ErrorRequestHandler } from "express";
import type { ChatUseCase } from "./application/use-cases/chat.use-case.js";
import { aiRoutes } from "./presentation/routes/ai.routes.js";

export function createApp(chat?: ChatUseCase) {
  const app = express();
  app.disable("x-powered-by");
  app.use("/ai", express.json({ limit: "16kb" }), aiRoutes(chat));
  const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
    const status = error.status === 413 ? 413 : error.status === 400 ? 400 : 500;
    res.status(status).json({ error: status === 500 ? "Internal error." : "Invalid request body." });
  };
  app.use(handleError);
  return app;
}
