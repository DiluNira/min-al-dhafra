import {
  getDb,
  jsonResponse,
  methodNotAllowed,
  normalizePhone,
  optionsResponse,
  parseJsonBody,
  sanitizeText,
  type PagesContext,
} from '../../_lib/db';

interface RequestInvitePayload {
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
}

function normalizeEmail(input: unknown): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim().toLowerCase().slice(0, 120);
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : '';
}

export async function onRequestOptions(context?: PagesContext): Promise<Response> {
  return optionsResponse('POST, OPTIONS', context?.request);
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const raw = await context.request.text();
    const parsed = parseJsonBody<RequestInvitePayload>(raw);
    if (!parsed.ok) {
      return jsonResponse({ error: parsed.error }, 400);
    }

    const body = parsed.data;
    const name = sanitizeText(body.name, 80);
    const email = normalizeEmail(body.email);
    const phone = normalizePhone(body.phone);
    const role = body.role === 'runner' ? 'runner' : 'vendor';

    if (!name || name.length < 2) {
      return jsonResponse(
        { error: 'Please enter your name (at least 2 characters).' },
        400
      );
    }

    if (!email) {
      return jsonResponse(
        { error: 'Please enter a valid email address so we can send your invite code.' },
        400
      );
    }

    const id = `invreq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const sql = getDb(context.env);

    if (sql) {
      await sql`
        CREATE TABLE IF NOT EXISTS invite_requests (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT,
          role TEXT NOT NULL DEFAULT 'vendor',
          status TEXT NOT NULL DEFAULT 'pending',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        INSERT INTO invite_requests (id, name, email, phone, role, status)
        VALUES (${id}, ${name}, ${email}, ${phone || null}, ${role}, 'pending')
      `;
    }

    let emailSent = false;
    const resendKey = (context.env?.RESEND_API_KEY ?? '').trim();
    const fromEmail =
      (context.env?.RESEND_FROM_EMAIL ?? '').trim() ||
      'Min Al Dhafra <onboarding@resend.dev>';

    if (resendKey) {
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [email],
            subject: 'Thank you for registering — Min Al Dhafra',
            text: `Hello ${name},\n\nThank you for registering for Min Al Dhafra. We will send your invite code after inspection.\n\n— Team 404: Footprint Not Found`,
          }),
        });
        emailSent = res.ok;
      } catch {
        emailSent = false;
      }
    }

    return jsonResponse(
      {
        ok: true,
        id,
        database: sql ? 'neon_live' : 'demo_fallback',
        emailSent,
        message:
          'Thank you for registering — we will send your invite code after inspection.',
      },
      201
    );
  } catch {
    return jsonResponse({ error: 'Unable to submit registration request.' }, 500);
  }
}

export async function onRequest(context?: PagesContext): Promise<Response> {
  return methodNotAllowed('POST, OPTIONS', context?.request);
}
