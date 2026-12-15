import { requireRole } from "./authorize-roles.middleware.js";

export class AuthorizeHostMiddleware {
  handle = requireRole("host");
}
