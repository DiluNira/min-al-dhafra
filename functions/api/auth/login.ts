import {
  AuthSecretNotConfiguredError,
  DEFAULT_ADMIN_PASSWORD_HASH,
  buildSessionCookieHeader,
  getDemoUsers,
  isAuthSecretConfigured,
  signSessionToken,
  verifyPassword,
  type SessionUser,
  type UserRole,
} from '../../_lib/auth';
import {
  getDb,
  jsonResponse,
  methodNotAllowed,
  normalizePhone,
  optionsResponse,
  parseJsonBody,
  type PagesContext,
} from '../../_lib/db';

interface LoginPayload {
  phone?: string;
  email?: string;
  pin?: string;
  password?: string;
}

interface FailureRecord {
  count: number;
  lockedUntil: number;
}

const MAX_FREE_FAILURES = 3;
const BASE_BACKOFF_MS = 5_000;
const MAX_BACKOFF_MS = 300_000;

const globalLoginGuard = globalThis as typeof globalThis & {
  __madLoginFailures?: Map<string, FailureRecord>;
};

function getFailureMap(): Map<string, FailureRecord> {
  if (!globalLoginGuard.__madLoginFailures) {
    globalLoginGuard.__madLoginFailures = new Map<string, FailureRecord>();
  }
  return globalLoginGuard.__madLoginFailures;
}

export function resetLoginBackoff(): void {
  globalLoginGuard.__madLoginFailures = new Map<string, FailureRecord>();
}

function getClientKey(request: Request, identifier: string): string {
  const ip =
    request.headers.get('cf-connecting-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  return `${ip}:${identifier}`;
}

function checkBackoff(key: string): number {
  const record = getFailureMap().get(key);
  if (!record) return 0;
  const remainingMs = record.lockedUntil - Date.now();
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

function recordFailure(key: string): number {
  const map = getFailureMap();
  const prev = map.get(key) ?? { count: 0, lockedUntil: 0 };
  const nextCount = prev.count + 1;
  let lockedUntil = 0;
  if (nextCount >= MAX_FREE_FAILURES) {
    const exponent = nextCount - MAX_FREE_FAILURES;
    const delayMs = Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * Math.pow(3, exponent));
    lockedUntil = Date.now() + delayMs;
  }
  map.set(key, { count: nextCount, lockedUntil });
  return lockedUntil > 0 ? Math.ceil((lockedUntil - Date.now()) / 1000) : 0;
}

function clearFailures(key: string): void {
  getFailureMap().delete(key);
}

function normalizeEmail(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.trim().toLowerCase().slice(0, 120);
}

export async function onRequestOptions(context?: PagesContext): Promise<Response> {
  return optionsResponse('POST, OPTIONS', context?.request);
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    if (!isAuthSecretConfigured(context.env)) {
      return jsonResponse(
        { error: 'Server auth secret is not configured.' },
        500,
        undefined,
        context.request
      );
    }

    const raw = await context.request.text();
    const parsed = parseJsonBody<LoginPayload>(raw);
    if (!parsed.ok) {
      return jsonResponse({ error: parsed.error }, 400, undefined, context.request);
    }

    const body = parsed.data;
    const phone = normalizePhone(body.phone);
    const email = normalizeEmail(body.email);
    const secret =
      typeof body.pin === 'string' && body.pin.trim().length > 0
        ? body.pin.trim()
        : typeof body.password === 'string'
        ? body.password.trim()
        : '';

    if ((!phone && !email) || !secret) {
      return jsonResponse(
        { error: 'Please enter your phone or email and PIN/password.' },
        400,
        undefined,
        context.request
      );
    }

    const backoffKey = getClientKey(context.request, phone || email);
    const retryAfterSec = checkBackoff(backoffKey);
    if (retryAfterSec > 0) {
      return jsonResponse(
        {
          error: `Too many failed sign-in attempts. Please wait ${retryAfterSec}s before trying again.`,
        },
        429,
        { 'Retry-After': String(retryAfterSec) },
        context.request
      );
    }

    const sql = getDb(context.env);

    if (sql) {
      const rows = await sql`
        SELECT id, name, phone, email, password_hash, role, vendor_id
        FROM users
        WHERE (${phone || null}::text IS NOT NULL AND phone = ${phone || null})
           OR (${email || null}::text IS NOT NULL AND LOWER(email) = ${email || null})
        LIMIT 1
      `;

      const row = rows[0] as
        | {
            id: string;
            name: string;
            phone: string | null;
            email: string | null;
            password_hash: string;
            role: UserRole;
            vendor_id: string | null;
          }
        | undefined;

      if (!row || !(await verifyPassword(secret, row.password_hash))) {
        const lockSec = recordFailure(backoffKey);
        if (lockSec > 0) {
          return jsonResponse(
            {
              error: `Invalid credentials. Too many failed attempts — please retry in ${lockSec}s.`,
            },
            429,
            { 'Retry-After': String(lockSec) },
            context.request
          );
        }
        return jsonResponse(
          { error: 'Invalid credentials.' },
          401,
          undefined,
          context.request
        );
      }

      clearFailures(backoffKey);
      const user: SessionUser = {
        id: row.id,
        name: row.name,
        phone: row.phone,
        email: row.email,
        role: row.role,
        vendorId: row.vendor_id,
      };

      const token = await signSessionToken(user, context.env);
      return jsonResponse(
        { ok: true, database: 'neon_live', user },
        200,
        { 'Set-Cookie': buildSessionCookieHeader(token, context.request) },
        context.request
      );
    }

    // Demo fallback mode when DATABASE_URL is unset
    const demoUsers = getDemoUsers(context.env);
    const matched = demoUsers.find(
      (u) =>
        (phone && u.phone === phone) ||
        (email && u.email?.toLowerCase() === email)
    );

    const demoValid =
      matched &&
      ((await verifyPassword(secret, matched.password_hash)) ||
        (matched.id === 'usr-admin-dhafra' &&
          (await verifyPassword(secret, DEFAULT_ADMIN_PASSWORD_HASH))));
    if (!matched || !demoValid) {
      const lockSec = recordFailure(backoffKey);
      if (lockSec > 0) {
        return jsonResponse(
          {
            error: `Invalid credentials. Too many failed attempts — please retry in ${lockSec}s.`,
          },
          429,
          { 'Retry-After': String(lockSec) },
          context.request
        );
      }
      return jsonResponse(
        { error: 'Invalid credentials.' },
        401,
        undefined,
        context.request
      );
    }

    clearFailures(backoffKey);
    const user: SessionUser = {
      id: matched.id,
      name: matched.name,
      phone: matched.phone,
      email: matched.email,
      role: matched.role,
      vendorId: matched.vendor_id,
    };

    const token = await signSessionToken(user, context.env);
    return jsonResponse(
      { ok: true, database: 'demo_fallback', user },
      200,
      { 'Set-Cookie': buildSessionCookieHeader(token, context.request) },
      context.request
    );
  } catch (err) {
    if (err instanceof AuthSecretNotConfiguredError) {
      return jsonResponse(
        { error: 'Server auth secret is not configured.' },
        500,
        undefined,
        context.request
      );
    }
    return jsonResponse(
      { error: 'Unable to sign in' },
      500,
      undefined,
      context.request
    );
  }
}

export async function onRequest(context?: PagesContext): Promise<Response> {
  return methodNotAllowed('POST, OPTIONS', context?.request);
}
