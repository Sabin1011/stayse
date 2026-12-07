import Razorpay from "razorpay";
import { createHmac, timingSafeEqual } from "node:crypto";

import type {
  PaymentGateway,
  CreateGatewayOrderInput,
  CreateGatewayOrderResult,
  GatewayPaymentDetails,
} from "../../application/interfaces/payment.gateway.js";

import { PaymentError } from "../../domain/errors/payment.error.js";

export class RazorpayPaymentGateway implements PaymentGateway {
  private readonly razorpay: Razorpay;
  private readonly keySecret: string;

  constructor(keyId: string, keySecret: string) {
    this.keySecret = keySecret;

    this.razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }

  async createOrder(
    input: CreateGatewayOrderInput,
  ): Promise<CreateGatewayOrderResult> {
    const order = await this.razorpay.orders.create({
      amount: input.amountMinor,
      currency: input.currency,
      receipt: input.receipt,
      notes: input.notes,
    });

    return {
      orderId: order.id,
    };
  }

  verifyPaymentSignature(input: {
    orderId: string;
    paymentId: string;
    signature: string;
  }): boolean {
    if (!/^[a-f0-9]{64}$/i.test(input.signature)) {
      return false;
    }

    const expected = createHmac("sha256", this.keySecret)
      .update(`${input.orderId}|${input.paymentId}`)
      .digest();

    const received = Buffer.from(input.signature, "hex");

    return (
      received.length === expected.length &&
      timingSafeEqual(received, expected)
    );
  }

  async fetchPayment(
    paymentId: string,
    ): Promise<GatewayPaymentDetails> {
    try {
        const payment = await this.razorpay.payments.fetch(paymentId);

        const amountMinor = Number(payment.amount);

        if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
        throw new PaymentError(
            "Razorpay returned an invalid payment amount",
            "INVALID_RAZORPAY_PAYMENT_AMOUNT",
        );
        }

        return {
        paymentId: payment.id,
        orderId: payment.order_id ?? null,
        amountMinor,
        currency: payment.currency,
        status: payment.status,
        captured: payment.captured,
        };
    } catch (error) {
        if (
        error instanceof PaymentError &&
        error.code === "INVALID_RAZORPAY_PAYMENT_AMOUNT"
        ) {
        throw error;
        }

        console.error("Razorpay payment lookup failed:", error);

        throw new PaymentError(
        "Unable to retrieve payment details from Razorpay",
        "RAZORPAY_PAYMENT_LOOKUP_FAILED",
        );
    }
    }
}