'use client';

import { MapPin, Sparkles } from 'lucide-react';
import { useVendorStore } from '@/context/VendorStoreContext';
import { SlidingTabPill } from './MotionPrimitives';

export function VendorSegmentedBar() {
  const { vendors, selectedVendorId, activeVendor, selectVendor } =
    useVendorStore();

  return (
    <section
      aria-label="Productive family vendor selector"
      className="heritage-card rounded-2xl p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#C88A2E] dark:text-[#E0A444]">
            <Sparkles className="h-3 w-3" strokeWidth={1.75} />
            <span>Al Dhafra Productive Family Provenance</span>
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-2">
            <h1 className="font-serif text-xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
              {activeVendor.name}
            </h1>
            <span
              lang="ar"
              dir="rtl"
              className="font-arabic text-base font-semibold text-[#8C2D19] dark:text-[#E0A444]"
            >
              {activeVendor.arabicName}
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1">
              <MapPin
                className="h-3.5 w-3.5 text-[#8C2D19] dark:text-[#E0A444]"
                strokeWidth={1.75}
              />
              {activeVendor.location}, Al Dhafra
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeVendor.specialty}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">
              Booth {activeVendor.boothCode}
            </span>
          </p>
        </div>

        {/* Segmented Heritage Vendor Pills with shared SlidingTabPill */}
        <div
          role="tablist"
          aria-label="Switch Al Dhafra artisan vendor"
          className="grid grid-cols-1 gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 sm:grid-cols-3 lg:flex lg:flex-wrap"
        >
          {vendors.map((vendor) => {
            const isSelected = vendor.id === selectedVendorId;
            return (
              <button
                key={vendor.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => selectVendor(vendor.id)}
                className={`mad-btn relative min-h-[44px] flex-col items-start justify-center gap-0.5 rounded-lg px-3.5 py-2 text-left text-xs ${
                  isSelected
                    ? 'text-[#FAF8F5]'
                    : 'text-[var(--ink-primary)] hover:bg-[var(--bg-raised)]'
                }`}
              >
                {isSelected && (
                  <SlidingTabPill
                    layoutId="vendor-segmented-active-pill"
                    className="absolute inset-0 rounded-lg border border-[#C88A2E] bg-gradient-to-b from-[#8C2D19] to-[#762312] shadow-[inset_0_0_0_1px_rgba(250,248,245,0.18),0_2px_6px_rgba(28,25,23,0.16)] dark:border-[#E0A444] dark:from-[#B8432A] dark:to-[#9B3620]"
                  />
                )}
                <span className="relative z-10 block truncate font-semibold">
                  {vendor.name}
                </span>
                <span
                  className={`relative z-10 block truncate font-mono text-[10px] font-normal ${
                    isSelected
                      ? 'text-[#FAF8F5]/85'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {vendor.location} · {vendor.boothCode}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
