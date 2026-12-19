import { PRODUCTION_ORIGIN, type PagesEnv } from './_lib/db';

/**
 * Architecture Note — Cloudflare Worker Isolate Memory:
 * In-memory `globalThis` structures (such as the sliding-window rate-limit
 * buckets below and the fallback webhook event buffer) are best-effort per
 * Cloudflare Worker isolate and reset on cold starts or across PoPs.
 * At production scale, persistent webhook audit logs live in Neon Postgres
 * (`whatsapp_events`) and distributed rate-limit counters move to Cloudflare KV
 * or Cloudflare WAF Rate Limiting Rules.
 */

interface MiddlewareContext {
  request: Request;
  env: PagesEnv;
  next: () => Promise<Response>;
}

interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetEpochSec: number;
  retryAfterSec: number;
}

const WINDOW_MS = 60_000;
const STRICT_LIMIT = 10; // /api/auth/* and /api/admin/*
const STANDARD_LIMIT = 60; // /api/*
const MAX_BODY_BYTES = 64 * 1024; // 64 KB
const MAX_TRACKED_KEYS = 5_000;

const SECURITY_HEADERS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(self)',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
    "frame-src 'self' https://challenges.cloudflare.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://wa.me",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '),
};

const globalRateStore = globalThis as typeof globalThis & {
  __madRateBuckets?: Map<string, number[]>;
};

function getRateBuckets(): Map<string, number[]> {
  if (!globalRateStore.__madRateBuckets) {
    globalRateStore.__madRateBuckets = new Map<string, number[]>();
  }
  return globalRateStore.__madRateBuckets;
}

export function resetRateLimiter(): void {
  globalRateStore.__madRateBuckets = new Map<string, number[]>();
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;
  const xff = request.headers.get('x-forwarded-for')?.trim();
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  return 'unknown';
}

function checkRateLimit(key: string, limit: number): RateLimitResult {
  const buckets = getRateBuckets();
  const now = Date.now();
  const cutoff = now - WINDOW_MS;

  // Bounded map eviction to prevent memory exhaustion under distributed flood
  if (buckets.size > MAX_TRACKED_KEYS) {
    for (const [k, stamps] of buckets.entries()) {
      const fresh = stamps.filter((t) => t > cutoff);
      if (fresh.length === 0) buckets.delete(k);
      else buckets.set(k, fresh);
    }
  }

  const timestamps = (buckets.get(key) ?? []).filter((t) => t > cutoff);

  if (timestamps.length >= limit) {
    const oldest = timestamps[0] ?? now;
    const resetMs = oldest + WINDOW_MS;
    const retryAfterSec = Math.max(1, Math.ceil((resetMs - now) / 1000));
    buckets.set(key, timestamps);
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetEpochSec: Math.ceil(resetMs / 1000),
      retryAfterSec,
    };
  }

  timestamps.push(now);
  buckets.set(key, timestamps);
  const oldest = timestamps[0] ?? now;
  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - timestamps.length),
    resetEpochSec: Math.ceil((oldest + WINDOW_MS) / 1000),
    retryAfterSec: 0,
  };
}

function hasPathTraversal(urlStr: string, pathname: string): boolean {
  const rawLower = urlStr.toLowerCase();
  if (
    rawLower.includes('..') ||
    rawLower.includes('%2e%2e') ||
    rawLower.includes('%2e.') ||
    rawLower.includes('.%2e')
  ) {
    return true;
  }
  try {
    const decoded = decodeURIComponent(pathname);
    if (decoded.includes('..')) return true;
  } catch {
    return true;
  }
  return false;
}

