'use client';

import { useState } from 'react';
import { MessageCircle, QrCode, Smartphone } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { BrandLogo } from '@/components/BrandLogo';
import { useVendorStore } from '@/context/VendorStoreContext';
import {
  buildWhatsAppDeepLink,
  formatWhatsAppDisplay,
} from '@/lib/whatsapp-client';

type PassTab = 'sticker' | 'wallet';

export default function PassPage() {
  const { activeVendor, activeWhatsAppNumber } = useVendorStore();
  const [activeTab, setActiveTab] = useState<PassTab>('sticker');

  const formattedWhatsApp = formatWhatsAppDisplay(activeWhatsAppNumber);

  const stickerMessage = `REORDER ${activeVendor.featuredProduct.sku} | Pass ${activeVendor.passId} (${activeVendor.featuredProduct.name} - AED ${activeVendor.featuredProduct.priceAed}) - Min Al Dhafra`;
  const stickerWhatsAppUrl = buildWhatsAppDeepLink(
    activeWhatsAppNumber,
    stickerMessage
  );

  const walletMessage = `WALLET PASS ${activeVendor.passId} | Reorder ${activeVendor.featuredProduct.sku} (${activeVendor.featuredProduct.name}) from ${activeVendor.name}`;
  const walletWhatsAppUrl = buildWhatsAppDeepLink(
    activeWhatsAppNumber,
    walletMessage
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
          QR &amp; Customer Pass
        </h1>
        <p className="mt-1 text-base text-[var(--ink-secondary)]">
          Customers scan this code to reorder from {activeVendor.name} on
          WhatsApp.
        </p>
      </div>

      {/* Simple 2-tab switcher — shows ONLY ONE card at a time */}
      <div
        role="tablist"
        aria-label="Choose QR card view"
        className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sticker'}
          onClick={() => setActiveTab('sticker')}
          className={`mad-btn min-h-[52px] rounded-xl px-3 text-sm sm:text-base ${
            activeTab === 'sticker' ? 'mad-btn-primary' : 'mad-btn-ghost'
          }`}
        >
          <QrCode className="h-4 w-4 shrink-0" strokeWidth={1.9} />
          <span>Jar QR Sticker</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'wallet'}
          onClick={() => setActiveTab('wallet')}
          className={`mad-btn min-h-[52px] rounded-xl px-3 text-sm sm:text-base ${
            activeTab === 'wallet' ? 'mad-btn-primary' : 'mad-btn-ghost'
          }`}
        >
          <Smartphone className="h-4 w-4 shrink-0" strokeWidth={1.9} />
          <span>Customer Wallet Pass</span>
        </button>
      </div>

      {/* View 1: Printable Jar QR Sticker */}
      {activeTab === 'sticker' ? (
        <section className="rounded-3xl border-2 border-[#C88A2E]/45 bg-[#FAF8F5] p-6 text-[#1C1917] shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <BrandLogo mode="light" size="md" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#574E46]">
                {activeVendor.name} · {activeVendor.location}
              </p>
              <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                {activeVendor.featuredProduct.name}
              </h2>
              <p
                lang="ar"
                dir="rtl"
                className="font-arabic text-base font-semibold text-[#8C2D19]"
              >
                {activeVendor.featuredProduct.arabicName}
              </p>
            </div>
          </div>

          <div className="my-6 flex flex-col items-center rounded-2xl border border-[#C88A2E]/35 bg-[#FFFFFF] p-6 text-center">
            <div className="rounded-xl border border-[#1C1917]/10 bg-white p-3 shadow-sm">
              <QRCodeSVG
                value={stickerWhatsAppUrl}
                size={200}
                level="M"
                bgColor="#ffffff"
                fgColor="#1C1917"
              />
            </div>

            <p className="mt-4 text-base font-semibold text-[#1C1917]">
              Scan with your phone camera to reorder
            </p>
            <p
              lang="ar"
              dir="rtl"
              className="mt-1 font-arabic text-base font-semibold text-[#8C2D19]"
            >
              امسح الرمز لإعادة الطلب عبر واتساب
            </p>
            <p className="mt-2 font-mono text-sm text-[#574E46]">
              WhatsApp: {formattedWhatsApp} · AED{' '}
              {activeVendor.featuredProduct.priceAed}
            </p>
          </div>

          <a
            href={stickerWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mad-btn mad-btn-whatsapp min-h-[56px] w-full rounded-2xl px-6 text-base"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={2} />
            <span>Open in WhatsApp</span>
          </a>
        </section>
      ) : (
        /* View 2: Customer Wallet Pass */
        <section className="rounded-3xl border border-[#E0A444]/40 bg-[#141210] p-6 text-[#FAF8F5] shadow-lg ring-1 ring-inset ring-[#E0A444]/15 sm:p-8">
          <div className="flex items-center justify-between gap-3 border-b border-[#E0A444]/20 pb-5">
            <div className="flex items-center gap-3">
              <BrandLogo mode="dark" size="md" />
              <div>
                <p className="text-sm text-[#E0A444]">Customer Wallet Pass</p>
                <h2 className="font-serif text-xl font-semibold text-[#FAF8F5]">
                  Min Al Dhafra{' '}
                  <span
                    lang="ar"
                    dir="rtl"
                    className="font-arabic text-base text-[#E0A444]"
                  >
                    من الظفرة
                  </span>
                </h2>
              </div>
            </div>
            <span className="rounded-full border border-[#E0A444]/35 bg-[#1E1B18] px-3 py-1 font-mono text-xs text-[#E0A444]">
              {activeVendor.passId}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 text-base">
            <div>
              <p className="text-sm text-[#B8AFA6]">Family Shop</p>
              <p className="mt-0.5 font-semibold text-[#FAF8F5]">
                {activeVendor.name}
              </p>
            </div>
            <div>
              <p className="text-sm text-[#B8AFA6]">Town</p>
              <p className="mt-0.5 font-semibold text-[#FAF8F5]">
                {activeVendor.location}, Al Dhafra
              </p>
            </div>
            <div className="col-span-2">
              <p className="text-sm text-[#B8AFA6]">Saved Item</p>
              <p className="mt-0.5 font-semibold text-[#FAF8F5]">
                {activeVendor.featuredProduct.name} · AED{' '}
                {activeVendor.featuredProduct.priceAed}
              </p>
            </div>
          </div>

          <div className="my-6 flex flex-col items-center rounded-2xl border border-[#C88A2E]/35 bg-[#FAF8F5] p-6 text-center text-[#1C1917]">
            <div className="rounded-xl border border-[#1C1917]/10 bg-white p-3 shadow-sm">
              <QRCodeSVG
                value={walletWhatsAppUrl}
                size={200}
                level="M"
                bgColor="#ffffff"
                fgColor="#1C1917"
              />
            </div>
            <p className="mt-3 text-sm font-medium text-[#574E46]">
              1-tap WhatsApp reorder · {formattedWhatsApp}
            </p>
          </div>

          <a
            href={walletWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mad-btn mad-btn-whatsapp min-h-[56px] w-full rounded-2xl px-6 text-base"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={2} />
            <span>Open in WhatsApp</span>
          </a>
        </section>
      )}
    </div>
  );
}
