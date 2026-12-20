ALTER TABLE bookings ADD COLUMN confirmation_pending_at timestamptz;
CREATE INDEX bookings_pending_confirmation ON bookings (confirmation_pending_at)
  WHERE confirmation_pending_at IS NOT NULL;
