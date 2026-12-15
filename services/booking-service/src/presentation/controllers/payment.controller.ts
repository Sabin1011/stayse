import { HttpMessages } from "../../shared/http-messages.constants.js";
import { HttpStatus } from "../../shared/http-status.enum.js";
import type { Request, Response, NextFunction } from "express";
import { z } from "zod";

import type { CreatePaymentOrderUseCase } from "../../application/use-cases/payments/create-payment-order.use-case.js";
import type { VerifyPaymentUseCase } from "../../application/use-cases/payments/verify-payment.use-case.js";
import type { RecordPaymentFailureUseCase } from "../../application/use-cases/payments/record-payment-failure.use-case.js";

import type { AuthenticatedRequest } from "../types/authenticated-request.js";

import { PaymentError } from "../../domain/errors/payment.error.js";

const bookingIdSchema = z.string().uuid();
const idempotencyKeySchema = z.string().uuid();

const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i),
});

const failedPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
});

export class PaymentController {
  constructor(
    private readonly createPaymentOrderUseCase: CreatePaymentOrderUseCase,
    private readonly verifyPaymentUseCase: VerifyPaymentUseCase,
    private readonly recordPaymentFailureUseCase: RecordPaymentFailureUseCase,
  ) {}

  createOrder = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const authenticatedRequest = req as AuthenticatedRequest;

      const bookingId = bookingIdSchema.parse(
        req.params.bookingId,
      );

      const idempotencyKey = idempotencyKeySchema.safeParse(
        req.header("Idempotency-Key"),
      );

      if (!idempotencyKey.success) {
        throw new PaymentError(
          "A valid UUID Idempotency-Key header is required",
          "INVALID_IDEMPOTENCY_KEY",
        );
      }

      const result = await this.createPaymentOrderUseCase.execute({
        bookingId,
        guestId: authenticatedRequest.auth.userId,
        idempotencyKey: idempotencyKey.data,
      });

      res.status(HttpStatus.CREATED).json({
        message: HttpMessages.PAYMENT_ORDER_CREATED_SUCCESSFULLY,
        payment: {
          id: result.payment.props.id,
          bookingId: result.payment.props.bookingId,
          razorpayOrderId: result.razorpayOrderId,
          amount: result.payment.props.amountMinor,
          currency: result.payment.props.currency,
          status: result.payment.props.status,
        },
        razorpayKeyId: result.razorpayKeyId,
      });
    } catch (error) {
      next(error);
    }
  };

  verifyPayment = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const authenticatedRequest = req as AuthenticatedRequest;

      const bookingId = bookingIdSchema.parse(
        req.params.bookingId,
      );

      const body = verifyPaymentSchema.parse(req.body);

      const result = await this.verifyPaymentUseCase.execute({
        bookingId,
        guestId: authenticatedRequest.auth.userId,
        razorpayOrderId: body.razorpay_order_id,
        razorpayPaymentId: body.razorpay_payment_id,
        razorpaySignature: body.razorpay_signature,
      });

      const confirmed = result.outcome === "CONFIRMED";

      res.status(confirmed ? HttpStatus.OK : HttpStatus.ACCEPTED).json({
        message: confirmed
          ? HttpMessages.PAYMENT_VERIFIED_AND_BOOKING_CONFIRMED
          : HttpMessages.PAYMENT_REQUIRES_REFUND_HANDLING,
        paymentId: result.paymentId,
        bookingId: result.bookingId,
        outcome: result.outcome,
      });
    } catch (error) {
      next(error);
    }
  };

  recordPaymentFailure = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const authenticatedRequest = req as AuthenticatedRequest;

      const bookingId = bookingIdSchema.parse(
        req.params.bookingId,
      );

      const body = failedPaymentSchema.parse(req.body);

      const result =
        await this.recordPaymentFailureUseCase.execute({
          bookingId,
          guestId: authenticatedRequest.auth.userId,
          razorpayOrderId: body.razorpay_order_id,
          razorpayPaymentId: body.razorpay_payment_id,
        });

      res.status(HttpStatus.OK).json({
        message: HttpMessages.FAILED_PAYMENT_ATTEMPT_RECORDED,
        paymentId: result.paymentId,
        status: result.status,
      });
    } catch (error) {
      next(error);
    }
  };
}