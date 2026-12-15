import {
  DEFAULT_ADMIN_PASSWORD_HASH,
  getSessionFromRequest,
  verifyPassword,
} from '../../_lib/auth';
import {
  getDb,
  jsonResponse,
  methodNotAllowed,
  optionsResponse,
  parseJsonBody,
  type PagesContext,
} from '../../_lib/db';

interface InitDbPayload {
  pin?: string;
  secret?: string;
}

interface TableCounts {
  vendors: number;
  users: number;
  orders: number;
  wallet_passes: number;
  whatsapp_events: number;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

async function isAuthorized(context: PagesContext): Promise<boolean> {
  // 1. Valid Admin session cookie (`mad_session`)
  const session = await getSessionFromRequest(context.request, context.env);
  if (session && session.role === 'admin') {
    return true;
  }

  // 2. JSON body with `{ pin: "4040" }` or `{ secret: env.AUTH_SECRET }`
  const raw = await context.request.text();
  if (!raw.trim()) {
    return false;
  }

  const parsed = parseJsonBody<InitDbPayload>(raw);
  if (!parsed.ok) {
    return false;
  }

  const pin = typeof parsed.data.pin === 'string' ? parsed.data.pin.trim() : '';
  if (pin && (await verifyPassword(pin, DEFAULT_ADMIN_PASSWORD_HASH))) {
    return true;
  }

  const secret =
    typeof parsed.data.secret === 'string' ? parsed.data.secret.trim() : '';
  const configuredSecret = context.env?.AUTH_SECRET?.trim() ?? '';
  if (
    secret &&
    configuredSecret &&
    timingSafeStringEqual(secret, configuredSecret)
  ) {
    return true;
  }

  return false;
}

export async function onRequestOptions(): Promise<Response> {
  return optionsResponse('POST, OPTIONS');
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const authorized = await isAuthorized(context);
    if (!authorized) {
      return jsonResponse(
        { error: 'Unauthorized. Provide an Admin session, PIN, or secret.' },
        401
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
        200
      );
    }

    // 1. Create all 5 operational tables (idempotent)
    await sql`
      CREATE TABLE IF NOT EXISTS vendors (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        arabic_name TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT 'Heritage Goods',
        location TEXT NOT NULL DEFAULT 'Al Dhafra',
        whatsapp_number TEXT NOT NULL DEFAULT '+971569366806',
        jar_sku TEXT NOT NULL DEFAULT '',
        pass_prefix TEXT NOT NULL DEFAULT '',
        data_source TEXT NOT NULL DEFAULT 'real' CHECK (data_source IN ('real', 'test', 'simulated')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT UNIQUE,
        email TEXT UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'vendor' CHECK (role IN ('admin', 'vendor', 'runner')),
        vendor_id TEXT REFERENCES vendors(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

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

    // 2. Create indexes (idempotent)
    await sql`CREATE INDEX IF NOT EXISTS idx_orders_vendor_created ON orders (vendor_id, created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_orders_data_source ON orders (data_source)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_wallet_passes_vendor ON wallet_passes (vendor_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_whatsapp_events_created ON whatsapp_events (created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_whatsapp_events_vendor ON whatsapp_events (vendor_id)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_users_phone ON users (phone)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_users_email ON users (email)`;

    // 3. Idempotent baseline seed inserts (ON CONFLICT DO NOTHING)
    await sql`
      INSERT INTO vendors (id, name, arabic_name, category, location, whatsapp_number, jar_sku, pass_prefix, data_source)
      VALUES
        ('umm-saeed', 'Umm Saeed''s Liwa Kitchen', 'مطبخ أم سعيد في ليوا', 'Dukhoon & Khalas Dates', 'Mezaira''a', '+971569366806', 'LIF-B14-DUK', 'MAD-2026-0142', 'simulated'),
        ('um-rashid', 'Um Rashid''s Sadu Loom', 'نول أم راشد للسدو', 'Al Sadu Crafts', 'Madinat Zayed', '+971569366806', 'LIF-C07-SAD', 'MAD-2026-0098', 'simulated'),
        ('abu-hamdan', 'Al Dhafra Desert Apiary', 'منحل صحراء الظفرة', 'Sidr Honey & Ghee', 'Liwa Oasis', '+971569366806', 'LIF-A19-HNY', 'MAD-2026-0116', 'simulated')
      ON CONFLICT (id) DO NOTHING
    `;

    await sql`
      INSERT INTO users (id, name, phone, email, password_hash, role, vendor_id)
      VALUES (
        'usr-admin-dhafra',
        'Al Dhafra Ops Admin',
        '+971569366806',
        'admin@minaldhafra.ae',
        ${DEFAULT_ADMIN_PASSWORD_HASH},
        'admin',
        'umm-saeed'
      )
      ON CONFLICT (id) DO NOTHING
    `;

    await sql`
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
    `;

    await sql`
      INSERT INTO wallet_passes (id, vendor_id, pass_code, holder_phone, reorder_count, data_source)
      VALUES
        ('PASS-0142', 'umm-saeed', 'MAD-2026-0142', '+971509981122', 3, 'simulated'),
        ('PASS-0098', 'um-rashid', 'MAD-2026-0098', '+971509981126', 2, 'simulated'),
        ('PASS-0116', 'abu-hamdan', 'MAD-2026-0116', '+971509981127', 1, 'simulated')
      ON CONFLICT (id) DO NOTHING
    `;

    // 4. Query live row counts across all 5 tables
    const countRows = (await sql`
      SELECT
        (SELECT COUNT(*)::int FROM vendors) AS vendors,
        (SELECT COUNT(*)::int FROM users) AS users,
        (SELECT COUNT(*)::int FROM orders) AS orders,
        (SELECT COUNT(*)::int FROM wallet_passes) AS wallet_passes,
        (SELECT COUNT(*)::int FROM whatsapp_events) AS whatsapp_events
    `) as Array<Record<string, unknown>>;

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
        counts,
      },
      200
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to initialize Neon database';
    return jsonResponse({ error: message }, 500);
  }
}

export async function onRequest(): Promise<Response> {
  return methodNotAllowed('POST, OPTIONS');
}
