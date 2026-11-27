CREATE TABLE IF NOT EXISTS telegram_chat_settings (
  chat_id BIGINT PRIMARY KEY,
  language VARCHAR(2) NOT NULL DEFAULT 'am' CHECK (language IN ('am', 'om', 'ti', 'en')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
