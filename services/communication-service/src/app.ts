import { timingSafeEqual } from "node:crypto";
import { parseEmailEvent } from "@stayse/contracts/transactional-email";
import type { EventPublisher } from "./application/interfaces/event-bus.js";
import express from "express";
import { createContainer } from "./infrastructure/di/container.js";
import { errorHandler } from "./presentation/http/middlewares/error-handler.js";
import { notFoundHandler } from "./presentation/http/middlewares/not-found.js";
import { createHealthRoutes } from "./presentation/http/routes/health.routes.js";

export function createApp(isReady: () => Promise<boolean>, cacheConnected: () => boolean, brokerConnected: () => boolean, events?: { secret: string, publisher: EventPublisher }) {
  const app = express();
  const { healthController } = createContainer(isReady, cacheConnected, brokerConnected);

  app.disable("x-powered-by");
  app.use(express.json());
  app.use("/health", createHealthRoutes(healthController));
  if (events) app.post("/internal/events", async (req, res) => {
    const expected = Buffer.from(events.secret);
    const supplied = Buffer.from(req.get("x-internal-service-secret") ?? "");
    if (!expected.length || supplied.length !== expected.length || !timingSafeEqual(expected, supplied)) {
      return res.sendStatus(401);
    }
    const event = parseEmailEvent(req.body);
    if (!event) return res.sendStatus(400);
    await events.publisher.publish(event);
    return res.sendStatus(204);
  });
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
