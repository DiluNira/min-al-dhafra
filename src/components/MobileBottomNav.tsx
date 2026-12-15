'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bike, Home, MessageSquare, Package, QrCode } from 'lucide-react';
import { useVendorStore } from '@/context/VendorStoreContext';

const MOBILE_NAV = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/orders', label: 'Orders', icon: Package },
  { href: '/pass', label: 'QR Pass', icon: QrCode },
  { href: '/runners', label: 'Runners', icon: Bike },
  { href: '/whatsapp', label: 'WhatsApp', icon: MessageSquare },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const { activeOrdersCount, readyCount } = useVendorStore();

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-1.5 py-2">
        {MOBILE_NAV.map(({ href, label, icon: Icon }) => {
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
              data-active={active ? 'true' : undefined}
              className="mad-btn mad-btn-ghost relative min-h-[56px] flex-col gap-1 rounded-xl px-1 py-1.5 text-[11px]"
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 h-[2.5px] w-7 rounded-full bg-[#C88A2E] dark:bg-[#E0A444]"
                />
              )}
              <span className="relative">
                <Icon className="h-5 w-5" strokeWidth={active ? 2.1 : 1.75} />
                {badgeCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#8C2D19] px-1 font-mono text-[10px] font-semibold text-[#FAF8F5] dark:bg-[#E0A444] dark:text-[#141210]">
                    {badgeCount}
                  </span>
                )}
              </span>
              <span className="truncate font-medium leading-none">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
