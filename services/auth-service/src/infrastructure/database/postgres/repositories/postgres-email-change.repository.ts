import type { Pool } from "pg";

import type { EmailChangeRepository } from "../../../../application/interfaces/repositories/email-change-repository.interface.js";
import type { User } from "../../../../domain/entities/user.entity.js";

export class PostgresEmailChangeRepository
  implements EmailChangeRepository
{
  constructor(private readonly pool: Pool) {}

  async completeEmailChange(
    user: User,
    challengeId: string,
  ): Promise<boolean> {
    if (!user.id) {
      throw new Error("Cannot change email for a user without an ID");
    }

    const client = await this.pool.connect();

    try {
      await client.query("BEGIN");

      // Lock the OTP challenge and confirm that it still belongs
      // to this user and the email being changed to.
      const challengeResult = await client.query(
        `
          SELECT id
          FROM verification_challenges
          WHERE id = $1
            AND user_id = $2
            AND challenge_type = 'email_change'
            AND LOWER(target) = LOWER($3)
            AND consumed_at IS NULL
            AND expires_at > NOW()
            AND attempt_count < max_attempts
          FOR UPDATE
        `,
        [challengeId, user.id, user.email.getValue()],
      );

      if (challengeResult.rowCount !== 1) {
        await client.query("ROLLBACK");
        return false;
      }

      // The unique lower(email) index protects against duplicate emails.
      const userResult = await client.query(
        `
          UPDATE users
          SET email = $1,
              updated_at = $2
          WHERE id = $3
          RETURNING id
        `,
        [user.email.getValue(), user.updatedAt, user.id],
      );

      if (userResult.rowCount !== 1) {
        throw new Error("User email update failed");
      }

      // Consume the OTP in the same transaction.
      const consumeResult = await client.query(
        `
          UPDATE verification_challenges
          SET consumed_at = NOW()
          WHERE id = $1
            AND consumed_at IS NULL
            AND expires_at > NOW()
            AND attempt_count < max_attempts
        `,
        [challengeId],
      );

      if (consumeResult.rowCount !== 1) {
        throw new Error("Email change challenge could not be consumed");
      }

      await client.query("COMMIT");
      return true;
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        throw new AggregateError(
          [error, rollbackError],
          "Email change failed and transaction rollback also failed",
        );
      }

      throw error;
    } finally {
      client.release();
    }
  }
}