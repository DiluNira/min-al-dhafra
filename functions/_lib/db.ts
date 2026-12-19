import { neon, type NeonQueryFunction, type NeonQueryFunctionInTransaction, type NeonQueryInTransaction } from '@neondatabase/serverless';

export interface PagesEnv {
  DATABASE_URL?: string;
  AUTH_SECRET?: string;
  INVITE_CODE?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  WHATSAPP_TOKEN?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_VERIFY_TOKEN?: string;
  WHATSAPP_APP_SECRET?: string;
  ADMIN_WHATSAPP_NUMBER?: string;
  APPLE_PASS_CERT_PEM?: string;
  APPLE_PASS_KEY_PEM?: string;
  APPLE_WWDR_CERT_PEM?: string;
  APPLE_PASS_TYPE_ID?: string;
  APPLE_TEAM_ID?: string;
  TURNSTILE_SECRET_KEY?: string;
  ADMIN_SETUP_TOKEN?: string;
}

export interface PagesContext {
  request: Request;
  env: PagesEnv;
  next?: () => Promise<Response>;
}

export type NeonClient = NeonQueryFunction<false, false>;
export type DatabaseMode = 'neon_live' | 'demo_fallback';
export type DataSourceTag = 'real' | 'test' | 'simulated';
export type DbOrderStatus = 'new' | 'preparing' | 'runner_assigned' | 'delivered';
export type UiOrderStage = 'PAID' | 'WHATSAPP_SENT' | 'VENDOR_READY' | 'DISPATCHED';

export const DEFAULT_ADMIN_WHATSAPP_FALLBACK = '+971500000000';
export const DEFAULT_ADMIN_WHATSAPP_DIGITS_FALLBACK = '971500000000';

export const PRODUCTION_ORIGIN = 'https://min-al-dhafra.pages.dev';

const ALLOWED_CORS_ORIGINS = new Set<string>([
  PRODUCTION_ORIGIN,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

/**
 * Strict CORS allowlist helper matching the request Origin against the exact
 * production origin plus local dev origins, always emitting `Vary: Origin`.
 */
export function getCorsHeaders(
  request?: Request | null,
  methods = 'GET, POST, PATCH, DELETE, OPTIONS'
): Record<string, string> {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': methods,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Setup-Token',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };

  const origin = request?.headers.get('origin')?.trim();
  if (origin) {
    if (ALLOWED_CORS_ORIGINS.has(origin)) {
      headers['Access-Control-Allow-Origin'] = origin;
      headers['Access-Control-Allow-Credentials'] = 'true';
    }
  } else {
    headers['Access-Control-Allow-Origin'] = PRODUCTION_ORIGIN;
  }

  return headers;
}

export function getAdminWhatsAppNumber(env?: PagesEnv | null): string {
  return (
    normalizePhone(env?.ADMIN_WHATSAPP_NUMBER) || DEFAULT_ADMIN_WHATSAPP_FALLBACK
  );
}

export function getAdminWhatsAppDigits(env?: PagesEnv | null): string {
  const normalized = getAdminWhatsAppNumber(env);
  const digits = normalized.replace(/[^0-9]/g, '').slice(0, 15);
  return digits.length >= 7 ? digits : DEFAULT_ADMIN_WHATSAPP_DIGITS_FALLBACK;
}

/**
 * Masks phone numbers on unauthenticated public GET responses.
 * Example: "+971509981122" -> "+971••••••22"
 */
export function maskPhone(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed) return '';
  const digits = trimmed.replace(/[^0-9]/g, '');
  if (digits.length < 4) return '••••';
  const prefix = digits.startsWith('971') ? '+971' : `+${digits.slice(0, 2)}`;
  const last2 = digits.slice(-2);
  return `${prefix}••••••${last2}`;
}

/**
 * Masks customer names on unauthenticated public GET responses.
 * Example: "Fatima Al Mazrouei" -> "Fatima M." | "Sharjah Tourist" -> "Sharjah T."
 */
