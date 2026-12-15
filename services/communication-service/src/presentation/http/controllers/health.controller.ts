import type { Request, Response } from "express";
import { HttpStatus } from "../../../shared/http-status.enum.js";

const service = "stayse-communication-service";

export class HealthController {
  constructor(private readonly isReady: () => boolean) {}

  health = (_req: Request, res: Response) => {
    res.status(HttpStatus.OK).json({ status: "ok", service });
  };

  readiness = (_req: Request, res: Response) => {
    const ready = this.isReady();
    res.status(ready ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE)
      .json({ status: ready ? "ready" : "not_ready", service });
  };
}
