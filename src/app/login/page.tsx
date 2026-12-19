'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useVendorStore } from '@/context/VendorStoreContext';

type AuthMode = 'login' | 'register';
type CredentialMode = 'phone' | 'email';

export default function LoginPage() {
  const router = useRouter();
  const { currentUser, databaseMode, vendors, refreshAuth, logout } =
    useVendorStore();

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [credentialMode, setCredentialMode] = useState<CredentialMode>('phone');

  const [name, setName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'vendor' | 'runner' | 'admin'>('vendor');
  const [vendorId, setVendorId] = useState(vendors[0]?.id ?? 'umm-saeed');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const endpoint =
        authMode === 'register' ? '/api/auth/register' : '/api/auth/login';

      const payload: Record<string, string> =
        credentialMode === 'phone'
          ? { phone: phone.trim(), pin: pin.trim() }
          : { email: email.trim(), password: password.trim() };

      if (authMode === 'register') {
        payload.name = name.trim() || 'Al Dhafra Artisan';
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
        user?: { name: string };
      };

      if (!res.ok || !data.ok) {
        setErrorMsg(
          data.error || 'Could not complete sign in. Please check your details.'
        );
        setSubmitting(false);
        return;
      }

      await refreshAuth();
      setSuccessMsg(
        authMode === 'register'
          ? `Welcome, ${data.user?.name ?? 'Partner'}! Your account is ready.`
          : `Signed in as ${data.user?.name ?? 'Al Dhafra Partner'}.`
      );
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
        <div className="mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium heritage-pill-badge">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>
            {databaseMode === 'neon_live'
              ? 'Neon Postgres · Live Session'
              : 'Edge Auth · Ready for Neon'}
          </span>
        </div>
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
              <span className="mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide heritage-pill-badge">
                {currentUser.role}
              </span>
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


          {/* Quick Multi-Tenant Demo Account Switcher */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 space-y-2.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Demo Accounts (1-Tap Fill · Multi-Tenant)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  label: 'Super Admin',
                  sub: 'All companies',
                  email: 'admin@minaldhafra.ae',
                },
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

          <form onSubmit={handleSubmit} className="space-y-4">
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
                    PIN
                  </label>
                  <input
                    id="auth-pin"
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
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
                    placeholder="name@minaldhafra.ae"
                    className="min-h-[54px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
                  >
                    Password
                  </label>
                  <input
                    id="auth-password"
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
                    className="min-h-[54px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
                  />
                </div>
              </>
            )}

              {authMode === 'register' && (
                <div>
                  <label
                    htmlFor="mad-auth-invite-code"
                    className="mb-1 block text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    Invite Code
                  </label>
                  <input
                    id="mad-auth-invite-code"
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

            {authMode === 'register' && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="auth-role"
                    className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
                  >
                    Role
                  </label>
                  <select
                    id="auth-role"
                    value={role}
                    onChange={(e) =>
                      setRole(e.target.value as 'vendor' | 'runner' | 'admin')
                    }
                    className="min-h-[52px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-base text-[var(--ink-primary)] focus:border-[#C88A2E] focus:outline-none"
                  >
                    <option value="vendor">Family Artisan</option>
                    <option value="runner">Youth Runner</option>
                    <option value="admin">Ops Admin</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="auth-vendor"
                    className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
                  >
                    Family Shop
                  </label>
                  <select
                    id="auth-vendor"
                    value={vendorId}
                    onChange={(e) => setVendorId(e.target.value)}
                    className="min-h-[52px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-base text-[var(--ink-primary)] focus:border-[#C88A2E] focus:outline-none"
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
                  : 'Create Account'}
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </form>
        </section>
      )}

      <div className="text-center">
        <Link
          href="/setup"
          className="text-xs font-medium text-[var(--ink-muted)] underline-offset-4 transition-colors hover:text-[var(--ink-primary)] hover:underline"
        >
          Team Database Setup
        </Link>
      </div>
    </div>
  );
}