export function maskCustomerName(input: unknown): string {
  if (typeof input !== 'string') return 'Verified Buyer';
  const clean = input.trim();
  if (!clean) return 'Verified Buyer';
  const parts = clean
    .split(/\s+/)
    .map((p) => p.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter(Boolean);
  if (parts.length === 0) return 'Verified Buyer';
  if (parts.length === 1) {
    return parts[0];
  }
  const first = parts[0];
  const last = parts[parts.length - 1];
  const lastInitial = last[0]?.toUpperCase() || '';
  return lastInitial ? `${first} ${lastInitial}.` : first;
}

/**
 * Edge-safe Neon serverless SQL client factory.
 * Returns `null` cleanly when DATABASE_URL is unset so every endpoint
 * degrades gracefully to `demo_fallback` mode until configured in Cloudflare Pages.
 */
export function getDb(env?: PagesEnv | null): NeonClient | null {
  const url = env?.DATABASE_URL?.trim();
  if (!url) {
    return null;
  }
  try {
    return neon(url);
  } catch {
    return null;
  }
}

export function getDatabaseMode(env?: PagesEnv | null): DatabaseMode {
  return env?.DATABASE_URL?.trim() ? 'neon_live' : 'demo_fallback';
}

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
  request?: Request | null
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...getCorsHeaders(request),
      ...extraHeaders,
    },
  });
}

export function optionsResponse(
  methods = 'GET, POST, PATCH, DELETE, OPTIONS',
  request?: Request | null
): Response {
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(request, methods),
  });
}

export function methodNotAllowed(
  allow = 'GET, POST, OPTIONS',
  request?: Request | null
): Response {
  return jsonResponse(
    { error: 'Method not allowed' },
    405,
    { Allow: allow, 'Access-Control-Allow-Methods': allow },
    request
  );
}

export function sanitizeText(input: unknown, maxLen = 500): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeIdentifier(
  input: unknown,
  fallback: string,
  maxLen = 64
): string {
  const clean = sanitizeText(input, maxLen).replace(/[^A-Za-z0-9_.-]/g, '');
  return clean.length > 0 ? clean : fallback;
}

export function normalizePhone(input: unknown): string {
  if (typeof input !== 'string') return '';
  const digits = input.replace(/[^0-9]/g, '').slice(0, 15);
  if (digits.length < 7) return '';
  return `+${digits}`;
}

export function sanitizeDataSource(
  input: unknown,
  fallback: DataSourceTag = 'real'
): DataSourceTag {
  if (input === 'real' || input === 'test' || input === 'simulated') {
    return input;
  }
  return fallback;
}

/**
 * Exact 80/10/10 product subtotal split calculation:
 * 80% Family Artisan, 10% Local Youth Runner, 10% Platform Operations.
 * (Inter-emirate courier delivery AED 25-30 is buyer-paid separately.)
 */
export function calculateSplit(totalAed: number): {
  familyShareAed: number;
  runnerShareAed: number;
  platformShareAed: number;
} {
  const roundedTotal = Math.round(totalAed);
  const familyShareAed = Math.round(roundedTotal * 0.8);
  const runnerShareAed = Math.round(roundedTotal * 0.1);
  const platformShareAed = roundedTotal - familyShareAed - runnerShareAed;
  return { familyShareAed, runnerShareAed, platformShareAed };
}

export function uiStageToDbStatus(stage?: unknown): DbOrderStatus {
  switch (stage) {
    case 'new':
    case 'PAID':
      return 'new';
    case 'preparing':
    case 'WHATSAPP_SENT':
      return 'preparing';
    case 'runner_assigned':
    case 'VENDOR_READY':
      return 'runner_assigned';
    case 'delivered':
    case 'DISPATCHED':
      return 'delivered';
    default:
      return 'new';
  }
}

export function dbStatusToUiStage(status?: unknown): UiOrderStage {
  switch (status) {
    case 'new':
    case 'PAID':
      return 'PAID';
    case 'preparing':
    case 'WHATSAPP_SENT':
      return 'WHATSAPP_SENT';
    case 'runner_assigned':
    case 'VENDOR_READY':
      return 'VENDOR_READY';
    case 'delivered':
    case 'DISPATCHED':
      return 'DISPATCHED';
    default:
      return 'PAID';
  }
}

export function parseJsonBody<T = Record<string, unknown>>(
  raw: string
):
  | { ok: true; data: T; error?: undefined }
  | { ok: false; data?: undefined; error: string } {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Request body must be a JSON object' };
    }
    return { ok: true, data: parsed as T };
  } catch {
    return { ok: false, error: 'Invalid JSON payload' };
  }
}

export interface DemoVendorRow {
  id: string;
  name: string;
  arabic_name: string;
  category: string;
  location: string;
  whatsapp_number: string;
  jar_sku: string;
  pass_prefix: string;
  data_source: DataSourceTag;
  in_stock?: boolean;
  owner_user_id?: string | null;
  created_at: string;
}

