import { publishEmailEvent } from "@stayse/contracts/transactional-email";
import { postgresPool } from "./database/postgres/pool.js";

export async function flushConfirmations() {
  const { rows } = await postgresPool.query(`
    SELECT b.id, b.booking_reference, b.guest_id, i.property_id, b.confirmation_pending_at,
           to_char(b.check_in, 'YYYY-MM-DD') AS arrival, to_char(b.check_out, 'YYYY-MM-DD') AS departure,
           b.total_amount_minor, b.currency
    FROM bookings b JOIN property_inventory i ON i.id = b.inventory_id
    WHERE b.confirmation_pending_at IS NOT NULL AND b.status = 'CONFIRMED'
    ORDER BY b.confirmation_pending_at LIMIT 10`);
  await Promise.allSettled(rows.map(async (row) => {
    const base = process.env.PROPERTIES_SERVICE_URL ?? "http://properties-service:3001";
    const response = await fetch(base + "/properties/public/" + row.property_id, {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("Property lookup failed");
    const { hostId, basicDetails } = (await response.json()).property.props;
    await publishEmailEvent({
      id: "booking.confirmed:" + row.id, type: "booking.confirmed", version: 1,
      occurredAt: row.confirmation_pending_at.toISOString(), correlationId: row.id,
      payload: {
        bookingId: row.id, bookingReference: row.booking_reference, guestId: row.guest_id,
        hostId, propertyName: basicDetails.title, propertyId: row.property_id,
        checkIn: row.arrival, checkOut: row.departure,
        totalAmountMinor: Number(row.total_amount_minor), currency: row.currency,
      },
    });
    await postgresPool.query("UPDATE bookings SET confirmation_pending_at = NULL WHERE id = $1", [row.id]);
  })).then((results) => {
    for (const result of results) if (result.status === "rejected") console.error("Confirmation remains pending", result.reason.message);
  });
}
