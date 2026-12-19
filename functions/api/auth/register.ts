import {
  AuthSecretNotConfiguredError,
  buildSessionCookieHeader,
  getDemoUsers,
  getSessionFromRequest,
  hashPassword,
  isAuthSecretConfigured,
  signSessionToken,
  type SessionUser,
  type UserRole,
} from '../../_lib/auth';
import {
  checkSlidingWindowLimit,
  getDb,
  getRequestClientIp,
  hashRateLimitKey,
  jsonResponse,
  methodNotAllowed,
  normalizePhone,
  optionsResponse,
  parseJsonBody,
  sanitizeIdentifier,
  sanitizeText,
  withRlsSql,
  type PagesContext,
} from '../../_lib/db';
import {
  consumeChallengeNonce,
  verifyHumanChallenge,
  verifyTurnstileToken,
} from './challenge';

interface RegisterPayload {
  name?: string;
  phone?: string;
  email?: string;
  pin?: string;
  password?: string;
  role?: string;
  vendorId?: string;
  vendor_id?: string;
  inviteCode?: string;
  invite_code?: string;
  turnstileToken?: string;
  challengeToken?: string;
  challengeAnswer?: string | number;
  acceptedPrivacy?: boolean;
  website?: string;
}

const REGISTER_MAX_ATTEMPTS = 5;
const REGISTER_WINDOW_MINUTES = 15;

function normalizeEmail(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim().toLowerCase().slice(0, 120);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : '';
}

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const maxLen = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

