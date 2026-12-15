import type { RequestHandler } from "express";
import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { AuthenticatedRequest } from "../types/authenticated-request.js";

type Role = "guest" | "host" | "admin";

export function requireRole(...allowed: [Role, ...Role[]]): RequestHandler {
  return (req, res, next) => {
    const { auth } = req as AuthenticatedRequest;
    if (!auth) {
      res.status(HttpStatus.UNAUTHORIZED).json({ message: HttpMessages.AUTHENTICATION_IS_REQUIRED });
      return;
    }
    if (!allowed.some((role) => auth.roles.includes(role))) {
      const message = allowed.length > 1 || allowed[0] === "guest"
        ? "Insufficient permissions"
        : allowed[0] === "admin"
          ? HttpMessages.ADMIN_ACCESS_REQUIRED
          : HttpMessages.HOST_ACCESS_REQUIRED;
      res.status(HttpStatus.FORBIDDEN).json({ message });
      return;
    }
    next();
  };
}
