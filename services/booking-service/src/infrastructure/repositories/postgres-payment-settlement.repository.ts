import type { Pool } from "pg";

import type {
  PaymentSettlementRepository,
  SettleCapturedPaymentInput,
  PaymentSettlementOutcome,
} from "../../application/interfaces/payment-settlement.repository.js";

import { PaymentError } from "../../domain/errors/payment.error.js";

export class PostgresPaymentSettlementRepository
  implements PaymentSettlementRepository
{
  constructor(private readonly pool: Pool) {}

  async settleCapturedPayment(
    input: SettleCapturedPaymentInput,
  ): Promise<PaymentSettlementOutcome> {
    const client = await this.pool.connect();

    try {
      await client.query("BEGIN");

      const result = await client.query(
        `SELECT
           p.id,
           p.status AS payment_status,
           p.provider_payment_id,
           b.status AS booking_status
         FROM payments p
         JOIN bookings b ON b.id = p.booking_id
         WHERE p.id = $1
           AND p.booking_id = $2
         FOR UPDATE OF p, b`,
        [input.paymentId, input.bookingId],
      );

      const row = result.rows[0];

      if (!row) {
        throw new PaymentError(
          "Payment record not found",
          "PAYMENT_NOT_FOUND",
        );
      }

      // An identical verification request can safely be repeated.
      if (row.payment_status === "SUCCEEDED") {
        if (
          row.provider_payment_id !== input.providerPaymentId
        ) {
          throw new PaymentError(
            "This payment record has already been settled",
            "PAYMENT_ALREADY_SETTLED",
          );
        }

        const outcome: PaymentSettlementOutcome =
          row.booking_status === "CONFIRMED"
            ? "CONFIRMED"
            : "REFUND_REQUIRED";

        await client.query("COMMIT");
        return outcome;
      }

      if (row.payment_status !== "PENDING") {
        throw new PaymentError(
          "Payment is not in a pending state",
          "PAYMENT_NOT_PENDING",
        );
      }

      await client.query(
        `UPDATE payments
         SET status = 'SUCCEEDED',
             provider_payment_id = $2,
             failure_reason = NULL,
             updated_at = NOW()
         WHERE id = $1`,
        [input.paymentId, input.providerPaymentId],
      );

      let outcome: PaymentSettlementOutcome = "REFUND_REQUIRED";

      if (row.booking_status === "PENDING_PAYMENT") {
        const confirmed = await client.query(
          `UPDATE bookings
           SET status = 'CONFIRMED',
               confirmation_pending_at = NOW(),
               expires_at = NULL,
               updated_at = NOW()
           WHERE id = $1
             AND status = 'PENDING_PAYMENT'
             AND expires_at > NOW()
           RETURNING id`,
          [input.bookingId],
        );

        if (confirmed.rowCount === 1) {
          outcome = "CONFIRMED";
        } else {
          // The hold expired before payment settlement.
          await client.query(
            `UPDATE bookings
             SET status = 'EXPIRED',
                 expires_at = NULL,
                 updated_at = NOW()
             WHERE id = $1
               AND status = 'PENDING_PAYMENT'
               AND (expires_at IS NULL OR expires_at <= NOW())`,
            [input.bookingId],
          );
        }
      }

      await client.query("COMMIT");

      return outcome;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}