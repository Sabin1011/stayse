import type { Request, Response } from "express";
import { HttpStatus } from "../../../shared/http-status.enum.js";

const service = "stayse-communication-service";

export class HealthController {
  constructor(
    private readonly isReady: () => Promise<boolean>,
    private readonly cacheConnected: () => boolean,
    private readonly brokerConnected: () => boolean,
  ) {}

  health = (_req: Request, res: Response) => {
    res.status(HttpStatus.OK).json({ status: "ok", service });
  };

  readiness = async (_req: Request, res: Response) => {
    const ready = await this.isReady();
    res.status(ready ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE)
      .json({
        status: ready ? "ready" : "not_ready",
        service,
        cache: this.cacheConnected() ? "connected" : "unavailable",
        broker: this.brokerConnected() ? "connected" : "unavailable",
      });
  };
}
