ALTER TABLE shops
  ALTER COLUMN owner_phone DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS owner_name VARCHAR(100) NOT NULL DEFAULT 'Owner',
  ADD COLUMN IF NOT EXISTS owner_email VARCHAR(254),
  ADD COLUMN IF NOT EXISTS password_hash TEXT,
  ADD COLUMN IF NOT EXISTS password_salt TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS shops_owner_email_lower_uq
  ON shops (LOWER(owner_email))
  WHERE owner_email IS NOT NULL;

CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash CHAR(64) PRIMARY KEY,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS auth_sessions_shop_id_idx ON auth_sessions (shop_id);

CREATE TABLE IF NOT EXISTS auth_login_attempts (
  identifier_hash CHAR(64) PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_until TIMESTAMPTZ
);
