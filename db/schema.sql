-- Min Al Dhafra — Neon Serverless Postgres Schema
-- Every operational table includes `data_source` ('real' | 'test' | 'simulated')
-- so real field tests, QA test fixtures, and demo simulations remain cleanly separated.

CREATE TABLE IF NOT EXISTS vendors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  arabic_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Heritage Goods',
  location TEXT NOT NULL DEFAULT 'Al Dhafra',
  whatsapp_number TEXT NOT NULL DEFAULT '+971500000000',
  jar_sku TEXT NOT NULL DEFAULT '',
  pass_prefix TEXT NOT NULL DEFAULT '',
  data_source TEXT NOT NULL DEFAULT 'real' CHECK (data_source IN ('real', 'test', 'simulated')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE,
  email TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'vendor' CHECK (role IN ('admin', 'vendor', 'runner')),
  vendor_id TEXT REFERENCES vendors(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL DEFAULT 'Festival Guest',
  customer_phone TEXT NOT NULL DEFAULT '',
  customer_city TEXT NOT NULL DEFAULT 'Abu Dhabi',
  item_name TEXT NOT NULL,
  total_aed INTEGER NOT NULL CHECK (total_aed > 0),
  family_share_aed INTEGER NOT NULL CHECK (family_share_aed >= 0),
  runner_share_aed INTEGER NOT NULL CHECK (runner_share_aed >= 0),
  platform_share_aed INTEGER NOT NULL CHECK (platform_share_aed >= 0),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'preparing', 'runner_assigned', 'delivered')),
  runner_name TEXT NOT NULL DEFAULT 'Khaled Al Mazrouei',
  data_source TEXT NOT NULL DEFAULT 'real' CHECK (data_source IN ('real', 'test', 'simulated')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wallet_passes (
  id TEXT PRIMARY KEY,
  vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  pass_code TEXT NOT NULL UNIQUE,
  holder_phone TEXT NOT NULL DEFAULT '',
  reorder_count INTEGER NOT NULL DEFAULT 0 CHECK (reorder_count >= 0),
  data_source TEXT NOT NULL DEFAULT 'real' CHECK (data_source IN ('real', 'test', 'simulated')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS whatsapp_events (
  id TEXT PRIMARY KEY,
  vendor_id TEXT REFERENCES vendors(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  from_phone TEXT NOT NULL DEFAULT 'unknown',
  text_body TEXT NOT NULL DEFAULT '',
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  data_source TEXT NOT NULL DEFAULT 'real' CHECK (data_source IN ('real', 'test', 'simulated')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_vendor_created ON orders (vendor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_data_source ON orders (data_source);
CREATE INDEX IF NOT EXISTS idx_wallet_passes_vendor ON wallet_passes (vendor_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_events_created ON whatsapp_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_whatsapp_events_vendor ON whatsapp_events (vendor_id);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users (phone);
CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
