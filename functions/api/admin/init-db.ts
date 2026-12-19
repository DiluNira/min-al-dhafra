import {
  DEFAULT_ADMIN_PASSWORD_HASH,
  getSessionFromRequest,
  timingSafeStringEqual,
} from '../../_lib/auth';
import {
  getAdminWhatsAppNumber,
  getDb,
  jsonResponse,
  methodNotAllowed,
  optionsResponse,
  withRlsSql,
  type PagesContext,
} from '../../_lib/db';

interface TableCounts {
  vendors: number;
  users: number;
  orders: number;
  wallet_passes: number;
  whatsapp_events: number;
}

async function isAuthorized(context: PagesContext): Promise<boolean> {
  // 1. Authenticated Super Admin session cookie (`mad_session` with role === 'admin')
  const session = await getSessionFromRequest(context.request, context.env);
  if (session?.role === 'admin') {
    return true;
  }

  // 2. Valid `X-Setup-Token` header matching `env.ADMIN_SETUP_TOKEN` (fail closed)
  const configuredSetupToken = context.env?.ADMIN_SETUP_TOKEN?.trim() ?? '';
  const providedSetupToken =
    context.request.headers.get('X-Setup-Token')?.trim() ?? '';
  if (
    configuredSetupToken &&
    !configuredSetupToken.startsWith('your_') &&
    providedSetupToken &&
    timingSafeStringEqual(providedSetupToken, configuredSetupToken)
  ) {
    return true;
  }

  return false;
}

