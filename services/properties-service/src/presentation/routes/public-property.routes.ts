import { Router } from "express";

import { searchDestinations } from "../controllers/destination-search.controller.js";
import { publicPropertyController } from "../../infrastructure/di/container.js";

const router = Router();

// Search must be declared before /:propertyId.
router.get("/search", publicPropertyController.search);
router.get("/destinations", searchDestinations);

router.get("/", publicPropertyController.getAll);

router.get("/:propertyId", publicPropertyController.getById);

export default router;