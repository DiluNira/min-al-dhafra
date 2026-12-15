import {
  buildSessionCookieHeader,
  getDemoUsers,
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

function normalizeEmail(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.trim().toLowerCase().slice(0, 120);
}

export async function onRequestOptions(): Promise<Response> {
  return optionsResponse('POST, OPTIONS');
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const raw = await context.request.text();
    const parsed = parseJsonBody<LoginPayload>(raw);
    if (!parsed.ok) {
      return jsonResponse({ error: parsed.error }, 400);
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
        400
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
        return jsonResponse({ error: 'Invalid credentials.' }, 401);
      }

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
        { 'Set-Cookie': buildSessionCookieHeader(token, context.request) }
      );
    }

    // Demo fallback mode when DATABASE_URL is unset
    const demoUsers = getDemoUsers();
    const matched = demoUsers.find(
      (u) =>
        (phone && u.phone === phone) ||
        (email && u.email?.toLowerCase() === email)
    );

    if (!matched || !(await verifyPassword(secret, matched.password_hash))) {
      return jsonResponse({ error: 'Invalid credentials.' }, 401);
    }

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
      { 'Set-Cookie': buildSessionCookieHeader(token, context.request) }
    );
  } catch {
    return jsonResponse({ error: 'Unable to sign in' }, 500);
  }
}

export async function onRequest(): Promise<Response> {
  return methodNotAllowed('POST, OPTIONS');
}
