import type { BookingRepository } from "../../interfaces/booking.repository.js";
import type { PaymentRepository } from "../../interfaces/payment.repository.js";
import type { PaymentGateway } from "../../interfaces/payment.gateway.js";

import { PaymentProvider } from "../../../domain/enums/payment-provider.enum.js";
import { PaymentStatus } from "../../../domain/enums/payment-status.enum.js";
import { PaymentError } from "../../../domain/errors/payment.error.js";

export interface RecordPaymentFailureInput {
  bookingId: string;
  guestId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
}

export class RecordPaymentFailureUseCase {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly paymentRepository: PaymentRepository,
    private readonly paymentGateway: PaymentGateway,
  ) {}

  async execute(input: RecordPaymentFailureInput) {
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
        "You are not authorized to update this booking payment",
        "BOOKING_NOT_OWNED",
      );
    }

    const payment =
      await this.paymentRepository.findByProviderOrderId(
        input.razorpayOrderId,
      );

    if (!payment) {
      throw new PaymentError(
        "Payment order not found",
        "PAYMENT_NOT_FOUND",
      );
    }

    if (
      payment.props.bookingId !== input.bookingId ||
      payment.props.provider !== PaymentProvider.RAZORPAY
    ) {
      throw new PaymentError(
        "Payment does not belong to this booking",
        "PAYMENT_BOOKING_MISMATCH",
      );
    }

    // Make repeated failure notifications safe.
    if (payment.props.status === PaymentStatus.FAILED) {
      if (
        payment.props.providerPaymentId !== input.razorpayPaymentId
      ) {
        throw new PaymentError(
          "This payment order has already recorded a different failed attempt",
          "PAYMENT_FAILURE_ALREADY_RECORDED",
        );
      }

      return {
        paymentId: payment.props.id,
        status: PaymentStatus.FAILED,
      };
    }

    if (payment.props.status !== PaymentStatus.PENDING) {
      throw new PaymentError(
        "This payment cannot be marked as failed",
        "PAYMENT_NOT_PENDING",
      );
    }

    // Never trust the browser's failure event alone.
    const providerPayment = await this.paymentGateway.fetchPayment(
      input.razorpayPaymentId,
    );

    if (
      providerPayment.paymentId !== input.razorpayPaymentId ||
      providerPayment.orderId !== input.razorpayOrderId ||
      providerPayment.amountMinor !== payment.props.amountMinor ||
      providerPayment.currency !== payment.props.currency
    ) {
      throw new PaymentError(
        "Razorpay payment details do not match the stored order",
        "RAZORPAY_PAYMENT_MISMATCH",
      );
    }

    if (
      providerPayment.status !== "failed" ||
      providerPayment.captured === true
    ) {
      throw new PaymentError(
        "Razorpay has not confirmed this payment as failed",
        "PAYMENT_FAILURE_NOT_CONFIRMED",
      );
    }

    await this.paymentRepository.markFailed(
      payment.props.id!,
      "RAZORPAY_PAYMENT_FAILED",
      input.razorpayPaymentId,
    );

    return {
      paymentId: payment.props.id,
      status: PaymentStatus.FAILED,
    };
  }
}