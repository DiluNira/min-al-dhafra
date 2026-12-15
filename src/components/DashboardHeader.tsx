'use client';

import { Keyboard, Play, RotateCcw, Store } from 'lucide-react';
import { VendorProfile } from '@/lib/types';
import { BrandLogo } from './BrandLogo';

interface DashboardHeaderProps {
  vendors: VendorProfile[];
  selectedVendorId: string;
  isSending: boolean;
  onSelectVendor: (vendorId: string) => void;
  onResetDemo: () => void;
  onReplayIntro: () => void;
  onToggleShortcuts: () => void;
}

export function DashboardHeader({
  vendors,
  selectedVendorId,
  isSending,
  onSelectVendor,
  onResetDemo,
  onReplayIntro,
  onToggleShortcuts,
}: DashboardHeaderProps) {
  const activeVendor =
    vendors.find((v) => v.id === selectedVendorId) ?? vendors[0];

  return (
    <header className="sticky top-0 z-30 border-b border-[#1f1b16]/10 bg-[#fdfbf7]/95 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo tone="dark" size="md" />
            <div className="min-w-0">
              <h1 className="text-[15px] font-medium tracking-[-0.01em] text-[#1f1b16] sm:text-base">
                Min Al Dhafra{' '}
                <span
                  lang="ar"
                  dir="rtl"
                  className="font-arabic font-medium text-[#7c2d12]"
                >
                  (من الظفرة)
                </span>{' '}
                — Vendor &amp; Youth Ops Dashboard
              </h1>
              <p className="mt-0.5 font-mono text-[11px] text-[#7b7266]">
                Team 404: Footprint Not Found · Booth {activeVendor.boothCode} ·{' '}
                {activeVendor.location}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex min-w-[260px] flex-1 items-center sm:flex-initial">
              <Store
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#5e554a]"
                strokeWidth={1.5}
              />
              <label htmlFor="vendor-selector" className="sr-only">
                Select Al Dhafra vendor
              </label>
              <select
                id="vendor-selector"
                value={selectedVendorId}
                onChange={(e) => onSelectVendor(e.target.value)}
                className="h-9 w-full rounded-[10px] border border-[#1f1b16]/10 bg-[#efe9df] pl-9 pr-8 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:border-[#1f1b16]/25 sm:text-[13px]"
              >
                {vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.id}>
                    {vendor.displayLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[#15803d]/20 bg-[#f0fdf4] px-3 text-xs font-medium text-[#166534]">
              <span
                className={`h-2 w-2 rounded-full bg-[#15803d] transition-transform duration-150 ${
                  isSending ? 'scale-125' : 'scale-100'
                }`}
              />
              <span>WhatsApp Business API: Connected</span>
            </div>

            <button
              type="button"
              onClick={onReplayIntro}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] px-2.5 text-xs font-medium text-[#5e554a] transition-colors duration-150 hover:bg-[#efe9df] hover:text-[#1f1b16]"
              title="Replay opening calibration sequence"
            >
              <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span className="hidden sm:inline">Intro</span>
            </button>

            <button
              type="button"
              onClick={onToggleShortcuts}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] px-2.5 text-xs font-medium text-[#5e554a] transition-colors duration-150 hover:bg-[#efe9df] hover:text-[#1f1b16]"
              title="Keyboard shortcuts (?)"
              aria-label="Show keyboard shortcuts"
            >
              <Keyboard className="h-3.5 w-3.5" strokeWidth={1.5} />
              <kbd className="font-mono text-[10px] text-[#7b7266]">?</kbd>
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] px-3 text-xs font-medium text-[#5e554a] transition-colors duration-150 hover:border-[#7c2d12]/40 hover:text-[#7c2d12]"
              title="Reset dashboard state to initial Liwa Festival numbers (R)"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Reset demo</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
