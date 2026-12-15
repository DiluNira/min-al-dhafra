'use client';

import { ORDER_STAGES, Order, OrderStage, STAGE_SHORT_LABELS } from '@/lib/types';
import { AnimatedNumber } from './AnimatedNumber';
import { StatusGlyph } from './StatusGlyph';

interface KpiCardsProps {
  totalRevenueAed: number;
  familyPayoutAed: number;
  runnerPayoutsAed: number;
  walletPassesSaved: number;
  activeOrdersCount: number;
  readyCount: number;
  vendorOrders: Order[];
  selectedStageFilter: OrderStage | 'ALL' | 'ACTIVE';
  onSelectStageFilter: (filter: OrderStage | 'ALL' | 'ACTIVE') => void;
}

export function KpiCards({
  totalRevenueAed,
  familyPayoutAed,
  runnerPayoutsAed,
  walletPassesSaved,
  activeOrdersCount,
  readyCount,
  vendorOrders,
  selectedStageFilter,
  onSelectStageFilter,
}: KpiCardsProps) {
  const platformPayoutAed = Math.max(
    0,
    totalRevenueAed - familyPayoutAed - runnerPayoutsAed
  );

  const stageCounts = ORDER_STAGES.reduce<Record<OrderStage, number>>(
    (acc, stage) => {
      acc[stage] = vendorOrders.filter((o) => o.stage === stage).length;
      return acc;
    },
    { PAID: 0, WHATSAPP_SENT: 0, VENDOR_READY: 0, DISPATCHED: 0 }
  );

  return (
    <section
      aria-label="Settlement ledger and oasis dispatch corridor"
      className="overflow-hidden rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7]"
    >
      <div className="grid grid-cols-1 divide-y divide-[#1f1b16]/10 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Left: Primary Settlement Ledger */}
        <div className="p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-xs font-medium text-[#5e554a]">
              Total Post-Festival Repeat Revenue
            </p>
            <span className="font-mono text-[11px] text-[#7b7266]">
              80 / 10 / 10 split
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-baseline gap-3">
            <p className="text-[32px] font-medium leading-none tracking-[-0.02em] text-[#1f1b16]">
              <AnimatedNumber value={totalRevenueAed} prefix="AED " />
            </p>
            <span className="rounded-md bg-[#efe9df] px-2 py-0.5 font-mono text-xs font-medium text-[#7c2d12] tabular-nums">
              80% Family Payout:{' '}
              <AnimatedNumber value={familyPayoutAed} prefix="AED " />
            </span>
          </div>

          <div className="mt-5">
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#efe9df]">
              <div
                className="h-full bg-[#7c2d12]"
                style={{ width: '80%' }}
                title="80% Productive family payout"
              />
              <div
                className="h-full bg-[#9c8f80]"
                style={{ width: '10%' }}
                title="10% Youth runner share"
              />
              <div
                className="h-full bg-[#d6cfc4]"
                style={{ width: '10%' }}
                title="10% Platform & payment ops"
              />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#5e554a] tabular-nums">
              <span>
                <strong className="font-medium text-[#7c2d12]">80%</strong>{' '}
                Family AED {familyPayoutAed.toLocaleString('en-US')}
              </span>
              <span>
                <strong className="font-medium text-[#1f1b16]">10%</strong>{' '}
                Runner AED {runnerPayoutsAed.toLocaleString('en-US')}
              </span>
              <span>
                <strong className="font-medium text-[#5e554a]">10%</strong>{' '}
                Ops AED {platformPayoutAed.toLocaleString('en-US')}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Oasis Dispatch Corridor (Signature Interactive Track) */}
        <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-[#5e554a]">
                Oasis dispatch corridor
              </p>
              <p className="mt-0.5 text-xs text-[#7b7266]">
                Select any station to isolate orders in that stage
              </p>
            </div>
            {selectedStageFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => onSelectStageFilter('ALL')}
                className="rounded-md bg-[#efe9df] px-2.5 py-1 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#e5ddd0]"
              >
                Show all ({vendorOrders.length})
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {ORDER_STAGES.map((stage, index) => {
              const count = stageCounts[stage];
              const isSelected = selectedStageFilter === stage;
              const needsHuman = stage === 'VENDOR_READY' && count > 0;

              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() =>
                    onSelectStageFilter(isSelected ? 'ALL' : stage)
                  }
                  className={`group flex flex-col justify-between rounded-[10px] border p-3 text-left transition-colors duration-150 ${
                    isSelected
                      ? 'border-[#7c2d12] bg-[#efe9df]'
                      : needsHuman
                      ? 'border-[#7c2d12]/35 bg-[#fdfbf7] hover:bg-[#efe9df]/60'
                      : 'border-[#1f1b16]/10 bg-[#fdfbf7] hover:bg-[#efe9df]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#7b7266]">
                      0{index + 1}
                    </span>
                    <StatusGlyph stage={stage} />
                  </div>
                  <p className="mt-3 text-xl font-medium text-[#1f1b16] tabular-nums">
                    {count}
                  </p>
                  <p
                    className={`mt-1 text-xs ${
                      needsHuman
                        ? 'font-medium text-[#7c2d12]'
                        : 'text-[#5e554a]'
                    }`}
                  >
                    {STAGE_SHORT_LABELS[stage]}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom 3-Metric Hairline Strip */}
      <div className="grid grid-cols-1 divide-y divide-[#1f1b16]/10 border-t border-[#1f1b16]/10 bg-[#fdfbf7] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-4 sm:px-6">
          <p className="text-xs text-[#5e554a]">
            Active QR Wallet Passes Saved by Tourists
          </p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <p className="text-xl font-medium text-[#1f1b16] tabular-nums">
              {walletPassesSaved.toLocaleString('en-US')} Passes
            </p>
            <span className="font-mono text-[11px] text-[#7b7266]">
              Apple &amp; Google Wallet
            </span>
          </div>
        </div>

        <div className="px-5 py-4 sm:px-6">
          <p className="text-xs text-[#5e554a]">
            Local Youth Runner Payouts Earned
          </p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <p className="text-xl font-medium text-[#1f1b16] tabular-nums">
              <AnimatedNumber value={runnerPayoutsAed} prefix="AED " />
            </p>
            <span className="font-mono text-[11px] text-[#7b7266]">
              AED 15–25/order
            </span>
          </div>
        </div>

        <div className="px-5 py-4 sm:px-6">
          <p className="text-xs text-[#5e554a]">Active Orders In Fulfillment</p>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <p className="text-xl font-medium text-[#1f1b16] tabular-nums">
              {activeOrdersCount}
            </p>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                readyCount > 0 ? 'font-medium text-[#7c2d12]' : 'text-[#7b7266]'
              }`}
            >
              {readyCount} ready for pickup
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
