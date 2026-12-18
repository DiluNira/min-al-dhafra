'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  ChefHat,
  ExternalLink,
  MapPin,
  MessageCircle,
  Package,
  QrCode,
  Smartphone,
  Sparkles,
  Truck,
  Wallet,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { BrandLogo } from '@/components/BrandLogo';
import {
  EASE_OUT_EXPO,
  InteractiveWalletTilt,
  StaggerItem,
  StaggerList,
} from '@/components/MotionPrimitives';
import { useVendorStore } from '@/context/VendorStoreContext';
import {
  buildWhatsAppDeepLink,
  formatWhatsAppDisplay,
} from '@/lib/whatsapp-client';

const PUBLIC_PASS_BASE = 'https://min-al-dhafra.pages.dev/pass';

const MENU_TILES = [
  {
    href: '/orders',
    title: 'Orders',
    subtitle: 'Manage customer orders',
    icon: Package,
    accentClass:
      'bg-[#8C2D19]/10 text-[#8C2D19] dark:bg-[#B8432A]/20 dark:text-[#E0A444]',
  },
  {
    href: '/pass',
    title: 'QR & Pass',
    subtitle: 'Jar sticker & Wallet pass',
    icon: QrCode,
    accentClass:
      'bg-[#C88A2E]/15 text-[#8C2D19] dark:bg-[#E0A444]/20 dark:text-[#E0A444]',
  },
  {
    href: '/runners',
    title: 'Youth Runners',
    subtitle: 'Home pickup & delivery',
    icon: Bike,
    accentClass:
      'bg-[#C88A2E]/15 text-[#8C2D19] dark:bg-[#E0A444]/20 dark:text-[#E0A444]',
  },
  {
    href: '/earnings',
    title: 'Earnings',
    subtitle: '80 / 10 / 10 payout split',
    icon: Wallet,
    accentClass:
      'bg-[#8C2D19]/10 text-[#8C2D19] dark:bg-[#B8432A]/20 dark:text-[#E0A444]',
  },
  {
    href: '/whatsapp',
    title: 'WhatsApp',
    subtitle: 'Messages & live test',
    icon: MessageCircle,
    accentClass:
      'bg-[#15803D]/12 text-[#15803D] dark:bg-[#22C55E]/15 dark:text-[#22C55E]',
  },
];

interface LivePassSummary {
  id: string;
  vendor_id: string;
  pass_code: string;
  reorder_count: number;
}

