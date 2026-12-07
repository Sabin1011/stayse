
BEGIN;

-- Make Razorpay the default provider for new payment records.
ALTER TABLE payments
  ALTER COLUMN provider SET DEFAULT 'RAZORPAY';

-- Store Razorpay Order ID separately from Payment ID.
ALTER TABLE payments
  ADD COLUMN provider_order_id VARCHAR(255);

-- A Razorpay order must not be associated with multiple
-- payment records within the same provider.
CREATE UNIQUE INDEX payments_provider_order_unique
  ON payments(provider, provider_order_id)
  WHERE provider_order_id IS NOT NULL;

COMMIT;
