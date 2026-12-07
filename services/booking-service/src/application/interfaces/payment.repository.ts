import type { Payment } from "../../domain/entities/payment.entity.js";

export interface PaymentRepository {
  create(payment: Payment): Promise<Payment>;

  findByIdempotencyKey(
    key: string,
  ): Promise<Payment | null>;

  attachProviderOrderId(
    paymentId: string,
    providerOrderId: string,
  ): Promise<Payment>;

  markFailed(
    paymentId: string,
    reason: string,
    providerPaymentId?: string,
  ): Promise<void>;
  
  findByProviderOrderId(orderId: string): Promise<Payment | null>;
  findLatestByBookingIds(
  bookingIds: string[],
): Promise<Payment[]>;
}