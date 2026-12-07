
import type { Pool, PoolClient } from "pg";

import type { BookingRepository, GuestBooking, HostBookingPage } from "../../application/interfaces/booking.repository.js";
import { Booking } from "../../domain/entities/booking.entity.js";
import { BookingStatus } from "../../domain/enums/booking-status.enum.js";
import { BookingResourceType } from "../../domain/enums/booking-resource-type.enum.js";
import { InventoryMode } from "../../domain/enums/inventory-mode.enum.js";
import { BookingError } from "../../domain/errors/booking.error.js";
import {
  AvailabilityService,
  type AvailabilityReservation,
} from "../../domain/services/availability.service.js";

function toDateString(value: string | Date): string {
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  return String(value).slice(0, 10);
}

export class PostgresBookingRepository implements BookingRepository {
  constructor(private readonly pool: Pool) {}

  private map(row: Record<string, any>): Booking {
    return new Booking({
      id: row.id,
      bookingReference: row.booking_reference,
      guestId: row.guest_id,
      inventoryId: row.inventory_id,
      status: row.status as BookingStatus,
      checkIn: toDateString(row.check_in),
      checkOut: toDateString(row.check_out),
      guestCount: row.guest_count,
      resourceType: row.resource_type as BookingResourceType,
      roomTypeId: row.room_type_id,
      quantity: row.quantity,
      nightlyPriceMinor: Number(row.nightly_price_minor),
      currency: row.currency,
      subtotalMinor: Number(row.subtotal_minor),
      cleaningFeeMinor: Number(row.cleaning_fee_minor),
      totalAmountMinor: Number(row.total_amount_minor),
      expiresAt: row.expires_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  }

  private async insertBooking(
    client: PoolClient,
    booking: Booking,
  ): Promise<Booking> {
    const { props } = booking;

    const bookingResult = await client.query(
      `INSERT INTO bookings (
        booking_reference,
        guest_id,
        inventory_id,
        status,
        check_in,
        check_out,
        guest_count,
        currency,
        subtotal_minor,
        cleaning_fee_minor,
        total_amount_minor,
        expires_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *`,
      [
        props.bookingReference,
        props.guestId,
        props.inventoryId,
        props.status,
        props.checkIn,
        props.checkOut,
        props.guestCount,
        props.currency,
        props.subtotalMinor,
        props.cleaningFeeMinor,
        props.totalAmountMinor,
        props.expiresAt,
      ],
    );

    const savedBooking = bookingResult.rows[0];

    await client.query(
      `INSERT INTO booking_items (
        booking_id,
        inventory_id,
        resource_type,
        room_type_id,
        quantity,
        nightly_price_minor
      )
      VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        savedBooking.id,
        props.inventoryId,
        props.resourceType,
        props.roomTypeId,
        props.quantity,
        props.nightlyPriceMinor,
      ],
    );

    return this.map({
      ...savedBooking,
      resource_type: props.resourceType,
      room_type_id: props.roomTypeId,
      quantity: props.quantity,
      nightly_price_minor: props.nightlyPriceMinor,
    });
  }

  async create(booking: Booking): Promise<Booking> {
    const client = await this.pool.connect();

    try {
      await client.query("BEGIN");

      const savedBooking = await this.insertBooking(client, booking);

      await client.query("COMMIT");

      return savedBooking;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async createIfAvailable(
    booking: Booking,
    now: Date,
  ): Promise<Booking> {
    const client = await this.pool.connect();

    try {
      await client.query("BEGIN");

      const { props } = booking;

      // Lock the inventory row so booking requests for this property
      // are serialized while availability is checked.
      const inventoryResult = await client.query(
        `SELECT id, inventory_mode, is_active
         FROM property_inventory
         WHERE id = $1
         FOR UPDATE`,
        [props.inventoryId],
      );

      const inventory = inventoryResult.rows[0];

      if (!inventory || !inventory.is_active) {
        throw new BookingError(
          "Active inventory not found",
          "INVENTORY_NOT_FOUND",
        );
      }

      let totalQuantity: number;
      let availabilityRoomTypeId: string | null = null;

      if (inventory.inventory_mode === InventoryMode.ENTIRE_PROPERTY) {
        if (
          props.resourceType !== BookingResourceType.ENTIRE_PROPERTY ||
          props.roomTypeId !== null ||
          props.quantity !== 1
        ) {
          throw new BookingError(
            "Invalid booking resource for entire-property inventory",
            "INVALID_INVENTORY_MODE",
          );
        }

        totalQuantity = 1;
      } else if (inventory.inventory_mode === InventoryMode.ROOM_TYPES) {
        if (
          props.resourceType !== BookingResourceType.ROOM_TYPE ||
          props.roomTypeId === null
        ) {
          throw new BookingError(
            "A valid room type is required",
            "ROOM_TYPE_REQUIRED",
          );
        }

        // Lock the selected room type as well. Concurrent booking
        // requests for this room type must wait for this transaction.
        const roomResult = await client.query(
          `SELECT id, quantity, is_active
           FROM room_types
           WHERE id = $1 AND inventory_id = $2
           FOR UPDATE`,
          [props.roomTypeId, props.inventoryId],
        );

        const roomType = roomResult.rows[0];

        if (!roomType || !roomType.is_active) {
          throw new BookingError(
            "Active room type not found",
            "ROOM_TYPE_NOT_FOUND",
          );
        }

        totalQuantity = roomType.quantity;
        availabilityRoomTypeId = props.roomTypeId;
      } else {
        throw new BookingError(
          "Unsupported inventory mode",
          "INVALID_INVENTORY_MODE",
        );
      }

      // Read overlapping reservations inside the same transaction.
      const reservationsResult = await client.query(
        `SELECT
           b.check_in,
           b.check_out,
           b.status,
           b.expires_at,
           bi.quantity
         FROM bookings b
         JOIN booking_items bi ON bi.booking_id = b.id
         WHERE b.inventory_id = $1
           AND b.check_in < $3::date
           AND b.check_out > $2::date
           AND (
             b.status = 'CONFIRMED'
             OR (
               b.status = 'PENDING_PAYMENT'
               AND b.expires_at > $5
             )
           )
           AND (
             ($4::uuid IS NULL AND bi.resource_type = 'ENTIRE_PROPERTY')
             OR
             ($4::uuid IS NOT NULL AND bi.room_type_id = $4::uuid)
           )`,
        [
          props.inventoryId,
          props.checkIn,
          props.checkOut,
          availabilityRoomTypeId,
          now,
        ],
      );

        const reservations: AvailabilityReservation[] =
        reservationsResult.rows.map((row) => ({
            checkIn: toDateString(row.check_in),
            checkOut: toDateString(row.check_out),
            quantity: Number(row.quantity),
            status: row.status as BookingStatus,
            expiresAt: row.expires_at,
        }));

      const availableQuantity = AvailabilityService.calculate({
        totalQuantity,
        checkIn: props.checkIn,
        checkOut: props.checkOut,
        reservations,
        now,
      });

      if (availableQuantity < props.quantity) {
        throw new BookingError(
          "Not enough inventory available for the selected dates",
          "INSUFFICIENT_INVENTORY",
        );
      }

      const savedBooking = await this.insertBooking(client, booking);

      await client.query("COMMIT");

      return savedBooking;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  private async findOne(
    query: string,
    values: unknown[],
  ): Promise<Booking | null> {
    const result = await this.pool.query(query, values);

    return result.rows[0] ? this.map(result.rows[0]) : null;
  }

  async findById(id: string): Promise<Booking | null> {
    return this.findOne(
      `SELECT b.*, bi.resource_type, bi.room_type_id,
              bi.quantity, bi.nightly_price_minor
       FROM bookings b
       JOIN booking_items bi ON bi.booking_id = b.id
       WHERE b.id = $1`,
      [id],
    );
  }

  async findByReference(reference: string): Promise<Booking | null> {
    return this.findOne(
      `SELECT b.*, bi.resource_type, bi.room_type_id,
              bi.quantity, bi.nightly_price_minor
       FROM bookings b
       JOIN booking_items bi ON bi.booking_id = b.id
       WHERE b.booking_reference = $1`,
      [reference],
    );
  }

  async findByGuestId(guestId: string): Promise<Booking[]> {
    const result = await this.pool.query(
      `SELECT b.*, bi.resource_type, bi.room_type_id,
              bi.quantity, bi.nightly_price_minor
       FROM bookings b
       JOIN booking_items bi ON bi.booking_id = b.id
       WHERE b.guest_id = $1
       ORDER BY b.created_at DESC`,
      [guestId],
    );

    return result.rows.map((row) => this.map(row));
  }

  async findGuestBookings(guestId: string, bookingId?: string): Promise<GuestBooking[]> {
    const result = await this.pool.query(
      `SELECT b.*, bi.resource_type, bi.room_type_id, bi.quantity,
              bi.nightly_price_minor, pi.property_id, rt.name AS room_type_name
       FROM bookings b
       JOIN booking_items bi ON bi.booking_id = b.id
       JOIN property_inventory pi ON pi.id = b.inventory_id
       LEFT JOIN room_types rt ON rt.id = bi.room_type_id
       WHERE b.guest_id = $1 AND ($2::uuid IS NULL OR b.id = $2::uuid)
       ORDER BY b.created_at DESC, b.id DESC`,
      [guestId, bookingId ?? null],
    );

    return result.rows.map((row) => ({
      booking: this.map(row),
      propertyId: row.property_id,
      roomTypeName: row.room_type_name,
    }));
  }

  async findOverlappingReservations(input: {
    inventoryId: string;
    roomTypeId: string | null;
    checkIn: string;
    checkOut: string;
    now: Date;
  }): Promise<AvailabilityReservation[]> {
    const result = await this.pool.query(
      `SELECT
         b.check_in,
         b.check_out,
         b.status,
         b.expires_at,
         bi.quantity
       FROM bookings b
       JOIN booking_items bi ON bi.booking_id = b.id
       WHERE b.inventory_id = $1
         AND b.check_in < $3::date
         AND b.check_out > $2::date
         AND (
           b.status = 'CONFIRMED'
           OR (
             b.status = 'PENDING_PAYMENT'
             AND b.expires_at > $5
           )
         )
         AND (
           ($4::uuid IS NULL AND bi.resource_type = 'ENTIRE_PROPERTY')
           OR
           ($4::uuid IS NOT NULL AND bi.room_type_id = $4::uuid)
         )`,
      [
        input.inventoryId,
        input.checkIn,
        input.checkOut,
        input.roomTypeId,
        input.now,
      ],
    );

    return result.rows.map((row) => ({
      checkIn: toDateString(row.check_in),
      checkOut: toDateString(row.check_out),
      quantity: row.quantity,
      status: row.status as BookingStatus,
      expiresAt: row.expires_at,
    }));
  }
  
  async findByHostPropertyIds(
    propertyIds: string[],
  ): Promise<
    Array<{
      propertyId: string;
      booking: Booking;
    }>
  > {
    if (propertyIds.length === 0) {
      return [];
    }

    const result = await this.pool.query(
      `SELECT
        b.*,
        bi.resource_type,
        bi.room_type_id,
        bi.quantity,
        bi.nightly_price_minor,
        pi.property_id
      FROM bookings b
      INNER JOIN booking_items bi
        ON bi.booking_id = b.id
      INNER JOIN property_inventory pi
        ON pi.id = b.inventory_id
      WHERE pi.property_id = ANY($1::varchar[])
      ORDER BY b.created_at DESC`,
      [propertyIds],
    );

    return result.rows.map((row) => ({
      propertyId: row.property_id,
      booking: this.map(row),
    }));
  }

  async findHostBookingById(
    bookingId: string,
    propertyIds: string[],
  ): Promise<{ propertyId: string; booking: Booking } | null> {
    if (propertyIds.length === 0) {
      return null;
    }

    const result = await this.pool.query(
      `SELECT
        b.*,
        bi.resource_type,
        bi.room_type_id,
        bi.quantity,
        bi.nightly_price_minor,
        pi.property_id
      FROM bookings b
      INNER JOIN booking_items bi ON bi.booking_id = b.id
      INNER JOIN property_inventory pi ON pi.id = b.inventory_id
      WHERE b.id = $1 AND pi.property_id = ANY($2::varchar[])
      LIMIT 1`,
      [bookingId, propertyIds],
    );

    const row = result.rows[0];
    return row ? { propertyId: row.property_id, booking: this.map(row) } : null;
  }

  async findHostBookingPage(
    { propertyIds, matchingPropertyIds, status, search, page, limit }:
      Parameters<BookingRepository["findHostBookingPage"]>[0],
  ): Promise<HostBookingPage> {
    const result = await this.pool.query(
      `WITH host_bookings AS (
        SELECT b.*, bi.resource_type, bi.room_type_id, bi.quantity, bi.nightly_price_minor, pi.property_id
        FROM bookings b
        JOIN booking_items bi ON bi.booking_id = b.id
        JOIN property_inventory pi ON pi.id = b.inventory_id
        WHERE pi.property_id = ANY($1::varchar[])
      ), filtered AS (
        SELECT * FROM host_bookings
        WHERE ($2::booking_status IS NULL OR status = $2)
          AND ($3 = '' OR property_id = ANY($4::varchar[])
            OR strpos(lower(booking_reference), $3) > 0
            OR strpos(lower(guest_id), $3) > 0)
      ), counts AS (
        SELECT COUNT(*)::int AS all_count,
          COUNT(*) FILTER (WHERE status = 'CONFIRMED')::int AS confirmed_count,
          COUNT(*) FILTER (WHERE status = 'PENDING_PAYMENT')::int AS pending_count
        FROM host_bookings
      ), paging AS (
        SELECT COUNT(*)::int AS total,
          GREATEST(1, CEIL(COUNT(*)::numeric / $6::int))::int AS total_pages
        FROM filtered
      ), revenue AS (
        SELECT b.currency, SUM(b.total_amount_minor) AS amount_minor
        FROM host_bookings b
        JOIN LATERAL (
          SELECT status FROM payments WHERE booking_id = b.id ORDER BY created_at DESC, id DESC LIMIT 1
        ) payment ON payment.status = 'SUCCEEDED'
        WHERE b.status = 'CONFIRMED'
        GROUP BY b.currency
      )
      SELECT counts.*, paging.*, LEAST($5::bigint, paging.total_pages)::int AS page,
        (SELECT COALESCE(jsonb_agg(jsonb_build_object(
          'currency', currency, 'amountMinor', amount_minor
        ) ORDER BY currency), '[]'::jsonb) FROM revenue) AS revenue,
        item.*
      FROM counts CROSS JOIN paging
      LEFT JOIN LATERAL (
        SELECT * FROM filtered ORDER BY created_at DESC, id DESC
        LIMIT $6 OFFSET ((LEAST($5::bigint, paging.total_pages) - 1) * $6)
      ) item ON true
      ORDER BY item.created_at DESC, item.id DESC`,
      [propertyIds, status ?? null, search, matchingPropertyIds, page, limit],
    );

    const first = result.rows[0];
    return {
      items: result.rows.filter((row) => row.id).map((row) => ({
        propertyId: row.property_id,
        booking: this.map(row),
      })),
      page: first.page,
      limit,
      total: first.total,
      totalPages: first.total_pages,
      summary: {
        all: first.all_count,
        confirmed: first.confirmed_count,
        pending: first.pending_count,
        revenue: first.revenue,
      },
    };
  }
}
