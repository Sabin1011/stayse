
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE inventory_mode AS ENUM (
  'ENTIRE_PROPERTY',
  'ROOM_TYPES'
);

CREATE TYPE booking_status AS ENUM (
  'PENDING_PAYMENT',
  'CONFIRMED',
  'PAYMENT_FAILED',
  'EXPIRED',
  'CANCELLED'
);

CREATE TYPE booking_resource_type AS ENUM (
  'ENTIRE_PROPERTY',
  'ROOM_TYPE'
);

CREATE TYPE payment_status AS ENUM (
  'PENDING',
  'SUCCEEDED',
  'FAILED',
  'REFUNDED'
);

-- One inventory configuration per property.
-- property_id is the MongoDB property ObjectId stored as text.
CREATE TABLE property_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id VARCHAR(24) NOT NULL UNIQUE,
  inventory_mode inventory_mode NOT NULL,

  currency VARCHAR(3) NOT NULL DEFAULT 'INR',
  cleaning_fee_minor BIGINT NOT NULL DEFAULT 0,

  -- Used only when the entire property is booked.
  entire_property_price_minor BIGINT,

  is_active BOOLEAN NOT NULL DEFAULT TRUE,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT property_inventory_property_id_format
    CHECK (property_id ~ '^[a-fA-F0-9]{24}$'),

  CONSTRAINT property_inventory_cleaning_fee_check
    CHECK (cleaning_fee_minor >= 0),

  CONSTRAINT property_inventory_currency_check
    CHECK (currency ~ '^[A-Z]{3}$'),

  CONSTRAINT property_inventory_mode_price_check
    CHECK (
      (
        inventory_mode = 'ENTIRE_PROPERTY'
        AND entire_property_price_minor IS NOT NULL
        AND entire_property_price_minor > 0
      )
      OR
      (
        inventory_mode = 'ROOM_TYPES'
        AND entire_property_price_minor IS NULL
      )
    )
);

-- Room types belong to one property inventory configuration.
-- Quantity represents the number of identical bookable units.
CREATE TABLE room_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id UUID NOT NULL
    REFERENCES property_inventory(id) ON DELETE RESTRICT,

  name VARCHAR(100) NOT NULL,
  description VARCHAR(1000),

  quantity INTEGER NOT NULL,
  max_guests INTEGER NOT NULL,

  price_per_night_minor BIGINT NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'INR',

  is_active BOOLEAN NOT NULL DEFAULT TRUE,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT room_types_quantity_check
    CHECK (quantity > 0),

  CONSTRAINT room_types_max_guests_check
    CHECK (max_guests > 0),

  CONSTRAINT room_types_price_check
    CHECK (price_per_night_minor > 0),

  CONSTRAINT room_types_name_check
    CHECK (LENGTH(TRIM(name)) > 0),

  CONSTRAINT room_types_currency_check
    CHECK (currency ~ '^[A-Z]{3}$'),

  -- Enables a composite FK from booking_items.
  CONSTRAINT room_types_id_inventory_unique
    UNIQUE (id, inventory_id)
);

-- One booking represents one property and one selected inventory resource.
-- A PENDING_PAYMENT booking acts as the temporary inventory hold.
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  booking_reference VARCHAR(30) NOT NULL UNIQUE,

  guest_id VARCHAR(100) NOT NULL,
  inventory_id UUID NOT NULL
    REFERENCES property_inventory(id) ON DELETE RESTRICT,

  status booking_status NOT NULL DEFAULT 'PENDING_PAYMENT',

  check_in DATE NOT NULL,
  check_out DATE NOT NULL,

  guest_count INTEGER NOT NULL,

  currency VARCHAR(3) NOT NULL,

  subtotal_minor BIGINT NOT NULL,
  cleaning_fee_minor BIGINT NOT NULL DEFAULT 0,
  total_amount_minor BIGINT NOT NULL,

  expires_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT bookings_date_range_check
    CHECK (check_out > check_in),

  CONSTRAINT bookings_guest_count_check
    CHECK (guest_count > 0),

  CONSTRAINT bookings_amounts_check
    CHECK (
      subtotal_minor > 0
      AND cleaning_fee_minor >= 0
      AND total_amount_minor = subtotal_minor + cleaning_fee_minor
    ),

  CONSTRAINT bookings_currency_check
    CHECK (currency ~ '^[A-Z]{3}$')
);

-- Stores the selected inventory resource and price snapshot.
CREATE TABLE booking_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  booking_id UUID NOT NULL
    REFERENCES bookings(id) ON DELETE RESTRICT,

  inventory_id UUID NOT NULL
    REFERENCES property_inventory(id) ON DELETE RESTRICT,

  resource_type booking_resource_type NOT NULL,

  room_type_id UUID,

  quantity INTEGER NOT NULL DEFAULT 1,

  nightly_price_minor BIGINT NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT booking_items_quantity_check
    CHECK (quantity > 0),

  CONSTRAINT booking_items_price_check
    CHECK (nightly_price_minor > 0),

  CONSTRAINT booking_items_resource_check
    CHECK (
      (
        resource_type = 'ENTIRE_PROPERTY'
        AND room_type_id IS NULL
        AND quantity = 1
      )
      OR
      (
        resource_type = 'ROOM_TYPE'
        AND room_type_id IS NOT NULL
      )
    ),

  CONSTRAINT booking_items_room_type_inventory_fk
    FOREIGN KEY (room_type_id, inventory_id)
    REFERENCES room_types(id, inventory_id)
    ON DELETE RESTRICT,

  CONSTRAINT booking_items_one_per_booking
    UNIQUE (booking_id)
);

-- Payment attempts are separate from bookings.
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  booking_id UUID NOT NULL
    REFERENCES bookings(id) ON DELETE RESTRICT,

  provider VARCHAR(30) NOT NULL DEFAULT 'STRIPE',

  provider_payment_id VARCHAR(255),
  idempotency_key VARCHAR(255) NOT NULL UNIQUE,

  status payment_status NOT NULL DEFAULT 'PENDING',

  amount_minor BIGINT NOT NULL,
  currency VARCHAR(3) NOT NULL,

  failure_reason TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT payments_amount_check
    CHECK (amount_minor > 0),

  CONSTRAINT payments_currency_check
    CHECK (currency ~ '^[A-Z]{3}$')
);

ALTER TABLE bookings
  ADD CONSTRAINT bookings_id_inventory_unique
  UNIQUE (id, inventory_id);

ALTER TABLE booking_items
  ADD CONSTRAINT booking_items_booking_inventory_fk
  FOREIGN KEY (booking_id, inventory_id)
  REFERENCES bookings(id, inventory_id)
  ON DELETE RESTRICT;

-- Lookup indexes.
CREATE INDEX room_types_inventory_active_idx
  ON room_types(inventory_id, is_active);

CREATE INDEX bookings_guest_created_idx
  ON bookings(guest_id, created_at DESC);

CREATE INDEX bookings_inventory_dates_idx
  ON bookings(inventory_id, check_in, check_out);

CREATE INDEX bookings_pending_expiry_idx
  ON bookings(expires_at)
  WHERE status = 'PENDING_PAYMENT';

CREATE INDEX booking_items_inventory_idx
  ON booking_items(inventory_id, room_type_id);

CREATE INDEX payments_booking_idx
  ON payments(booking_id, created_at DESC);

CREATE UNIQUE INDEX payments_provider_payment_unique
  ON payments(provider, provider_payment_id)
  WHERE provider_payment_id IS NOT NULL;

COMMIT;
