import { PaymentStatus } from "../enums/payment-status.enum.js";
import { PaymentProvider } from "../enums/payment-provider.enum.js";
import { PaymentError } from "../errors/payment.error.js";

export interface PaymentProps {
  id: string | null;
  bookingId: string;
  provider: PaymentProvider;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  idempotencyKey: string;
  status: PaymentStatus;
  amountMinor: number;
  currency: string;
  failureReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class Payment {
  constructor(public readonly props: PaymentProps) {
    this.validate();
  }

  private validate(): void {
    const {
      amountMinor,
      currency,
      idempotencyKey,
      provider,
    } = this.props;

    if (!Number.isSafeInteger(amountMinor) || amountMinor < 100) {
      throw new PaymentError(
        "Payment amount must be at least INR 1",
        "INVALID_PAYMENT_AMOUNT",
      );
    }

    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new PaymentError(
        "Invalid payment currency",
        "INVALID_PAYMENT_CURRENCY",
      );
    }

    if (!idempotencyKey.trim()) {
      throw new PaymentError(
        "Idempotency key is required",
        "INVALID_IDEMPOTENCY_KEY",
      );
    }

    if (provider !== PaymentProvider.RAZORPAY) {
      throw new PaymentError(
        "Unsupported payment provider",
        "UNSUPPORTED_PAYMENT_PROVIDER",
      );
    }
  }
}