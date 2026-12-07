import express from "express";

import { postgresPool } from "./infrastructure/database/postgres/pool.js";
import bookingRoutes from "./presentation/routes/booking.routes.js";

import { BookingError } from "./domain/errors/booking.error.js";
import { ZodError } from "zod";

import { PaymentError } from "./domain/errors/payment.error.js";

const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "stayse-booking-service",
  });
});

app.get("/health/ready", async (_req, res) => {
  try {
    await postgresPool.query("SELECT 1");

    res.status(200).json({
      status: "ready",
      service: "stayse-booking-service",
      database: "connected",
    });
  } catch (error) {
    console.error("Booking Service readiness check failed:", error);

    res.status(503).json({
      status: "not_ready",
      service: "stayse-booking-service",
      database: "disconnected",
    });
  }
});

app.use("/bookings", bookingRoutes);

app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    if (error instanceof ZodError) {
      res.status(400).json({
        message: "Request validation failed",
        errors: error.issues,
      });
      return;
    }

    if (error instanceof BookingError) {
      const statusByCode: Record<string, number> = {
        // 400 – Invalid request or input
        INVALID_PROPERTY_ID: 400,
        INVALID_CURRENCY: 400,
        INVALID_CLEANING_FEE: 400,
        INVALID_PROPERTY_PRICE: 400,
        UNEXPECTED_PROPERTY_PRICE: 400,
        INVALID_PROPERTY_PRICING: 400,
        INVALID_DATES: 400,
        INVALID_QUANTITY: 400,
        INVALID_BOOKING_QUANTITY: 400,
        INVALID_ROOM_TYPE: 400,
        ROOM_TYPE_REQUIRED: 400,
        HOST_AUTHENTICATION_REQUIRED: 401,
        GUEST_CAPACITY_EXCEEDED: 400,
        INSUFFICIENT_INVENTORY: 400,
        INVALID_INVENTORY_MODE: 400,
        INVALID_AMOUNT: 400,

        // 403 – Authenticated user doesn't own the property
        PROPERTY_NOT_OWNED: 403,

        // 404 – Resource not found or unavailable
        PROPERTY_NOT_BOOKABLE: 404,
        INVENTORY_NOT_FOUND: 404,
        INVENTORY_INACTIVE: 404,
        ROOM_TYPE_NOT_FOUND: 404,
        BOOKING_NOT_FOUND: 404,

        // 409 – Duplicate inventory
        INVENTORY_ALREADY_EXISTS: 409,

        // 502/503 – External service errors
        PROPERTY_SERVICE_UNAVAILABLE: 503,
        PROPERTY_SERVICE_ERROR: 502,
        INVALID_PROPERTY_RESPONSE: 502,

      };

      const status = statusByCode[error.code] ?? 500;

      res.status(status).json({
        message: error.message,
        code: error.code,
      });
      return;
    }

    if (error instanceof PaymentError) {
      const statusByCode: Record<string, number> = {
        BOOKING_NOT_FOUND: 404,
        BOOKING_NOT_OWNED: 403,

        BOOKING_NOT_PENDING: 409,
        BOOKING_HOLD_EXPIRED: 409,
        IDEMPOTENCY_KEY_CONFLICT: 409,
        PAYMENT_ORDER_PROCESSING: 409,
        PAYMENT_ATTEMPT_FAILED: 409,

        INVALID_PAYMENT_AMOUNT: 400,
        INVALID_PAYMENT_CURRENCY: 400,
        INVALID_IDEMPOTENCY_KEY: 400,
        UNSUPPORTED_PAYMENT_PROVIDER: 400,
        UNSUPPORTED_PAYMENT_CURRENCY: 400,

        RAZORPAY_ORDER_CREATION_FAILED: 502,
        PAYMENT_ORDER_UPDATE_FAILED: 500,

        PAYMENT_NOT_FOUND: 404,
        PAYMENT_BOOKING_MISMATCH: 409,

        INVALID_PAYMENT_SIGNATURE: 400,
        RAZORPAY_PAYMENT_MISMATCH: 400,

        PAYMENT_NOT_CAPTURED: 409,
        PAYMENT_NOT_PENDING: 409,
        PAYMENT_ALREADY_SETTLED: 409,

        RAZORPAY_PAYMENT_LOOKUP_FAILED: 502,
        INVALID_RAZORPAY_PAYMENT_AMOUNT: 502,
      };

      res.status(statusByCode[error.code] ?? 500).json({
        message: error.message,
        code: error.code,
      });

      return;
    }

    console.error("Unhandled Booking Service error:", error);

    res.status(500).json({
      message: "Internal server error",
    });
  },
);

export default app;
