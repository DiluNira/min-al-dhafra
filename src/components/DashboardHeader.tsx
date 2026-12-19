'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bike,
  Home,
  MessageSquare,
  Moon,
  Package,
  QrCode,
  Store,
  Sun,
  User,
  Wallet,
} from 'lucide-react';
import { useVendorStore } from '@/context/VendorStoreContext';
import { BrandLogo } from './BrandLogo';
import { SlidingTabPill } from './MotionPrimitives';

const DESKTOP_NAV_ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/orders', label: 'Orders', icon: Package },
  { href: '/pass', label: 'QR & Pass', icon: QrCode },
  { href: '/runners', label: 'Runners', icon: Bike },
  { href: '/earnings', label: 'Earnings', icon: Wallet },
  { href: '/whatsapp', label: 'WhatsApp', icon: MessageSquare },
];

export function DashboardHeader() {
  const pathname = usePathname();
  const {
    vendors,
    selectedVendorId,
    currentUser,
    activeOrdersCount,
    readyCount,
    theme,
    toggleTheme,
    selectVendor,
  } = useVendorStore();

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const isLoginActive = isRouteActive('/login');

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
      {/* Subtle top saffron-gold heritage accent line */}
      <div className="h-[2px] w-full bg-gradient-to-r from-[#8C2D19] via-[#C88A2E] to-[#8C2D19] dark:from-[#B8432A] dark:via-[#E0A444] dark:to-[#B8432A]" />

      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          {/* Logo */}
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-none"
          >
            <BrandLogo mode="auto" size="md" />
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="truncate font-serif text-lg font-semibold tracking-tight text-[var(--ink-primary)]">
                  Min Al Dhafra
                </span>
                <span
                  lang="ar"
                  dir="rtl"
                  className="hidden font-arabic text-sm font-semibold text-[#8C2D19] dark:text-[#E0A444] sm:inline"
                >
                  من الظفرة
                </span>
              </div>
            </div>
          </Link>

          {/* Desktop Navigation (6 items) with shared SlidingTabPill */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 md:flex"
          >
            {DESKTOP_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = isRouteActive(href);
              const badgeCount =
                href === '/orders'
                  ? activeOrdersCount
                  : href === '/runners'
                  ? readyCount
                  : 0;

              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`mad-btn relative h-9 rounded-lg px-3 text-sm ${
                    active
                      ? 'text-[#FAF8F5]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {active && (
                    <SlidingTabPill
                      layoutId="desktop-nav-active-pill"
                      className="absolute inset-0 rounded-lg border border-[#C88A2E] bg-gradient-to-b from-[#8C2D19] to-[#762312] shadow-[inset_0_0_0_1px_rgba(250,248,245,0.18),0_1px_3px_rgba(28,25,23,0.18)] dark:border-[#E0A444] dark:from-[#B8432A] dark:to-[#9B3620]"
                    />
                  )}
                  <Icon
                    className="relative z-10 h-4 w-4"
                    strokeWidth={active ? 2 : 1.75}
                  />
                  <span className="relative z-10">{label}</span>
                  {badgeCount > 0 && (
                    <span
                      className={`relative z-10 ml-0.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-semibold ${
                        active
                          ? 'bg-[#FAF8F5] text-[#8C2D19]'
                          : 'bg-[#C88A2E]/20 text-[#8C2D19] dark:bg-[#E0A444]/20 dark:text-[#E0A444]'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls: Shop Selector (sub-pages only) + Account + Light/Dark Toggle */}
          <div className="flex shrink-0 items-center gap-2">
            {pathname !== '/' && (
            <div className="relative flex items-center">
              <Store
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#8C2D19] dark:text-[#E0A444]"
                strokeWidth={1.75}
              />
              <label htmlFor="header-vendor-select" className="sr-only">
                Select family shop
              </label>
              <select
                id="header-vendor-select"
                value={selectedVendorId}
                onChange={(e) => selectVendor(e.target.value)}
                className="h-11 max-w-[140px] truncate rounded-full border border-[var(--border-strong)] bg-[var(--bg-raised)] pl-9 pr-7 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[#C88A2E] dark:hover:border-[#E0A444] sm:max-w-[210px]"
              >
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
            )}

            <Link
              href="/login"
              aria-label={
                currentUser
                  ? `Account: ${currentUser.name}`
                  : 'Sign in to Min Al Dhafra'
              }
              title={
                currentUser
                  ? `${currentUser.name} (${currentUser.role})`
                  : 'Sign in'
              }
              className={`mad-btn relative h-11 w-11 shrink-0 rounded-full p-0 ${
                isLoginActive ? 'mad-btn-primary' : 'mad-btn-secondary'
              }`}
            >
              <User
                className={`h-5 w-5 ${
                  isLoginActive
                    ? 'text-[#FAF8F5]'
                    : 'text-[#8C2D19] dark:text-[#E0A444]'
                }`}
                strokeWidth={1.75}
              />
              {currentUser && (
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-surface)] bg-[#15803D] dark:bg-[#16A34A]"
                />
              )}
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              title={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              className="mad-btn mad-btn-secondary h-11 w-11 shrink-0 rounded-full p-0"
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5 text-[#E0A444]" strokeWidth={1.75} />
              ) : (
                <Moon className="h-5 w-5 text-[#8C2D19]" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
