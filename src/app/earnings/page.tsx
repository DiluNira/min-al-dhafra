'use client';

import { AnimatedNumber } from '@/components/AnimatedNumber';
import { RevenueChart } from '@/components/RevenueChart';
import { useVendorStore } from '@/context/VendorStoreContext';

export default function EarningsPage() {
  const {
    activeVendor,
    familyPayoutAed,
    runnerPayoutsAed,
    platformPayoutAed,
    chartData,
  } = useVendorStore();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
          Earnings &amp; 80 / 10 / 10 Split
        </h1>
        <p className="mt-1 text-base text-[var(--ink-secondary)]">
          Every order for {activeVendor.name} pays out automatically with no
          hidden fees.
        </p>
      </div>

      {/* 3 simple large stat blocks */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <section className="heritage-card rounded-3xl p-5 sm:p-6">
          <p className="text-base font-semibold text-[#8C2D19] dark:text-[#E0A444]">
            Family Share (80%)
          </p>
          <p className="mt-2 font-serif text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            <AnimatedNumber value={familyPayoutAed} prefix="AED " />
          </p>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Direct to {activeVendor.name}
          </p>
        </section>

        <section className="heritage-card rounded-3xl p-5 sm:p-6">
          <p className="text-base font-semibold text-[#C88A2E] dark:text-[#E0A444]">
            Youth Runner (10%)
          </p>
          <p className="mt-2 font-serif text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            <AnimatedNumber value={runnerPayoutsAed} prefix="AED " />
          </p>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Paid to local Al Dhafra runners
          </p>
        </section>

        <section className="heritage-card rounded-3xl p-5 sm:p-6">
          <p className="text-base font-semibold text-[var(--ink-secondary)]">
            Platform (10%)
          </p>
          <p className="mt-2 font-serif text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            <AnimatedNumber value={platformPayoutAed} prefix="AED " />
          </p>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Covers Apple Pay &amp; WhatsApp
          </p>
        </section>
      </div>

      {/* Clean RevenueChart with generous spacing */}
      <RevenueChart data={chartData} vendorName={activeVendor.name} />
    </div>
  );
}
