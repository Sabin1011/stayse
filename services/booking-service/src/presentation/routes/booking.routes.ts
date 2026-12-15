import { Router } from "express";

import {
  bookingController,
  authenticateMiddleware,
  propertyInventoryController,
  paymentController,
  hostBookingController,
  guestTripController,
} from "../../infrastructure/di/container.js";

import { requireRole } from "../middleware/authorize-roles.middleware.js";

const router = Router();
const guestOnly = [authenticateMiddleware.handle, requireRole("guest")];
const hostOnly = [authenticateMiddleware.handle, requireRole("host")];

router.get(
  "/availability",
  bookingController.checkAvailability,
);

router.post(
  "/inventory",
  hostOnly,
  propertyInventoryController.create,
);

router.post(
  "/",
  guestOnly,
  bookingController.create,
);

router.post(
  "/:bookingId/payments/order",
  guestOnly,
  paymentController.createOrder,
);

router.post(
  "/:bookingId/payments/verify",
  guestOnly,
  paymentController.verifyPayment,
);

router.post(
  "/:bookingId/payments/failed",
  guestOnly,
  paymentController.recordPaymentFailure,
);

router.get(
  "/inventory/:propertyId",
  propertyInventoryController.getBookingOptions,
);

router.get(
  "/host",
  hostOnly,
  hostBookingController.getMine,
);

router.get(
  "/host/:bookingId",
  hostOnly,
  hostBookingController.getOne,
);

router.get("/trips", guestOnly, guestTripController.getMine);
router.get("/trips/:bookingId", guestOnly, guestTripController.getOne);

export default router;
