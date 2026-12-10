'use client';

import { Bike, Coins, PackageCheck, QrCode } from 'lucide-react';

interface KpiCardsProps {
  totalRevenueAed: number;
  familyPayoutAed: number;
  walletPassesSaved: number;
  runnerPayoutsAed: number;
  activeOrdersCount: number;
  readyCount: number;
}

export function KpiCards({
  totalRevenueAed,
  familyPayoutAed,
  walletPassesSaved,
  runnerPayoutsAed,
  activeOrdersCount,
  readyCount,
}: KpiCardsProps) {
  return (
    <section
      aria-label="Key operations metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div className="rounded-2xl border border-[#e7e0d6] bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#57534e]">
              Total Post-Festival Repeat Revenue
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-[#1c1917] tabular-nums">
              AED {totalRevenueAed.toLocaleString('en-US')}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff7ed] text-[#7c2d12]">
            <Coins className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#f3ede5] pt-3">
          <span className="inline-flex items-center rounded-md bg-[#7c2d12] px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
            80% Family Payout: AED {familyPayoutAed.toLocaleString('en-US')}
          </span>
          <span className="text-xs font-medium text-[#57534e]">Direct</span>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e7e0d6] bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#57534e]">
              Active QR Wallet Passes Saved by Tourists
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-[#1c1917] tabular-nums">
              {walletPassesSaved.toLocaleString('en-US')} Passes
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fef3c7] text-[#b45309]">
            <QrCode className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#f3ede5] pt-3 text-xs text-[#57534e]">
          <span>Apple &amp; Google Wallet</span>
          <span className="font-semibold text-[#7c2d12]">30-day reorder</span>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e7e0d6] bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#57534e]">
              Local Youth Runner Payouts Earned
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-[#1c1917] tabular-nums">
              AED {runnerPayoutsAed.toLocaleString('en-US')}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fef3c7] text-[#d97706]">
            <Bike className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#f3ede5] pt-3 text-xs text-[#57534e]">
          <span>AED 15–25/order</span>
          <span className="font-semibold text-[#b45309]">10% runner share</span>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e7e0d6] bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#57534e]">
              Active Orders In Fulfillment
            </p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-[#1c1917] tabular-nums">
              {activeOrdersCount}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff7ed] text-[#7c2d12]">
            <PackageCheck className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#f3ede5] pt-3 text-xs text-[#57534e]">
          <span>Live WhatsApp queue</span>
          <span className="font-semibold text-[#7c2d12] tabular-nums">
            {readyCount} ready for pickup
          </span>
        </div>
      </div>
    </section>
  );
}