export async function onRequestOptions(context?: PagesContext): Promise<Response> {
  return optionsResponse('POST, OPTIONS', context?.request);
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const authorized = await isAuthorized(context);
    if (!authorized) {
      return jsonResponse(
        {
          error:
            'Forbidden. Sign in as Super Admin or supply a valid X-Setup-Token header.',
        },
        403,
        undefined,
        context.request
      );
    }

    const sql = getDb(context.env);
    if (!sql) {
      return jsonResponse(
        {
          ok: true,
          mode: 'demo_fallback',
          message:
            'Add DATABASE_URL in Cloudflare Pages Environment Variables to activate Neon Postgres.',
        },
        200,
        undefined,
        context.request
      );
    }

    // 1. Create / migrate all operational & security tables (idempotent)
    await sql`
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
      )
    `;
    await sql`ALTER TABLE vendors ADD COLUMN IF NOT EXISTS in_stock BOOLEAN NOT NULL DEFAULT TRUE`;
    await sql`ALTER TABLE vendors ADD COLUMN IF NOT EXISTS owner_user_id TEXT`;

    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT UNIQUE,
        email TEXT UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'vendor' CHECK (role IN ('admin', 'vendor', 'buyer', 'runner')),
        vendor_id TEXT REFERENCES vendors(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check`;
    await sql`ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('admin', 'vendor', 'buyer', 'runner'))`;

    await sql`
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
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS wallet_passes (
        id TEXT PRIMARY KEY,
        vendor_id TEXT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
        pass_code TEXT NOT NULL UNIQUE,
        holder_phone TEXT NOT NULL DEFAULT '',
        reorder_count INTEGER NOT NULL DEFAULT 0 CHECK (reorder_count >= 0),
        data_source TEXT NOT NULL DEFAULT 'real' CHECK (data_source IN ('real', 'test', 'simulated')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS whatsapp_events (
        id TEXT PRIMARY KEY,
        vendor_id TEXT REFERENCES vendors(id) ON DELETE SET NULL,
        event_type TEXT NOT NULL,
        from_phone TEXT NOT NULL DEFAULT 'unknown',
        text_body TEXT NOT NULL DEFAULT '',
        payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        data_source TEXT NOT NULL DEFAULT 'real' CHECK (data_source IN ('real', 'test', 'simulated')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS auth_challenge_nonces (
        nonce TEXT PRIMARY KEY,
        expires_at TIMESTAMPTZ NOT NULL
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS auth_rate_limits (
        id BIGSERIAL PRIMARY KEY,
        bucket_key TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    // 2. Create indexes (idempotent)
    await sql`CREATE INDEX IF NOT EXISTS idx_vendors_owner_user_id ON vendors (owner_user_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_orders_vendor_created ON orders (vendor_id, created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_orders_data_source ON orders (data_source)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_wallet_passes_vendor ON wallet_passes (vendor_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_whatsapp_events_created ON whatsapp_events (created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_whatsapp_events_vendor ON whatsapp_events (vendor_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_users_phone ON users (phone)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_users_email ON users (email)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_auth_challenge_nonces_expires ON auth_challenge_nonces (expires_at)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_auth_rate_limits_key_created ON auth_rate_limits (bucket_key, created_at DESC)`;

    // 3. Enable & FORCE Postgres Row-Level Security on all tenant tables + explicit policies
    await sql`ALTER TABLE vendors ENABLE ROW LEVEL SECURITY`;
    await sql`ALTER TABLE vendors FORCE ROW LEVEL SECURITY`;
    await sql`DROP POLICY IF EXISTS vendors_public_select ON vendors`;
    await sql`CREATE POLICY vendors_public_select ON vendors FOR SELECT USING (true)`;
    await sql`DROP POLICY IF EXISTS vendors_admin_all ON vendors`;
    await sql`CREATE POLICY vendors_admin_all ON vendors FOR ALL USING (current_setting('app.user_role', true) = 'admin') WITH CHECK (current_setting('app.user_role', true) = 'admin')`;
    await sql`DROP POLICY IF EXISTS vendors_owner_insert ON vendors`;
    await sql`CREATE POLICY vendors_owner_insert ON vendors FOR INSERT WITH CHECK (owner_user_id = current_setting('app.user_id', true) AND current_setting('app.user_id', true) <> '')`;
    await sql`DROP POLICY IF EXISTS vendors_owner_update ON vendors`;
    await sql`CREATE POLICY vendors_owner_update ON vendors FOR UPDATE USING (owner_user_id = current_setting('app.user_id', true) OR id = current_setting('app.vendor_id', true)) WITH CHECK (owner_user_id = current_setting('app.user_id', true) OR id = current_setting('app.vendor_id', true))`;
    await sql`DROP POLICY IF EXISTS vendors_owner_delete ON vendors`;
    await sql`CREATE POLICY vendors_owner_delete ON vendors FOR DELETE USING (owner_user_id = current_setting('app.user_id', true) OR id = current_setting('app.vendor_id', true))`;

    await sql`ALTER TABLE users ENABLE ROW LEVEL SECURITY`;
    await sql`ALTER TABLE users FORCE ROW LEVEL SECURITY`;
    await sql`DROP POLICY IF EXISTS users_admin_all ON users`;
    await sql`CREATE POLICY users_admin_all ON users FOR ALL USING (current_setting('app.user_role', true) = 'admin') WITH CHECK (current_setting('app.user_role', true) = 'admin')`;
    await sql`DROP POLICY IF EXISTS users_self_select ON users`;
    await sql`CREATE POLICY users_self_select ON users FOR SELECT USING (id = current_setting('app.user_id', true))`;
    await sql`DROP POLICY IF EXISTS users_self_update ON users`;
    await sql`CREATE POLICY users_self_update ON users FOR UPDATE USING (id = current_setting('app.user_id', true)) WITH CHECK (id = current_setting('app.user_id', true))`;
    await sql`DROP POLICY IF EXISTS users_auth_lookup ON users`;
    await sql`CREATE POLICY users_auth_lookup ON users FOR SELECT USING (current_setting('app.auth_lookup', true) = '1')`;
    await sql`DROP POLICY IF EXISTS users_auth_register ON users`;
    await sql`CREATE POLICY users_auth_register ON users FOR INSERT WITH CHECK (current_setting('app.auth_lookup', true) = '1')`;

    await sql`ALTER TABLE orders ENABLE ROW LEVEL SECURITY`;
    await sql`ALTER TABLE orders FORCE ROW LEVEL SECURITY`;
    await sql`DROP POLICY IF EXISTS orders_admin_all ON orders`;
    await sql`CREATE POLICY orders_admin_all ON orders FOR ALL USING (current_setting('app.user_role', true) = 'admin') WITH CHECK (current_setting('app.user_role', true) = 'admin')`;
    await sql`DROP POLICY IF EXISTS orders_public_demo_select ON orders`;
    await sql`CREATE POLICY orders_public_demo_select ON orders FOR SELECT USING (data_source = 'simulated')`;
    await sql`DROP POLICY IF EXISTS orders_tenant_isolation ON orders`;
    await sql`CREATE POLICY orders_tenant_isolation ON orders FOR ALL USING (vendor_id = current_setting('app.vendor_id', true) OR EXISTS (SELECT 1 FROM vendors v WHERE v.id = orders.vendor_id AND v.owner_user_id = current_setting('app.user_id', true))) WITH CHECK (vendor_id = current_setting('app.vendor_id', true) OR EXISTS (SELECT 1 FROM vendors v WHERE v.id = orders.vendor_id AND v.owner_user_id = current_setting('app.user_id', true)))`;

    await sql`ALTER TABLE wallet_passes ENABLE ROW LEVEL SECURITY`;
    await sql`ALTER TABLE wallet_passes FORCE ROW LEVEL SECURITY`;
    await sql`DROP POLICY IF EXISTS wallet_passes_admin_all ON wallet_passes`;
    await sql`CREATE POLICY wallet_passes_admin_all ON wallet_passes FOR ALL USING (current_setting('app.user_role', true) = 'admin') WITH CHECK (current_setting('app.user_role', true) = 'admin')`;
    await sql`DROP POLICY IF EXISTS wallet_passes_public_demo_select ON wallet_passes`;
    await sql`CREATE POLICY wallet_passes_public_demo_select ON wallet_passes FOR SELECT USING (data_source = 'simulated')`;
    await sql`DROP POLICY IF EXISTS wallet_passes_tenant_isolation ON wallet_passes`;
    await sql`CREATE POLICY wallet_passes_tenant_isolation ON wallet_passes FOR ALL USING (vendor_id = current_setting('app.vendor_id', true) OR EXISTS (SELECT 1 FROM vendors v WHERE v.id = wallet_passes.vendor_id AND v.owner_user_id = current_setting('app.user_id', true))) WITH CHECK (vendor_id = current_setting('app.vendor_id', true) OR EXISTS (SELECT 1 FROM vendors v WHERE v.id = wallet_passes.vendor_id AND v.owner_user_id = current_setting('app.user_id', true)))`;

    await sql`ALTER TABLE whatsapp_events ENABLE ROW LEVEL SECURITY`;
    await sql`ALTER TABLE whatsapp_events FORCE ROW LEVEL SECURITY`;
    await sql`DROP POLICY IF EXISTS whatsapp_events_admin_all ON whatsapp_events`;
    await sql`CREATE POLICY whatsapp_events_admin_all ON whatsapp_events FOR ALL USING (current_setting('app.user_role', true) = 'admin') WITH CHECK (current_setting('app.user_role', true) = 'admin')`;
    await sql`DROP POLICY IF EXISTS whatsapp_events_tenant_isolation ON whatsapp_events`;
    await sql`CREATE POLICY whatsapp_events_tenant_isolation ON whatsapp_events FOR ALL USING (vendor_id = current_setting('app.vendor_id', true) OR EXISTS (SELECT 1 FROM vendors v WHERE v.id = whatsapp_events.vendor_id AND v.owner_user_id = current_setting('app.user_id', true))) WITH CHECK (vendor_id = current_setting('app.vendor_id', true) OR EXISTS (SELECT 1 FROM vendors v WHERE v.id = whatsapp_events.vendor_id AND v.owner_user_id = current_setting('app.user_id', true)))`;

    const adminPhone = getAdminWhatsAppNumber(context.env);

    // 4. Idempotent baseline seed inserts & live counts inside admin RLS transaction
    const results = await withRlsSql(
      sql,
      { role: 'admin', userId: 'system-init' },
      (txn) => [
        txn`
          INSERT INTO vendors (id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source)
          VALUES
            ('umm-saeed', 'Umm Saeed''s Liwa Kitchen', 'مطبخ أم سعيد في ليوا', 'Dukhoon & Khalas Dates', 'Mezaira''a', ${adminPhone}, 'LIF-B14-DUK', 'MAD-2026-0142', 'simulated'),
            ('um-rashid', 'Um Rashid''s Sadu Loom', 'نول أم راشد للسدو', 'Al Sadu Crafts', 'Madinat Zayed', ${adminPhone}, 'LIF-C07-SAD', 'MAD-2026-0098', 'simulated'),
            ('abu-hamdan', 'Al Dhafra Desert Apiary', 'منحل صحراء الظفرة', 'Sidr Honey & Ghee', 'Liwa Oasis', ${adminPhone}, 'LIF-A19-HNY', 'MAD-2026-0116', 'simulated')
          ON CONFLICT (id) DO NOTHING
        `,
        txn`
          INSERT INTO users (id, name, phone, email, password_hash, role, vendor_id)
          VALUES (
            'usr-admin-dhafra',
            'Al Dhafra Ops Admin',
            ${adminPhone},
            'admin@minaldhafra.ae',
            ${DEFAULT_ADMIN_PASSWORD_HASH},
            'admin',
            'umm-saeed'
          )
          ON CONFLICT (id) DO NOTHING
        `,
        txn`
          INSERT INTO orders (
            id, vendor_id, customer_name, customer_phone, customer_city, item_name,
            total_aed, family_share_aed, runner_share_aed, platform_share_aed,
            status, runner_name, data_source
          )
          VALUES
            ('ORD-8844', 'umm-saeed', 'Sharjah Tourist', '+971509981122', 'Sharjah', 'Royal Liwa Dukhoon Refill (250g)', 200, 160, 20, 20, 'new', 'Hamdan Al Dhaheri', 'simulated'),
            ('ORD-8843', 'umm-saeed', 'Al Ain Guest', '+971509981123', 'Al Ain', 'Liwa Bezzer Spice & Ghee Duo', 150, 120, 15, 15, 'preparing', 'Khaled Al Mazrouei', 'simulated'),
            ('ORD-8842', 'umm-saeed', 'Jumeirah Family', '+971509981124', 'Dubai (Jumeirah)', '3kg Khalas Dates Gift Box', 180, 144, 18, 18, 'runner_assigned', 'Rashid Al Mansoori', 'simulated'),
            ('ORD-8841', 'umm-saeed', 'Saadiyat Collector', '+971509981125', 'Abu Dhabi (Saadiyat)', 'Royal Liwa Dukhoon + Sidr Honey', 250, 200, 25, 25, 'delivered', 'Khaled Al Mazrouei', 'simulated'),
            ('ORD-8839', 'umm-saeed', 'Marina Visitor', '+971509981128', 'Dubai (Marina)', '2kg Khalas Dates + Emirati Ghee', 220, 176, 22, 22, 'delivered', 'Khaled Al Mazrouei', 'simulated'),
            ('ORD-8836', 'um-rashid', 'Abu Dhabi Patron', '+971509981126', 'Abu Dhabi', 'Handwoven Al Sadu Table Runner (120cm)', 240, 192, 24, 24, 'runner_assigned', 'Rashid Al Mansoori', 'simulated'),
            ('ORD-8833', 'um-rashid', 'Dubai Collector', '+971509981129', 'Dubai', 'Al Sadu Camel Wool Cushion Pair', 180, 144, 18, 18, 'preparing', 'Saif Al Qubaisi', 'simulated'),
            ('ORD-8829', 'um-rashid', 'Downtown Patron', '+971509981130', 'Dubai (Downtown)', 'Al Sadu Heritage Wall Hanging + Tote', 400, 320, 40, 40, 'delivered', 'Rashid Al Mansoori', 'simulated'),
            ('ORD-8835', 'abu-hamdan', 'Dubai Visitor', '+971509981127', 'Dubai', 'Liwa Samr & Sidr Raw Honey Duo (500g)', 220, 176, 22, 22, 'preparing', 'Khaled Al Mazrouei', 'simulated'),
            ('ORD-8831', 'abu-hamdan', 'Abu Dhabi Guest', '+971509981131', 'Abu Dhabi', 'Artisan Mountain Ghee & Honey Jar', 160, 128, 16, 16, 'new', 'Hamdan Al Dhaheri', 'simulated'),
            ('ORD-8827', 'abu-hamdan', 'Al Ain Collector', '+971509981132', 'Al Ain', 'Liwa Sidr Reserve Gift Box (750g)', 300, 240, 30, 30, 'delivered', 'Khaled Al Mazrouei', 'simulated')
          ON CONFLICT (id) DO NOTHING
        `,
        txn`
          INSERT INTO wallet_passes (id, vendor_id, pass_code, holder_phone, reorder_count, data_source)
          VALUES
            ('PASS-0142', 'umm-saeed', 'MAD-2026-0142', '+971509981122', 3, 'simulated'),
            ('PASS-0098', 'um-rashid', 'MAD-2026-0098', '+971509981126', 2, 'simulated'),
            ('PASS-0116', 'abu-hamdan', 'MAD-2026-0116', '+971509981127', 1, 'simulated')
          ON CONFLICT (id) DO NOTHING
        `,
        txn`
          SELECT
            (SELECT COUNT(*)::int FROM vendors) AS vendors,
            (SELECT COUNT(*)::int FROM users) AS users,
            (SELECT COUNT(*)::int FROM orders) AS orders,
            (SELECT COUNT(*)::int FROM wallet_passes) AS wallet_passes,
            (SELECT COUNT(*)::int FROM whatsapp_events) AS whatsapp_events
        `,
      ]
    );

    const countRows = results[4] as Array<Record<string, unknown>>;
    const row = countRows[0] ?? {};
    const counts: TableCounts = {
      vendors: Number(row.vendors ?? 0),
      users: Number(row.users ?? 0),
      orders: Number(row.orders ?? 0),
      wallet_passes: Number(row.wallet_passes ?? 0),
      whatsapp_events: Number(row.whatsapp_events ?? 0),
    };

    return jsonResponse(
      {
        ok: true,
        mode: 'neon_live',
        rlsEnabled: true,
        counts,
      },
      200,
      undefined,
      context.request
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to initialize Neon database';
    return jsonResponse({ error: message }, 500, undefined, context.request);
  }
}

export async function onRequest(context?: PagesContext): Promise<Response> {
  return methodNotAllowed('POST, OPTIONS', context?.request);
}
