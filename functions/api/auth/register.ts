import {
  buildSessionCookieHeader,
  getDemoUsers,
  hashPassword,
  signSessionToken,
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
  sanitizeIdentifier,
  sanitizeText,
  type PagesContext,
} from '../../_lib/db';

interface RegisterPayload {
  name?: string;
  phone?: string;
  email?: string;
  pin?: string;
  password?: string;
  role?: string;
  vendorId?: string;
  vendor_id?: string;
}

function normalizeEmail(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim().toLowerCase().slice(0, 120);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : '';
}

function sanitizeRole(input: unknown): UserRole {
  if (input === 'admin' || input === 'vendor' || input === 'runner') {
    return input;
  }
  return 'vendor';
}

export async function onRequestOptions(): Promise<Response> {
  return optionsResponse('POST, OPTIONS');
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const raw = await context.request.text();
    const parsed = parseJsonBody<RegisterPayload>(raw);
    if (!parsed.ok) {
      return jsonResponse({ error: parsed.error }, 400);
    }

    const body = parsed.data;
    const name = sanitizeText(body.name, 80) || 'Al Dhafra Member';
    const phone = normalizePhone(body.phone);
    const email = normalizeEmail(body.email);
    const secret =
      typeof body.pin === 'string' && body.pin.trim().length > 0
        ? body.pin.trim()
        : typeof body.password === 'string'
        ? body.password.trim()
        : '';

    if (!phone && !email) {
      return jsonResponse(
        { error: 'Please provide a valid phone number or email address.' },
        400
      );
    }

    if (secret.length < 4 || secret.length > 128) {
      return jsonResponse(
        { error: 'PIN or password must be at least 4 characters.' },
        400
      );
    }

    const role = sanitizeRole(body.role);
    const rawVendorId = body.vendorId ?? body.vendor_id;
    const vendorId = rawVendorId
      ? sanitizeIdentifier(rawVendorId, '', 64) || null
      : null;

    const userId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const passwordHash = await hashPassword(secret);

    const sql = getDb(context.env);

    if (sql) {
      const existing = await sql`
        SELECT id FROM users
        WHERE (${phone || null}::text IS NOT NULL AND phone = ${phone || null})
           OR (${email || null}::text IS NOT NULL AND LOWER(email) = ${email || null})
        LIMIT 1
      `;

      if (existing.length > 0) {
        return jsonResponse(
          { error: 'An account with this phone number or email already exists.' },
          409
        );
      }

      const inserted = await sql`
        INSERT INTO users (id, name, phone, email, password_hash, role, vendor_id)
        VALUES (${userId}, ${name}, ${phone || null}, ${email || null}, ${passwordHash}, ${role}, ${vendorId})
        RETURNING id, name, phone, email, role, vendor_id
      `;

      const row = inserted[0] as {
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
        { 'Set-Cookie': buildSessionCookieHeader(token, context.request) }
      );
    }

    // Demo fallback mode when DATABASE_URL is unset
    const demoUsers = getDemoUsers();
    const conflict = demoUsers.find(
      (u) =>
        (phone && u.phone === phone) ||
        (email && u.email?.toLowerCase() === email)
    );
    if (conflict) {
      return jsonResponse(
        { error: 'An account with this phone number or email already exists.' },
        409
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
      { 'Set-Cookie': buildSessionCookieHeader(token, context.request) }
    );
  } catch {
    return jsonResponse({ error: 'Unable to register account' }, 500);
  }
}

export async function onRequest(): Promise<Response> {
  return methodNotAllowed('POST, OPTIONS');
}
