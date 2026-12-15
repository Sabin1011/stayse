import { requireRole } from "./authorize-roles.middleware.js";

export class AuthorizeAdminMiddleware {
  handle = requireRole("admin");
}
