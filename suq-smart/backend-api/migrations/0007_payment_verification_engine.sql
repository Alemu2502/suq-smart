-- 0007_payment_verification_engine.sql
-- Adds shop receiver account fields + pre-checkout Auto-SMS buffering cleanly.

ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS cbe_account VARCHAR(32),
  ADD COLUMN IF NOT EXISTS cbe_account_name VARCHAR(150),
  ADD COLUMN IF NOT EXISTS webhook_secret TEXT;

ALTER TABLE payment_verifications
  ALTER COLUMN sale_id DROP NOT NULL,
  DROP CONSTRAINT IF EXISTS payment_verifications_provider_check,
  DROP CONSTRAINT IF EXISTS payment_verifications_verify_mode_check;

ALTER TABLE payment_verifications
  ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'verified'
    CHECK (status IN ('verified', 'unmatched', 'partial')),
  ADD COLUMN IF NOT EXISTS receiver_matched BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS raw_receipt_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD CONSTRAINT payment_verifications_provider_check
    CHECK (provider ~ '^[a-z0-9_-]{2,40}$'),
  ADD CONSTRAINT payment_verifications_verify_mode_check
    CHECK (verify_mode IN ('auto_sms', 'receipt_lookup', 'manual_override'));

CREATE INDEX IF NOT EXISTS idx_payment_verifications_unmatched
  ON payment_verifications(shop_id, status, received_at DESC)
  WHERE status = 'unmatched';
