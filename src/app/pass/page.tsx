'use client';

import SimulatedChip from '@/components/SimulatedChip';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  Database,
  Download,
  ImageDown,
  MessageCircle,
  Share,
  Sparkles,
  Stamp,
  Wallet,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { BrandLogo } from '@/components/BrandLogo';
import { InteractiveWalletTilt } from '@/components/MotionPrimitives';
import { useVendorStore } from '@/context/VendorStoreContext';
import {
  buildWhatsAppDeepLink,
  formatWhatsAppDisplay,
} from '@/lib/whatsapp-client';

interface LivePassData {
  id: string;
  vendor_id: string;
  pass_code: string;
  holder_phone: string;
  reorder_count: number;
  vendor_name: string;
  vendor_arabic_name: string;
  location: string;
  jar_sku: string;
  whatsapp_number: string;
  discount_text: string;
}

interface PkpassMeta {
  signed: boolean;
  missingEnvVars?: string[];
  archiveSizeBytes?: number;
}

const PUBLIC_PASS_BASE = 'https://min-al-dhafra.pages.dev/pass';
const DEFAULT_DISCOUNT = '10% Off Post-Festival Reorder';

function MobileWalletPassInner() {
  const searchParams = useSearchParams();
  const requestedId = searchParams.get('id')?.trim() || '';
  const { activeVendor, activeWhatsAppNumber } = useVendorStore();

  const qrWrapRef = useRef<HTMLDivElement | null>(null);

  const [allPasses, setAllPasses] = useState<LivePassData[]>([]);
  const [pass, setPass] = useState<LivePassData>(() => ({
    id: 'PASS-0142',
    vendor_id: activeVendor.id,
    pass_code: activeVendor.passId,
    holder_phone: '',
    reorder_count: 3,
    vendor_name: activeVendor.name,
    vendor_arabic_name: activeVendor.arabicName,
    location: activeVendor.location,
    jar_sku: activeVendor.featuredProduct.sku,
    whatsapp_number: activeWhatsAppNumber,
    discount_text: DEFAULT_DISCOUNT,
  }));
  const [dbMode, setDbMode] = useState<'neon_live' | 'demo_fallback' | 'local'>(
    'local'
  );
  const [loading, setLoading] = useState(true);

  const [stamping, setStamping] = useState(false);
  const [stampToast, setStampToast] = useState<string | null>(null);
  const [savingPng, setSavingPng] = useState(false);
  const [walletStatus, setWalletStatus] = useState<PkpassMeta | null>(null);
  const [checkingWallet, setCheckingWallet] = useState(false);
  const [showWalletGuide, setShowWalletGuide] = useState(false);

  const fetchLivePass = useCallback(
    async (idQuery: string) => {
      setLoading(true);
      try {
        const endpoint = idQuery
          ? `/api/passes?id=${encodeURIComponent(idQuery)}`
          : '/api/passes';
        const res = await fetch(endpoint, { cache: 'no-store' });
        if (!res.ok) {
          setLoading(false);
          return;
        }
        const data = (await res.json()) as {
          ok?: boolean;
          database?: 'neon_live' | 'demo_fallback';
          pass?: LivePassData | null;
          passes?: LivePassData[];
        };

        if (data.database) {
          setDbMode(data.database);
        }

        if (Array.isArray(data.passes) && data.passes.length > 0) {
          setAllPasses(data.passes);
          setPass(data.pass ?? data.passes[0]);
        } else if (idQuery) {
          // Requested ID not found — fall back to first pass in DB
          const fallbackRes = await fetch('/api/passes', { cache: 'no-store' });
          if (fallbackRes.ok) {
            const fallbackData = (await fallbackRes.json()) as {
              database?: 'neon_live' | 'demo_fallback';
              passes?: LivePassData[];
            };
            if (fallbackData.database) setDbMode(fallbackData.database);
            if (
              Array.isArray(fallbackData.passes) &&
              fallbackData.passes.length > 0
            ) {
              setAllPasses(fallbackData.passes);
              setPass(fallbackData.passes[0]);
            }
          }
        }
      } catch {
        // Stay gracefully on local fallback state
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchLivePass(requestedId);
  }, [fetchLivePass, requestedId]);

  const serial = pass.pass_code || pass.id;

  useEffect(() => {
    let cancelled = false;
    const checkSigning = async () => {
      try {
        const res = await fetch(
          `/api/passes/pkpass?id=${encodeURIComponent(serial)}&format=json`,
          { cache: 'no-store' }
        );
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          signed?: boolean;
          missingEnvVars?: string[];
          archiveSizeBytes?: number;
        };
        if (!cancelled) {
          setWalletStatus({
            signed: Boolean(data.signed),
            missingEnvVars: data.missingEnvVars,
            archiveSizeBytes: data.archiveSizeBytes,
          });
        }
      } catch {
        if (!cancelled) {
          setWalletStatus({ signed: false });
        }
      }
    };
    void checkSigning();
    return () => {
      cancelled = true;
    };
  }, [serial]);
  const passUrl = `${PUBLIC_PASS_BASE}?id=${encodeURIComponent(serial)}`;
  const targetWhatsApp = pass.whatsapp_number || activeWhatsAppNumber;
  const formattedWhatsApp = formatWhatsAppDisplay(targetWhatsApp);

  const whatsappMessage = `WALLET PASS ${serial} | ${pass.discount_text} | Reorder from ${pass.vendor_name} (SKU ${pass.jar_sku}) - Min Al Dhafra`;
  const whatsappReorderUrl = buildWhatsAppDeepLink(
    targetWhatsApp,
    whatsappMessage
  );

  const pkpassDownloadUrl = `/api/passes/pkpass?id=${encodeURIComponent(serial)}`;
  const stampProgress = Math.min(5, pass.reorder_count % 5 === 0 && pass.reorder_count > 0 ? 5 : pass.reorder_count % 5);

  // Action 2: Stamp / Redeem Coupon directly in Neon Postgres
  async function handleStampCoupon() {
    setStamping(true);
    setStampToast(null);
    try {
      const res = await fetch('/api/passes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: pass.id, passCode: serial }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        database?: 'neon_live' | 'demo_fallback';
        pass?: LivePassData;
      };
      if (res.ok && data.ok && data.pass) {
        setPass(data.pass);
        if (data.database) setDbMode(data.database);
        setAllPasses((prev) =>
          prev.map((p) => (p.id === data.pass!.id ? data.pass! : p))
        );
        setStampToast(
          `Coupon stamped! Live reorder count is now ${data.pass.reorder_count}.`
        );
      } else {
        // Offline static preview fallback
        setPass((prev) => ({ ...prev, reorder_count: prev.reorder_count + 1 }));
        setStampToast('Coupon stamped locally.');
      }
    } catch {
      setPass((prev) => ({ ...prev, reorder_count: prev.reorder_count + 1 }));
      setStampToast('Coupon stamped locally.');
    } finally {
      setStamping(false);
    }
  }

  // Action 3: Render crisp 1080x1600 Apple Wallet Pass PNG via HTML5 Canvas
  async function handleSavePng() {
    setSavingPng(true);
    try {
      const W = 1080;
      const H = 1600;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Background obsidian gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#1C1917');
      bgGrad.addColorStop(1, '#141210');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Outer saffron gold double hairline frame
      ctx.strokeStyle = 'rgba(224, 164, 68, 0.55)';
      ctx.lineWidth = 4;
      ctx.strokeRect(44, 44, W - 88, H - 88);
      ctx.strokeStyle = 'rgba(224, 164, 68, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(58, 58, W - 116, H - 116);

      // Top terracotta accent bar
      ctx.fillStyle = '#8C2D19';
      ctx.fillRect(44, 44, W - 88, 18);

      // Draw dark-mode emblem logo if loaded
      try {
        const logoImg = new Image();
        logoImg.crossOrigin = 'anonymous';
        await new Promise<void>((resolve, reject) => {
          logoImg.onload = () => resolve();
          logoImg.onerror = () => reject(new Error('logo load failed'));
          logoImg.src = '/logos/min-al-dhafra-logo-dark.png';
        });
        ctx.drawImage(logoImg, 88, 108, 128, 128);
      } catch {
        // Proceed without logo if image fails to load
      }

      // Header branding
      ctx.fillStyle = '#E0A444';
      ctx.font = '600 26px system-ui, -apple-system, sans-serif';
      ctx.fillText('APPLE WALLET COUPON PASS', 244, 146);

      ctx.fillStyle = '#FAF8F5';
      ctx.font = '700 52px Georgia, serif';
      ctx.fillText('Min Al Dhafra', 244, 206);

      ctx.fillStyle = '#E0A444';
      ctx.font = '600 32px system-ui, sans-serif';
      ctx.fillText('من الظفرة', 620, 206);

      // Divider
      ctx.strokeStyle = 'rgba(224, 164, 68, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(88, 272);
      ctx.lineTo(W - 88, 272);
      ctx.stroke();

      // Coupon Offer Banner
      ctx.fillStyle = 'rgba(140, 45, 25, 0.35)';
      ctx.fillRect(88, 308, W - 176, 132);
      ctx.strokeStyle = 'rgba(224, 164, 68, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(88, 308, W - 176, 132);

      ctx.fillStyle = '#E0A444';
      ctx.font = '600 24px monospace';
      ctx.fillText('POST-FESTIVAL LOYALTY OFFER', 124, 354);
      ctx.fillStyle = '#FAF8F5';
      ctx.font = '700 44px Georgia, serif';
      ctx.fillText(pass.discount_text, 124, 412);

      // Vendor details grid
      ctx.fillStyle = '#B8AFA6';
      ctx.font = '600 24px system-ui, sans-serif';
      ctx.fillText('PRODUCTIVE FAMILY', 88, 514);
      ctx.fillStyle = '#FAF8F5';
      ctx.font = '700 42px Georgia, serif';
      ctx.fillText(pass.vendor_name, 88, 568);

      ctx.fillStyle = '#B8AFA6';
      ctx.font = '600 24px system-ui, sans-serif';
      ctx.fillText('ORIGIN OASIS', 88, 650);
      ctx.fillStyle = '#FAF8F5';
      ctx.font = '600 34px system-ui, sans-serif';
      ctx.fillText(`${pass.location}, Al Dhafra`, 88, 696);

      ctx.fillStyle = '#B8AFA6';
      ctx.font = '600 24px system-ui, sans-serif';
      ctx.fillText('REORDER STAMPS', 640, 650);
      ctx.fillStyle = '#E0A444';
      ctx.font = '700 38px monospace';
      ctx.fillText(`${pass.reorder_count} REORDERS`, 640, 696);

      // White QR Code Container
      const qrBoxSize = 520;
      const qrBoxX = (W - qrBoxSize) / 2;
      const qrBoxY = 776;
      ctx.fillStyle = '#FAF8F5';
      ctx.fillRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize + 96);
      ctx.strokeStyle = '#C88A2E';
      ctx.lineWidth = 4;
      ctx.strokeRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize + 96);

      // Render QRCodeSVG onto canvas
      const svgEl = qrWrapRef.current?.querySelector('svg');
      if (svgEl) {
        const serialized = new XMLSerializer().serializeToString(svgEl);
        const svgBlob = new Blob([serialized], {
          type: 'image/svg+xml;charset=utf-8',
        });
        const url = URL.createObjectURL(svgBlob);
        try {
          const qrImg = new Image();
          await new Promise<void>((resolve, reject) => {
            qrImg.onload = () => resolve();
            qrImg.onerror = () => reject(new Error('qr load failed'));
            qrImg.src = url;
          });
          ctx.drawImage(qrImg, qrBoxX + 44, qrBoxY + 36, qrBoxSize - 88, qrBoxSize - 88);
        } finally {
          URL.revokeObjectURL(url);
        }
      }

      ctx.fillStyle = '#1C1917';
      ctx.font = '700 32px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(serial, W / 2, qrBoxY + qrBoxSize + 58);

      // Footer provenance
      ctx.fillStyle = '#E0A444';
      ctx.font = '600 26px monospace';
      ctx.fillText('80% DIRECT TO AL DHAFRA FAMILY · 10% YOUTH RUNNER', W / 2, 1468);
      ctx.fillStyle = '#B8AFA6';
      ctx.font = '500 24px monospace';
      ctx.fillText(`WhatsApp Reorder: ${formattedWhatsApp}`, W / 2, 1514);
      ctx.textAlign = 'start';

      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `${serial}-wallet-pass.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setSavingPng(false);
    }
  }

  // Action 4: Add to Apple Wallet (.pkpass) / Add to Home Screen
  async function handleAppleWalletClick() {
    setCheckingWallet(true);
    try {
      const res = await fetch(
        `/api/passes/pkpass?id=${encodeURIComponent(serial)}&format=json`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          signed?: boolean;
          missingEnvVars?: string[];
          archiveSizeBytes?: number;
        };
        const meta: PkpassMeta = {
          signed: Boolean(data.signed),
          missingEnvVars: data.missingEnvVars,
          archiveSizeBytes: data.archiveSizeBytes,
        };
        setWalletStatus(meta);
        if (meta.signed) {
          window.location.href = pkpassDownloadUrl;
          return;
        }
      } else {
        setWalletStatus({ signed: false });
      }
      setShowWalletGuide(true);
    } catch {
      setWalletStatus({ signed: false });
      setShowWalletGuide(true);
    } finally {
      setCheckingWallet(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-5 pb-6">
      {/* Compact Header & Live Neon Badge */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
            Mobile Wallet Pass
          </h1>
          <SimulatedChip />
          <p className="text-xs text-[var(--ink-secondary)]">
            Scan, stamp &amp; reorder direct from Al Dhafra
          </p>
        </div>
        <span className="heritage-pill-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold">
          <span
            className={`h-2 w-2 rounded-full ${
              loading
                ? 'bg-[#C88A2E] animate-pulse'
                : dbMode === 'neon_live'
                ? 'bg-[#15803D] dark:bg-[#22C55E]'
                : 'bg-[#C88A2E]'
            }`}
          />
          <Database className="h-3 w-3" strokeWidth={1.8} />
          <span>
            {loading
              ? 'Syncing…'
              : dbMode === 'neon_live'
              ? 'Neon Live'
              : 'Pass Ready'}
          </span>
        </span>
      </div>

      {/* Optional Pass Switcher when no specific ?id= is locked in */}
      {!requestedId && allPasses.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {allPasses.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPass(p);
                setStampToast(null);
              }}
              data-active={p.id === pass.id}
              className="mad-btn mad-btn-ghost shrink-0 rounded-full px-3 py-1.5 font-mono text-xs"
            >
              {p.pass_code}
            </button>
          ))}
        </div>
      )}

      {/* Authentic Apple Wallet Coupon Pass Card with pointer-reactive 3D tilt & saffron-gold foil shimmer */}
      <InteractiveWalletTilt className="rounded-[28px]">
      <section style={{ background: "linear-gradient(145deg, #211D1A 0%, #151210 60%, #261913 100%)" }} className="overflow-hidden rounded-[28px] border border-[#E4AB4F]/55 text-[#FAF6EE] shadow-xl ring-1 ring-inset ring-[#E4AB4F]/20">
        {/* Top Al Sadu 4px Woven Heritage Strip */}
        <div aria-hidden="true" className="sadu-ribbon" />

        <div className="p-5 sm:p-6">
          {/* Pass Top Bar */}
          <div className="flex items-center justify-between gap-3 border-b border-[#E0A444]/20 pb-4">
            <div className="flex items-center gap-3">
              <BrandLogo mode="dark" size="md" />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#E0A444]">
                  Al Dhafra Coupon Pass
                </p>
                <h2 className="font-serif text-lg font-semibold leading-tight text-[#FAF8F5]">
                  Min Al Dhafra{' '}
                  <span
                    lang="ar"
                    dir="rtl"
                    className="font-arabic text-sm text-[#E0A444]"
                  >
                    من الظفرة
                  </span>
                </h2>
              </div>
            </div>
            <span className="provenance-stamp-dark bg-[#141210] text-[10px] font-semibold text-[#E0A444]">
              {serial}
            </span>
          </div>

          {/* Primary Coupon Offer */}
          <div className="mt-4 rounded-2xl border border-[#E0A444]/35 bg-gradient-to-br from-[#8C2D19]/35 via-[#141210] to-[#141210] p-4">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#E0A444]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Post-Festival Loyalty Benefit</span>
            </div>
            <p className="mt-1 font-serif text-xl font-semibold text-[#FAF8F5]">
              {pass.discount_text}
            </p>
            <p className="mt-0.5 text-xs text-[#D4CCC4]">
              Valid on direct WhatsApp reorders · 80% goes directly to the family
            </p>
          </div>

          {/* Live Vendor & Stamp Counter Grid */}
          <div className="mt-4 grid grid-cols-2 gap-3.5 text-sm">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#B8AFA6]">
                Productive Family
              </p>
              <p className="mt-0.5 font-semibold text-[#FAF8F5]">
                {pass.vendor_name}
              </p>
              <p
                lang="ar"
                dir="rtl"
                className="font-arabic text-xs text-[#E0A444]"
              >
                {pass.vendor_arabic_name}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#B8AFA6]">
                Origin Oasis
              </p>
              <p className="mt-0.5 font-semibold text-[#FAF8F5]">
                {pass.location}, Al Dhafra
              </p>
              <p className="provenance-stamp-dark mt-1 bg-[#141210] text-[10px] font-semibold text-[#E0A444]">
                SKU {pass.jar_sku}
              </p>
            </div>
          </div>

          {/* Live Neon Stamp Progress */}
          <div className="mt-4 rounded-2xl border border-[#E0A444]/20 bg-[#141210] px-4 py-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono uppercase tracking-wider text-[#B8AFA6]">
                Live Reorder Stamps
              </span>
              <span className="font-mono font-semibold text-[#E0A444] tabular-nums">
                {pass.reorder_count} total
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((n) => {
                const filled = n <= stampProgress;
                return (
                  <div
                    key={n}
                    className={`flex h-9 items-center justify-center rounded-xl border font-mono text-xs font-semibold transition-all ${
                      filled
                        ? 'border-[#E0A444] bg-[#8C2D19]/60 text-[#FAF8F5]'
                        : 'border-[#E0A444]/20 bg-[#1C1917] text-[#786D62]'
                    }`}
                  >
                    {filled ? '✓' : n}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scannable QR Code Container */}
          <div className="mt-5 flex flex-col items-center rounded-2xl border border-[#C88A2E]/40 bg-[#FAF8F5] p-5 text-center text-[#1C1917]">
            <div
              ref={qrWrapRef}
              className="rounded-xl border border-[#1C1917]/10 bg-white p-3 shadow-sm"
            >
              <QRCodeSVG
                value={passUrl}
                size={188}
                level="M"
                bgColor="#ffffff"
                fgColor="#1C1917"
              />
            </div>
            <p className="mt-3 font-mono text-xs font-semibold text-[#8C2D19]">
              {serial}
            </p>
            <p className="mt-0.5 text-[11px] text-[#574E46]">
              Scan to open live mobile pass · {formattedWhatsApp}
            </p>
          </div>
        </div>
      </section>
      </InteractiveWalletTilt>

      {/* Live Stamp Confirmation Toast */}
      {stampToast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-[#15803D]/35 bg-[#15803D]/10 px-4 py-3 text-sm font-medium text-[#15803D] dark:text-[#4ADE80]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span>{stampToast}</span>
        </div>
      )}

      {/* Primary Working Demo Actions: 1-Tap QR WhatsApp Reorder + Save Pass Card PNG + Live Stamp */}
      <div className="space-y-2.5">
        {/* 1. 1-Tap WhatsApp Reorder */}
        <a
          href={whatsappReorderUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mad-btn mad-btn-whatsapp min-h-[54px] w-full rounded-2xl px-5 text-base"
        >
          <MessageCircle className="h-5 w-5 shrink-0" strokeWidth={2} />
          <span>1-Tap QR WhatsApp Reorder</span>
        </a>

        {/* 2. Save Pass Card PNG (Primary offline/mobile wallet artifact) */}
        <button
          type="button"
          onClick={() => void handleSavePng()}
          disabled={savingPng}
          className="mad-btn mad-btn-primary min-h-[54px] w-full rounded-2xl px-5 text-base"
        >
          <ImageDown className="h-5 w-5 shrink-0" strokeWidth={1.9} />
          <span>
            {savingPng ? 'Rendering Pass PNG…' : 'Save Pass Card PNG'}
          </span>
        </button>

        {/* 3. Stamp / Redeem Coupon (Live DB) */}
        <button
          type="button"
          onClick={() => void handleStampCoupon()}
          disabled={stamping}
          className="mad-btn mad-btn-secondary min-h-[50px] w-full rounded-2xl px-5 text-sm"
        >
          <Stamp className="h-4 w-4 shrink-0" strokeWidth={1.9} />
          <span>
            {stamping
              ? 'Syncing Stamp to Neon…'
              : 'Stamp / Redeem Coupon (Live DB)'}
          </span>
        </button>

        {/* 4. Apple Wallet (.pkpass) — Clearly badged as Unsigned Preview when signing.signed === false */}
        {walletStatus?.signed ? (
          <button
            type="button"
            onClick={() => void handleAppleWalletClick()}
            disabled={checkingWallet}
            className="mad-btn mad-btn-secondary min-h-[50px] w-full rounded-2xl px-4 text-sm"
          >
            <Wallet className="h-4 w-4 shrink-0" strokeWidth={1.9} />
            <span>
              {checkingWallet ? 'Checking Pass…' : 'Add to Apple Wallet (.pkpass)'}
            </span>
          </button>
        ) : (
          <div className="rounded-2xl border border-[#C88A2E]/35 bg-[var(--bg-subtle)] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)]">
                <Wallet className="h-4 w-4 text-[#C88A2E]" strokeWidth={1.9} />
                <span>Apple Wallet (.pkpass)</span>
              </div>
              <span className="rounded-full border border-[#C88A2E]/40 bg-[#C88A2E]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#8C2D19] dark:text-[#E0A444]">
                Unsigned Preview
              </span>
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--ink-secondary)]">
              Unsigned Preview (requires Apple Pass Type ID certificate for iOS
              Wallet). Use the Mobile Web Pass above, 1-Tap QR WhatsApp Reorder,
              or Save Pass Card PNG for instant phone demos.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => setShowWalletGuide((prev) => !prev)}
                className="mad-btn mad-btn-secondary h-9 flex-1 rounded-xl px-3 text-xs"
              >
                <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
                <span>
                  {showWalletGuide
                    ? 'Hide Unsigned Preview Options'
                    : 'Inspect Unsigned .pkpass Preview'}
                </span>
              </button>
              <div className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-center text-[11px] font-medium text-[var(--ink-primary)]">
                <Share className="h-3.5 w-3.5 shrink-0 text-[#C88A2E]" strokeWidth={1.9} />
                <span>Share → Add to Home Screen</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Optional developer download for Unsigned Preview archive */}
      {showWalletGuide && !walletStatus?.signed && (
        <section className="heritage-card rounded-2xl p-4 space-y-2.5 text-xs">
          <p className="leading-relaxed text-[var(--ink-secondary)]">
            For technical inspection on desktop, you can download the spec-valid
            ZIP archive (<code className="font-mono">pass.json</code> +{' '}
            <code className="font-mono">manifest.json</code>). iOS Safari
            requires a signed Apple Pass Type ID certificate to import into
            Apple Wallet.
          </p>
          <a
            href={pkpassDownloadUrl}
            download={`${serial}-unsigned-preview.pkpass`}
            className="mad-btn mad-btn-secondary h-10 w-full rounded-xl px-3 text-xs"
          >
            <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
            <span>Download Unsigned Preview (.pkpass ZIP)</span>
          </a>
        </section>
      )}
    </div>
  );
}

export default function PassPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md py-12 text-center text-sm text-[var(--ink-secondary)]">
          Loading Min Al Dhafra Wallet Pass…
        </div>
      }
    >
      <MobileWalletPassInner />
    </Suspense>
  );
}
