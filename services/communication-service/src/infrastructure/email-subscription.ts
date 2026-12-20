import type { Pool } from "pg";
import { parseEmailEvent, recipientId, type EmailEvent } from "@stayse/contracts/transactional-email";
import { PermanentEventError, type Subscription } from "../application/interfaces/event-bus.js";

export function emailSubscription(pool: Pool, send: (event: EmailEvent) => Promise<void>): Subscription {
  return {
    queue: "communication.emails",
    async handle(message) {
      const event = parseEmailEvent(message);
      if (!event) throw new PermanentEventError("Unsupported email event");
      const client = await pool.connect();
      let failure: { error: unknown } | undefined;
      try {
        await client.query("BEGIN");
        // The unique key serializes concurrent redeliveries until SMTP finishes.
        const claim = await client.query(`
          INSERT INTO email_deliveries (event_id, recipient, template, status, attempts)
          VALUES ($1, $2, $3, 'sending', 1)
          ON CONFLICT (event_id, recipient, template) DO UPDATE
          SET attempts = email_deliveries.attempts + 1, status = 'sending'
          WHERE email_deliveries.status <> 'sent' RETURNING id`,
          [event.id, recipientId(event), event.type]);
        if (claim.rowCount) {
          const id = claim.rows[0].id;
          try {
            await send(event);
          } catch (error) {
            failure = { error };
          }
          await client.query(failure
            ? "UPDATE email_deliveries SET status = 'failed' WHERE id = $1"
            : "UPDATE email_deliveries SET status = 'sent', sent_at = now() WHERE id = $1", [id]);
        }
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
      if (failure) throw failure.error;
    },
  };
}

export function authMailer(base: string, secret: string) {
  return async (event: EmailEvent) => {
    const response = await fetch(base + "/internal/email", {
      method: "POST",
      headers: { "content-type": "application/json", "x-internal-service-secret": secret },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(60000),
    });
    if ([400, 404].includes(response.status)) throw new PermanentEventError("Invalid email or recipient");
    if (!response.ok) throw new Error("Email delivery failed");
  };
}
