'use client';

import SimulatedChip from '@/components/SimulatedChip';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  ChefHat,
  ExternalLink,
  MapPin,
  MessageCircle,
  Plus,
  QrCode,
  ShieldCheck,
  X,
  Smartphone,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { BrandLogo } from '@/components/BrandLogo';
import {
  EASE_OUT_EXPO,
  InteractiveWalletTilt,
} from '@/components/MotionPrimitives';
import { useVendorStore } from '@/context/VendorStoreContext';
import type { OrderStage } from '@/lib/types';
import {
  buildWhatsAppDeepLink,
  formatWhatsAppDisplay,
} from '@/lib/whatsapp-client';

const PUBLIC_PASS_BASE = 'https://min-al-dhafra.pages.dev/pass';

const NEXT_STAGE_MAP: Record<OrderStage, OrderStage | null> = {
  PAID: 'WHATSAPP_SENT',
  WHATSAPP_SENT: 'VENDOR_READY',
  VENDOR_READY: 'DISPATCHED',
  DISPATCHED: null,
};

const STAGE_INDEX: Record<OrderStage, number> = {
  PAID: 0,
  WHATSAPP_SENT: 1,
  VENDOR_READY: 2,
  DISPATCHED: 3,
};

interface LivePassSummary {
  id: string;
  vendor_id: string;
  pass_code: string;
  reorder_count: number;
}

