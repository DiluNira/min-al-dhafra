'use client';

import { RotateCcw, Store } from 'lucide-react';
import { VendorProfile } from '@/lib/types';

interface DashboardHeaderProps {
  vendors: VendorProfile[];
  selectedVendorId: string;
  onSelectVendor: (vendorId: string) => void;
  onResetDemo: () => void;
}

export function DashboardHeader({
  vendors,
  selectedVendorId,
  onSelectVendor,
  onResetDemo,
}: DashboardHeaderProps) {
  const activeVendor =
    vendors.find((v) => v.id === selectedVendorId) ?? vendors[0];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-warm)] bg-[var(--surface-white)]/95 backdrop-blur">
      <div className="h-1 w-full bg-gradient-to-r from-[#7c2d12] via-[#b45309] to-[#d97706]" />
      <div className="mx-auto max-w-7xl px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3 sm:items-center">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#7c2d12] text-white shadow-sm"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 32 32"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="4" width="9" height="9" rx="1.5" />
                <rect x="19" y="4" width="9" height="9" rx="1.5" />
                <rect x="4" y="19" width="9" height="9" rx="1.5" />
                <path d="M20 20h3v3h-3z" fill="#d97706" stroke="#d97706" />
                <path d="M25 25h3v3h-3z" fill="#d97706" stroke="#d97706" />
                <path d="M19 27h3M26 19v3" stroke="#fde68a" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-[#1c1917] sm:text-xl">
                  Min Al Dhafra{' '}
                  <span
                    lang="ar"
                    dir="rtl"
                    className="font-arabic text-[#7c2d12]"
                  >
                    (من الظفرة)
                  </span>{' '}
                  — Vendor &amp; Youth Ops Dashboard
                </h1>
              </div>
              <p className="mt-0.5 text-xs text-[#57534e]">
                Team 404: Footprint Not Found · Tatweer Hackathon Edition 2 ·
                Liwa International Festival ({activeVendor.boothCode})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex min-w-[260px] flex-1 items-center sm:flex-initial">
              <Store className="pointer-events-none absolute left-3 h-4 w-4 text-[#7c2d12]" />
              <label htmlFor="vendor-selector" className="sr-only">
                Select Al Dhafra Vendor
              </label>
              <select
                id="vendor-selector"
                value={selectedVendorId}
                onChange={(e) => onSelectVendor(e.target.value)}
                className="w-full rounded-lg border border-[#e7e0d6] bg-[#faf6f1] py-2 pl-9 pr-8 text-xs font-semibold text-[#1c1917] shadow-sm transition-colors hover:border-[#d97706] sm:text-sm"
              >
                {vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.id}>
                    {vendor.displayLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
              </span>
              WhatsApp Business API: Connected
            </div>

            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e7e0d6] bg-white px-3 py-1.5 text-xs font-medium text-[#57534e] transition-colors hover:border-[#7c2d12] hover:text-[#7c2d12]"
              title="Reset dashboard state to initial Liwa Festival numbers"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
