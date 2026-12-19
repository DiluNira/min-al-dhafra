'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { TurnstileWidget } from '@/components/TurnstileWidget';
import { useVendorStore } from '@/context/VendorStoreContext';

type AuthMode = 'login' | 'register';
type CredentialMode = 'phone' | 'email';

const TURNSTILE_SITE_KEY = (
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''
).trim();
const IS_DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

export default function LoginPage() {
  const router = useRouter();
  const { currentUser, databaseMode, refreshAuth, logout } = useVendorStore();

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [credentialMode, setCredentialMode] = useState<CredentialMode>('phone');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'vendor' | 'buyer'>('vendor');

  // Cloudflare Turnstile + replay-proof fallback challenge & legal consent state
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetSignal, setTurnstileResetSignal] = useState(0);
  const [challengePrompt, setChallengePrompt] = useState<string>('');
  const [challengeToken, setChallengeToken] = useState<string>('');
  const [challengeAnswer, setChallengeAnswer] = useState<string>('');
  const [loadingChallenge, setLoadingChallenge] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadHumanChallenge = useCallback(async () => {
    if (TURNSTILE_SITE_KEY) return;
    setLoadingChallenge(true);
    setChallengeAnswer('');
    try {
      const res = await fetch('/api/auth/challenge', { cache: 'no-store' });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        prompt?: string;
        challengeToken?: string;
      };
      if (res.ok && data.ok && data.prompt && data.challengeToken) {
        setChallengePrompt(data.prompt);
        setChallengeToken(data.challengeToken);
      } else {
        setChallengePrompt('');
        setChallengeToken('');
      }
    } catch {
      setChallengePrompt('');
      setChallengeToken('');
    } finally {
      setLoadingChallenge(false);
    }
  }, []);

  useEffect(() => {
    if (authMode === 'register' && !TURNSTILE_SITE_KEY && !challengeToken) {
      void loadHumanChallenge();
    }
  }, [authMode, challengeToken, loadHumanChallenge]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (authMode === 'register') {
      if (credentialMode === 'email') {
        if (password.trim().length < 8) {
          setErrorMsg('Password must be at least 8 characters.');
          return;
        }
        if (password !== confirmPassword) {
          setErrorMsg('Passwords do not match. Please re-enter to confirm.');
          return;
        }
      }
      if (!acceptedPrivacy) {
        setErrorMsg(
          'Please review and accept the Privacy Policy before creating an account.'
        );
        return;
      }
      if (TURNSTILE_SITE_KEY) {
        if (!turnstileToken) {
          setErrorMsg(
            'Please complete the Cloudflare Turnstile check to confirm you are a real person.'
          );
          return;
        }
      } else if (!challengeToken || !challengeAnswer.trim()) {
        setErrorMsg(
          'Please solve the human verification question to confirm you are a real person.'
        );
        return;
      }
    }

    setSubmitting(true);

    try {
      const endpoint =
        authMode === 'register' ? '/api/auth/register' : '/api/auth/login';

      const payload: Record<string, string | boolean | undefined> =
        credentialMode === 'phone'
          ? { phone: phone.trim(), pin: pin.trim() }
          : { email: email.trim(), password: password.trim() };

      if (authMode === 'register') {
        payload.name = name.trim() || 'Al Dhafra Member';
        payload.role = role;
        if (TURNSTILE_SITE_KEY) {
          payload.turnstileToken = turnstileToken;
        } else {
          payload.challengeToken = challengeToken;
          payload.challengeAnswer = challengeAnswer.trim();
        }
        payload.acceptedPrivacy = acceptedPrivacy;
        payload.website = honeypot;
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
        user?: { name: string };
      };

      if (!res.ok || !data.ok) {
        setErrorMsg(
          data.error || 'Could not complete sign in. Please check your details.'
        );
        if (authMode === 'register') {
          if (TURNSTILE_SITE_KEY) {
            setTurnstileToken('');
            setTurnstileResetSignal((n) => n + 1);
          } else {
            void loadHumanChallenge();
          }
        }
        setSubmitting(false);
        return;
      }

      await refreshAuth();
      setSuccessMsg(
        authMode === 'register'
          ? `Welcome, ${data.user?.name ?? 'Partner'}! Your account is ready.`
          : `Signed in as ${data.user?.name ?? 'Al Dhafra Partner'}.`
      );
      setPassword('');
      setConfirmPassword('');
      setPin('');
      setSubmitting(false);
      window.setTimeout(() => {
        router.push('/');
      }, 650);
    } catch {
      setErrorMsg('Network error. Please try again.');
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    setSubmitting(true);
    await logout();
    setSuccessMsg('You have been signed out.');
    setSubmitting(false);
  }

  // Strictly gate demo quick-fill: ONLY when explicitly enabled via NEXT_PUBLIC_DEMO_MODE=true,
  // NEVER on live neon_live, NEVER on the Register tab, and NEVER expose Super Admin credentials.
  const showDemoQuickFill =
    IS_DEMO_MODE && databaseMode !== 'neon_live' && authMode === 'login';

  return (
    <div className="mx-auto max-w-md space-y-6 py-2">
      {/* Centered Emblem & Heading */}
      <div className="flex flex-col items-center text-center">
        <BrandLogo mode="auto" size="lg" />
        <h1 className="mt-4 font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          {currentUser
            ? 'Your Al Dhafra Account'
            : authMode === 'login'
            ? 'Sign in to Min Al Dhafra'
            : 'Join Min Al Dhafra'}
        </h1>
        <p
          lang="ar"
          dir="rtl"
          className="mt-1 font-arabic text-base font-medium text-[#8C2D19] dark:text-[#E0A444]"
        >
          بوابة الأسر المنتجة ومندوبي الظفرة
        </p>
      </div>

      {/* Already Signed In Card */}
      {currentUser ? (
        <section className="heritage-card rounded-2xl p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#15803D]/12 text-[#15803D] dark:bg-[#16A34A]/15 dark:text-[#16A34A]">
              <CheckCircle2 className="h-6 w-6" strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-semibold text-[var(--ink-primary)]">
                {currentUser.name}
              </p>
              <p className="text-sm text-[var(--ink-secondary)]">
                {currentUser.phone || currentUser.email}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide heritage-pill-badge">
                  {currentUser.role}
                </span>
                {currentUser.role === 'admin' && (
                  <Link
                    href="/setup"
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] px-2.5 py-0.5 text-xs font-semibold text-[#8C2D19] hover:underline dark:text-[#E0A444]"
                  >
                    <Database className="h-3 w-3" />
                    <span>Admin DB Setup</span>
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-1">
            <Link
              href="/"
              className="mad-btn mad-btn-primary min-h-[52px] w-full text-base"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={submitting}
              className="mad-btn mad-btn-secondary min-h-[52px] w-full text-base"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.8} />
              <span>Sign Out</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="heritage-card rounded-2xl p-5 sm:p-6 space-y-5">
          {/* Sign In / Register Switch */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setErrorMsg(null);
              }}
              className={`mad-btn h-11 rounded-lg text-sm ${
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
                void loadHumanChallenge();
              }}
              className={`mad-btn h-11 rounded-lg text-sm ${
                authMode === 'register' ? 'mad-btn-primary' : 'mad-btn-ghost'
              }`}
            >
              <UserPlus className="h-4 w-4" strokeWidth={1.75} />
              <span>Register</span>
            </button>
          </div>

          {/* Phone + PIN vs Email + Password Switch */}
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              data-active={credentialMode === 'phone'}
              onClick={() => {
                setCredentialMode('phone');
                setErrorMsg(null);
              }}
              className="mad-btn mad-btn-ghost h-10 rounded-full px-4 text-sm"
            >
              <Phone className="h-4 w-4" strokeWidth={1.75} />
              <span>Phone + PIN</span>
            </button>
            <button
              type="button"
              data-active={credentialMode === 'email'}
              onClick={() => {
                setCredentialMode('email');
                setErrorMsg(null);
              }}
              className="mad-btn mad-btn-ghost h-10 rounded-full px-4 text-sm"
            >
              <Mail className="h-4 w-4" strokeWidth={1.75} />
              <span>Email + Password</span>
            </button>
          </div>

          {/* Non-admin Demo Quick-Fill: strictly gated behind NEXT_PUBLIC_DEMO_MODE=true & non-live DB & Sign In tab */}
          {showDemoQuickFill && (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 space-y-2.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Demo Family Accounts (Local Preview)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  {
                    label: 'Umm Saeed',
                    sub: 'Liwa Kitchen',
                    email: 'ummsaeed@minaldhafra.ae',
                  },
                  {
                    label: 'Um Rashid',
                    sub: 'Sadu Loom',
                    email: 'umrashid@minaldhafra.ae',
                  },
                  {
                    label: 'Desert Apiary',
                    sub: 'Sidr Honey',
                    email: 'apiary@minaldhafra.ae',
                  },
                ].map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setCredentialMode('email');
                      setEmail(acct.email);
                      setPassword('Dhafra2026!');
                      setErrorMsg(null);
                    }}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-left transition-colors hover:border-[#C88A2E]"
                  >
                    <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                      {acct.label}
                    </span>
                    <span className="block text-[10px] text-[var(--ink-muted)]">
                      {acct.sub}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Invisible anti-bot honeypot field */}
            <div
              aria-hidden="true"
              className="pointer-events-none fixed -left-[9999px] top-0 h-0 w-0 overflow-hidden opacity-0"
            >
              <label htmlFor="mad-website-hp">Website</label>
              <input
                id="mad-website-hp"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {authMode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Umm Saeed Al Mazrouei"
                  className="min-h-[54px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                />
              </div>
            )}

            {credentialMode === 'phone' ? (
              <>
                <div>
                  <label
                    htmlFor="auth-phone"
                    className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
                  >
                    UAE Mobile Number
                  </label>
                  <input
                    id="auth-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+971 5X XXX XXXX"
                    className="min-h-[54px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 font-mono text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-pin"
                    className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
                  >
                    PIN (4–6 digits)
                  </label>
                  <input
                    id="auth-pin"
                    type="password"
                    inputMode="numeric"
                    pattern="\d{4,6}"
                    maxLength={6}
                    required
                    value={pin}
                    onChange={(e) =>
                      setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="••••"
                    className="min-h-[54px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 font-mono text-xl tracking-[0.35em] text-[var(--ink-primary)] placeholder:tracking-normal placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="min-h-[54px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
                  >
                    {authMode === 'register'
                      ? 'Password (min 8 characters)'
                      : 'Password'}
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    minLength={authMode === 'register' ? 8 : 4}
                    autoComplete={
                      authMode === 'register'
                        ? 'new-password'
                        : 'current-password'
                    }
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      authMode === 'register'
                        ? 'At least 8 characters'
                        : 'Enter your password'
                    }
                    className="min-h-[54px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                  />
                </div>

                {authMode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-confirm-password"
                      className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
                    >
                      Confirm Password
                    </label>
                    <input
                      id="auth-confirm-password"
                      type="password"
                      minLength={8}
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className="min-h-[54px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                    />
                  </div>
                )}
              </>
            )}

            {authMode === 'register' && (
              <>
                <div>
                  <label
                    htmlFor="auth-role"
                    className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
                  >
                    Account Type
                  </label>
                  <select
                    id="auth-role"
                    value={role}
                    onChange={(e) =>
                      setRole(e.target.value as 'vendor' | 'buyer')
                    }
                    className="min-h-[52px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-base text-[var(--ink-primary)] focus:border-[#C88A2E] focus:outline-none"
                  >
                    <option value="vendor">Family Artisan (Create my own shop)</option>
                    <option value="buyer">Buyer / Festival Guest</option>
                  </select>
                </div>

                {/* Anti-Bot Verification: Cloudflare Turnstile primary, hardened replay-proof check fallback */}
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                      <ShieldCheck className="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]" />
                      <span>Human Verification</span>
                    </span>
                    {!TURNSTILE_SITE_KEY && (
                      <button
                        type="button"
                        onClick={() => void loadHumanChallenge()}
                        disabled={loadingChallenge}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#8C2D19] hover:underline dark:text-[#E0A444]"
                      >
                        <RefreshCw
                          className={`h-3 w-3 ${loadingChallenge ? 'animate-spin' : ''}`}
                        />
                        <span>New question</span>
                      </button>
                    )}
                  </div>

                  {TURNSTILE_SITE_KEY ? (
                    <TurnstileWidget
                      siteKey={TURNSTILE_SITE_KEY}
                      onToken={setTurnstileToken}
                      resetSignal={turnstileResetSignal}
                    />
                  ) : (
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="mad-human-answer"
                        className="font-mono text-sm font-semibold text-[var(--ink-primary)] shrink-0"
                      >
                        {loadingChallenge
                          ? 'Loading check…'
                          : challengePrompt || 'Tap "New question"'}
                      </label>
                      <input
                        id="mad-human-answer"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        required
                        autoComplete="off"
                        value={challengeAnswer}
                        onChange={(e) =>
                          setChallengeAnswer(
                            e.target.value.replace(/[^\d-]/g, '')
                          )
                        }
                        placeholder="Answer"
                        className="min-h-[44px] w-24 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono text-base font-semibold text-[var(--ink-primary)] focus:border-[#C88A2E] focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                {/* Mandatory Privacy Policy Consent Checkbox */}
                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--ink-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedPrivacy}
                    onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[var(--border-strong)] accent-[#8C2D19]"
                  />
                  <span>
                    I confirm I am a real person and agree to the{' '}
                    <Link
                      href="/privacy"
                      className="font-semibold text-[#8C2D19] underline underline-offset-2 dark:text-[#E0A444]"
                    >
                      Privacy Policy
                    </Link>{' '}
                    (UAE PDPL data protection notice).
                  </span>
                </label>
              </>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-[#8C2D19]/35 bg-[#8C2D19]/10 px-4 py-3 text-sm font-medium text-[#8C2D19] dark:border-[#E0A444]/40 dark:bg-[#B8432A]/15 dark:text-[#FAF8F5]"
              >
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="rounded-xl border border-[#15803D]/30 bg-[#15803D]/10 px-4 py-3 text-sm font-medium text-[#15803D] dark:text-[#4ADE80]"
              >
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mad-btn mad-btn-primary min-h-[54px] w-full text-base"
            >
              <span>
                {submitting
                  ? 'Please wait…'
                  : authMode === 'login'
                  ? 'Sign In'
                  : 'Verify & Create Account'}
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </form>
        </section>
      )}

      <div className="flex items-center justify-center text-xs font-medium text-[var(--ink-muted)]">
        <Link
          href="/privacy"
          className="underline-offset-4 transition-colors hover:text-[var(--ink-primary)] hover:underline"
        >
          Privacy Policy
        </Link>
      </div>
    </div>
  );
}