export default function HomePage() {
  const {
    activeVendor,
    vendorOrders,
    totalRevenueAed,
    familyPayoutAed,
    runnerPayoutsAed,
    platformPayoutAed,
    activeOrdersCount,
    readyCount,
    activeWhatsAppNumber,
    databaseMode,
  } = useVendorStore();

  const prefersReducedMotion = useReducedMotion();
  const [liveReorderCount, setLiveReorderCount] = useState<number>(3);
  const [selectedStation, setSelectedStation] = useState<number>(2);

  // Sync live reorder count from /api/passes for the active vendor pass
  useEffect(() => {
    let cancelled = false;
    async function loadPassCount() {
      try {
        const res = await fetch(
          `/api/passes?id=${encodeURIComponent(activeVendor.passId)}`,
          { cache: 'no-store' }
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          pass?: LivePassSummary | null;
          passes?: LivePassSummary[];
        };
        const matched =
          data.pass ??
          data.passes?.find(
            (p) =>
              p.vendor_id === activeVendor.id ||
              p.pass_code === activeVendor.passId
          );
        if (!cancelled && matched && typeof matched.reorder_count === 'number') {
          setLiveReorderCount(matched.reorder_count);
        }
      } catch {
        // Keep graceful fallback count
      }
    }
    void loadPassCount();
    return () => {
      cancelled = true;
    };
  }, [activeVendor.id, activeVendor.passId]);

  const corridorStations = useMemo(() => {
    const qrScanCount = vendorOrders.filter((o) => o.stage === 'PAID').length;
    const artisanCount = vendorOrders.filter(
      (o) => o.stage === 'WHATSAPP_SENT'
    ).length;
    const runnerCount = vendorOrders.filter(
      (o) => o.stage === 'VENDOR_READY'
    ).length;
    const deliveredCount = vendorOrders.filter(
      (o) => o.stage === 'DISPATCHED'
    ).length;

    return [
      {
        key: 'PAID',
        label: 'QR Scan',
        detail: 'Apple Pay jar scan',
        count: qrScanCount,
        icon: QrCode,
      },
      {
        key: 'WHATSAPP_SENT',
        label: 'Artisan Ready',
        detail: 'Arabic WhatsApp ping',
        count: artisanCount,
        icon: ChefHat,
      },
      {
        key: 'VENDOR_READY',
        label: 'Youth Runner',
        detail: 'Batched homestead pickup',
        count: runnerCount,
        icon: Bike,
      },
      {
        key: 'DISPATCHED',
        label: 'Delivered',
        detail: 'Hub to UAE doorstep',
        count: deliveredCount,
        icon: CheckCircle2,
      },
    ];
  }, [vendorOrders]);

  const passSerial = activeVendor.passId;
  const publicPassUrl = `${PUBLIC_PASS_BASE}?id=${encodeURIComponent(passSerial)}`;
  const localPassHref = `/pass?id=${encodeURIComponent(passSerial)}`;
  const formattedWhatsApp = formatWhatsAppDisplay(activeWhatsAppNumber);
  const whatsappReorderUrl = buildWhatsAppDeepLink(
    activeWhatsAppNumber,
    `WALLET PASS ${passSerial} | 10% Off Post-Festival Reorder | ${activeVendor.name} (SKU ${activeVendor.featuredProduct.sku}) - Min Al Dhafra`
  );

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN (lg:col-span-7): Hero, Oasis Dispatch Corridor, 80/10/10 Split Bar, Quick Tiles */}
        <div className="space-y-6 lg:col-span-7">
          {/* 1. Active Al Dhafra Productive Family Hero Card */}
          <StaggerList className="heritage-card overflow-hidden rounded-3xl p-6 pt-7 sm:p-7 sm:pt-8">
            <div aria-hidden="true" className="al-sadu-strip absolute inset-x-0 top-0" />
            <StaggerItem>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm text-[var(--ink-secondary)]">
                  <MapPin
                    className="h-4 w-4 text-[#8C2D19] dark:text-[#E0A444]"
                    strokeWidth={1.9}
                  />
                  <span>{activeVendor.location}, Al Dhafra</span>
                  <span aria-hidden="true">·</span>
                  <span className="provenance-stamp text-[10px] font-semibold text-[#8C2D19] dark:text-[#E0A444]">
                    {activeVendor.boothCode}
                  </span>
                </div>
                <span className="heritage-pill-badge inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#15803D] dark:bg-[#22C55E]" />
                  {databaseMode === 'neon_live' ? 'Neon Live' : 'Al Dhafra Ops'}
                </span>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
                <h1 className="font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                  {activeVendor.name}
                </h1>
                <p
                  lang="ar"
                  dir="rtl"
                  className="font-arabic text-lg font-semibold text-[#8C2D19] dark:text-[#E0A444]"
                >
                  {activeVendor.arabicName}
                </p>
              </div>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                {activeVendor.specialty} · Direct post-festival repeat commerce
              </p>
            </StaggerItem>

            <StaggerItem>
              <div className="mt-5 grid grid-cols-2 gap-3.5">
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 sm:p-5">
                  <p className="text-xs font-medium text-[var(--ink-secondary)] sm:text-sm">
                    Total Sales (AED)
                  </p>
                  <p className="mt-1.5 font-serif text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
                    <AnimatedNumber value={totalRevenueAed} />
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 sm:p-5">
                  <p className="text-xs font-medium text-[var(--ink-secondary)] sm:text-sm">
                    Active Orders
                  </p>
                  <p className="mt-1.5 font-serif text-3xl font-bold tracking-tight text-[#8C2D19] dark:text-[#E0A444] sm:text-4xl">
                    <AnimatedNumber value={activeOrdersCount} />
                  </p>
                </div>
              </div>
            </StaggerItem>

            <StaggerItem>
              <Link
                href="/orders"
                className="mad-btn mad-btn-primary mt-5 min-h-[52px] w-full rounded-2xl px-6 py-3 text-base"
              >
                <span>View Active Orders</span>
                <ArrowRight className="h-5 w-5" strokeWidth={2} />
              </Link>
            </StaggerItem>
          </StaggerList>

          {/* 2. Live Animated 4-Station Oasis Dispatch Corridor */}
          <section
            aria-label="Live Oasis Dispatch Corridor"
            className="heritage-card rounded-3xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C88A2E] dark:text-[#E0A444]">
                  Live Oasis Dispatch Corridor
                </p>
                <h2 className="mt-0.5 font-serif text-lg font-semibold text-[var(--ink-primary)]">
                  Homestead-to-Doorstep Pipeline
                </h2>
              </div>
              <Link
                href="/orders"
                className="font-mono text-xs font-medium text-[#8C2D19] underline-offset-4 hover:underline dark:text-[#E0A444]"
              >
                {vendorOrders.length} live orders →
              </Link>
            </div>

            {/* Animated SVG Connector Flow (Desktop & Tablet) */}
            <div className="relative mt-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-[12%] right-[12%] top-7 hidden h-6 sm:block"
              >
                <svg
                  viewBox="0 0 400 24"
                  preserveAspectRatio="none"
                  className="h-full w-full overflow-visible"
                >
                  {/* Base hairline track */}
                  <line
                    x1="0"
                    y1="12"
                    x2="400"
                    y2="12"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="text-[var(--border-hairline)]"
                  />
                  {/* Animated saffron-gold dashed corridor path */}
                  <line
                    x1="0"
                    y1="12"
                    x2="400"
                    y2="12"
                    stroke="url(#corridorGoldGrad)"
                    strokeWidth="2.5"
                    strokeDasharray="6 10"
                    strokeLinecap="round"
                    className="corridor-dash-flow"
                  />
                  <defs>
                    <linearGradient
                      id="corridorGoldGrad"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop offset="0%" stopColor="#8C2D19" />
                      <stop offset="50%" stopColor="#E0A444" />
                      <stop offset="100%" stopColor="#15803D" />
                    </linearGradient>
                  </defs>
                </svg>

                {/* GPU-composited traveling pulse dot along the corridor */}
                {!prefersReducedMotion && (
                  <motion.span
                    className="absolute left-0 top-[7px] h-2.5 w-2.5 rounded-full bg-[#E0A444] shadow-[0_0_10px_rgba(224,164,68,0.85)]"
                    animate={{
                      x: ['0%', '3900%'],
                      opacity: [0, 1, 1, 0],
                    }}
                    transition={{
                      duration: 3.4,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                  />
                )}
              </div>

              <div className="relative z-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {corridorStations.map((station, idx) => {
                  const Icon = station.icon;
                  const isHighlighted = selectedStation === idx;
                  const isDelivered = station.key === 'DISPATCHED';

                  return (
                    <button
                      key={station.key}
                      type="button"
                      onClick={() => setSelectedStation(idx)}
                      className={`heritage-card-interactive flex flex-col items-center rounded-2xl border p-3 text-center ${
                        isHighlighted
                          ? 'border-[#C88A2E] bg-[var(--bg-raised)] dark:border-[#E0A444]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)]'
                      }`}
                    >
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border ${
                          isDelivered
                            ? 'border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] text-[#15803D] dark:text-[#22C55E]'
                            : isHighlighted
                            ? 'border-[#C88A2E] bg-[#8C2D19] text-[#FAF8F5] dark:border-[#E0A444] dark:bg-[#B8432A]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[#8C2D19] dark:text-[#E0A444]'
                        }`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.9} />
                      </span>

                      <span className="mt-2 font-mono text-lg font-bold leading-none text-[var(--ink-primary)] tabular-nums">
                        <AnimatedNumber value={station.count} />
                      </span>
                      <span className="mt-1 text-xs font-semibold text-[var(--ink-primary)]">
                        {station.label}
                      </span>
                      <span className="mt-0.5 text-[10px] leading-tight text-[var(--ink-muted)]">
                        {station.detail}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. Animated 80/10/10 + Buyer-Paid Courier Split Bar */}
          <section
            aria-label="80/10/10 Provenance Split and Courier Fee"
            className="heritage-card rounded-3xl p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C88A2E] dark:text-[#E0A444]">
                  Transparent Unit Economics
                </p>
                <h2 className="mt-0.5 font-serif text-lg font-semibold text-[var(--ink-primary)]">
                  80 / 10 / 10 Product Split
                </h2>
              </div>

              {/* Separate clearly badged Buyer-Paid Inter-Emirate Courier chip */}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#15803D]/35 bg-[#15803D]/10 px-3 py-1 font-mono text-[11px] font-semibold text-[#15803D] dark:border-[#22C55E]/35 dark:bg-[#22C55E]/15 dark:text-[#4ADE80]">
                <Truck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
                <span>Buyer-Paid Inter-Emirate Courier (AED 25–30)</span>
              </span>
            </div>

            {/* Smooth Framer Motion scaleX horizontal segments */}
            <div className="mt-4 flex h-3.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)] p-0.5">
              <motion.div
                key={`split-family-${activeVendor.id}`}
                initial={prefersReducedMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
                style={{ width: '80%', transformOrigin: '0% 50%' }}
                className="h-full rounded-l-full bg-[#8C2D19] dark:bg-[#B8432A]"
                title="80% Productive Family"
              />
              <motion.div
                key={`split-runner-${activeVendor.id}`}
                initial={prefersReducedMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: 0.45,
                  delay: 0.14,
                  ease: EASE_OUT_EXPO,
                }}
                style={{ width: '10%', transformOrigin: '0% 50%' }}
                className="h-full bg-[#C88A2E] dark:bg-[#E0A444]"
                title="10% Batched Youth Runner"
              />
              <motion.div
                key={`split-ops-${activeVendor.id}`}
                initial={prefersReducedMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  duration: 0.4,
                  delay: 0.24,
                  ease: EASE_OUT_EXPO,
                }}
                style={{ width: '10%', transformOrigin: '0% 50%' }}
                className="h-full rounded-r-full bg-[#786D62] dark:bg-[#574E46]"
                title="10% Platform Ops"
              />
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-3">
              <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 sm:flex-col sm:items-start sm:gap-0.5">
                <span className="flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                  <span className="h-2 w-2 rounded-full bg-[#8C2D19] dark:bg-[#B8432A]" />
                  80% Family
                </span>
                <span className="font-mono font-semibold text-[#8C2D19] dark:text-[#E0A444] tabular-nums">
                  AED {familyPayoutAed.toLocaleString('en-US')}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 sm:flex-col sm:items-start sm:gap-0.5">
                <span className="flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                  <span className="h-2 w-2 rounded-full bg-[#C88A2E] dark:bg-[#E0A444]" />
                  10% Batched Youth Runner
                </span>
                <span className="font-mono font-semibold text-[var(--ink-primary)] tabular-nums">
                  AED {runnerPayoutsAed.toLocaleString('en-US')}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 sm:flex-col sm:items-start sm:gap-0.5">
                <span className="flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                  <span className="h-2 w-2 rounded-full bg-[#786D62] dark:bg-[#574E46]" />
                  10% Platform Ops
                </span>
                <span className="font-mono font-semibold text-[var(--ink-muted)] tabular-nums">
                  AED {platformPayoutAed.toLocaleString('en-US')}
                </span>
              </div>
            </div>
          </section>

          {/* 4. Editorial Hairline Navigation Rows */}
          <nav aria-label="Shop menu" className="heritage-card overflow-hidden rounded-3xl">
            <div className="al-sadu-strip" aria-hidden="true" />
            <StaggerList className="divide-y divide-[var(--border-hairline)]">
              {MENU_TILES.map((tile) => {
                const Icon = tile.icon;
                const badgeCount =
                  tile.href === '/orders'
                    ? activeOrdersCount
                    : tile.href === '/runners'
                    ? readyCount
                    : 0;

                return (
                  <StaggerItem key={tile.href}>
                    <Link
                      href={tile.href}
                      className="group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[var(--bg-subtle)] sm:px-6"
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span
                          aria-hidden="true"
                          className="h-7 w-[2px] shrink-0 bg-[#C88A2E]/60 transition-colors group-hover:bg-[#8C2D19] dark:bg-[#E0A444]/50 dark:group-hover:bg-[#E0A444]"
                        />
                        <Icon
                          className="h-4 w-4 shrink-0 text-[#8C2D19] dark:text-[#E0A444]"
                          strokeWidth={1.9}
                        />
                        <div className="min-w-0">
                          <p className="font-serif text-[15px] font-semibold leading-snug text-[var(--ink-primary)] sm:text-base">
                            {tile.title}
                          </p>
                          <p className="truncate text-xs text-[var(--ink-secondary)]">
                            {tile.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        {badgeCount > 0 && (
                          <span className="provenance-stamp text-[10px] font-semibold text-[#8C2D19] dark:text-[#E0A444]">
                            {badgeCount} live
                          </span>
                        )}
                        <ArrowRight
                          className="h-4 w-4 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[#8C2D19] dark:group-hover:text-[#E0A444]"
                          strokeWidth={1.85}
                        />
                      </div>
                    </Link>
                  </StaggerItem>
                );
              })}
            </StaggerList>
          </nav>
        </div>

        {/* RIGHT COLUMN (lg:col-span-5): Compact Live Interactive 3D Wallet Pass Preview */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-5">
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#C88A2E] dark:text-[#E0A444]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.85} />
              <span>Interactive Wallet Pass</span>
            </span>
            <Link
              href={localPassHref}
              className="font-mono text-[11px] font-semibold text-[#8C2D19] underline-offset-4 hover:underline dark:text-[#E0A444]"
            >
              Open Full Pass →
            </Link>
          </div>

          <InteractiveWalletTilt className="rounded-[28px]">
            <section className="overflow-hidden rounded-[28px] border border-[#E0A444]/45 bg-[#1C1917] text-[#FAF8F5] shadow-xl ring-1 ring-inset ring-[#E0A444]/20">
              {/* Top Al Sadu 4px Woven Heritage Strip */}
              <div aria-hidden="true" className="al-sadu-strip" />

              <div className="p-5">
                {/* Pass Header */}
                <div className="flex items-center justify-between gap-2.5 border-b border-[#E0A444]/20 pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <BrandLogo mode="dark" size="sm" />
                    <div>
                      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#E0A444]">
                        Al Dhafra Wallet Pass
                      </p>
                      <p className="font-serif text-base font-semibold leading-tight text-[#FAF8F5]">
                        Min Al Dhafra{' '}
                        <span
                          lang="ar"
                          dir="rtl"
                          className="font-arabic text-xs text-[#E0A444]"
                        >
                          من الظفرة
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="provenance-stamp-dark bg-[#141210] text-[10px] font-semibold text-[#E0A444]">
                    {passSerial}
                  </span>
                </div>

                {/* Offer & Family Info */}
                <div className="mt-3.5 rounded-2xl border border-[#E0A444]/30 bg-gradient-to-br from-[#8C2D19]/35 via-[#141210] to-[#141210] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#E0A444]">
                      10% Off Reorder Pass
                    </span>
                    <span className="rounded-full bg-[#E0A444]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#E0A444] tabular-nums">
                      {liveReorderCount} reorders
                    </span>
                  </div>
                  <p className="mt-1 font-serif text-base font-semibold text-[#FAF8F5]">
                    {activeVendor.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#D4CCC4]">
                    {activeVendor.featuredProduct.name} · AED{' '}
                    {activeVendor.featuredProduct.priceAed}
                  </p>
                </div>

                {/* Live Scannable QR Container */}
                <div className="mt-4 flex flex-col items-center rounded-2xl border border-[#C88A2E]/40 bg-[#FAF8F5] p-4 text-center text-[#1C1917]">
                  <div className="rounded-xl border border-[#1C1917]/10 bg-white p-2.5 shadow-sm">
                    <QRCodeSVG
                      value={publicPassUrl}
                      size={148}
                      level="M"
                      bgColor="#ffffff"
                      fgColor="#1C1917"
                    />
                  </div>
                  <p className="provenance-stamp mt-2.5 bg-white text-[10px] font-semibold text-[#8C2D19]">
                    {passSerial} · {activeVendor.featuredProduct.sku}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#574E46]">
                    Scan or tap to reorder · {formattedWhatsApp}
                  </p>
                </div>

                {/* 1-Tap WhatsApp Reorder + Full Pass Link */}
                <div className="mt-4 space-y-2">
                  <a
                    href={whatsappReorderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mad-btn mad-btn-whatsapp min-h-[46px] w-full rounded-xl px-4 text-xs sm:text-sm"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={2} />
                    <span>1-Tap WhatsApp Reorder</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                  </a>

                  <Link
                    href={localPassHref}
                    className="mad-btn mad-btn-secondary min-h-[42px] w-full rounded-xl border-[#E0A444]/35 bg-[#29241F] px-4 text-xs text-[#FAF8F5] hover:bg-[#352E28] hover:text-[#FAF8F5]"
                  >
                    <Smartphone className="h-4 w-4 shrink-0 text-[#E0A444]" strokeWidth={1.9} />
                    <span>Open Mobile Pass &amp; Stamp ({passSerial})</span>
                  </Link>
                </div>
              </div>
            </section>
          </InteractiveWalletTilt>
        </aside>
      </div>
    </div>
  );
}