function sanitizeRole(input: unknown, allowAdmin: boolean): UserRole {
  if (allowAdmin && input === 'admin') {
    return 'admin';
  }
  if (allowAdmin && input === 'runner') {
    return 'runner';
  }
  // Strict public allowlist: 'buyer' or 'vendor' only (NEVER 'admin')
  if (input === 'buyer' || input === 'vendor') {
    return input;
  }
  return 'vendor';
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
    const parsed = parseJsonBody<RegisterPayload>(raw);
    if (!parsed.ok) {
      return jsonResponse({ error: parsed.error }, 400, undefined, context.request);
    }

    const body = parsed.data;
    const sql = getDb(context.env);
    const clientIp = getRequestClientIp(context.request);

    // 1. DB-backed sliding-window rate limit: max 5 registrations per hashed IP per 15 min
    const ipHash = await hashRateLimitKey(`mad:reg:${clientIp}`);
    const rl = await checkSlidingWindowLimit(
      sql,
      ipHash,
      REGISTER_MAX_ATTEMPTS,
      REGISTER_WINDOW_MINUTES,
      true
    );
    if (!rl.allowed) {
      return jsonResponse(
        {
          error:
            'Too many registration attempts from this address. Please try again in 15 minutes.',
        },
        429,
        { 'Retry-After': String(rl.retryAfterSec) },
        context.request
      );
    }

    // 2. Anti-bot & consent gate
    const caller = await getSessionFromRequest(context.request, context.env);
    const isAdminCaller = caller?.role === 'admin';
    const configuredInvite = (context.env?.INVITE_CODE ?? '').trim();
    const providedInvite = sanitizeText(
      body.inviteCode ?? body.invite_code,
      128
    );
    const hasValidInvite = Boolean(
      configuredInvite &&
        providedInvite &&
        timingSafeEqual(providedInvite, configuredInvite)
    );

    if (!isAdminCaller && !hasValidInvite) {
      if (typeof body.website === 'string' && body.website.trim().length > 0) {
        return jsonResponse(
          { error: 'Automated submission rejected.' },
          403,
          undefined,
          context.request
        );
      }

      const turnstileSecret = context.env?.TURNSTILE_SECRET_KEY?.trim() ?? '';
      if (turnstileSecret && !turnstileSecret.startsWith('your_')) {
        const tsCheck = await verifyTurnstileToken(
          body.turnstileToken,
          clientIp,
          turnstileSecret
        );
        if (!tsCheck.ok) {
          return jsonResponse(
            { error: tsCheck.reason ?? 'Cloudflare Turnstile verification failed.' },
            403,
            undefined,
            context.request
          );
        }
      } else {
        const humanCheck = await verifyHumanChallenge(
          body.challengeToken,
          body.challengeAnswer,
          context.env
        );
        if (!humanCheck.ok || !humanCheck.nonce || !humanCheck.exp) {
          return jsonResponse(
            {
              error:
                humanCheck.reason ?? 'Please complete the human verification check.',
            },
            403,
            undefined,
            context.request
          );
        }

        const nonceRes = await consumeChallengeNonce(
          sql,
          humanCheck.nonce,
          humanCheck.exp
        );
        if (!nonceRes.ok) {
          return jsonResponse(
            {
              error:
                nonceRes.reason ??
                'This verification challenge was already used. Please request a new one.',
            },
            400,
            undefined,
            context.request
          );
        }
      }

      if (body.acceptedPrivacy !== true) {
        return jsonResponse(
          {
            error:
              'Please review and accept the Privacy Policy before creating an account.',
          },
          400,
          undefined,
          context.request
        );
      }
    }

    const name = sanitizeText(body.name, 80) || 'Al Dhafra Member';
    const phone = normalizePhone(body.phone);
    const email = normalizeEmail(body.email);
    const isPin = typeof body.pin === 'string' && body.pin.trim().length > 0;
    const secret = isPin
      ? body.pin!.trim()
      : typeof body.password === 'string'
      ? body.password.trim()
      : '';

    if (!phone && !email) {
      return jsonResponse(
        { error: 'Please provide a valid phone number or email address.' },
        400,
        undefined,
        context.request
      );
    }

    if (isPin) {
      if (!/^\d{4,6}$/.test(secret)) {
        return jsonResponse(
          { error: 'PIN must be 4 to 6 digits.' },
          400,
          undefined,
          context.request
        );
      }
    } else if (secret.length < 8 || secret.length > 128) {
      return jsonResponse(
        { error: 'Password must be at least 8 characters.' },
        400,
        undefined,
        context.request
      );
    }

    // Strict role allowlist (never elevates to 'admin' on public signup)
    const role = sanitizeRole(body.role, isAdminCaller);

    // TENANT HIJACK FIX: NEVER bind a public self-registered account to an existing vendor_id.
    // Only an authenticated admin (or valid server invite) may assign an existing vendor_id.
    const rawVendorId = body.vendorId ?? body.vendor_id;
    const vendorId =
      (isAdminCaller || hasValidInvite) && rawVendorId
        ? sanitizeIdentifier(rawVendorId, '', 64) || null
        : null;

    const userId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const passwordHash = await hashPassword(secret);

    if (sql) {
      const [existing] = await withRlsSql(sql, { authLookup: true }, (txn) => [
        txn`
          SELECT id FROM users
          WHERE (${phone || null}::text IS NOT NULL AND phone = ${phone || null})
             OR (${email || null}::text IS NOT NULL AND LOWER(email) = ${email || null})
          LIMIT 1
        `,
      ]);

      if (existing.length > 0) {
        return jsonResponse(
          { error: 'An account with this phone number or email already exists.' },
          409,
          undefined,
          context.request
        );
      }

      const [inserted] = await withRlsSql(sql, { authLookup: true }, (txn) => [
        txn`
          INSERT INTO users (id, name, phone, email, password_hash, role, vendor_id)
          VALUES (${userId}, ${name}, ${phone || null}, ${email || null}, ${passwordHash}, ${role}, ${vendorId})
          RETURNING id, name, phone, email, role, vendor_id
        `,
      ]);

      const row = inserted[0] as unknown as {
        id: string;
        name: string;
        phone: string | null;
        email: string | null;
        role: UserRole;
        vendor_id: string | null;
      };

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
        201,
        { 'Set-Cookie': buildSessionCookieHeader(token, context.request) },
        context.request
      );
    }

    // Demo fallback mode when DATABASE_URL is unset
    const demoUsers = getDemoUsers(context.env);
    const conflict = demoUsers.find(
      (u) =>
        (phone && u.phone === phone) ||
        (email && u.email?.toLowerCase() === email)
    );
    if (conflict) {
      return jsonResponse(
        { error: 'An account with this phone number or email already exists.' },
        409,
        undefined,
        context.request
      );
    }

    const created = {
      id: userId,
      name,
      phone: phone || null,
      email: email || null,
      password_hash: passwordHash,
      role,
      vendor_id: vendorId,
      created_at: new Date().toISOString(),
    };
    demoUsers.push(created);

    const user: SessionUser = {
      id: created.id,
      name: created.name,
      phone: created.phone,
      email: created.email,
      role: created.role,
      vendorId: created.vendor_id,
    };

    const token = await signSessionToken(user, context.env);
    return jsonResponse(
      { ok: true, database: 'demo_fallback', user },
      201,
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
      { error: 'Unable to register account' },
      500,
      undefined,
      context.request
    );
  }
}

export async function onRequest(context?: PagesContext): Promise<Response> {
  return methodNotAllowed('POST, OPTIONS', context?.request);
}