function isAllowedOrigin(request: Request, reqUrl: URL): boolean {
  const originHeader = request.headers.get('origin')?.trim();
  const refererHeader = request.headers.get('referer')?.trim();
  const candidate = originHeader || refererHeader;

  // Allow server-to-server / curl / webhook calls with no Origin or Referer
  if (!candidate) return true;

  try {
    const parsed = new URL(candidate);
    if (parsed.origin === reqUrl.origin) return true;
    if (parsed.origin === PRODUCTION_ORIGIN) return true;

    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1') {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function applySecurityHeaders(
  response: Response,
  extraHeaders?: Record<string, string>
): Response {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    headers.set(k, v);
  }
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.set(k, v);
    }
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function errorResponse(
  message: string,
  status: number,
  extraHeaders?: Record<string, string>
): Response {
  return applySecurityHeaders(
    new Response(JSON.stringify({ error: message }), {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }),
    extraHeaders
  );
}

export async function onRequest(context: MiddlewareContext): Promise<Response> {
  const { request } = context;
  const reqUrl = new URL(request.url);
  const pathname = reqUrl.pathname;
  const method = request.method.toUpperCase();

  // 1. Path traversal guard
  if (hasPathTraversal(request.url, pathname)) {
    return errorResponse('Invalid request path.', 400);
  }

  // 2. Per-IP sliding-window rate limiting on /api/* (best-effort per isolate)
  let rateHeaders: Record<string, string> | undefined;
  const isApi = pathname.startsWith('/api/');

  if (isApi && method !== 'OPTIONS') {
    const ip = getClientIp(request);
    const isStrictRoute =
      pathname.startsWith('/api/auth/') || pathname.startsWith('/api/admin/');
    const tier = isStrictRoute ? 'strict' : 'standard';
    const limit = isStrictRoute ? STRICT_LIMIT : STANDARD_LIMIT;
    const rl = checkRateLimit(`${tier}:${ip}`, limit);

    rateHeaders = {
      'X-RateLimit-Limit': String(rl.limit),
      'X-RateLimit-Remaining': String(rl.remaining),
      'X-RateLimit-Reset': String(rl.resetEpochSec),
    };

    if (!rl.allowed) {
      return errorResponse(
        'Too many requests. Please slow down and try again shortly.',
        429,
        {
          ...rateHeaders,
          'Retry-After': String(rl.retryAfterSec),
        }
      );
    }
  }

  // 3. Request hygiene & CSRF guard on state-changing API requests
  const isStateChanging =
    method === 'POST' ||
    method === 'PATCH' ||
    method === 'PUT' ||
    method === 'DELETE';

  if (isApi && isStateChanging) {
    // Strict CSRF Origin/Referer validation (exact origin, production origin, or localhost)
    if (!isAllowedOrigin(request, reqUrl)) {
      return errorResponse('Forbidden origin.', 403, rateHeaders);
    }

    // Body size guard (<= 64 KB)
    const contentLengthHeader = request.headers.get('content-length');
    if (contentLengthHeader) {
      const declared = Number(contentLengthHeader);
      if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
        return errorResponse('Payload exceeds 64 KB limit.', 413, rateHeaders);
      }
    }

    // Content-Type enforcement on POST/PATCH/PUT API requests
    if (method === 'POST' || method === 'PATCH' || method === 'PUT') {
      const ct = (request.headers.get('content-type') || '').toLowerCase();
      const allowEmptyLogout =
        pathname === '/api/auth/logout' &&
        (!contentLengthHeader || contentLengthHeader === '0');

      if (!allowEmptyLogout && !ct.includes('application/json')) {
        return errorResponse(
          'Content-Type must be application/json.',
          415,
          rateHeaders
        );
      }

      // Inspect actual UTF-8 byte length safely via clone()
      try {
        const cloned = request.clone();
        const buf = await cloned.arrayBuffer();
        if (buf.byteLength > MAX_BODY_BYTES) {
          return errorResponse(
            'Payload exceeds 64 KB limit.',
            413,
            rateHeaders
          );
        }
      } catch {
        // Ignore if body already consumed or unavailable
      }
    }
  }

  // 4. Execute downstream handler and attach security + rate-limit headers
  const response = await context.next();
  return applySecurityHeaders(response, rateHeaders);
}
