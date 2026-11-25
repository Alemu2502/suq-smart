CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Shops (One Account Per Device Enforced via device_id UNIQUE)
CREATE TABLE IF NOT EXISTS shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id VARCHAR(128) NOT NULL UNIQUE,
  shop_name VARCHAR(150) NOT NULL,
  sub_city VARCHAR(80) NOT NULL,
  owner_phone VARCHAR(20) NOT NULL UNIQUE,
  telegram_chat_id BIGINT UNIQUE,
  referral_code VARCHAR(20) NOT NULL UNIQUE,
  referred_by_shop_id UUID REFERENCES shops(id) ON DELETE SET NULL,
  referral_reward_claimed BOOLEAN NOT NULL DEFAULT FALSE,
  tier VARCHAR(20) NOT NULL DEFAULT 'tiny' CHECK (tier IN ('tiny', 'growing', 'large')),
  subscription_expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Shop Users (Owner & Restricted Helpers)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'helper')),
  pin_hash TEXT NOT NULL,
  pin_salt TEXT NOT NULL,
  can_view_profit BOOLEAN NOT NULL DEFAULT FALSE,
  can_void_sales BOOLEAN NOT NULL DEFAULT FALSE,
  can_edit_prices BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Inventory Products
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  barcode VARCHAR(64),
  name_am VARCHAR(150) NOT NULL,
  name_en VARCHAR(150),
  buying_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  selling_price NUMERIC(12, 2) NOT NULL,
  stock_qty INTEGER NOT NULL DEFAULT 0,
  min_stock_alert INTEGER NOT NULL DEFAULT 5,
  expiry_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Customer Credit (Eda / Duqet)
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20),
  total_debt NUMERIC(12, 2) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Sales Ledger (Immutable Audit Trail: voided rows are kept, never hard-deleted)
CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  total_amount NUMERIC(12, 2) NOT NULL,
  total_profit NUMERIC(12, 2) NOT NULL,
  payment_method VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'voided')),
  created_at TIMESTAMPTZ NOT NULL
);

-- 6. Anti-Fake Payment Verifications (Telebirr / CBE / M-Pesa)
CREATE TABLE IF NOT EXISTS payment_verifications (
  id UUID PRIMARY KEY,
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  provider VARCHAR(20) NOT NULL CHECK (provider IN ('telebirr', 'cbe', 'mpesa')),
  txn_ref VARCHAR(64) NOT NULL,
  sender_phone VARCHAR(20),
  amount NUMERIC(12, 2) NOT NULL,
  verify_mode VARCHAR(25) NOT NULL CHECK (verify_mode IN ('auto_sms', 'manual_override')),
  received_at TIMESTAMPTZ NOT NULL,
  UNIQUE (shop_id, txn_ref)
);

-- 7. Subscription Payments (Triggers Paid-Only Referral Reward Unlock)
CREATE TABLE IF NOT EXISTS subscription_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  tier VARCHAR(20) NOT NULL CHECK (tier IN ('tiny', 'growing', 'large')),
  months_paid INTEGER NOT NULL CHECK (months_paid IN (1, 8, 12)),
  amount_etb NUMERIC(10, 2) NOT NULL,
  provider VARCHAR(20) NOT NULL,
  txn_ref VARCHAR(64) NOT NULL UNIQUE,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Daily Rollup Summaries (Keeps DB Tiny After 90-Day Raw Archival)
CREATE TABLE IF NOT EXISTS daily_summaries (
  shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  summary_date DATE NOT NULL,
  total_sales NUMERIC(14, 2) NOT NULL DEFAULT 0,
  total_profit NUMERIC(14, 2) NOT NULL DEFAULT 0,
  cash_total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  digital_total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  credit_total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  expense_total NUMERIC(14, 2) NOT NULL DEFAULT 0,
  PRIMARY KEY (shop_id, summary_date)
);

CREATE INDEX IF NOT EXISTS idx_sales_shop_date ON sales(shop_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_shop_barcode ON products(shop_id, barcode);
CREATE INDEX IF NOT EXISTS idx_customers_shop ON customers(shop_id);
