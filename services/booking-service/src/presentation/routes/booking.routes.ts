import { Router } from "express";

import {
  bookingController,
  authenticateMiddleware,
  propertyInventoryController,
  paymentController,
  hostBookingController,
  guestTripController,
} from "../../infrastructure/di/container.js";

const router = Router();

router.get(
  "/availability",
  bookingController.checkAvailability,
);

router.post(
  "/inventory",
  authenticateMiddleware.handle,
  propertyInventoryController.create,
);

router.post(
  "/",
  authenticateMiddleware.handle,
  bookingController.create,
);

router.post(
  "/:bookingId/payments/order",
  authenticateMiddleware.handle,
  paymentController.createOrder,
);

router.post(
  "/:bookingId/payments/verify",
  authenticateMiddleware.handle,
  paymentController.verifyPayment,
);

router.post(
  "/:bookingId/payments/failed",
  authenticateMiddleware.handle,
  paymentController.recordPaymentFailure,
);

router.get(
  "/inventory/:propertyId",
  propertyInventoryController.getBookingOptions,
);

router.get(
  "/host",
  authenticateMiddleware.handle,
  hostBookingController.getMine,
);

router.get(
  "/host/:bookingId",
  authenticateMiddleware.handle,
  hostBookingController.getOne,
);

router.get("/trips", authenticateMiddleware.handle, guestTripController.getMine);
router.get("/trips/:bookingId", authenticateMiddleware.handle, guestTripController.getOne);

export default router;
