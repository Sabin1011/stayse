
import { Router } from "express";

import {
  authenticateMiddleware,
  authorizeHostMiddleware,
  propertyController,
  propertyImageController,
} from "../../infrastructure/di/container.js";

import { validateRequest } from "../middleware/validate-request.middleware.js";

import { createPropertySchema, updatePropertySchema } from "../validators/property.validator.js";

import { uploadPropertyImage } from "../middleware/upload-property-image.middleware.js";
import { searchPropertyLocations } from "../controllers/property-location-search.controller.js";

const router = Router();

// Every property management route requires an authenticated host.
router.use(
  authenticateMiddleware.handle,
  authorizeHostMiddleware.handle,
);

// Create property draft.
router.post(
  "/",
  validateRequest(createPropertySchema),
  propertyController.create,
);

// Retrieve host properties.
router.get(
  "/me",
  propertyController.getMine,
);

router.get("/location-search", searchPropertyLocations);

// Retrieve individual property.
router.get(
  "/:propertyId",
  propertyController.getById,
);

// Update property draft.
router.patch(
  "/:propertyId",
  validateRequest(updatePropertySchema),
  propertyController.update,
);

// Submit property for admin review.
router.post(
  "/:propertyId/submit",
  propertyController.submitForReview,
);

// Delete property draft.
router.delete(
  "/:propertyId",
  propertyController.delete,
);

// Upload property image.
router.post(
  "/:propertyId/images",
  uploadPropertyImage,
  propertyImageController.upload,
);

// Remove property image.
router.delete(
  "/:propertyId/images/:imageId",
  propertyImageController.remove,
);

export default router;
