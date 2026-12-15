'use client';

import { Smartphone } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { VendorProfile } from '@/lib/types';
import { BrandLogo } from './BrandLogo';

interface QrWalletPreviewProps {
  vendor: VendorProfile;
}

export function QrWalletPreview({ vendor }: QrWalletPreviewProps) {
  const reorderText = encodeURIComponent(
    `REORDER ${vendor.featuredProduct.sku} (${vendor.featuredProduct.name}) - Min Al Dhafra`
  );
  const whatsappReorderUrl = `https://wa.me/971504128891?text=${reorderText}`;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7] p-5 sm:p-6">
      <div className="flex flex-col gap-1 border-b border-[#1f1b16]/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-medium text-[#1f1b16] sm:text-base">
            QR jar sticker &amp; Apple Wallet pass
          </h2>
          <p className="mt-0.5 text-xs text-[#5e554a]">
            Printed on every festival jar and saved to tourist mobile wallets
            for 30-day reorder
          </p>
        </div>
        <span className="font-mono text-[11px] text-[#7b7266]">
          SKU {vendor.featuredProduct.sku}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Left: Printable Archival Jar Sticker */}
        <div className="relative flex flex-col justify-between rounded-xl border border-[#1f1b16]/15 bg-[#f7f4ee] p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <BrandLogo tone="dark" size="sm" variant="mark" />
              <div>
                <p className="font-mono text-[11px] text-[#7b7266]">
                  {vendor.boothCode} · {vendor.location}
                </p>
                <h3 className="mt-1 text-sm font-medium text-[#1f1b16]">
                  {vendor.featuredProduct.name}
                </h3>
                <p
                  lang="ar"
                  dir="rtl"
                  className="font-arabic text-sm font-medium text-[#7c2d12]"
                >
                  {vendor.featuredProduct.arabicName}
                </p>
                <p className="mt-0.5 text-xs text-[#5e554a]">
                  {vendor.name} · {vendor.featuredProduct.weight}
                </p>
              </div>
            </div>
            <span className="rounded-md border border-[#1f1b16]/10 bg-[#fdfbf7] px-2.5 py-1 font-mono text-xs font-medium text-[#1f1b16] tabular-nums">
              AED {vendor.featuredProduct.priceAed}
            </span>
          </div>

          <div className="my-4 flex items-center gap-4 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] p-3.5">
            <div className="shrink-0 rounded-md border border-[#1f1b16]/10 bg-white p-1.5">
              <QRCodeSVG
                value={whatsappReorderUrl}
                size={92}
                level="M"
                bgColor="#ffffff"
                fgColor="#1f1b16"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#1f1b16]">
                Scan to reorder via WhatsApp
              </p>
              <p
                lang="ar"
                dir="rtl"
                className="mt-0.5 font-arabic text-xs font-medium text-[#7c2d12]"
              >
                امسح الرمز لإعادة الطلب عبر واتساب
              </p>
              <p className="mt-1.5 text-[11px] leading-snug text-[#5e554a]">
                Apple Pay checkout with no app install. Picked up in{' '}
                {vendor.location} by youth runners.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-dashed border-[#1f1b16]/15 pt-3 font-mono text-[11px]">
            <span className="font-medium text-[#7c2d12]">
              80% direct to Al Dhafra family
            </span>
            <span className="text-[#7b7266]">{vendor.featuredProduct.sku}</span>
          </div>
        </div>

        {/* Right: Matte Espresso Apple Wallet Pass */}
        <div className="flex flex-col justify-between rounded-xl bg-[#231612] p-5 text-[#efe9df] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
          <div>
            <div className="flex items-start justify-between gap-2 border-b border-[#efe9df]/12 pb-3.5">
              <div className="flex items-center gap-2.5">
                <BrandLogo tone="light" size="sm" />
                <div>
                  <p className="text-[11px] font-medium text-[#d6b38c]">
                    Al Dhafra taste &amp; experience pass
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-[#efe9df]">
                    Min Al Dhafra{' '}
                    <span
                      lang="ar"
                      dir="rtl"
                      className="font-arabic text-[#d6b38c]"
                    >
                      من الظفرة
                    </span>
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1 rounded-md border border-[#efe9df]/15 bg-[#efe9df]/5 px-2 py-1 font-mono text-[10px] text-[#efe9df]">
                <Smartphone className="h-3 w-3" strokeWidth={1.5} />
                <span>Wallet</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-[11px] text-[#aaa398]">Productive family</p>
                <p className="mt-0.5 font-medium text-[#efe9df]">
                  {vendor.name}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#aaa398]">Origin oasis</p>
                <p className="mt-0.5 font-medium text-[#efe9df]">
                  {vendor.location}, Al Dhafra
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#aaa398]">Saved item</p>
                <p className="mt-0.5 font-medium text-[#efe9df]">
                  {vendor.featuredProduct.name}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#aaa398]">Pass status</p>
                <p className="mt-0.5 font-medium text-[#d6b38c]">
                  30-day reorder active
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 rounded-[10px] bg-[#fdfbf7] px-3.5 py-2.5 text-[#1f1b16]">
            <div>
              <p className="text-[11px] font-medium text-[#5e554a]">
                1-tap reorder · Dubai &amp; Abu Dhabi
              </p>
              <p className="mt-0.5 font-mono text-xs font-medium text-[#7c2d12]">
                {vendor.passId}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-[#7b7266]">
                Apple Pay + Google Wallet ready
              </p>
            </div>
            <QRCodeSVG
              value={`https://min-al-dhafra.pages.dev/pass/${vendor.passId}`}
              size={52}
              level="L"
              bgColor="#fdfbf7"
              fgColor="#1f1b16"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
