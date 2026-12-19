'use client';

import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import { useVendorStore } from '@/context/VendorStoreContext';

export function VendorSegmentedBar() {
  const { vendors, selectedVendorId, activeVendor, selectVendor } =
    useVendorStore();

  return (
    <section
      aria-label="Productive family vendor selector"
      className="border-b border-[var(--border-hairline)] pb-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="font-serif text-xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-2xl">
              {activeVendor.name}
            </h1>
            <span
              lang="ar"
              dir="rtl"
              className="font-arabic text-lg font-bold text-[#8C2D19] dark:text-[#E4AB4F]"
            >
              {activeVendor.arabicName}
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1">
              <MapPin
                className="h-3.5 w-3.5 text-[#8C2D19] dark:text-[#E4AB4F]"
                strokeWidth={1.75}
              />
              {activeVendor.location}, Al Dhafra
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeVendor.specialty}</span>
            <span aria-hidden="true">·</span>
            <span className="provenance-stamp text-[10px] font-semibold text-[#8C2D19] dark:text-[#E4AB4F]">
              {activeVendor.boothCode}
            </span>
          </p>
        </div>

        {/* Clean editorial underline tabs with Framer Motion layoutId */}
        <div
          role="tablist"
          aria-label="Switch Al Dhafra artisan vendor"
          className="flex items-center gap-5 overflow-x-auto border-b border-[var(--border-hairline)] pb-px"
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
                className={`relative shrink-0 pb-2.5 text-left text-xs font-medium transition-colors ${
                  isSelected
                    ? 'font-semibold text-[#8C2D19] dark:text-[#E4AB4F]'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span className="block whitespace-nowrap">{vendor.name}</span>
                {isSelected && (
                  <motion.span
                    layoutId="vendor-underline-tab"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-x-0 -bottom-px h-[2px] bg-[#8C2D19] dark:bg-[#E4AB4F]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