export interface DemoOrderRow {
  id: string;
  vendor_id: string;
  customer_name: string;
  customer_phone: string;
  customer_city: string;
  item_name: string;
  total_aed: number;
  family_share_aed: number;
  runner_share_aed: number;
  platform_share_aed: number;
  status: DbOrderStatus;
  runner_name: string;
  data_source: DataSourceTag;
  created_at: string;
  updated_at: string;
}

export interface DemoPassRow {
  id: string;
  vendor_id: string;
  pass_code: string;
  holder_phone: string;
  reorder_count: number;
  data_source: DataSourceTag;
  created_at: string;
}

const DEFAULT_DEMO_VENDORS: DemoVendorRow[] = [
  {
    id: 'umm-saeed',
    name: "Umm Saeed's Liwa Kitchen",
    arabic_name: 'مطبخ أم سعيد في ليوا',
    category: 'Dukhoon & Khalas Dates',
    location: "Mezaira'a",
    whatsapp_number: DEFAULT_ADMIN_WHATSAPP_FALLBACK,
    jar_sku: 'LIF-B14-DUK',
    pass_prefix: 'MAD-2026-0142',
    data_source: 'simulated',
    created_at: '2026-12-15T08:00:00.000Z',
  },
  {
    id: 'um-rashid',
    name: "Um Rashid's Sadu Loom",
    arabic_name: 'نول أم راشد للسدو',
    category: 'Al Sadu Crafts',
    location: 'Madinat Zayed',
    whatsapp_number: DEFAULT_ADMIN_WHATSAPP_FALLBACK,
    jar_sku: 'LIF-C07-SAD',
    pass_prefix: 'MAD-2026-0098',
    data_source: 'simulated',
    created_at: '2026-12-15T08:00:00.000Z',
  },
  {
    id: 'abu-hamdan',
    name: 'Al Dhafra Desert Apiary',
    arabic_name: 'منحل صحراء الظفرة',
    category: 'Sidr Honey & Ghee',
    location: 'Liwa Oasis',
    whatsapp_number: DEFAULT_ADMIN_WHATSAPP_FALLBACK,
    jar_sku: 'LIF-A19-HNY',
    pass_prefix: 'MAD-2026-0116',
    data_source: 'simulated',
    created_at: '2026-12-15T08:00:00.000Z',
  },
];

const DEFAULT_DEMO_ORDERS: DemoOrderRow[] = [
  {
    id: 'ORD-8844',
    vendor_id: 'umm-saeed',
    customer_name: 'Sharjah Tourist',
    customer_phone: '+971509981122',
    customer_city: 'Sharjah',
    item_name: 'Royal Liwa Dukhoon Refill (250g)',
    total_aed: 200,
    family_share_aed: 160,
    runner_share_aed: 20,
    platform_share_aed: 20,
    status: 'new',
    runner_name: 'Hamdan Al Dhaheri',
    data_source: 'simulated',
    created_at: '2026-12-15T16:14:00.000Z',
    updated_at: '2026-12-15T16:14:00.000Z',
  },
  {
    id: 'ORD-8843',
    vendor_id: 'umm-saeed',
    customer_name: 'Al Ain Guest',
    customer_phone: '+971509981123',
    customer_city: 'Al Ain',
    item_name: 'Liwa Bezzer Spice & Ghee Duo',
    total_aed: 150,
    family_share_aed: 120,
    runner_share_aed: 15,
    platform_share_aed: 15,
    status: 'preparing',
    runner_name: 'Khaled Al Mazrouei',
    data_source: 'simulated',
    created_at: '2026-12-15T15:40:00.000Z',
    updated_at: '2026-12-15T15:41:00.000Z',
  },
  {
    id: 'ORD-8842',
    vendor_id: 'umm-saeed',
    customer_name: 'Jumeirah Family',
    customer_phone: '+971509981124',
    customer_city: 'Dubai (Jumeirah)',
    item_name: '3kg Khalas Dates Gift Box',
    total_aed: 180,
    family_share_aed: 144,
    runner_share_aed: 18,
    platform_share_aed: 18,
    status: 'runner_assigned',
    runner_name: 'Rashid Al Mansoori',
    data_source: 'simulated',
    created_at: '2026-12-15T14:05:00.000Z',
    updated_at: '2026-12-15T15:22:00.000Z',
  },
  {
    id: 'ORD-8841',
    vendor_id: 'umm-saeed',
    customer_name: 'Saadiyat Collector',
    customer_phone: '+971509981125',
    customer_city: 'Abu Dhabi (Saadiyat)',
    item_name: 'Royal Liwa Dukhoon + Sidr Honey',
    total_aed: 250,
    family_share_aed: 200,
    runner_share_aed: 25,
    platform_share_aed: 25,
    status: 'delivered',
    runner_name: 'Khaled Al Mazrouei',
    data_source: 'simulated',
    created_at: '2026-12-15T10:20:00.000Z',
    updated_at: '2026-12-15T12:45:00.000Z',
  },
  {
    id: 'ORD-8836',
    vendor_id: 'um-rashid',
    customer_name: 'Abu Dhabi Patron',
    customer_phone: '+971509981126',
    customer_city: 'Abu Dhabi',
    item_name: 'Handwoven Al Sadu Table Runner (120cm)',
    total_aed: 240,
    family_share_aed: 192,
    runner_share_aed: 24,
    platform_share_aed: 24,
    status: 'runner_assigned',
    runner_name: 'Rashid Al Mansoori',
    data_source: 'simulated',
    created_at: '2026-12-15T15:15:00.000Z',
    updated_at: '2026-12-15T16:02:00.000Z',
  },
  {
    id: 'ORD-8835',
    vendor_id: 'abu-hamdan',
    customer_name: 'Dubai Visitor',
    customer_phone: '+971509981127',
    customer_city: 'Dubai',
    item_name: 'Liwa Samr & Sidr Raw Honey Duo (500g)',
    total_aed: 220,
    family_share_aed: 176,
    runner_share_aed: 22,
    platform_share_aed: 22,
    status: 'preparing',
    runner_name: 'Khaled Al Mazrouei',
    data_source: 'simulated',
    created_at: '2026-12-15T15:08:00.000Z',
    updated_at: '2026-12-15T15:09:00.000Z',
  },
];

