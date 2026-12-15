'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Smartphone,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useVendorStore } from '@/context/VendorStoreContext';
import { VendorProfile } from '@/lib/types';
import {
  buildWhatsAppDeepLink,
  formatWhatsAppDisplay,
} from '@/lib/whatsapp-client';
import { BrandLogo } from './BrandLogo';

interface QrWalletPreviewProps {
  vendor: VendorProfile;
}

const PUBLIC_PASS_BASE = 'https://min-al-dhafra.pages.dev/pass';

export function QrWalletPreview({ vendor }: QrWalletPreviewProps) {
  const [copied, setCopied] = useState(false);
  const { activeWhatsAppNumber } = useVendorStore();

  const livePassUrl = `${PUBLIC_PASS_BASE}?id=${encodeURIComponent(
    vendor.passId
  )}`;
  const localPassHref = `/pass?id=${encodeURIComponent(vendor.passId)}`;

  const reorderMessage = `REORDER ${vendor.featuredProduct.sku} | Pass ${vendor.passId} (${vendor.featuredProduct.name} - AED ${vendor.featuredProduct.priceAed}) - Min Al Dhafra`;
  const whatsappReorderUrl = buildWhatsAppDeepLink(
    activeWhatsAppNumber,
    reorderMessage
  );
  const formattedWhatsApp = formatWhatsAppDisplay(activeWhatsAppNumber);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(livePassUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <section className="heritage-card overflow-hidden rounded-2xl p-4 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#C88A2E] dark:text-[#E0A444]">
            Zero-App Post-Festival Reorder Bridge · {formattedWhatsApp}
          </p>
          <h2 className="mt-1 font-serif text-base font-semibold text-[var(--ink-primary)] sm:text-lg">
            QR Jar Sticker &amp; Apple / Google Wallet Pass
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Every QR code opens the live mobile Wallet Pass for {vendor.passId}{' '}
            with 1-tap WhatsApp reorder &amp; Neon stamp sync.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="heritage-pill-badge rounded-full px-3 py-1 font-mono text-[11px]">
            SKU {vendor.featuredProduct.sku}
          </span>
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="mad-btn mad-btn-secondary h-9 rounded-full px-3.5 text-xs"
          >
            {copied ? (
              <>
                <Check
                  className="h-3.5 w-3.5 text-[#15803D] dark:text-[#22C55E]"
                  strokeWidth={2}
                />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Copy Pass URL</span>
              </>
            )}
          </button>
          <Link
            href={localPassHref}
            className="mad-btn mad-btn-primary h-9 rounded-full px-3.5 text-xs"
          >
            <Smartphone className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span>Open Live Mobile Pass</span>
          </Link>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Left: Printable Archival Jar Sticker (Light provenance card) */}
        <div className="relative flex flex-col justify-between rounded-2xl border-2 border-[#C88A2E]/45 bg-[#FAF8F5] p-5 text-[#1C1917] shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <BrandLogo mode="light" size="md" />
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#786D62]">
                  {vendor.boothCode} · {vendor.location}
                </p>
                <h3 className="mt-1 font-serif text-base font-semibold text-[#1C1917]">
                  {vendor.featuredProduct.name}
                </h3>
                <p
                  lang="ar"
                  dir="rtl"
                  className="font-arabic text-sm font-semibold text-[#8C2D19]"
                >
                  {vendor.featuredProduct.arabicName}
                </p>
                <p className="mt-0.5 text-xs text-[#574E46]">
                  {vendor.name} · {vendor.featuredProduct.weight}
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-lg border border-[#C88A2E]/45 bg-[#FFFFFF] px-2.5 py-1 font-mono text-xs font-semibold text-[#8C2D19] tabular-nums">
              AED {vendor.featuredProduct.priceAed}
            </span>
          </div>

          <div className="my-4 flex flex-col items-start gap-4 rounded-xl border border-[#C88A2E]/35 bg-[#FFFFFF] p-4 sm:flex-row sm:items-center">
            <div className="shrink-0 rounded-lg border border-[#1C1917]/10 bg-white p-2 shadow-sm">
              <QRCodeSVG
                value={livePassUrl}
                size={104}
                level="M"
                bgColor="#ffffff"
                fgColor="#1C1917"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#1C1917]">
                Scan to open Mobile Wallet Pass
              </p>
              <p
                lang="ar"
                dir="rtl"
                className="mt-0.5 font-arabic text-xs font-semibold text-[#8C2D19]"
              >
                امسح الرمز لفتح بطاقة الولاء وإعادة الطلب
              </p>
              <p className="mt-1.5 text-[11px] leading-snug text-[#574E46]">
                Opens live coupon pass{' '}
                <span className="font-mono font-semibold text-[#8C2D19]">
                  {vendor.passId}
                </span>{' '}
                with 10% off post-festival reorder.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Link
                  href={localPassHref}
                  className="mad-btn mad-btn-primary h-8 rounded-lg px-3 text-[11px]"
                >
                  <Smartphone className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span>Open Live Mobile Pass</span>
                </Link>
                <a
                  href={whatsappReorderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mad-btn mad-btn-whatsapp h-8 rounded-lg px-3 text-[11px]"
                >
                  <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span>WhatsApp</span>
                  <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                </a>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#C88A2E]/45 pt-3 font-mono text-[11px]">
            <span className="font-semibold text-[#8C2D19]">
              80% direct to Al Dhafra family
            </span>
            <span className="text-[#786D62]">{vendor.featuredProduct.sku}</span>
          </div>
        </div>

        {/* Right: Deep Obsidian & Saffron Gold Apple / Google Wallet Pass */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E0A444]/40 bg-[#141210] p-5 text-[#FAF8F5] shadow-lg ring-1 ring-inset ring-[#E0A444]/15">
          <div>
            <div className="flex items-start justify-between gap-2 border-b border-[#E0A444]/20 pb-3.5">
              <div className="flex items-center gap-3">
                <BrandLogo mode="dark" size="md" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#E0A444]">
                    Al Dhafra Provenance Pass
                  </p>
                  <p className="mt-0.5 font-serif text-base font-semibold text-[#FAF8F5]">
                    Min Al Dhafra{' '}
                    <span
                      lang="ar"
                      dir="rtl"
                      className="font-arabic text-sm text-[#E0A444]"
                    >
                      من الظفرة
                    </span>
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1 rounded-full border border-[#E0A444]/35 bg-[#1E1B18] px-2.5 py-1 font-mono text-[10px] text-[#E0A444]">
                <Smartphone className="h-3 w-3" strokeWidth={1.75} />
                <span>Wallet</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3.5 text-xs">
              <div>
                <p className="text-[11px] text-[#B8AFA6]">Productive family</p>
                <p className="mt-0.5 font-medium text-[#FAF8F5]">
                  {vendor.name}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#B8AFA6]">Origin oasis</p>
                <p className="mt-0.5 font-medium text-[#FAF8F5]">
                  {vendor.location}, Al Dhafra
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#B8AFA6]">Coupon offer</p>
                <p className="mt-0.5 font-medium text-[#E0A444]">
                  10% Off Post-Festival Reorder
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#B8AFA6]">WhatsApp dispatch</p>
                <p className="mt-0.5 font-mono text-[11px] font-medium text-[#22C55E]">
                  {formattedWhatsApp}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-[#C88A2E]/35 bg-[#FAF8F5] px-4 py-3 text-[#1C1917]">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#574E46]">
                Live Mobile Pass · Dubai &amp; Abu Dhabi
              </p>
              <p className="mt-0.5 font-mono text-xs font-semibold text-[#8C2D19]">
                {vendor.passId}
              </p>
              <Link
                href={localPassHref}
                className="mad-btn mad-btn-primary mt-2 h-7 rounded-lg px-2.5 text-[10px]"
              >
                <Smartphone className="h-3 w-3" strokeWidth={1.9} />
                <span>Open Live Mobile Pass</span>
              </Link>
            </div>
            <div className="shrink-0 rounded-md border border-[#1C1917]/10 bg-white p-1.5">
              <QRCodeSVG
                value={livePassUrl}
                size={64}
                level="M"
                bgColor="#ffffff"
                fgColor="#1C1917"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
