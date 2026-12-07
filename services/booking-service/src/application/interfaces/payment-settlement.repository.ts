export type PaymentSettlementOutcome =
  | "CONFIRMED"
  | "REFUND_REQUIRED";

export interface SettleCapturedPaymentInput {
  paymentId: string;
  bookingId: string;
  providerPaymentId: string;
}

export interface PaymentSettlementRepository {
  settleCapturedPayment(
    input: SettleCapturedPaymentInput,
  ): Promise<PaymentSettlementOutcome>;
}