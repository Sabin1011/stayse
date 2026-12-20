import { Router } from "express";
import { z } from "zod";
import type { ManageUsers } from "../../../application/use-cases/manage-users.use-case.js";

const filters = z.object({
  page: z.coerce.number().int().min(1).max(10000000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  q: z.string().trim().max(200).default(""),
  role: z.enum(["guest", "host", "admin"]).optional(),
  status: z.enum(["active", "pending_verification", "suspended", "deleted"]).optional(),
});

export function adminUsersRoutes(users: ManageUsers) {
  const router = Router();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  router.get("/", async (req, res) => {
    const parsed = filters.safeParse(req.query);
    if (!parsed.success) return res.sendStatus(400);
    return res.json(await users.list(parsed.data));
  });
  router.get("/:id", async (req, res) => {
    const id = z.uuid().safeParse(req.params.id);
    if (!id.success) return res.sendStatus(404);
    const user = await users.find(id.data);
    return user ? res.json(user) : res.sendStatus(404);
  });
  router.patch("/:id/status", async (req, res) => {
    const id = z.uuid().safeParse(req.params.id);
    const status = z.enum(["active", "suspended"]).safeParse(req.body?.status);
    if (!id.success || !status.success) return res.sendStatus(400);
    const changed = await users.changeAccess(res.locals.authenticatedUser.userId, id.data, status.data);
    return res.sendStatus(changed ? 204 : 409);
  });
  return router;
}
