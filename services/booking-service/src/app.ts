import { HttpMessages } from "./shared/http-messages.constants.js";
import { HttpStatus } from "./shared/http-status.enum.js";
import express from "express";

import { postgresPool } from "./infrastructure/database/postgres/pool.js";
import bookingRoutes from "./presentation/routes/booking.routes.js";

import { BookingError } from "./domain/errors/booking.error.js";
import { ZodError } from "zod";

import { PaymentError } from "./domain/errors/payment.error.js";

const app = express();

app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(HttpStatus.OK).json({
    status: "ok",
    service: "stayse-booking-service",
  });
});

app.get("/health/ready", async (_req, res) => {
  try {
    await postgresPool.query("SELECT 1");

    res.status(HttpStatus.OK).json({
      status: "ready",
      service: "stayse-booking-service",
      database: "connected",
    });
  } catch (error) {
    console.error("Booking Service readiness check failed:", error);

    res.status(HttpStatus.SERVICE_UNAVAILABLE).json({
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
      res.status(HttpStatus.BAD_REQUEST).json({
        message: HttpMessages.REQUEST_VALIDATION_FAILED,
        errors: error.issues,
      });
      return;
    }

    if (error instanceof BookingError) {
      const statusByCode: Record<string, HttpStatus> = {
        // 400 – Invalid request or input
        INVALID_PROPERTY_ID: HttpStatus.BAD_REQUEST,
        INVALID_CURRENCY: HttpStatus.BAD_REQUEST,
        INVALID_CLEANING_FEE: HttpStatus.BAD_REQUEST,
        INVALID_PROPERTY_PRICE: HttpStatus.BAD_REQUEST,
        UNEXPECTED_PROPERTY_PRICE: HttpStatus.BAD_REQUEST,
        INVALID_PROPERTY_PRICING: HttpStatus.BAD_REQUEST,
        INVALID_DATES: HttpStatus.BAD_REQUEST,
        INVALID_QUANTITY: HttpStatus.BAD_REQUEST,
        INVALID_BOOKING_QUANTITY: HttpStatus.BAD_REQUEST,
        INVALID_ROOM_TYPE: HttpStatus.BAD_REQUEST,
        ROOM_TYPE_REQUIRED: HttpStatus.BAD_REQUEST,
        HOST_AUTHENTICATION_REQUIRED: HttpStatus.UNAUTHORIZED,
        GUEST_CAPACITY_EXCEEDED: HttpStatus.BAD_REQUEST,
        INSUFFICIENT_INVENTORY: HttpStatus.BAD_REQUEST,
        INVALID_INVENTORY_MODE: HttpStatus.BAD_REQUEST,
        INVALID_AMOUNT: HttpStatus.BAD_REQUEST,

        // 403 – Authenticated user doesn't own the property
        PROPERTY_NOT_OWNED: HttpStatus.FORBIDDEN,

        // 404 – Resource not found or unavailable
        PROPERTY_NOT_BOOKABLE: HttpStatus.NOT_FOUND,
        INVENTORY_NOT_FOUND: HttpStatus.NOT_FOUND,
        INVENTORY_INACTIVE: HttpStatus.NOT_FOUND,
        ROOM_TYPE_NOT_FOUND: HttpStatus.NOT_FOUND,
        BOOKING_NOT_FOUND: HttpStatus.NOT_FOUND,

        // 409 – Conflict with current inventory
        PRICE_CHANGED: HttpStatus.CONFLICT,
        INVENTORY_ALREADY_EXISTS: HttpStatus.CONFLICT,

        // 502/503 – External service errors
        PROPERTY_SERVICE_UNAVAILABLE: HttpStatus.SERVICE_UNAVAILABLE,
        PROPERTY_SERVICE_ERROR: HttpStatus.BAD_GATEWAY,
        INVALID_PROPERTY_RESPONSE: HttpStatus.BAD_GATEWAY,

      };

      const status = statusByCode[error.code] ?? HttpStatus.INTERNAL_SERVER_ERROR;

      res.status(status).json({
        message: error.message,
        code: error.code,
      });
      return;
    }

    if (error instanceof PaymentError) {
      const statusByCode: Record<string, HttpStatus> = {
        BOOKING_NOT_FOUND: HttpStatus.NOT_FOUND,
        BOOKING_NOT_OWNED: HttpStatus.FORBIDDEN,

        BOOKING_NOT_PENDING: HttpStatus.CONFLICT,
        BOOKING_HOLD_EXPIRED: HttpStatus.CONFLICT,
        IDEMPOTENCY_KEY_CONFLICT: HttpStatus.CONFLICT,
        PAYMENT_ORDER_PROCESSING: HttpStatus.CONFLICT,
        PAYMENT_ATTEMPT_FAILED: HttpStatus.CONFLICT,

        INVALID_PAYMENT_AMOUNT: HttpStatus.BAD_REQUEST,
        INVALID_PAYMENT_CURRENCY: HttpStatus.BAD_REQUEST,
        INVALID_IDEMPOTENCY_KEY: HttpStatus.BAD_REQUEST,
        UNSUPPORTED_PAYMENT_PROVIDER: HttpStatus.BAD_REQUEST,
        UNSUPPORTED_PAYMENT_CURRENCY: HttpStatus.BAD_REQUEST,

        RAZORPAY_ORDER_CREATION_FAILED: HttpStatus.BAD_GATEWAY,
        PAYMENT_ORDER_UPDATE_FAILED: HttpStatus.INTERNAL_SERVER_ERROR,

        PAYMENT_NOT_FOUND: HttpStatus.NOT_FOUND,
        PAYMENT_BOOKING_MISMATCH: HttpStatus.CONFLICT,

        INVALID_PAYMENT_SIGNATURE: HttpStatus.BAD_REQUEST,
        RAZORPAY_PAYMENT_MISMATCH: HttpStatus.BAD_REQUEST,

        PAYMENT_NOT_CAPTURED: HttpStatus.CONFLICT,
        PAYMENT_NOT_PENDING: HttpStatus.CONFLICT,
        PAYMENT_ALREADY_SETTLED: HttpStatus.CONFLICT,

        RAZORPAY_PAYMENT_LOOKUP_FAILED: HttpStatus.BAD_GATEWAY,
        INVALID_RAZORPAY_PAYMENT_AMOUNT: HttpStatus.BAD_GATEWAY,
      };

      res.status(statusByCode[error.code] ?? HttpStatus.INTERNAL_SERVER_ERROR).json({
        message: error.message,
        code: error.code,
      });

      return;
    }

    console.error("Unhandled Booking Service error:", error);

    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      message: HttpMessages.INTERNAL_SERVER_ERROR,
    });
  },
);

export default app;