const DEFAULT_DEMO_PASSES: DemoPassRow[] = [
  {
    id: 'PASS-0142',
    vendor_id: 'umm-saeed',
    pass_code: 'MAD-2026-0142',
    holder_phone: '+971509981122',
    reorder_count: 3,
    data_source: 'simulated',
    created_at: '2026-12-15T09:00:00.000Z',
  },
  {
    id: 'PASS-0098',
    vendor_id: 'um-rashid',
    pass_code: 'MAD-2026-0098',
    holder_phone: '+971509981126',
    reorder_count: 2,
    data_source: 'simulated',
    created_at: '2026-12-15T09:15:00.000Z',
  },
  {
    id: 'PASS-0116',
    vendor_id: 'abu-hamdan',
    pass_code: 'MAD-2026-0116',
    holder_phone: '+971509981127',
    reorder_count: 1,
    data_source: 'simulated',
    created_at: '2026-12-15T09:30:00.000Z',
  },
];

const globalDemoStore = globalThis as typeof globalThis & {
  __madDemoVendors?: DemoVendorRow[];
  __madDemoOrders?: DemoOrderRow[];
  __madDemoPasses?: DemoPassRow[];
};

export function getDemoVendors(): DemoVendorRow[] {
  if (!globalDemoStore.__madDemoVendors) {
    globalDemoStore.__madDemoVendors = DEFAULT_DEMO_VENDORS.map((v) => ({
      ...v,
    }));
  }
  return globalDemoStore.__madDemoVendors;
}

export function getDemoOrders(): DemoOrderRow[] {
  if (!globalDemoStore.__madDemoOrders) {
    globalDemoStore.__madDemoOrders = DEFAULT_DEMO_ORDERS.map((o) => ({
      ...o,
    }));
  }
  return globalDemoStore.__madDemoOrders;
}

export function getDemoPasses(): DemoPassRow[] {
  if (!globalDemoStore.__madDemoPasses) {
    globalDemoStore.__madDemoPasses = DEFAULT_DEMO_PASSES.map((p) => ({
      ...p,
    }));
  }
  return globalDemoStore.__madDemoPasses;
}

export interface RlsSessionContext {
  userId?: string | null;
  role?: string | null;
  vendorId?: string | null;
  authLookup?: boolean;
}

export type NeonTxn = NeonQueryFunctionInTransaction<false, false>;

/**
 * Runs one or more SQL queries inside a single Postgres transaction with
 * transaction-local RLS session variables (`set_config(..., true)`):
 *   - app.user_id
 *   - app.user_role
 *   - app.vendor_id
 *   - app.auth_lookup
 */
