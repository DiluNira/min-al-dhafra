-- Min Al Dhafra — Neon Postgres Schema (with Real Row-Level Security)
-- Team 404: Footprint Not Found · Tatweer Hackathon Edition 2

CREATE TABLE IF NOT EXISTS vendors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  arabic_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Heritage Goods',
  location TEXT NOT NULL DEFAULT 'Al Dhafra',
  whatsapp_number TEXT NOT NULL DEFAULT '+971500000000',
  jar_sku TEXT NOT NULL DEFAULT '',
  pass_prefix TEXT NOT NULL DEFAULT '',
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  owner_user_id TEXT,
  data_source TEXT NOT NULL DEFAULT 'real' CHECK (data_source IN ('real', 'test', 'simulated')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE,
  email TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'vendor' CHECK (role IN ('admin', 'vendor', 'buyer', 'runner')),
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

-- Single-use anti-bot challenge nonces (replay protection)
CREATE TABLE IF NOT EXISTS auth_challenge_nonces (
  nonce TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL
);

-- DB-backed sliding-window rate limits for login & registration
CREATE TABLE IF NOT EXISTS auth_rate_limits (
  id BIGSERIAL PRIMARY KEY,
  bucket_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vendors_owner_user_id ON vendors (owner_user_id);
CREATE INDEX IF NOT EXISTS idx_orders_vendor_created ON orders (vendor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_data_source ON orders (data_source);
CREATE INDEX IF NOT EXISTS idx_wallet_passes_vendor ON wallet_passes (vendor_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_events_created ON whatsapp_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_whatsapp_events_vendor ON whatsapp_events (vendor_id);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users (phone);
CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_auth_challenge_nonces_expires ON auth_challenge_nonces (expires_at);
CREATE INDEX IF NOT EXISTS idx_auth_rate_limits_key_created ON auth_rate_limits (bucket_key, created_at DESC);

-- ============================================================================
-- REAL POSTGRES ROW-LEVEL SECURITY (RLS) — ENABLED AND FORCED ON ALL TENANT TABLES
-- Session variables set transaction-locally via set_config(..., true):
--   app.user_id, app.user_role, app.vendor_id, app.auth_lookup
-- ============================================================================

ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS vendors_public_select ON vendors;
CREATE POLICY vendors_public_select ON vendors
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS vendors_admin_all ON vendors;
CREATE POLICY vendors_admin_all ON vendors
  FOR ALL
  USING (current_setting('app.user_role', true) = 'admin')
  WITH CHECK (current_setting('app.user_role', true) = 'admin');

DROP POLICY IF EXISTS vendors_owner_insert ON vendors;
CREATE POLICY vendors_owner_insert ON vendors
  FOR INSERT
  WITH CHECK (
    owner_user_id = current_setting('app.user_id', true)
    AND current_setting('app.user_id', true) <> ''
  );

DROP POLICY IF EXISTS vendors_owner_update ON vendors;
CREATE POLICY vendors_owner_update ON vendors
  FOR UPDATE
  USING (
    owner_user_id = current_setting('app.user_id', true)
    OR id = current_setting('app.vendor_id', true)
  )
  WITH CHECK (
    owner_user_id = current_setting('app.user_id', true)
    OR id = current_setting('app.vendor_id', true)
  );

DROP POLICY IF EXISTS vendors_owner_delete ON vendors;
CREATE POLICY vendors_owner_delete ON vendors
  FOR DELETE
  USING (
    owner_user_id = current_setting('app.user_id', true)
    OR id = current_setting('app.vendor_id', true)
  );

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE users FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS users_admin_all ON users;
CREATE POLICY users_admin_all ON users
  FOR ALL
  USING (current_setting('app.user_role', true) = 'admin')
  WITH CHECK (current_setting('app.user_role', true) = 'admin');

DROP POLICY IF EXISTS users_self_select ON users;
CREATE POLICY users_self_select ON users
  FOR SELECT
  USING (id = current_setting('app.user_id', true));

DROP POLICY IF EXISTS users_self_update ON users;
CREATE POLICY users_self_update ON users
  FOR UPDATE
  USING (id = current_setting('app.user_id', true))
  WITH CHECK (id = current_setting('app.user_id', true));

DROP POLICY IF EXISTS users_auth_lookup ON users;
CREATE POLICY users_auth_lookup ON users
  FOR SELECT
  USING (current_setting('app.auth_lookup', true) = '1');

DROP POLICY IF EXISTS users_auth_register ON users;
CREATE POLICY users_auth_register ON users
  FOR INSERT
  WITH CHECK (current_setting('app.auth_lookup', true) = '1');

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS orders_admin_all ON orders;
CREATE POLICY orders_admin_all ON orders
  FOR ALL
  USING (current_setting('app.user_role', true) = 'admin')
  WITH CHECK (current_setting('app.user_role', true) = 'admin');

DROP POLICY IF EXISTS orders_public_demo_select ON orders;
CREATE POLICY orders_public_demo_select ON orders
  FOR SELECT
  USING (data_source = 'simulated');

DROP POLICY IF EXISTS orders_tenant_isolation ON orders;
CREATE POLICY orders_tenant_isolation ON orders
  FOR ALL
  USING (
    vendor_id = current_setting('app.vendor_id', true)
    OR EXISTS (
      SELECT 1 FROM vendors v
      WHERE v.id = orders.vendor_id
        AND v.owner_user_id = current_setting('app.user_id', true)
    )
  )
  WITH CHECK (
    vendor_id = current_setting('app.vendor_id', true)
    OR EXISTS (
      SELECT 1 FROM vendors v
      WHERE v.id = orders.vendor_id
        AND v.owner_user_id = current_setting('app.user_id', true)
    )
  );

ALTER TABLE wallet_passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_passes FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS wallet_passes_admin_all ON wallet_passes;
CREATE POLICY wallet_passes_admin_all ON wallet_passes
  FOR ALL
  USING (current_setting('app.user_role', true) = 'admin')
  WITH CHECK (current_setting('app.user_role', true) = 'admin');

DROP POLICY IF EXISTS wallet_passes_public_demo_select ON wallet_passes;
CREATE POLICY wallet_passes_public_demo_select ON wallet_passes
  FOR SELECT
  USING (data_source = 'simulated');

DROP POLICY IF EXISTS wallet_passes_tenant_isolation ON wallet_passes;
CREATE POLICY wallet_passes_tenant_isolation ON wallet_passes
  FOR ALL
  USING (
    vendor_id = current_setting('app.vendor_id', true)
    OR EXISTS (
      SELECT 1 FROM vendors v
      WHERE v.id = wallet_passes.vendor_id
        AND v.owner_user_id = current_setting('app.user_id', true)
    )
  )
  WITH CHECK (
    vendor_id = current_setting('app.vendor_id', true)
    OR EXISTS (
      SELECT 1 FROM vendors v
      WHERE v.id = wallet_passes.vendor_id
        AND v.owner_user_id = current_setting('app.user_id', true)
    )
  );

ALTER TABLE whatsapp_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE whatsapp_events FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS whatsapp_events_admin_all ON whatsapp_events;
CREATE POLICY whatsapp_events_admin_all ON whatsapp_events
  FOR ALL
  USING (current_setting('app.user_role', true) = 'admin')
  WITH CHECK (current_setting('app.user_role', true) = 'admin');

DROP POLICY IF EXISTS whatsapp_events_tenant_isolation ON whatsapp_events;
CREATE POLICY whatsapp_events_tenant_isolation ON whatsapp_events
  FOR ALL
  USING (
    vendor_id = current_setting('app.vendor_id', true)
    OR EXISTS (
      SELECT 1 FROM vendors v
      WHERE v.id = whatsapp_events.vendor_id
        AND v.owner_user_id = current_setting('app.user_id', true)
    )
  )
  WITH CHECK (
    vendor_id = current_setting('app.vendor_id', true)
    OR EXISTS (
      SELECT 1 FROM vendors v
      WHERE v.id = whatsapp_events.vendor_id
        AND v.owner_user_id = current_setting('app.user_id', true)
    )
  );
