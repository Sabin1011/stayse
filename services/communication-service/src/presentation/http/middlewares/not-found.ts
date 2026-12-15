import type { Request, Response } from "express";
import { HttpMessages } from "../../../shared/http-messages.constants.js";
import { HttpStatus } from "../../../shared/http-status.enum.js";

export function notFoundHandler(_req: Request, res: Response) {
  res.status(HttpStatus.NOT_FOUND).json({ message: HttpMessages.ROUTE_NOT_FOUND });
}
