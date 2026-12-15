'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useVendorStore } from '@/context/VendorStoreContext';
import { BRAND_ASSETS } from '@/lib/brand';
import { BrandLogo } from './BrandLogo';

type LoaderPhase = 'reveal' | 'auth' | 'exiting' | 'hidden';
type AuthMode = 'login' | 'register';
type CredentialMode = 'phone' | 'email';

/**
 * Emblem-branded ~850ms launch reveal with integrated session check (`GET /api/auth/me`).
 * - `/pass` (mobile QR Wallet Pass) bypasses the login wall so customers see their coupon immediately.
 * - All other operational routes smoothly transition into a Sign In / Create Account card when unauthenticated.
 */
export function CinematicLoader() {
  const pathname = usePathname() || '/';
  const { vendors, refreshAuth } = useVendorStore();

  const [phase, setPhase] = useState<LoaderPhase>('reveal');
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [credentialMode, setCredentialMode] = useState<CredentialMode>('phone');

  const [name, setName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'vendor' | 'runner'>('vendor');
  const [vendorId, setVendorId] = useState(vendors[0]?.id ?? 'umm-saeed');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [requestMode, setRequestMode] = useState(false);

  const bypassLoginWall =
    pathname.startsWith('/pass') || pathname.startsWith('/login');

  useEffect(() => {
    let cancelled = false;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const minRevealMs = prefersReducedMotion ? 0 : 850;

    async function checkSession() {
      if (bypassLoginWall) {
        return { authenticated: true };
      }
      try {
        const res = await fetch('/api/auth/me', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        });
        if (!res.ok) {
          return { authenticated: false };
        }
        const data = (await res.json()) as { authenticated?: boolean };
        return { authenticated: Boolean(data.authenticated) };
      } catch {
        return { authenticated: false };
      }
    }

    const revealDelay = new Promise<void>((resolve) => {
      window.setTimeout(resolve, minRevealMs);
    });

    Promise.all([revealDelay, checkSession()]).then(([, session]) => {
      if (cancelled) return;
      if (bypassLoginWall || session.authenticated) {
        if (prefersReducedMotion) {
          setPhase('hidden');
        } else {
          setPhase('exiting');
          window.setTimeout(() => {
            if (!cancelled) setPhase('hidden');
          }, 300);
        }
      } else {
        setPhase('auth');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [bypassLoginWall]);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);

    try {
      if (authMode === 'register' && requestMode) {
        const reqRes = await fetch('/api/auth/request-invite', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            role,
          }),
        });
        const reqData = (await reqRes.json().catch(() => ({}))) as {
          ok?: boolean;
          message?: string;
          error?: string;
        };
        if (!reqRes.ok || !reqData.ok) {
          setErrorMsg(reqData.error ?? 'Unable to submit invite request.');
          setSubmitting(false);
          return;
        }
        setInfoMsg(
          reqData.message ??
            'Thank you for registering — we will send your invite code after inspection.'
        );
        setSubmitting(false);
        return;
      }
      const endpoint =
        authMode === 'register' ? '/api/auth/register' : '/api/auth/login';

      const payload: Record<string, string> =
        credentialMode === 'phone'
          ? { phone: phone.trim(), pin: pin.trim() }
          : { email: email.trim(), password: password.trim() };

      if (authMode === 'register') {
        payload.name = name.trim() || 'Al Dhafra Partner';
        payload.role = role;
        payload.vendorId = vendorId;
        payload.inviteCode = inviteCode.trim();
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setErrorMsg(
          data.error || 'Unable to verify credentials. Please try again.'
        );
        setSubmitting(false);
        return;
      }

      await refreshAuth();
      setSubmitting(false);
      setPhase('exiting');
      window.setTimeout(() => {
        setPhase('hidden');
      }, 300);
    } catch {
      setErrorMsg('Network error. Please check your connection and try again.');
      setSubmitting(false);
    }
  }

  if (phase === 'hidden') return null;

  return (
    <div
      role={phase === 'auth' ? 'dialog' : 'status'}
      aria-modal={phase === 'auth' ? 'true' : undefined}
      aria-label={
        phase === 'auth'
          ? 'Sign in to Min Al Dhafra'
          : 'Loading Min Al Dhafra'
      }
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-[#FAF8F5]/95 px-4 py-8 text-[#1C1917] backdrop-blur-md transition-all duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] dark:bg-[#141210]/95 dark:text-[#FAF8F5] ${
        phase === 'exiting'
          ? 'pointer-events-none opacity-0 scale-[1.02]'
          : 'opacity-100 scale-100'
      }`}
    >
      {phase === 'auth' ? (
        <div className="cinematic-rise w-full max-w-md space-y-5">
          {/* Compact emblem header */}
          <div className="flex flex-col items-center text-center">
            <BrandLogo mode="auto" size="lg" />
            <h1 className="mt-3 font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
              {authMode === 'login'
                ? 'Sign in to Min Al Dhafra'
                : 'Create Partner Account'}
            </h1>
            <p
              lang="ar"
              dir="rtl"
              className="mt-1 font-arabic text-base font-medium text-[#8C2D19] dark:text-[#E0A444]"
            >
              بوابة الأسر المنتجة ومندوبي الظفرة
            </p>
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium heritage-pill-badge">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Protected Partner Portal</span>
            </div>
          </div>

          {/* Auth Card */}
          <section className="heritage-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMsg(null);
                }}
                className={`mad-btn h-10 rounded-lg text-sm ${
                  authMode === 'login' ? 'mad-btn-primary' : 'mad-btn-ghost'
                }`}
              >
                <KeyRound className="h-4 w-4" strokeWidth={1.75} />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setErrorMsg(null);
                }}
                className={`mad-btn h-10 rounded-lg text-sm ${
                  authMode === 'register' ? 'mad-btn-primary' : 'mad-btn-ghost'
                }`}
              >
                <UserPlus className="h-4 w-4" strokeWidth={1.75} />
                <span>Create Account</span>
              </button>
            </div>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                data-active={credentialMode === 'phone'}
                onClick={() => {
                  setCredentialMode('phone');
                  setErrorMsg(null);
                }}
                className="mad-btn mad-btn-ghost h-9 rounded-full px-3.5 text-xs sm:text-sm"
              >
                <Phone className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Phone + PIN</span>
              </button>
              <button
                type="button"
                data-active={credentialMode === 'email'}
                onClick={() => {
                  setCredentialMode('email');
                  setErrorMsg(null);
                }}
                className="mad-btn mad-btn-ghost h-9 rounded-full px-3.5 text-xs sm:text-sm"
              >
                <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Email + Password</span>
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authMode === 'register' && (
                <div>
                  <label
                    htmlFor="loader-auth-name"
                    className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Full Name
                  </label>
                  <input
                    id="loader-auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Umm Saeed Al Mazrouei"
                    className="min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                  />
                </div>
              )}

              {credentialMode === 'phone' ? (
                <>
                  <div>
                    <label
                      htmlFor="loader-auth-phone"
                      className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      UAE Mobile Number
                    </label>
                    <input
                      id="loader-auth-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+971 5X XXX XXXX"
                      className="min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 font-mono text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="loader-auth-pin"
                      className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Passcode / PIN
                    </label>
                    <input
                      id="loader-auth-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={12}
                      required
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      placeholder="••••"
                      className="min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 font-mono text-lg tracking-[0.3em] text-[var(--ink-primary)] placeholder:tracking-normal placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="loader-auth-email"
                      className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Email Address
                    </label>
                    <input
                      id="loader-auth-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@minaldhafra.ae"
                      className="min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="loader-auth-password"
                      className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Password
                    </label>
                    <input
                      id="loader-auth-password"
                      type="password"
                      autoComplete={
                        authMode === 'register'
                          ? 'new-password'
                          : 'current-password'
                      }
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                    />
                  </div>
                </>
              )}

              {authMode === 'register' && !requestMode && (
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label
                      htmlFor="loader-mad-invite-code"
                      className="block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Invite Code
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setRequestMode(true);
                        setCredentialMode('email');
                        setErrorMsg(null);
                        setInfoMsg(null);
                      }}
                      className="text-xs font-medium text-[#C88A2E] hover:underline"
                    >
                      Need an invite code?
                    </button>
                  </div>
                  <input
                    id="loader-mad-invite-code"
                    type="text"
                    required
                    autoComplete="off"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="Enter pilot invite code"
                    className="min-h-[48px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                  />
                </div>
              )}

              {authMode === 'register' && requestMode && (
                <div className="rounded-xl border border-[#C88A2E]/35 bg-[#C88A2E]/10 p-3 text-xs text-[var(--ink-secondary)] flex items-center justify-between gap-2">
                  <span>Submit your name &amp; email to request an invite code.</span>
                  <button
                    type="button"
                    onClick={() => {
                      setRequestMode(false);
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="shrink-0 font-semibold text-[#C88A2E] hover:underline"
                  >
                    Have a code?
                  </button>
                </div>
              )}

              {infoMsg && (
                <div className="rounded-xl border border-emerald-600/35 bg-emerald-500/10 p-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  {infoMsg}
                </div>
              )}

              {authMode === 'register' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="loader-auth-role"
                      className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Role
                    </label>
                    <select
                      id="loader-auth-role"
                      value={role}
                      onChange={(e) =>
                        setRole(e.target.value as 'vendor' | 'runner')
                      }
                      className="min-h-[46px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-sm text-[var(--ink-primary)] focus:border-[#C88A2E] focus:outline-none"
                    >
                      <option value="vendor">Family Artisan</option>
                      <option value="runner">Youth Runner</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="loader-auth-vendor"
                      className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                    >
                      Family Shop
                    </label>
                    <select
                      id="loader-auth-vendor"
                      value={vendorId}
                      onChange={(e) => setVendorId(e.target.value)}
                      className="min-h-[46px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-sm text-[var(--ink-primary)] focus:border-[#C88A2E] focus:outline-none"
                    >
                      {vendors.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#8C2D19]/35 bg-[#8C2D19]/10 px-3.5 py-2.5 text-xs font-medium text-[#8C2D19] dark:border-[#E0A444]/40 dark:bg-[#B8432A]/15 dark:text-[#FAF8F5]"
                >
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mad-btn mad-btn-primary min-h-[50px] w-full text-sm sm:text-base"
              >
                <span>
                  {submitting
                    ? 'Verifying…'
                    : authMode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
                </span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </form>

            <div className="mt-4 border-t border-[var(--border-subtle)] pt-3.5 text-center">
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.sessionStorage.setItem('mad_judge_preview', '1');
                  }
                  setPhase('exiting'); window.setTimeout(() => setPhase('hidden'), 260);
                }}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[var(--ink-primary)] hover:border-[#C88A2E] transition-colors"
              >
                Judges &amp; Evaluators — Inspect App (Read-Only)
              </button>
              <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
                Browse all data freely. Sign in is required to populate or edit records.
              </p>
            </div>
          </section>
        </div>
      ) : (
        /* Brand Reveal Splash (~850ms) */
        <div className="relative flex flex-col items-center justify-center">
          <div className="relative flex h-44 w-44 items-center justify-center">
            <svg
              viewBox="0 0 180 180"
              className="pointer-events-none absolute inset-0 h-full w-full"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="90"
                cy="90"
                r="82"
                className="ring-pulse stroke-[#C88A2E]/45 dark:stroke-[#E0A444]/45"
                strokeWidth="1.25"
              />
              <circle
                cx="90"
                cy="90"
                r="74"
                className="ring-pulse stroke-[#8C2D19]/35 dark:stroke-[#B8432A]/45"
                strokeWidth="1"
                strokeDasharray="3 4"
              />
              <path
                d="M36 142 V84 C36 62 56 44 90 22 C 124 44 144 62 144 84 V142"
                className="arch-draw stroke-[#C88A2E] dark:stroke-[#E0A444]"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <div className="seal-reveal relative z-10">
              <BrandLogo mode="auto" size="xl" framed={false} />
            </div>
          </div>

          <div className="cinematic-rise mt-5 flex flex-col items-center text-center">
            <div className="flex items-baseline gap-2.5">
              <span className="font-serif text-2xl font-semibold tracking-tight text-[#1C1917] dark:text-[#FAF8F5]">
                {BRAND_ASSETS.wordmarkEn}
              </span>
              <span
                lang="ar"
                dir="rtl"
                className="font-arabic text-xl font-semibold text-[#8C2D19] dark:text-[#E0A444]"
              >
                {BRAND_ASSETS.wordmarkAr}
              </span>
            </div>
            <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#786D62] dark:text-[#B8AFA6]">
              Al Dhafra Provenance · 80 / 10 / 10
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
