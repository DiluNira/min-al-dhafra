'use client';

import { Bike, Coins, PackageCheck, Wallet } from 'lucide-react';
import { AnimatedNumber } from './AnimatedNumber';
import { StaggerItem, StaggerList } from './MotionPrimitives';

interface KpiCardsProps {
  totalRevenueAed: number;
  familyPayoutAed: number;
  runnerPayoutsAed: number;
  platformPayoutAed: number;
  walletPassesSaved: number;
  activeOrdersCount: number;
  readyCount: number;
}

export function KpiCards({
  totalRevenueAed,
  familyPayoutAed,
  runnerPayoutsAed,
  platformPayoutAed,
  walletPassesSaved,
  activeOrdersCount,
  readyCount,
}: KpiCardsProps) {
  return (
    <section aria-label="Heritage vendor KPI overview" className="space-y-4">
      <StaggerList className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {/* KPI 1: Total Post-Festival Repeat Revenue */}
        <StaggerItem>
          <article className="heritage-card relative h-full overflow-hidden rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--ink-secondary)]">
                Post-Festival Revenue
              </p>
              <span className="heritage-pill-badge inline-flex h-8 w-8 items-center justify-center rounded-full">
                <Coins className="h-4 w-4" strokeWidth={1.75} />
              </span>
            </div>
            <p className="mt-3 font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[28px]">
              <AnimatedNumber value={totalRevenueAed} prefix="AED " />
            </p>
            <p className="mt-2 font-mono text-[11px] text-[#8C2D19] dark:text-[#E0A444] tabular-nums">
              80% Family: <AnimatedNumber value={familyPayoutAed} prefix="AED " />
            </p>
          </article>
        </StaggerItem>

        {/* KPI 2: Productive Family 80% Settlement */}
        <StaggerItem>
          <article className="heritage-card relative h-full overflow-hidden rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--ink-secondary)]">
                80% Family Payout
              </p>
              <span className="heritage-pill-badge inline-flex h-8 w-8 items-center justify-center rounded-full font-mono text-[11px] font-semibold">
                80%
              </span>
            </div>
            <p className="mt-3 font-serif text-2xl font-semibold tracking-tight text-[#8C2D19] dark:text-[#B8432A] sm:text-[28px]">
              <AnimatedNumber value={familyPayoutAed} prefix="AED " />
            </p>
            <p className="mt-2 font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
              10% Ops: AED {platformPayoutAed.toLocaleString('en-US')}
            </p>
          </article>
        </StaggerItem>

        {/* KPI 3: Youth Runner Payouts */}
        <StaggerItem>
          <article className="heritage-card relative h-full overflow-hidden rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--ink-secondary)]">
                Youth Runner Payouts
              </p>
              <span className="heritage-pill-badge inline-flex h-8 w-8 items-center justify-center rounded-full">
                <Bike className="h-4 w-4" strokeWidth={1.75} />
              </span>
            </div>
            <p className="mt-3 font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[28px]">
              <AnimatedNumber value={runnerPayoutsAed} prefix="AED " />
            </p>
            <p className="mt-2 font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
              10% share · AED 15–25/pickup
            </p>
          </article>
        </StaggerItem>

        {/* KPI 4: Active Wallet Passes & Orders */}
        <StaggerItem>
          <article className="heritage-card relative h-full overflow-hidden rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--ink-secondary)]">
                Saved Wallet Passes
              </p>
              <span className="heritage-pill-badge inline-flex h-8 w-8 items-center justify-center rounded-full">
                <Wallet className="h-4 w-4" strokeWidth={1.75} />
              </span>
            </div>
            <p className="mt-3 font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-[28px]">
              {walletPassesSaved.toLocaleString('en-US')}
            </p>
            <p className="mt-2 flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
              <PackageCheck
                className="h-3.5 w-3.5 text-[#15803D] dark:text-[#22C55E]"
                strokeWidth={1.75}
              />
              <span
                className={
                  readyCount > 0
                    ? 'font-medium text-[#8C2D19] dark:text-[#E0A444]'
                    : 'text-[var(--ink-muted)]'
                }
              >
                {activeOrdersCount} active · {readyCount} ready
              </span>
            </p>
          </article>
        </StaggerItem>
      </StaggerList>

      {/* 80 / 10 / 10 Transparent Provenance Split Bar */}
      <div className="heritage-card rounded-2xl px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--ink-secondary)]">
            Al Dhafra Transparent Provenance Settlement
          </span>
          <span className="font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
            80% Family · 10% Youth Runner · 10% Platform Ops
          </span>
        </div>
        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
          <div
            className="h-full bg-[#8C2D19] dark:bg-[#B8432A]"
            style={{ width: '80%' }}
            title="80% Productive family payout"
          />
          <div
            className="h-full bg-[#C88A2E] dark:bg-[#E0A444]"
            style={{ width: '10%' }}
            title="10% Youth runner share"
          />
          <div
            className="h-full bg-[#786D62] dark:bg-[#574E46]"
            style={{ width: '10%' }}
            title="10% Platform & payment ops"
          />
        </div>
      </div>
    </section>
  );
}
