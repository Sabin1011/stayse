import type { BookingRepository } from "../../interfaces/booking.repository.js";
import type { PaymentRepository } from "../../interfaces/payment.repository.js";
import type { PaymentGateway } from "../../interfaces/payment.gateway.js";
import type { PaymentSettlementRepository } from "../../interfaces/payment-settlement.repository.js";

import { PaymentProvider } from "../../../domain/enums/payment-provider.enum.js";
import { PaymentError } from "../../../domain/errors/payment.error.js";

export interface VerifyPaymentInput {
  bookingId: string;
  guestId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export class VerifyPaymentUseCase {
  constructor(
    private readonly bookingRepository: BookingRepository,
    private readonly paymentRepository: PaymentRepository,
    private readonly paymentGateway: PaymentGateway,
    private readonly settlementRepository: PaymentSettlementRepository,
  ) {}

  async execute(input: VerifyPaymentInput) {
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
        "You are not authorized to verify this booking payment",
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

    const signatureValid =
      this.paymentGateway.verifyPaymentSignature({
        orderId: input.razorpayOrderId,
        paymentId: input.razorpayPaymentId,
        signature: input.razorpaySignature,
      });

    if (!signatureValid) {
      throw new PaymentError(
        "Invalid Razorpay payment signature",
        "INVALID_PAYMENT_SIGNATURE",
      );
    }

    const providerPayment =
      await this.paymentGateway.fetchPayment(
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
      providerPayment.status !== "captured" ||
      providerPayment.captured !== true
    ) {
      throw new PaymentError(
        "Payment has not been captured yet",
        "PAYMENT_NOT_CAPTURED",
      );
    }

    const outcome =
      await this.settlementRepository.settleCapturedPayment({
        paymentId: payment.props.id!,
        bookingId: input.bookingId,
        providerPaymentId: input.razorpayPaymentId,
      });

    return {
      paymentId: payment.props.id,
      bookingId: input.bookingId,
      outcome,
    };
  }
}