export async function withRlsSql(
  sql: NeonClient,
  session: RlsSessionContext | null | undefined,
  buildQueries: (txn: NeonTxn) => NeonQueryInTransaction[]
): Promise<Record<string, unknown>[][]> {
  const userId = session?.userId ?? '';
  const userRole = session?.role ?? '';
  const vendorId = session?.vendorId ?? '';
  const authLookup = session?.authLookup ? '1' : '0';

  const results = await sql.transaction((txn) => [
    txn`SELECT
      set_config('app.user_id', ${userId}, true),
      set_config('app.user_role', ${userRole}, true),
      set_config('app.vendor_id', ${vendorId}, true),
      set_config('app.auth_lookup', ${authLookup}, true)`,
    ...buildQueries(txn),
  ]);

  return results.slice(1) as Record<string, unknown>[][];
}


// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type RlsSqlClient = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Record<string, any>[]>;

export function createRlsTaggedClient(
  sql: NeonClient,
  session: RlsSessionContext | null | undefined
): RlsSqlClient {
  return async (strings: TemplateStringsArray, ...values: unknown[]) => {
    const [rows] = await withRlsSql(sql, session, (txn) => [
      txn(strings, ...values),
    ]);
    return rows;
  };
}

export async function withRlsContext(
  env: PagesEnv | null | undefined,
  session: RlsSessionContext | null | undefined,
  buildQueries: (txn: NeonTxn) => NeonQueryInTransaction[]
): Promise<Record<string, unknown>[][] | null> {
  const sql = getDb(env);
  if (!sql) return null;
  return withRlsSql(sql, session, buildQueries);
}

const rateLimitEncoder = new TextEncoder();
const inMemoryAuthLimits = new Map<string, number[]>();

export function resetDbRateLimitsForTests(): void {
  inMemoryAuthLimits.clear();
}

export function getRequestClientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

export async function hashRateLimitKey(raw: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', rateLimitEncoder.encode(raw));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 48);
}

export async function checkSlidingWindowLimit(
  sql: NeonClient | null,
  bucketKey: string,
  maxAttempts: number,
  windowMinutes: number,
  recordNow: boolean
): Promise<{ allowed: boolean; count: number; retryAfterSec: number }> {
  const windowMs = windowMinutes * 60_000;
  const now = Date.now();

  if (sql) {
    try {
      const rows = (await sql`
        SELECT COUNT(*)::int AS cnt
        FROM auth_rate_limits
        WHERE bucket_key = ${bucketKey}
          AND created_at > NOW() - (${windowMinutes} * INTERVAL '1 minute')
      `) as Array<{ cnt: number }>;
      const count = Number(rows[0]?.cnt ?? 0);
      if (count >= maxAttempts) {
        return { allowed: false, count, retryAfterSec: windowMinutes * 60 };
      }
      if (recordNow) {
        await sql`INSERT INTO auth_rate_limits (bucket_key) VALUES (${bucketKey})`;
        await sql`
          DELETE FROM auth_rate_limits WHERE created_at < NOW() - INTERVAL '24 hours'
        `.catch(() => {});
        return { allowed: true, count: count + 1, retryAfterSec: 0 };
      }
      return { allowed: true, count, retryAfterSec: 0 };
    } catch {
      // Fall back to in-memory if table not initialized yet
    }
  }

  const cutoff = now - windowMs;
  const fresh = (inMemoryAuthLimits.get(bucketKey) ?? []).filter((t) => t > cutoff);
  if (fresh.length >= maxAttempts) {
    const oldest = fresh[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    inMemoryAuthLimits.set(bucketKey, fresh);
    return { allowed: false, count: fresh.length, retryAfterSec };
  }
  if (recordNow) {
    fresh.push(now);
    inMemoryAuthLimits.set(bucketKey, fresh);
  }
  return { allowed: true, count: fresh.length, retryAfterSec: 0 };
}

export async function recordSlidingWindowAttempt(
  sql: NeonClient | null,
  bucketKey: string,
  windowMinutes: number
): Promise<void> {
  const windowMs = windowMinutes * 60_000;
  const now = Date.now();
  if (sql) {
    try {
      await sql`INSERT INTO auth_rate_limits (bucket_key) VALUES (${bucketKey})`;
      return;
    } catch {
      // Fall through to in-memory
    }
  }
  const cutoff = now - windowMs;
  const fresh = (inMemoryAuthLimits.get(bucketKey) ?? []).filter((t) => t > cutoff);
  fresh.push(now);
  inMemoryAuthLimits.set(bucketKey, fresh);
}

export async function clearSlidingWindowLimit(
  sql: NeonClient | null,
  bucketKey: string
): Promise<void> {
  inMemoryAuthLimits.delete(bucketKey);
  if (sql) {
    try {
      await sql`DELETE FROM auth_rate_limits WHERE bucket_key = ${bucketKey}`;
    } catch {
      // Ignore if table not initialized
    }
  }
}
