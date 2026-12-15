import { randomUUID } from "node:crypto";

import type { BookingRepository } from "../../interfaces/booking.repository.js";
import type { PaymentRepository } from "../../interfaces/payment.repository.js";
import type { PaymentGateway } from "../../interfaces/payment.gateway.js";

import { Payment } from "../../../domain/entities/payment.entity.js";

import { PaymentStatus } from "../../../domain/enums/payment-status.enum.js";
import { PaymentProvider } from "../../../domain/enums/payment-provider.enum.js";

import { BookingStatus } from "../../../domain/enums/booking-status.enum.js";

import { PaymentError } from "../../../domain/errors/payment.error.js";

export interface CreatePaymentOrderInput {
  bookingId: string;
  guestId: string;
  idempotencyKey: string;
}

export class CreatePaymentOrderUseCase {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly paymentRepository: PaymentRepository,
    private readonly paymentGateway: PaymentGateway,
    private readonly razorpayKeyId: string,
  ) {}

  async execute(input: CreatePaymentOrderInput) {
    const booking = await this.bookingRepository.findById(
      input.bookingId,
    );

    if (!booking) {
      throw new PaymentError(
        "Booking not found",
        "BOOKING_NOT_FOUND",
      );
    }

    if (booking.props.guestId !== input.guestId) {
      throw new PaymentError(
        "You are not authorized to pay for this booking",
        "BOOKING_NOT_OWNED",
      );
    }

    if (booking.props.status !== BookingStatus.PENDING_PAYMENT) {
      throw new PaymentError(
        "Booking is not awaiting payment",
        "BOOKING_NOT_PENDING",
      );
    }

    if (
      !booking.props.expiresAt ||
      booking.props.expiresAt <= new Date()
    ) {
      throw new PaymentError(
        "Booking payment hold has expired",
        "BOOKING_HOLD_EXPIRED",
      );
    }

    if (booking.props.currency !== "INR") {
      throw new PaymentError(
        "Only INR payments are currently supported",
        "UNSUPPORTED_PAYMENT_CURRENCY",
      );
    }

    const amountMinor = booking.props.totalAmountMinor;

    if (
      !Number.isSafeInteger(amountMinor) ||
      amountMinor < 100
    ) {
      throw new PaymentError(
        "Invalid payment amount",
        "INVALID_PAYMENT_AMOUNT",
      );
    }

    // Check whether this request has already been processed.
    const existingPayment =
      await this.paymentRepository.findByIdempotencyKey(
        input.idempotencyKey,
      );

    if (existingPayment) {
      const props = existingPayment.props;

      if (
        props.bookingId !== booking.props.id ||
        props.amountMinor !== amountMinor ||
        props.currency !== booking.props.currency
      ) {
        throw new PaymentError(
          "Idempotency key has already been used for another payment",
          "IDEMPOTENCY_KEY_CONFLICT",
        );
      }

      if (props.providerOrderId) {
        return {
          payment: existingPayment,
          razorpayOrderId: props.providerOrderId,
          razorpayKeyId: this.razorpayKeyId,
        };
      }

      if (props.status === PaymentStatus.FAILED) {
        throw new PaymentError(
          "Previous payment order creation failed. Use a new idempotency key.",
          "PAYMENT_ATTEMPT_FAILED",
        );
      }

      throw new PaymentError(
        "Payment order creation is already in progress",
        "PAYMENT_ORDER_PROCESSING",
      );
    }

    const now = new Date();

    const payment = new Payment({
      id: null,
      bookingId: booking.props.id!,
      provider: PaymentProvider.RAZORPAY,
      providerOrderId: null,
      providerPaymentId: null,
      idempotencyKey: input.idempotencyKey,
      status: PaymentStatus.PENDING,
      amountMinor,
      currency: booking.props.currency,
      failureReason: null,
      createdAt: now,
      updatedAt: now,
    });

    // Persist our payment attempt before calling the external provider.
    const savedPayment =
      await this.paymentRepository.create(payment);

    let razorpayOrderId: string;

    try {
      const order = await this.paymentGateway.createOrder({
        amountMinor,
        currency: booking.props.currency,
        receipt: savedPayment.props.id!,
        notes: {
          bookingId: booking.props.id!,
          bookingReference: booking.props.bookingReference,
          paymentId: savedPayment.props.id!,
        },
      });

      razorpayOrderId = order.orderId;
    } catch (error) {
      console.error("Razorpay order creation failed:", error);

      await this.paymentRepository.markFailed(
        savedPayment.props.id!,
        "RAZORPAY_ORDER_CREATION_FAILED",
      );

      throw new PaymentError(
        "Unable to create Razorpay payment order",
        "RAZORPAY_ORDER_CREATION_FAILED",
      );
    }

    const updatedPayment =
      await this.paymentRepository.attachProviderOrderId(
        savedPayment.props.id!,
        razorpayOrderId,
      );

    return {
      payment: updatedPayment,
      razorpayOrderId,
      razorpayKeyId: this.razorpayKeyId,
    };
  }
}