'use client';

import { QRCodeSVG } from 'qrcode.react';
import { Smartphone, Sparkles, Tag } from 'lucide-react';
import { VendorProfile } from '@/lib/types';

interface QrWalletPreviewProps {
  vendor: VendorProfile;
}

export function QrWalletPreview({ vendor }: QrWalletPreviewProps) {
  const reorderText = encodeURIComponent(
    `REORDER ${vendor.featuredProduct.sku} (${vendor.featuredProduct.name}) - Min Al Dhafra`
  );
  const whatsappReorderUrl = `https://wa.me/971504128891?text=${reorderText}`;

  return (
    <section className="rounded-2xl border border-[#e7e0d6] bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-1 border-b border-[#f1ebe2] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#1c1917]">
            QR Jar Sticker &amp; Apple Wallet Pass Preview
          </h2>
          <p className="text-xs text-[#57534e]">
            Zero-app reorder loop printed on every festival jar and saved to
            tourist mobile wallets
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#fef3c7] px-2.5 py-1 text-xs font-semibold text-[#b45309]">
          <Sparkles className="h-3.5 w-3.5" />
          30-Day Post-Festival Retention
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Left: Printable Jar QR Sticker */}
        <div className="flex flex-col justify-between rounded-2xl border-2 border-dashed border-[#d97706]/50 bg-[#faf6f1] p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded bg-[#7c2d12] px-2 py-0.5 text-[10px] font-bold text-white">
                <Tag className="h-3 w-3" />
                {vendor.boothCode} · {vendor.location}
              </span>
              <h3 className="mt-2 text-sm font-bold text-[#1c1917]">
                {vendor.featuredProduct.name}
              </h3>
              <p
                lang="ar"
                dir="rtl"
                className="font-arabic text-sm font-semibold text-[#7c2d12]"
              >
                {vendor.featuredProduct.arabicName}
              </p>
              <p className="mt-0.5 text-xs text-[#57534e]">
                {vendor.name} · {vendor.featuredProduct.weight}
              </p>
            </div>
            <span className="rounded-lg bg-white px-2.5 py-1 text-sm font-bold text-[#7c2d12] shadow-sm tabular-nums">
              AED {vendor.featuredProduct.priceAed}
            </span>
          </div>

          <div className="my-4 flex items-center gap-4 rounded-xl border border-[#e7e0d6] bg-white p-3.5">
            <div className="shrink-0 rounded-lg border border-[#f1ebe2] bg-white p-1.5">
              <QRCodeSVG
                value={whatsappReorderUrl}
                size={96}
                level="M"
                bgColor="#ffffff"
                fgColor="#1c1917"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#1c1917]">
                Scan to Reorder via WhatsApp
              </p>
              <p
                lang="ar"
                dir="rtl"
                className="mt-0.5 font-arabic text-xs font-semibold text-[#7c2d12]"
              >
                امسح الرمز لإعادة الطلب عبر واتساب
              </p>
              <p className="mt-1.5 text-[11px] leading-snug text-[#57534e]">
                Apple Pay checkout in 10 seconds. Ships direct from{' '}
                {vendor.location} via local youth runners.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-semibold text-[#7c2d12]">
            <span>80% Direct to Al Dhafra Family</span>
            <span className="text-[#57534e]">{vendor.featuredProduct.sku}</span>
          </div>
        </div>

        {/* Right: Mock Apple Wallet Pass */}
        <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#5c1f0b] via-[#7c2d12] to-[#9a3412] p-5 text-white shadow-md">
          <div>
            <div className="flex items-start justify-between gap-2 border-b border-white/15 pb-3">
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-[#fde68a]">
                  AL DHAFRA TASTE &amp; EXPERIENCE PASS
                </p>
                <p className="mt-0.5 text-sm font-bold text-white">
                  Min Al Dhafra{' '}
                  <span lang="ar" dir="rtl" className="font-arabic text-[#fde68a]">
                    من الظفرة
                  </span>
                </p>
              </div>
              <div className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold text-white">
                <Smartphone className="h-3 w-3" />
                Apple Wallet
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-[10px] text-amber-200/80">Productive Family</p>
                <p className="mt-0.5 font-semibold text-white">{vendor.name}</p>
              </div>
              <div>
                <p className="text-[10px] text-amber-200/80">Origin Oasis</p>
                <p className="mt-0.5 font-semibold text-white">
                  {vendor.location}, Al Dhafra
                </p>
              </div>
              <div>
                <p className="text-[10px] text-amber-200/80">Saved Item</p>
                <p className="mt-0.5 font-semibold text-white">
                  {vendor.featuredProduct.name}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-amber-200/80">Pass Status</p>
                <p className="mt-0.5 font-semibold text-[#fde68a]">
                  30-Day Reorder Active
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2.5 text-[#1c1917]">
            <div>
              <p className="text-[10px] font-semibold text-[#57534e]">
                1-Tap Reorder · Dubai &amp; Abu Dhabi
              </p>
              <p className="mt-0.5 font-mono text-xs font-bold text-[#7c2d12]">
                {vendor.passId}
              </p>
              <p className="mt-0.5 text-[10px] text-[#57534e]">
                Apple Pay + Google Wallet Ready
              </p>
            </div>
            <QRCodeSVG
              value={`https://min-al-dhafra.pages.dev/pass/${vendor.passId}`}
              size={54}
              level="L"
              bgColor="#ffffff"
              fgColor="#7c2d12"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
