import { Router, type Request } from "express";
import { authenticateMiddleware, favoritesUseCase } from "../../infrastructure/di/container.js";
import type { AuthenticatedRequest } from "../types/authenticated-request.js";
import { requireRole } from "../middleware/authorize-roles.middleware.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import { HttpMessages } from "../../shared/http-messages.constants.js";

function currentUserId(req: Request) {
  return (req as AuthenticatedRequest).auth.userId;
}

const router = Router();
router.use(authenticateMiddleware.handle, requireRole("guest", "host"));

router.get("/", async (req, res) => {
  const userId = currentUserId(req);
  const properties = await favoritesUseCase.list(userId);
  res.json({ properties });
});

router.put("/:propertyId", async (req, res) => {
  const userId = currentUserId(req);
  if (!await favoritesUseCase.add(userId, req.params.propertyId)) {
    res.status(HttpStatus.NOT_FOUND).json({ message: HttpMessages.PUBLISHED_PROPERTY_NOT_FOUND });
    return;
  }
  res.sendStatus(204);
});

router.delete("/:propertyId", async (req, res) => {
  const userId = currentUserId(req);
  await favoritesUseCase.remove(userId, req.params.propertyId);
  res.sendStatus(204);
});

export default router;
