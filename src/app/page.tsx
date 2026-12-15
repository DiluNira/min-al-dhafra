'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Bike,
  MapPin,
  MessageCircle,
  Package,
  QrCode,
  Wallet,
} from 'lucide-react';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { useVendorStore } from '@/context/VendorStoreContext';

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

export default function HomePage() {
  const { activeVendor, totalRevenueAed, activeOrdersCount, readyCount } =
    useVendorStore();

  return (
    <div className="space-y-6">
      {/* ONE warm, calm Hero Card for the selected family shop */}
      <section className="heritage-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--ink-secondary)]">
          <MapPin
            className="h-4 w-4 text-[#8C2D19] dark:text-[#E0A444]"
            strokeWidth={1.9}
          />
          <span>{activeVendor.location}, Al Dhafra</span>
        </div>

        <h1 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
          {activeVendor.name}
        </h1>
        <p
          lang="ar"
          dir="rtl"
          className="mt-1 font-arabic text-lg font-semibold text-[#8C2D19] dark:text-[#E0A444]"
        >
          {activeVendor.arabicName}
        </p>

        {/* Just 2 huge clear numbers */}
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 sm:p-5">
            <p className="text-sm font-medium text-[var(--ink-secondary)]">
              Total Sales (AED)
            </p>
            <p className="mt-2 font-serif text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              <AnimatedNumber value={totalRevenueAed} />
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 sm:p-5">
            <p className="text-sm font-medium text-[var(--ink-secondary)]">
              Active Orders
            </p>
            <p className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#8C2D19] dark:text-[#E0A444] sm:text-4xl">
              <AnimatedNumber value={activeOrdersCount} />
            </p>
          </div>
        </div>

        {/* ONE big terracotta button */}
        <Link
          href="/orders"
          className="mad-btn mad-btn-primary mt-6 min-h-[56px] w-full rounded-2xl px-6 py-3.5 text-base"
        >
          <span>View Active Orders</span>
          <ArrowRight className="h-5 w-5" strokeWidth={2} />
        </Link>
      </section>

      {/* Simple 2-column Big-Tile Menu */}
      <nav aria-label="Shop menu" className="grid grid-cols-2 gap-4">
        {MENU_TILES.map((tile, idx) => {
          const Icon = tile.icon;
          const isWide = idx === MENU_TILES.length - 1;
          const badgeCount =
            tile.href === '/orders'
              ? activeOrdersCount
              : tile.href === '/runners'
              ? readyCount
              : 0;

          return (
            <Link
              key={tile.href}
              href={tile.href}
              className={`heritage-card group relative flex rounded-2xl p-5 transition-all hover:border-[#C88A2E] dark:hover:border-[#E0A444] ${
                isWide
                  ? 'col-span-2 flex-row items-center gap-4'
                  : 'flex-col justify-between gap-4'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tile.accentClass}`}
                >
                  <Icon className="h-6 w-6" strokeWidth={1.85} />
                </span>

                {!isWide && badgeCount > 0 && (
                  <span className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-full bg-[#8C2D19] px-2 font-mono text-xs font-semibold text-[#FAF8F5] dark:bg-[#E0A444] dark:text-[#141210]">
                    {badgeCount}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
                  {tile.title}
                </p>
                <p className="mt-0.5 text-sm leading-snug text-[var(--ink-secondary)]">
                  {tile.subtitle}
                </p>
              </div>

              {isWide && (
                <ArrowRight
                  className="h-5 w-5 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5"
                  strokeWidth={1.85}
                />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
