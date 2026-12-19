import { getAdminWhatsAppNumber, type PagesEnv, type RlsSessionContext } from './db';

export type UserRole = 'admin' | 'vendor' | 'buyer' | 'runner';

export interface SessionUser {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  role: UserRole;
  vendorId: string | null;
}

export interface SessionPayload extends SessionUser {
  iat: number;
  exp: number;
}

export interface DemoUserRecord {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  password_hash: string;
  role: UserRole;
  vendor_id: string | null;
  created_at: string;
}

export const SESSION_COOKIE_NAME = 'mad_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const PBKDF2_ITERATIONS = 100_000;
const MIN_PRODUCTION_AUTH_SECRET_LENGTH = 32;

// Pre-hashed seeded admin credential (pbkdf2_sha256, 100000 iterations)
export const DEFAULT_ADMIN_PASSWORD_HASH =
  'pbkdf2_sha256$100000$7a9f3e12c8b44019d2e6f5a18c3b7d90$88dac621afa7af824bc50438b691ab23667537555cb671e9b6c813b84c69975b';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const globalAuthState = globalThis as typeof globalThis & {
  __madEphemeralDevAuthSecret?: string;
};

function getEphemeralDevSecret(): string {
  if (!globalAuthState.__madEphemeralDevAuthSecret) {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    globalAuthState.__madEphemeralDevAuthSecret = bytesToHex(bytes);
  }
  return globalAuthState.__madEphemeralDevAuthSecret;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(hex)) {
    return null;
  }
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(str: string): Uint8Array<ArrayBuffer> | null {
  try {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(new ArrayBuffer(binary.length));
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  return timingSafeEqual(encoder.encode(a), encoder.encode(b));
}

export class AuthSecretNotConfiguredError extends Error {
  constructor() {
    super('Server auth secret is not configured.');
    this.name = 'AuthSecretNotConfiguredError';
  }
}

/**
 * Returns true if auth signing can proceed safely.
 * Whenever DATABASE_URL is set (production / live DB), AUTH_SECRET MUST be
 * explicitly configured with at least 32 characters (fail-closed).
 * In local demo_fallback mode (no DATABASE_URL), an ephemeral per-isolate
 * secret is generated so offline tests and previews still work.
 */
export function isAuthSecretConfigured(env?: PagesEnv | null): boolean {
  const hasDatabase = Boolean(env?.DATABASE_URL?.trim());
  if (!hasDatabase) {
    return true;
  }
  const configured = env?.AUTH_SECRET?.trim() ?? '';
  return configured.length >= MIN_PRODUCTION_AUTH_SECRET_LENGTH;
}

export function requireAuthSecret(env?: PagesEnv | null): string {
  const hasDatabase = Boolean(env?.DATABASE_URL?.trim());
  const configured = env?.AUTH_SECRET?.trim() ?? '';

  if (hasDatabase) {
    if (configured.length < MIN_PRODUCTION_AUTH_SECRET_LENGTH) {
      throw new AuthSecretNotConfiguredError();
    }
    return configured;
  }

  return configured.length >= 16 ? configured : getEphemeralDevSecret();
}

/**
 * Pure Web Crypto PBKDF2-SHA256 salted password / PIN hashing.
 * Format: pbkdf2_sha256$<iterations>$<saltHex>$<derivedHex>
 */
export async function hashPassword(secret: string): Promise<string> {
  const salt = new Uint8Array(new ArrayBuffer(16));
  crypto.getRandomValues(salt);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations: PBKDF2_ITERATIONS,
    },
    keyMaterial,
    256
  );

  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(
    new Uint8Array(derivedBits)
  )}`;
}

/**
 * Constant-time verification of a password or PIN against a stored PBKDF2 hash.
 */
export async function verifyPassword(
  secret: string,
  storedHash: string
): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') {
    return false;
  }

  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 100_000) {
    return false;
  }

  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  if (!salt || !expected) {
    return false;
  }

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations,
    },
    keyMaterial,
    expected.length * 8
  );

  return timingSafeEqual(new Uint8Array(derivedBits), expected);
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signSessionToken(
  user: SessionUser,
  env?: PagesEnv | null
): Promise<string> {
  const authSecret = requireAuthSecret(env);
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    ...user,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };

  const payloadB64 = base64UrlEncode(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(authSecret);
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64));
  const sigB64 = base64UrlEncode(new Uint8Array(sig));

  return `${payloadB64}.${sigB64}`;
}

export async function verifySessionToken(
  token: string,
  env?: PagesEnv | null
): Promise<SessionPayload | null> {
  if (!isAuthSecretConfigured(env)) {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  const sigBytes = base64UrlDecode(sigB64);
  const payloadBytes = base64UrlDecode(payloadB64);
  if (!sigBytes || !payloadBytes) return null;

  let authSecret: string;
  try {
    authSecret = requireAuthSecret(env);
  } catch {
    return null;
  }

  const key = await importHmacKey(authSecret);
  const expectedSig = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64))
  );

  if (!timingSafeEqual(sigBytes, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(decoder.decode(payloadBytes)) as SessionPayload;
    if (
      !parsed ||
      typeof parsed.id !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function extractCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;

  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export async function getSessionFromRequest(
  request: Request,
  env?: PagesEnv | null
): Promise<SessionPayload | null> {
  const token = extractCookie(request, SESSION_COOKIE_NAME);
  if (!token) return null;
  return verifySessionToken(token, env);
}

/**
 * Checks whether the request carries a valid `Authorization: Bearer <AUTH_SECRET>` header.
 */
export function hasValidBearerAuth(
  request: Request,
  env?: PagesEnv | null
): boolean {
  const configured = env?.AUTH_SECRET?.trim() ?? '';
  if (!configured) return false;
  const authHeader = request.headers.get('authorization')?.trim() ?? '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) return false;
  const provided = authHeader.slice(7).trim();
  if (!provided) return false;
  return timingSafeStringEqual(provided, configured);
}

/**
 * True if caller has a valid signed `mad_session` cookie OR a valid `AUTH_SECRET` Bearer token.
 */
export async function isAuthenticatedOrBearer(
  request: Request,
  env?: PagesEnv | null
): Promise<boolean> {
  if (hasValidBearerAuth(request, env)) return true;
  const session = await getSessionFromRequest(request, env);
  return session !== null;
}

/**
 * True if caller has an admin `mad_session` cookie OR a valid `AUTH_SECRET` Bearer token.
 */
export async function isAdminOrBearer(
  request: Request,
  env?: PagesEnv | null
): Promise<boolean> {
  if (hasValidBearerAuth(request, env)) return true;
  const session = await getSessionFromRequest(request, env);
  return session !== null && session.role === 'admin';
}


export async function resolveRlsContextFromRequest(
  request: Request,
  env?: PagesEnv | null
): Promise<RlsSessionContext> {
  if (hasValidBearerAuth(request, env)) {
    return { userId: 'bearer-admin', role: 'admin', vendorId: null };
  }
  const session = await getSessionFromRequest(request, env);
  if (session) {
    return {
      userId: session.id,
      role: session.role,
      vendorId: session.vendorId,
    };
  }
  return { userId: null, role: 'public', vendorId: null };
}

export function buildSessionCookieHeader(
  token: string,
  _request?: Request
): string {
  return [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Secure',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ].join('; ');
}

export function buildClearSessionCookieHeader(_request?: Request): string {
  return [
    `${SESSION_COOKIE_NAME}=`,
    'HttpOnly',
    'Secure',
    'SameSite=Lax',
    'Path=/',
    'Max-Age=0',
  ].join('; ');
}

const DEFAULT_DEMO_USERS: DemoUserRecord[] = [
  {
    id: 'usr-admin-dhafra',
    name: 'Super Admin (Platform Owner)',
    phone: '+971500000000',
    email: 'admin@minaldhafra.ae',
    password_hash: 'pbkdf2_sha256$100000$6468616672613230323664656d6f3031$a918132a592608b90d9797475c9b24ac96b8c2ca07daafad3012fe52b9016cd0',
    role: 'admin',
    vendor_id: null,
    created_at: '2026-12-15T08:00:00.000Z',
  },
  {
    id: 'usr-vendor-umm-saeed',
    name: "Umm Saeed's Liwa Kitchen",
    phone: '+971502221101',
    email: 'ummsaeed@minaldhafra.ae',
    password_hash: 'pbkdf2_sha256$100000$6468616672613230323664656d6f3031$a918132a592608b90d9797475c9b24ac96b8c2ca07daafad3012fe52b9016cd0',
    role: 'vendor',
    vendor_id: 'umm-saeed',
    created_at: '2026-12-15T08:05:00.000Z',
  },
  {
    id: 'usr-vendor-um-rashid',
    name: "Um Rashid's Sadu Loom",
    phone: '+971502221102',
    email: 'umrashid@minaldhafra.ae',
    password_hash: 'pbkdf2_sha256$100000$6468616672613230323664656d6f3031$a918132a592608b90d9797475c9b24ac96b8c2ca07daafad3012fe52b9016cd0',
    role: 'vendor',
    vendor_id: 'um-rashid',
    created_at: '2026-12-15T08:06:00.000Z',
  },
  {
    id: 'usr-vendor-abu-hamdan',
    name: 'Al Dhafra Desert Apiary',
    phone: '+971502221103',
    email: 'apiary@minaldhafra.ae',
    password_hash: 'pbkdf2_sha256$100000$6468616672613230323664656d6f3031$a918132a592608b90d9797475c9b24ac96b8c2ca07daafad3012fe52b9016cd0',
    role: 'vendor',
    vendor_id: 'abu-hamdan',
    created_at: '2026-12-15T08:07:00.000Z',
  },
];

const globalDemoAuth = globalThis as typeof globalThis & {
  __madDemoUsers?: DemoUserRecord[];
};

export function getDemoUsers(env?: PagesEnv | null): DemoUserRecord[] {
  if (!globalDemoAuth.__madDemoUsers) {
    const adminPhone = getAdminWhatsAppNumber(env);
    globalDemoAuth.__madDemoUsers = DEFAULT_DEMO_USERS.map((u) => ({
      ...u,
      phone: u.id === 'usr-admin-dhafra' ? adminPhone : u.phone,
    }));
  }
  return globalDemoAuth.__madDemoUsers;
}
