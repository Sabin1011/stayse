import express from "express";
import { createContainer } from "./infrastructure/di/container.js";
import { errorHandler } from "./presentation/http/middlewares/error-handler.js";
import { notFoundHandler } from "./presentation/http/middlewares/not-found.js";
import { createHealthRoutes } from "./presentation/http/routes/health.routes.js";

export function createApp(isReady: () => Promise<boolean>, cacheConnected: () => boolean, brokerConnected: () => boolean) {
  const app = express();
  const { healthController } = createContainer(isReady, cacheConnected, brokerConnected);

  app.disable("x-powered-by");
  app.use(express.json());
  app.use("/health", createHealthRoutes(healthController));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