export default function HomePage() {
  const {
    vendors,
    selectedVendorId,
    selectVendor,
    toggleVendorStock,
    createVendor,
    currentUser,
    activeVendor,
    vendorOrders,
    familyPayoutAed,
    activeOrdersCount,
    activeWhatsAppNumber,
    databaseMode,
    advanceOrder,
    simulateReorder,
    simulateVendorReady,
  } = useVendorStore();

  const prefersReducedMotion = useReducedMotion();
  const [liveReorderCount, setLiveReorderCount] = useState<number>(3);
  const [selectedStation, setSelectedStation] = useState<number>(1);
  const [simTyping, setSimTyping] = useState(false);
  const [simReplySent, setSimReplySent] = useState(false);
  const [showAddCompany, setShowAddCompany] = useState(false);
  const [newCompName, setNewCompName] = useState('');
  const [newCompAr, setNewCompAr] = useState('');
  const [newCompCat, setNewCompCat] = useState('Dukhoon & Dates');
  const [newCompLoc, setNewCompLoc] = useState('Liwa Oasis');
  const [newCompProduct, setNewCompProduct] = useState('');
  const [newCompPrice, setNewCompPrice] = useState('150');
  const [addCompSaving, setAddCompSaving] = useState(false);
  const [addCompMsg, setAddCompMsg] = useState<string | null>(null);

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

  // Reset compact WhatsApp simulator state when switching vendors
  useEffect(() => {
    setSimTyping(false);
    setSimReplySent(false);
  }, [activeVendor.id]);

  // Identify active order to advance on the dispatch corridor
  const activePipelineOrder = useMemo(() => {
    return (
      vendorOrders.find((o) => o.stage !== 'DISPATCHED') ??
      vendorOrders[0] ??
      null
    );
  }, [vendorOrders]);

  useEffect(() => {
    if (activePipelineOrder) {
      setSelectedStation(STAGE_INDEX[activePipelineOrder.stage]);
    }
  }, [activePipelineOrder]);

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
        key: 'PAID' as OrderStage,
        label: 'QR Scan',
        detail: 'Apple Pay (planned)',
        count: qrScanCount,
        icon: QrCode,
      },
      {
        key: 'WHATSAPP_SENT' as OrderStage,
        label: 'Artisan Ready',
        detail: 'Arabic WhatsApp ping',
        count: artisanCount,
        icon: ChefHat,
      },
      {
        key: 'VENDOR_READY' as OrderStage,
        label: 'Youth Runner',
        detail: 'Batched daily pickup',
        count: runnerCount,
        icon: Bike,
      },
      {
        key: 'DISPATCHED' as OrderStage,
        label: 'Delivered',
        detail: 'Hub to UAE doorstep',
        count: deliveredCount,
        icon: CheckCircle2,
      },
    ];
  }, [vendorOrders]);

  async function handleAdvanceCorridor() {
    if (activePipelineOrder) {
      const next = NEXT_STAGE_MAP[activePipelineOrder.stage];
      if (next) {
        advanceOrder(activePipelineOrder.id, next);
        setSelectedStation(STAGE_INDEX[next]);
        return;
      }
    }
    await simulateReorder();
    setSelectedStation(0);
  }

  function handleArtisanReadySim() {
    if (simTyping) return;
    setSimTyping(true);
    window.setTimeout(() => {
      setSimTyping(false);
      setSimReplySent(true);
      if (activePipelineOrder && activePipelineOrder.stage !== 'DISPATCHED') {
        const next = NEXT_STAGE_MAP[activePipelineOrder.stage];
        if (next) {
          advanceOrder(activePipelineOrder.id, next);
          setSelectedStation(STAGE_INDEX[next]);
          return;
        }
      }
      void simulateVendorReady();
      setSelectedStation(2);
    }, 450);
  }

  const passSerial = activeVendor.passId;
  const publicPassUrl = `${PUBLIC_PASS_BASE}?id=${encodeURIComponent(passSerial)}`;
  const localPassHref = `/pass?id=${encodeURIComponent(passSerial)}`;
  const formattedWhatsApp = formatWhatsAppDisplay(activeWhatsAppNumber);
  const whatsappReorderUrl = buildWhatsAppDeepLink(
    activeWhatsAppNumber,
    `WALLET PASS ${passSerial} | 10% Off Post-Festival Reorder | ${activeVendor.name} (SKU ${activeVendor.featuredProduct.sku}) - Min Al Dhafra`
  );
  const stampDotsFilled = Math.min(
    5,
    liveReorderCount % 5 === 0 && liveReorderCount > 0 ? 5 : liveReorderCount % 5
  );
  const progressPct = (selectedStation / 3) * 100;
  const featuredFamilyPayout = Math.round(activeVendor.featuredProduct.priceAed * 0.8);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      {/* 1. Single Clean Editorial Underline Shop Switcher (Zero Duplicate Brand H1) */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-hairline)]">
        <div
          role="tablist"
          aria-label="Select Al Dhafra productive family"
          className="flex items-center gap-6 overflow-x-auto pb-px"
        >
          {vendors.map((vendor) => {
            const isSelected = vendor.id === selectedVendorId;
            return (
              <button
                key={vendor.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => selectVendor(vendor.id)}
                className={`relative shrink-0 pb-2.5 text-left text-xs transition-colors sm:text-sm ${
                  isSelected
                    ? 'font-semibold text-[#8C2D19] dark:text-[#E4AB4F]'
                    : 'font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span className="whitespace-nowrap">{vendor.name}</span>
                {isSelected && (
                  <motion.span
                    layoutId="atelier-vendor-underline"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#8C2D19] dark:bg-[#E4AB4F]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pb-2">
          {currentUser && (
            <span className="rounded-full border border-[#8C2D19]/30 bg-[#8C2D19]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8C2D19] dark:border-[#E4AB4F]/35 dark:bg-[#E4AB4F]/15 dark:text-[#E4AB4F]">
              {currentUser.role === 'admin' ? 'Super Admin · All Companies' : 'Company Owner'}
            </span>
          )}
          {(!currentUser || currentUser.role === 'admin') && (
            <button
              type="button"
              onClick={() => {
                setShowAddCompany((v) => !v);
                setAddCompMsg(null);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-primary)] transition-colors hover:border-[#8C2D19] dark:hover:border-[#E4AB4F]"
            >
              {showAddCompany ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
              <span>{showAddCompany ? 'Close' : 'Add Company'}</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1 rounded-sm border border-dashed border-[#8C2D19]/45 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8C2D19] dark:border-[#E4AB4F]/45 dark:text-[#E4AB4F]">
            ZERO-APP · 80/10/10
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#15803D] dark:bg-[#22C55E]" />
            {databaseMode === 'neon_live' ? 'Neon Live' : 'Al Dhafra Ops'}
          </span>
          <SimulatedChip />
        </div>
      </div>

      {addCompMsg && (
        <div className="rounded-xl border border-[#15803D]/30 bg-[#15803D]/10 px-4 py-2.5 text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
          {addCompMsg}
        </div>
      )}

      {showAddCompany && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setAddCompSaving(true);
            setAddCompMsg(null);
            const res = await createVendor({
              name: newCompName,
              arabicName: newCompAr,
              category: newCompCat,
              location: newCompLoc,
              productName: newCompProduct,
              productPriceAed: Number(newCompPrice) || 150,
            });
            setAddCompSaving(false);
            if (!res.ok) {
              setAddCompMsg(res.error || 'Could not add company.');
              return;
            }
            setAddCompMsg(
              res.localOnly
                ? 'Company added in Local Demo Mode (sign in as Super Admin to save to Neon).'
                : 'New Al Dhafra company saved to Neon Postgres!'
            );
            setNewCompName('');
            setNewCompAr('');
            setNewCompProduct('');
            setShowAddCompany(false);
          }}
          className="heritage-card rounded-2xl p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-base font-semibold text-[var(--ink-primary)]">
              Add Family Company / Shop
            </h2>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
              {currentUser ? 'Saves to Neon Postgres' : 'Local Demo Preview'}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={newCompName}
              onChange={(e) => setNewCompName(e.target.value)}
              placeholder="Shop name (e.g. Al Hameli Dates)"
              className="min-h-[42px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-sm text-[var(--ink-primary)]"
            />
            <input
              type="text"
              value={newCompAr}
              onChange={(e) => setNewCompAr(e.target.value)}
              placeholder="Arabic name (optional)"
              dir="rtl"
              className="min-h-[42px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 font-arabic text-sm text-[var(--ink-primary)]"
            />
            <input
              type="text"
              value={newCompLoc}
              onChange={(e) => setNewCompLoc(e.target.value)}
              placeholder="Location (Liwa / Madinat Zayed)"
              className="min-h-[42px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-sm text-[var(--ink-primary)]"
            />
            <input
              type="text"
              value={newCompCat}
              onChange={(e) => setNewCompCat(e.target.value)}
              placeholder="Category"
              className="min-h-[42px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-sm text-[var(--ink-primary)]"
            />
            <input
              type="text"
              value={newCompProduct}
              onChange={(e) => setNewCompProduct(e.target.value)}
              placeholder="Signature product (e.g. Khalas 2kg)"
              className="min-h-[42px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 text-sm text-[var(--ink-primary)]"
            />
            <input
              type="number"
              min={10}
              max={5000}
              value={newCompPrice}
              onChange={(e) => setNewCompPrice(e.target.value)}
              placeholder="Price AED"
              className="min-h-[42px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 font-mono text-sm text-[var(--ink-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddCompany(false)}
              className="mad-btn mad-btn-ghost h-9 px-3 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addCompSaving}
              className="mad-btn mad-btn-primary h-9 px-4 text-xs"
            >
              {addCompSaving ? 'Saving…' : 'Save Company'}
            </button>
          </div>
        </form>
      )}

      {/* 2. Asymmetric 7/5 Desert Editorial Atelier Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* LEFT 7 COLS: Active Family Masthead, Dispatch Corridor, Compact 1-Line Split Bar */}
        <div className="space-y-8 lg:col-span-7">
          {/* Section A: Active Family Masthead & Inline Serif KPIs */}
          <section className="border-b border-[var(--border-hairline)] pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-secondary)]">
              <span className="inline-flex items-center gap-1">
                <MapPin
                  className="h-3.5 w-3.5 text-[#8C2D19] dark:text-[#E4AB4F]"
                  strokeWidth={1.85}
                />
                <span>{activeVendor.location}, Al Dhafra</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="provenance-stamp text-[10px] font-semibold text-[#8C2D19] dark:text-[#E4AB4F]">
                SKU {activeVendor.featuredProduct.sku}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={activeVendor.inStock !== false}
                onClick={() => void toggleVendorStock(activeVendor.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                  activeVendor.inStock !== false
                    ? 'border-[#15803D]/35 bg-[#15803D]/10 text-[#15803D] dark:border-[#4ADE80]/35 dark:bg-[#4ADE80]/15 dark:text-[#4ADE80]'
                    : 'border-[#B91C1C]/40 bg-[#B91C1C]/10 text-[#B91C1C] dark:border-[#F87171]/40 dark:bg-[#F87171]/15 dark:text-[#F87171]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    activeVendor.inStock !== false
                      ? 'bg-[#15803D] dark:bg-[#4ADE80]'
                      : 'bg-[#B91C1C] dark:bg-[#F87171]'
                  }`}
                />
                <span>
                  {activeVendor.inStock !== false ? 'In Stock' : 'Out of Stock'}
                </span>
              </button>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#15803D] dark:text-[#4ADE80]">
                <ShieldCheck className="h-3 w-3" strokeWidth={2} />
                Target Osar Muntija · ADAFSA / Mobdea
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                {activeVendor.name}
              </h1>
              <p
                lang="ar"
                dir="rtl"
                className="font-arabic text-xl font-bold text-[#8C2D19] dark:text-[#E4AB4F]"
              >
                {activeVendor.arabicName}
              </p>
            </div>
            <p className="mt-1 text-xs text-[var(--ink-secondary)] sm:text-sm">
              {activeVendor.specialty} · Featured: {activeVendor.featuredProduct.name} (AED{' '}
              {activeVendor.featuredProduct.priceAed})
            </p>

            {/* Inline Serif Figures separated by a vertical hairline */}
            <div className="mt-5 flex flex-wrap items-center gap-6 sm:gap-8">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  30d Reorders
                </p>
                <p className="mt-0.5 font-serif text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
                  <AnimatedNumber value={vendorOrders.length} />
                  <span className="ml-1.5 font-mono text-xs font-medium text-[var(--ink-muted)]">
                    ({activeOrdersCount} active)
                  </span>
                </p>
              </div>

              <div className="border-l border-[var(--border-hairline)] pl-6 sm:pl-8">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  Family Kept (80%)
                </p>
                <p className="mt-0.5 font-serif text-3xl font-bold tracking-tight text-[#8C2D19] dark:text-[#E4AB4F] sm:text-4xl">
                  AED <AnimatedNumber value={familyPayoutAed} />
                </p>
              </div>

              <div className="ml-auto">
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-1.5 border-b border-[#8C2D19] pb-0.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#8C2D19] hover:opacity-80 dark:border-[#E4AB4F] dark:text-[#E4AB4F]"
                >
                  <span>Full Ledger</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </section>

          {/* Section B: Interactive 4-Station Oasis Dispatch Corridor */}
          <section
            aria-label="Live Oasis Dispatch Corridor"
            className="border-b border-[var(--border-hairline)] pb-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C88A2E] dark:text-[#E4AB4F]">
                  Oasis Dispatch Corridor
                </p>
                <h2 className="mt-0.5 font-serif text-xl font-semibold text-[var(--ink-primary)]">
                  Homestead-to-Doorstep Pipeline
                </h2>
              </div>

              <button
                type="button"
                onClick={() => void handleAdvanceCorridor()}
                className="mad-btn mad-btn-primary rounded-xl px-4 py-2 text-xs"
              >
                <span>
                  {activePipelineOrder && activePipelineOrder.stage !== 'DISPATCHED'
                    ? `Advance ${activePipelineOrder.id}`
                    : 'Trigger New QR Order'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>

            {/* Animated Terracotta Progress Line */}
            <div className="relative mt-6">
              <div
                aria-hidden="true"
                className="relative mx-6 hidden h-[2px] bg-[var(--border-hairline)] sm:block"
              >
                <motion.div
                  initial={false}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                  className="h-full bg-[#8C2D19] dark:bg-[#E4AB4F]"
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {corridorStations.map((station, idx) => {
                  const Icon = station.icon;
                  const isActive = idx === selectedStation;
                  const isPassed = idx < selectedStation;

                  return (
                    <button
                      key={station.key}
                      type="button"
                      onClick={() => setSelectedStation(idx)}
                      className={`group flex flex-col items-start border-t-2 pt-3 text-left transition-colors ${
                        isActive
                          ? 'border-[#8C2D19] dark:border-[#E4AB4F]'
                          : isPassed
                          ? 'border-[#C88A2E]/70 dark:border-[#E4AB4F]/50'
                          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <Icon
                          className={`h-4 w-4 ${
                            isActive
                              ? 'text-[#8C2D19] dark:text-[#E4AB4F]'
                              : 'text-[var(--ink-muted)]'
                          }`}
                          strokeWidth={1.9}
                        />
                        <span className="font-mono text-sm font-bold text-[var(--ink-primary)]">
                          <AnimatedNumber value={station.count} />
                        </span>
                      </div>
                      <span className="mt-1.5 font-serif text-sm font-semibold text-[var(--ink-primary)]">
                        {station.label}
                      </span>
                      <span className="mt-0.5 text-[11px] leading-tight text-[var(--ink-muted)]">
                        {station.detail}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Section C: Clean 1-Line 80/10/10 + Buyer-Paid Courier Summary Bar */}
          <section aria-label="Unit economics summary" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--ink-primary)]">
                <span className="font-semibold text-[#8C2D19] dark:text-[#E4AB4F]">
                  80% Family
                </span>
                <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                <span>10% Youth Runner (Batched)</span>
                <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                <span>10% Platform</span>
                <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                <span className="text-[#15803D] dark:text-[#4ADE80]">
                  Buyer-Paid Courier (AED 25–30)
                </span>
              </div>
              <Link
                href="/earnings"
                className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8C2D19] hover:underline dark:text-[#E4AB4F]"
              >
                <span>Full Split &amp; Calculator →</span>
              </Link>
            </div>

            <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
              <motion.div
                initial={prefersReducedMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
                style={{ width: '80%', transformOrigin: '0% 50%' }}
                className="h-full bg-[#8C2D19] dark:bg-[#B8432A]"
              />
              <motion.div
                initial={prefersReducedMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.45, delay: 0.1, ease: EASE_OUT_EXPO }}
                style={{ width: '10%', transformOrigin: '0% 50%' }}
                className="h-full bg-[#C88A2E] dark:bg-[#E4AB4F]"
              />
              <motion.div
                initial={prefersReducedMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.4, delay: 0.18, ease: EASE_OUT_EXPO }}
                style={{ width: '10%', transformOrigin: '0% 50%' }}
                className="h-full bg-[#574E46] dark:bg-[#786D62]"
              />
            </div>
          </section>
        </div>

        {/* RIGHT 5 COLS: Dark Espresso Wallet Pass Focal Anchor + Compact Artisan WhatsApp Simulator */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:col-span-5">
          {/* Focal Anchor: 3D Pointer-Tilting Dark Espresso Wallet Pass */}
          <InteractiveWalletTilt className="rounded-[24px]">
            <section
              style={{
                background:
                  'linear-gradient(145deg, #211D1A 0%, #151210 60%, #261913 100%)',
              }}
              className="overflow-hidden rounded-[24px] border border-[#E4AB4F]/55 text-[#FAF6EE] shadow-2xl ring-1 ring-inset ring-[#E4AB4F]/20"
            >
              {/* 6px Al Sadu Top Ribbon */}
              <div aria-hidden="true" className="sadu-ribbon" />

              <div className="p-5">
                {/* Role Indicator: Buyer View */}
                <p className="mb-3 font-mono text-[10px] tracking-wide text-[#D4CCC4]">
                  Buyer View · Opens cleanly on any phone without app install
                </p>

                {/* Pass Header */}
                <div className="flex items-center justify-between gap-2.5 border-b border-[#E4AB4F]/20 pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <BrandLogo mode="dark" size="sm" />
                    <div>
                      <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#E4AB4F]">
                        Al Dhafra Wallet Pass
                      </p>
                      <p className="font-serif text-base font-semibold leading-tight text-[#FAF6EE]">
                        Min Al Dhafra{' '}
                        <span
                          lang="ar"
                          dir="rtl"
                          className="font-arabic text-sm text-[#E4AB4F]"
                        >
                          من الظفرة
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="provenance-stamp-dark bg-[#141210] text-[10px] font-semibold text-[#E4AB4F]">
                    {passSerial}
                  </span>
                </div>

                {/* Family + 5 Loyalty Stamp Dots */}
                <div className="mt-3.5 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#E4AB4F]">
                      10% Off Post-Festival Reorder
                    </p>
                    <p className="mt-0.5 font-serif text-lg font-semibold text-[#FAF6EE]">
                      {activeVendor.name}
                    </p>
                    <p className="text-[11px] text-[#D4CCC4]">
                      {activeVendor.featuredProduct.name} · AED{' '}
                      {activeVendor.featuredProduct.priceAed}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 pt-0.5">
                    <div className="flex items-center gap-1" aria-label={`${stampDotsFilled} of 5 loyalty stamps`}>
                      {[1, 2, 3, 4, 5].map((dot) => (
                        <span
                          key={dot}
                          className={`h-2.5 w-2.5 rounded-full border ${
                            dot <= stampDotsFilled
                              ? 'border-[#E4AB4F] bg-[#E4AB4F]'
                              : 'border-[#E4AB4F]/40 bg-transparent'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-[#B8AFA6]">
                      {liveReorderCount} reorders
                    </span>
                  </div>
                </div>

                {/* Crisp QR Stamp */}
                <div className="mt-4 flex flex-col items-center rounded-2xl border border-[#E4AB4F]/35 bg-[#FAF6EE] p-4 text-center text-[#1C1917]">
                  <div className="rounded-lg border border-[#1C1917]/10 bg-white p-2 shadow-sm">
                    <QRCodeSVG
                      value={publicPassUrl}
                      size={138}
                      level="M"
                      bgColor="#ffffff"
                      fgColor="#1C1917"
                    />
                  </div>
                  <p className="provenance-stamp mt-2.5 bg-white text-[10px] font-semibold text-[#8C2D19]">
                    {passSerial} · {activeVendor.featuredProduct.sku}
                  </p>
                  <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#574E46]">
                    UNSIGNED PREVIEW · WEB PASS LIVE
                  </p>
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <a
                    href={whatsappReorderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mad-btn mad-btn-whatsapp min-h-[44px] flex-1 rounded-xl px-3 text-xs"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={2} />
                    <span>WhatsApp Reorder</span>
                    <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={1.8} />
                  </a>
                  <Link
                    href={localPassHref}
                    className="mad-btn mad-btn-secondary min-h-[44px] rounded-xl border-[#E4AB4F]/40 bg-[#29241F] px-3.5 text-xs text-[#FAF6EE] hover:bg-[#352E28] hover:text-[#FAF6EE]"
                  >
                    <Smartphone className="h-4 w-4 shrink-0 text-[#E4AB4F]" strokeWidth={1.9} />
                    <span>Pass</span>
                  </Link>
                </div>
              </div>
            </section>
          </InteractiveWalletTilt>

          {/* Compact Artisan WhatsApp Simulator (clean <strong> rendering, zero raw markdown asterisks) */}
          <section
            aria-label="Compact Artisan WhatsApp Simulator"
            className="border-t border-[var(--border-hairline)] pt-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                Artisan WhatsApp Ping · {formattedWhatsApp}
              </p>
              <Link
                href="/whatsapp"
                className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8C2D19] hover:underline dark:text-[#E4AB4F]"
              >
                Full Sim →
              </Link>
            </div>

            <div className="space-y-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 text-xs">
              <div
                dir="rtl"
                lang="ar"
                className="rounded-xl rounded-tr-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-arabic text-sm leading-relaxed text-[var(--ink-primary)]"
              >
                طلب جديد لـ <strong>{activeVendor.arabicName}</strong> — نصيب
                الأسرة ٨٠٪ (AED {featuredFamilyPayout}). اضغط{' '}
                <strong className="text-[#15803D] dark:text-[#4ADE80]">
                  جاهز
                </strong>{' '}
                لإرسال المندوب.
              </div>

              <AnimatePresence mode="wait">
                {simTyping && (
                  <motion.div
                    key="typing"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="ml-auto inline-flex items-center gap-1 rounded-xl bg-[#15803D]/15 px-3 py-2"
                  >
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#15803D] dark:bg-[#4ADE80]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#15803D] [animation-delay:120ms] dark:bg-[#4ADE80]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#15803D] [animation-delay:240ms] dark:bg-[#4ADE80]" />
                  </motion.div>
                )}

                {!simTyping && simReplySent && (
                  <motion.div
                    key="reply"
                    initial={{ opacity: 0, scale: 0.96, y: 6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    dir="rtl"
                    lang="ar"
                    className="ml-auto max-w-[90%] rounded-xl rounded-tl-sm bg-[#15803D] px-3 py-2 font-arabic text-sm text-white"
                  >
                    <strong>جاهز ✓</strong> — تم إشعار مندوب شباب الظفرة للاستلام اليومي.
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={handleArtisanReadySim}
                disabled={simTyping}
                className="mad-btn mad-btn-whatsapp min-h-[42px] w-full rounded-xl px-4 text-xs"
              >
                <span dir="rtl" lang="ar" className="font-arabic text-sm">
                  [جاهز / Ready]
                </span>
                <span>— Dispatch Youth Runner</span>
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
