export const SQLITE_SCHEMA_VERSION = 1;

export const INIT_SQLITE_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS shop_meta (
  singleton_id INTEGER PRIMARY KEY CHECK (singleton_id = 1),
  device_id TEXT NOT NULL UNIQUE,
  shop_id TEXT NOT NULL UNIQUE,
  shop_name TEXT NOT NULL,
  owner_phone TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'tiny',
  trial_ends_at TEXT NOT NULL,
  last_synced_at TEXT
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT CHECK(role IN ('owner', 'helper')) NOT NULL,
  pin_hash TEXT NOT NULL,
  pin_salt TEXT NOT NULL,
  can_view_profit INTEGER NOT NULL DEFAULT 0,
  can_void_sales INTEGER NOT NULL DEFAULT 0,
  can_edit_prices INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  barcode TEXT,
  name_am TEXT NOT NULL,
  name_en TEXT,
  buying_cost REAL NOT NULL DEFAULT 0,
  selling_price REAL NOT NULL,
  stock_qty INTEGER NOT NULL DEFAULT 0,
  min_stock_alert INTEGER NOT NULL DEFAULT 5,
  expiry_date TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  total_debt REAL NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sales (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  customer_id TEXT,
  total_amount REAL NOT NULL,
  total_profit REAL NOT NULL,
  payment_method TEXT NOT NULL,
  status TEXT CHECK(status IN ('completed', 'voided')) NOT NULL DEFAULT 'completed',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_verifications (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  sale_id TEXT NOT NULL,
  provider TEXT CHECK(provider IN ('telebirr', 'cbe', 'mpesa')) NOT NULL,
  txn_ref TEXT NOT NULL,
  sender_phone TEXT,
  amount REAL NOT NULL,
  verify_mode TEXT CHECK(verify_mode IN ('auto_sms', 'manual_override')) NOT NULL,
  received_at TEXT NOT NULL,
  UNIQUE(shop_id, txn_ref)
);

CREATE TABLE IF NOT EXISTS sync_outbox (
  id TEXT PRIMARY KEY,
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  operation TEXT CHECK(operation IN ('INSERT', 'UPDATE')) NOT NULL,
  payload_json TEXT NOT NULL,
  synced INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);
CREATE INDEX IF NOT EXISTS idx_outbox_unsynced ON sync_outbox(synced, created_at);
`;
