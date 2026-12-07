import type { Pool } from "pg";

import type { PaymentRepository } from "../../application/interfaces/payment.repository.js";

import { Payment } from "../../domain/entities/payment.entity.js";
import { PaymentStatus } from "../../domain/enums/payment-status.enum.js";
import { PaymentProvider } from "../../domain/enums/payment-provider.enum.js";
import { PaymentError } from "../../domain/errors/payment.error.js";

export class PostgresPaymentRepository implements PaymentRepository {
  constructor(private readonly pool: Pool) {}

  private map(row: Record<string, any>): Payment {
    return new Payment({
      id: row.id,
      bookingId: row.booking_id,
      provider: row.provider as PaymentProvider,
      providerOrderId: row.provider_order_id,
      providerPaymentId: row.provider_payment_id,
      idempotencyKey: row.idempotency_key,
      status: row.status as PaymentStatus,
      amountMinor: Number(row.amount_minor),
      currency: row.currency,
      failureReason: row.failure_reason,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  }

  async create(payment: Payment): Promise<Payment> {
    const { props } = payment;

    const result = await this.pool.query(
      `INSERT INTO payments (
        booking_id,
        provider,
        provider_order_id,
        provider_payment_id,
        idempotency_key,
        status,
        amount_minor,
        currency,
        failure_reason
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        props.bookingId,
        props.provider,
        props.providerOrderId,
        props.providerPaymentId,
        props.idempotencyKey,
        props.status,
        props.amountMinor,
        props.currency,
        props.failureReason,
      ],
    );

    return this.map(result.rows[0]);
  }

  async findByIdempotencyKey(
    key: string,
  ): Promise<Payment | null> {
    const result = await this.pool.query(
      `SELECT *
       FROM payments
       WHERE idempotency_key = $1
       LIMIT 1`,
      [key],
    );

    return result.rows[0]
      ? this.map(result.rows[0])
      : null;
  }

  async attachProviderOrderId(
    paymentId: string,
    providerOrderId: string,
  ): Promise<Payment> {
    const result = await this.pool.query(
      `UPDATE payments
       SET provider_order_id = $2,
           updated_at = NOW()
       WHERE id = $1
         AND status = 'PENDING'
         AND provider_order_id IS NULL
       RETURNING *`,
      [paymentId, providerOrderId],
    );

    if (!result.rows[0]) {
      throw new PaymentError(
        "Unable to attach Razorpay order to payment",
        "PAYMENT_ORDER_UPDATE_FAILED",
      );
    }

    return this.map(result.rows[0]);
  }

  async markFailed(
    paymentId: string,
    reason: string,
    providerPaymentId?: string,
  ): Promise<void> {
    const result = await this.pool.query(
      `UPDATE payments
      SET status = 'FAILED',
          failure_reason = $2,
          provider_payment_id = COALESCE($3, provider_payment_id),
          updated_at = NOW()
      WHERE id = $1
        AND status = 'PENDING'`,
      [paymentId, reason, providerPaymentId ?? null],
    );

    if (result.rowCount !== 1) {
      throw new PaymentError(
        "Payment could not be marked as failed because it is no longer pending",
        "PAYMENT_NOT_PENDING",
      );
    }
  }


  async findByProviderOrderId(
    orderId: string,
  ): Promise<Payment | null> {
    const result = await this.pool.query(
      `SELECT *
      FROM payments
      WHERE provider = 'RAZORPAY'
        AND provider_order_id = $1
      LIMIT 1`,
      [orderId],
    );

    return result.rows[0]
      ? this.map(result.rows[0])
      : null;
  }

  async findLatestByBookingIds(
    bookingIds: string[],
  ): Promise<Payment[]> {
    if (bookingIds.length === 0) {
      return [];
    }

    const result = await this.pool.query(
      `SELECT DISTINCT ON (booking_id) *
      FROM payments
      WHERE booking_id = ANY($1::uuid[])
      ORDER BY booking_id, created_at DESC, id DESC`,
      [bookingIds],
    );

    return result.rows.map((row) => this.map(row));
  }
}