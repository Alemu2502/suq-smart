ALTER TABLE shops
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS trusted_device_ids JSONB NOT NULL DEFAULT '[]'::jsonb;

UPDATE shops
SET is_verified = TRUE,
    trusted_device_ids = CASE
      WHEN device_id IS NOT NULL AND device_id <> '' THEN jsonb_build_array(device_id)
      ELSE '[]'::jsonb
    END
WHERE password_hash IS NOT NULL AND is_verified = FALSE;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS password_hash TEXT,
  ADD COLUMN IF NOT EXISTS password_salt TEXT;

ALTER TABLE auth_sessions
  ADD COLUMN IF NOT EXISTS device_id TEXT,
  ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'owner';

CREATE TABLE IF NOT EXISTS auth_otp_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  purpose VARCHAR(24) NOT NULL CHECK (purpose IN ('register', 'device_verify', 'pin_reset', 'telegram_link')),
  code_hash CHAR(64) NOT NULL,
  device_id TEXT,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS auth_otp_codes_shop_purpose_idx
  ON auth_otp_codes (shop_id, purpose, created_at DESC);

CREATE INDEX IF NOT EXISTS auth_otp_codes_code_hash_idx
  ON auth_otp_codes (code_hash)
  WHERE consumed_at IS NULL;
