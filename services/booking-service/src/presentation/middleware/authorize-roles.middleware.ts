import type { RequestHandler } from "express";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { AuthenticatedRequest } from "../types/authenticated-request.js";

type Role = "guest" | "host";

export function requireRole(...allowed: [Role, ...Role[]]): RequestHandler {
  return (req, res, next) => {
    const { auth } = req as AuthenticatedRequest;
    if (!auth) {
      res.status(HttpStatus.UNAUTHORIZED).json({ message: "Authentication required" });
      return;
    }
    if (!allowed.some((role) => auth.roles.includes(role))) {
      res.status(HttpStatus.FORBIDDEN).json({ message: "Insufficient permissions" });
      return;
    }
    next();
  };
}
