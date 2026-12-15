'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Database,
  KeyRound,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { useVendorStore } from '@/context/VendorStoreContext';
import { calculateSplit } from '@/lib/mock-data';

interface HealthStatus {
  loading: boolean;
  database: 'neon_live' | 'demo_fallback' | 'unreachable';
  timestamp: string | null;
}

interface TableCounts {
  vendors: number;
  users: number;
  orders: number;
  wallet_passes: number;
  whatsapp_events: number;
}

interface InitDbResponse {
  ok?: boolean;
  mode?: 'neon_live' | 'demo_fallback';
  counts?: TableCounts;
  message?: string;
  error?: string;
}

interface CreateOrderResponse {
  ok?: boolean;
  database?: 'neon_live' | 'demo_fallback';
  error?: string;
  order?: {
    id: string;
    vendorId: string;
    customerName: string;
    touristCity: string;
    items: string;
    totalAed: number;
    familyShareAed: number;
    runnerShareAed: number;
    platformShareAed: number;
    dataSource: string;
  };
}

export default function SetupPage() {
  const { currentUser, vendors } = useVendorStore();

  const [health, setHealth] = useState<HealthStatus>({
    loading: true,
    database: 'demo_fallback',
    timestamp: null,
  });

  // 1-Click DB Init state
  const [adminSecret, setAdminSecret] = useState('');
  const [initializing, setInitializing] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [initResult, setInitResult] = useState<InitDbResponse | null>(null);

  // Quick Real Test Order form state
  const [vendorId, setVendorId] = useState(vendors[0]?.id ?? 'umm-saeed');
  const [customerName, setCustomerName] = useState('');
  const [customerCity, setCustomerCity] = useState('Abu Dhabi');
  const [itemName, setItemName] = useState('');
  const [totalAed, setTotalAed] = useState('150');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<CreateOrderResponse | null>(
    null
  );

  const checkHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (!res.ok) {
        setHealth({ loading: false, database: 'unreachable', timestamp: null });
        return;
      }
      const data = (await res.json()) as {
        database?: 'neon_live' | 'demo_fallback';
        timestamp?: string;
      };
      setHealth({
        loading: false,
        database: data.database === 'neon_live' ? 'neon_live' : 'demo_fallback',
        timestamp: data.timestamp ?? null,
      });
    } catch {
      setHealth({ loading: false, database: 'unreachable', timestamp: null });
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  async function handleInitDb(e: FormEvent) {
    e.preventDefault();
    setInitError(null);
    setInitResult(null);
    setInitializing(true);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (adminSecret.trim()) {
        headers.Authorization = `Bearer ${adminSecret.trim()}`;
      }

      const res = await fetch('/api/admin/init-db', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({}),
      });

      const data = (await res.json().catch(() => ({}))) as InitDbResponse;
      if (!res.ok || !data.ok) {
        setInitError(
          data.error ||
            'Could not initialize database. Please sign in as an Admin or provide a valid API secret.'
        );
        setInitializing(false);
        return;
      }

      setInitResult(data);
      setInitializing(false);
      await checkHealth();
    } catch {
      setInitError('Network error while contacting /api/admin/init-db.');
      setInitializing(false);
    }
  }

  async function handleLogRealOrder(e: FormEvent) {
    e.preventDefault();
    setOrderError(null);
    setOrderResult(null);

    const parsedTotal = Number(totalAed);
    if (!Number.isFinite(parsedTotal) || parsedTotal < 1 || parsedTotal > 50_000) {
      setOrderError('Total AED must be a number between 1 and 50,000.');
      return;
    }
    if (!itemName.trim()) {
      setOrderError('Please enter an item description.');
      return;
    }

    setSubmittingOrder(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vendorId,
          customerName: customerName.trim() || 'Festival Guest',
          customerCity: customerCity.trim() || 'Abu Dhabi',
          itemName: itemName.trim(),
          totalAed: Math.round(parsedTotal),
          dataSource: 'real',
        }),
      });

      const data = (await res.json().catch(() => ({}))) as CreateOrderResponse;
      if (!res.ok || !data.ok) {
        setOrderError(data.error || 'Could not record order. Please try again.');
        setSubmittingOrder(false);
        return;
      }

      setOrderResult(data);
      setCustomerName('');
      setItemName('');
      setSubmittingOrder(false);
    } catch {
      setOrderError('Network error while posting to /api/orders.');
      setSubmittingOrder(false);
    }
  }

  const parsedPreviewTotal = Number(totalAed);
  const splitPreview =
    Number.isFinite(parsedPreviewTotal) && parsedPreviewTotal > 0
      ? calculateSplit(parsedPreviewTotal)
      : null;

  const isAdminSession = currentUser?.role === 'admin';

  return (
    <div className="mx-auto max-w-xl space-y-6 py-2">
      {/* Header & Live Health Badge */}
      <div className="flex flex-col items-center text-center">
        <BrandLogo mode="auto" size="md" />
        <h1 className="mt-4 font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          Team Database Setup
        </h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          1-click Neon Postgres initialization &amp; real Milestone 3 user test logging
        </p>

        <div className="mt-3 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold heritage-pill-badge">
          <span
            className={`h-2 w-2 rounded-full ${
              health.loading
                ? 'bg-[#C88A2E] animate-pulse'
                : health.database === 'neon_live'
                ? 'bg-[#15803D] dark:bg-[#22C55E]'
                : 'bg-[#C88A2E]'
            }`}
          />
          <Database className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>
            {health.loading
              ? 'Checking /api/health…'
              : health.database === 'neon_live'
              ? 'Neon Live'
              : health.database === 'demo_fallback'
              ? 'Demo Fallback'
              : 'Local Static Mode'}
          </span>
        </div>
      </div>

      {/* Section 1: 1-Click Neon Database Initialization */}
      <section className="heritage-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
              Initialize Neon Schema &amp; Seed Data
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Creates all 5 tables and loads idempotent baseline records safely with zero terminal commands.
            </p>
          </div>
          <Sparkles className="h-5 w-5 shrink-0 text-[#C88A2E]" strokeWidth={1.75} />
        </div>

        <form onSubmit={handleInitDb} className="space-y-4">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="setup-admin-secret"
                className="flex items-center gap-1.5 text-sm font-medium text-[var(--ink-secondary)]"
              >
                <KeyRound className="h-4 w-4" strokeWidth={1.75} />
                <span>Admin Bearer Secret</span>
              </label>
              <span className="text-xs text-[var(--ink-muted)]">
                {isAdminSession
                  ? 'Admin session active (secret optional)'
                  : 'Required if not signed in as Admin'}
              </span>
            </div>
            <input
              id="setup-admin-secret"
              type="password"
              maxLength={128}
              required={!isAdminSession}
              value={adminSecret}
              onChange={(e) => setAdminSecret(e.target.value)}
              placeholder={
                isAdminSession
                  ? 'Signed in as Admin'
                  : 'Enter AUTH_SECRET token'
              }
              className="min-h-[52px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 font-mono text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={initializing}
            className="mad-btn mad-btn-primary min-h-[56px] w-full px-5 text-base"
          >
            <Database className="h-5 w-5 shrink-0" strokeWidth={1.8} />
            <span>
              {initializing
                ? 'Initializing Neon Database…'
                : '1-Click Initialize Neon Database & Seed Data'}
            </span>
          </button>
        </form>

        {initError && (
          <div
            role="alert"
            className="rounded-xl border border-[#8C2D19]/35 bg-[#8C2D19]/10 px-4 py-3 text-sm font-medium text-[#8C2D19] dark:border-[#E0A444]/40 dark:bg-[#B8432A]/15 dark:text-[#FAF8F5]"
          >
            {initError}
          </div>
        )}

        {initResult && initResult.mode === 'neon_live' && initResult.counts && (
          <div
            role="status"
            className="rounded-xl border border-[#15803D]/30 bg-[#15803D]/10 p-4 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[#15803D] dark:text-[#4ADE80]">
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
              <span>Neon Live — Schema &amp; Seed Data Verified</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {(
                [
                  ['Vendors', initResult.counts.vendors],
                  ['Users', initResult.counts.users],
                  ['Orders', initResult.counts.orders],
                  ['Passes', initResult.counts.wallet_passes],
                  ['WA Events', initResult.counts.whatsapp_events],
                ] as const
              ).map(([label, count]) => (
                <div
                  key={label}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-center"
                >
                  <p className="font-mono text-lg font-bold tabular-nums text-[var(--ink-primary)]">
                    {count}
                  </p>
                  <p className="text-[11px] font-medium text-[var(--ink-secondary)]">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {initResult && initResult.mode === 'demo_fallback' && (
          <div
            role="status"
            className="rounded-xl border border-[#C88A2E]/40 bg-[#C88A2E]/10 px-4 py-3 text-sm text-[var(--ink-primary)] space-y-1"
          >
            <div className="flex items-center gap-2 font-semibold text-[#8C2D19] dark:text-[#E0A444]">
              <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.9} />
              <span>Demo Fallback Mode</span>
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              {initResult.message}
            </p>
          </div>
        )}
      </section>

      {/* Section 2: Log Real User Test Order (data_source: real) */}
      <section className="heritage-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
              Log Real User Test Order (
              <code className="font-mono text-sm text-[#8C2D19] dark:text-[#E0A444]">
                data_source: real
              </code>
              )
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Record live Milestone 3 user tests straight into Neon Postgres with automatic 80/10/10 split calculation.
            </p>
          </div>
          <ClipboardCheck className="h-5 w-5 shrink-0 text-[#C88A2E]" strokeWidth={1.75} />
        </div>

        <form onSubmit={handleLogRealOrder} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="test-vendor"
                className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
              >
                Vendor
              </label>
              <select
                id="test-vendor"
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value)}
                className="min-h-[50px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--ink-primary)] focus:border-[#C88A2E] focus:outline-none"
              >
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="test-customer"
                className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
              >
                Customer Name
              </label>
              <input
                id="test-customer"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Mariam Al Dhaheri"
                className="min-h-[50px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="test-city"
                className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
              >
                City
              </label>
              <input
                id="test-city"
                type="text"
                required
                value={customerCity}
                onChange={(e) => setCustomerCity(e.target.value)}
                placeholder="Abu Dhabi / Dubai / Sharjah"
                className="min-h-[50px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="test-total"
                className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
              >
                Total AED
              </label>
              <input
                id="test-total"
                type="number"
                inputMode="numeric"
                min={1}
                max={50000}
                required
                value={totalAed}
                onChange={(e) => setTotalAed(e.target.value)}
                placeholder="150"
                className="min-h-[50px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 font-mono text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="test-item"
              className="mb-1.5 block text-sm font-medium text-[var(--ink-secondary)]"
            >
              Item
            </label>
            <input
              id="test-item"
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Royal Liwa Dukhoon Refill (250g)"
              className="min-h-[50px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#C88A2E] focus:outline-none"
            />
          </div>

          {splitPreview && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs text-[var(--ink-secondary)]">
              <span>Auto 80/10/10 Split:</span>
              <span className="font-mono font-semibold text-[var(--ink-primary)]">
                Family AED {splitPreview.familyShareAed} · Runner AED{' '}
                {splitPreview.runnerShareAed} · Platform AED{' '}
                {splitPreview.platformShareAed}
              </span>
            </div>
          )}

          {orderError && (
            <div
              role="alert"
              className="rounded-xl border border-[#8C2D19]/35 bg-[#8C2D19]/10 px-4 py-3 text-sm font-medium text-[#8C2D19] dark:border-[#E0A444]/40 dark:bg-[#B8432A]/15 dark:text-[#FAF8F5]"
            >
              {orderError}
            </div>
          )}

          {orderResult?.order && (
            <div
              role="status"
              className="rounded-xl border border-[#15803D]/30 bg-[#15803D]/10 px-4 py-3 text-sm text-[#15803D] dark:text-[#4ADE80] space-y-1"
            >
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
                <span>
                  Order {orderResult.order.id} saved (
                  {orderResult.database === 'neon_live'
                    ? 'Neon Live'
                    : 'Demo Fallback'}
                  )
                </span>
              </div>
              <p className="text-xs opacity-90">
                {orderResult.order.customerName} ({orderResult.order.touristCity}) ·{' '}
                {orderResult.order.items} · AED {orderResult.order.totalAed} ·{' '}
                <span className="font-mono">
                  data_source: {orderResult.order.dataSource}
                </span>
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={submittingOrder}
            className="mad-btn mad-btn-secondary min-h-[52px] w-full px-5 text-base"
          >
            <Send className="h-4 w-4 shrink-0" strokeWidth={1.8} />
            <span>
              {submittingOrder
                ? 'Saving Real Test Order…'
                : 'Log Real User Test Order'}
            </span>
          </button>
        </form>
      </section>

      <div className="flex items-center justify-center gap-4 pt-1 text-xs text-[var(--ink-muted)]">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 underline-offset-4 hover:text-[var(--ink-primary)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
          <span>Back to Sign In</span>
        </Link>
        <span>·</span>
        <Link
          href="/orders"
          className="underline-offset-4 hover:text-[var(--ink-primary)] hover:underline"
        >
          View Orders Pipeline
        </Link>
      </div>
    </div>
  );
}
