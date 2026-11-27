CREATE TABLE IF NOT EXISTS telegram_pending_links (
  referral_code VARCHAR(20) PRIMARY KEY,
  chat_id BIGINT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
