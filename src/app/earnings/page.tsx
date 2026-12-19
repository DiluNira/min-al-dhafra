'use client';

import { useState } from 'react';

import {
  Building2,
  CheckCircle2,
  Landmark,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { RevenueChart } from '@/components/RevenueChart';
import { useVendorStore } from '@/context/VendorStoreContext';
import SimulatedChip from '@/components/SimulatedChip';

export default function EarningsPage() {
  const {
    activeVendor,
    familyPayoutAed,
    runnerPayoutsAed,
    platformPayoutAed,
    chartData,
  } = useVendorStore();
  const [sampleOrderAed, setSampleOrderAed] = useState<number>(150);
  const simFamily = Number((sampleOrderAed * 0.8).toFixed(2));
  const simRunner = Number((sampleOrderAed * 0.1).toFixed(2));
  const simPlatform = Number((sampleOrderAed * 0.1).toFixed(2));
  const simPsp = Number((sampleOrderAed * 0.029 + 1).toFixed(2));
  const simWa = 0.5;
  const simNet = Math.max(0, Number((simPlatform - simPsp - simWa).toFixed(2)));
  const simCourierFree = sampleOrderAed >= 300;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
          Earnings, Unit Economics &amp; UAE Compliance
        </h1>
        <SimulatedChip />
        <p className="mt-1 text-base text-[var(--ink-secondary)]">
          Product subtotal for {activeVendor.name} splits 80 / 10 / 10
          automatically; inter-emirate courier shipping is buyer-paid
          separately.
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
            Direct to {activeVendor.name} (<em>Osar Muntija</em>)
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
            Batched daily runs (projected 6–10 parcels = AED 90–150/run)
          </p>
        </section>

        <section className="heritage-card rounded-3xl p-5 sm:p-6">
          <p className="text-base font-semibold text-[var(--ink-secondary)]">
            Platform Ops (10%)
          </p>
          <p className="mt-2 font-serif text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            <AnimatedNumber value={platformPayoutAed} prefix="AED " />
          </p>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Projected ~AED {simNet.toFixed(2)} net margin/order after planned PSP &amp; WhatsApp fees
          </p>
        </section>
      </div>

      {/* Transparent Unit Economics Breakdown (Product Split vs. Buyer-Paid Delivery) */}
      <section className="heritage-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[var(--ink-primary)]">
              Interactive Unit Economics Calculator (AED 100–450)
            </h2>
            <p className="text-sm text-[var(--ink-secondary)]">
              Product revenue split is strictly ring-fenced from buyer-paid
              inter-emirate courier shipping.
            </p>
          </div>
          <span className="heritage-pill-badge self-start rounded-full px-3 py-1 font-mono text-xs font-semibold sm:self-auto">
            Product Subtotal: AED {sampleOrderAed}
          </span>
        </div>

        <div className="space-y-1.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="earnings-order-slider" className="font-mono uppercase tracking-wider text-[var(--ink-secondary)]">
              Slide to model order subtotal
            </label>
            <span className="provenance-stamp font-mono text-xs font-bold text-[#8C2D19] dark:text-[#E4AB4F]">
              AED {sampleOrderAed}
            </span>
          </div>
          <input
            id="earnings-order-slider"
            type="range"
            min={100}
            max={450}
            step={10}
            value={sampleOrderAed}
            onChange={(e) => setSampleOrderAed(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--border-hairline)] accent-[#8C2D19] dark:accent-[#E4AB4F]"
          />
          <div className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)]">
            <span>AED 100</span>
            <span>AED 150 (typical jar)</span>
            <span>AED 300+ (free courier)</span>
            <span>AED 450</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Column 1: Product Revenue Split */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 sm:p-5 space-y-3">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8C2D19] dark:text-[#E0A444]">
              1. Product Revenue Split (AED {sampleOrderAed})
            </p>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-2.5">
                <div>
                  <p className="font-semibold text-[var(--ink-primary)]">
                    Al Dhafra Productive Family (80%)
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Planned settlement directly to target licensed <em>Osar Muntija</em> household
                  </p>
                </div>
                <span className="shrink-0 font-mono text-sm font-bold text-[#8C2D19] dark:text-[#E0A444] tabular-nums">
                  AED {simFamily.toFixed(2)}
                </span>
              </li>

              <li className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-2.5">
                <div>
                  <p className="font-semibold text-[var(--ink-primary)]">
                    Local Youth Runner (10%)
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Batched daily pickup window: projected 6–10 parcels/run ={' '}
                    <strong className="text-[var(--ink-primary)]">
                      AED 90–150/run
                    </strong>
                    , making rural homestead collection economically viable.
                  </p>
                </div>
                <span className="shrink-0 font-mono text-sm font-bold text-[#C88A2E] dark:text-[#E0A444] tabular-nums">
                  AED {simRunner.toFixed(2)}
                </span>
              </li>

              <li className="space-y-1.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold text-[var(--ink-primary)]">
                    Platform Ops (10% — Itemized)
                  </p>
                  <span className="shrink-0 font-mono text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                    AED {simPlatform.toFixed(2)}
                  </span>
                </div>
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 font-mono text-xs space-y-1">
                  <div className="flex justify-between text-[var(--ink-secondary)]">
                    <span>UAE PSP fee (~2.9% + AED 1)</span>
                    <span className="tabular-nums">-AED {simPsp.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--ink-secondary)]">
                    <span>WhatsApp Cloud API utility templates</span>
                    <span className="tabular-nums">-AED 0.50</span>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border-hairline)] pt-1 font-semibold text-[#15803D] dark:text-[#4ADE80]">
                    <span>Projected Net Contribution Margin / Order</span>
                    <span className="tabular-nums">~AED {simNet.toFixed(2)}</span>
                  </div>
                </div>
              </li>
            </ul>
          </div>

          {/* Column 2: Buyer-Paid Inter-Emirate Delivery */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C88A2E] dark:text-[#E0A444]">
                <Truck className="h-4 w-4" strokeWidth={1.85} />
                <span>2. Inter-Emirate Courier Fee (Buyer-Paid)</span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <p className="font-serif text-2xl font-bold text-[var(--ink-primary)] tabular-nums">
                  {simCourierFree ? 'FREE (AED 0)' : '+AED 28'}
                </p>
                <span className="rounded-full border border-[#15803D]/30 bg-[#15803D]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#15803D] dark:text-[#4ADE80]">
                  {simCourierFree ? 'Unlocked (≥ AED 300)' : 'Free above AED 300'}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                Charged to the buyer at checkout for{' '}
                <strong className="text-[var(--ink-primary)]">
                  Aramex / Emirates Post / Quiqup (planned)
                </strong>{' '}
                hub-to-door inter-emirate delivery from Al Dhafra to Abu Dhabi,
                Dubai, Sharjah, and Northern Emirates.
              </p>
            </div>

            <div className="rounded-xl border border-[#C88A2E]/35 bg-[#C88A2E]/10 p-3.5 text-xs leading-relaxed text-[var(--ink-primary)]">
              <strong>Margin Protection:</strong> Inter-emirate courier postage
              is <strong>never</strong> eaten out of the AED 15 platform share —
              youth runners bridge only the rural homestead-to-hub first mile in
              batched daily windows.
            </div>
          </div>
        </div>
      </section>

      {/* Clean RevenueChart with generous spacing */}
      <RevenueChart data={chartData} vendorName={activeVendor.name} />

      {/* Why Al Dhafra Families Need This — Competitive Advantage */}
      <section className="heritage-card overflow-hidden rounded-3xl">
        <div aria-hidden="true" className="al-sadu-strip" />
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-xl font-semibold text-[var(--ink-primary)]">
              Why Al Dhafra Families Need This
            </h2>
            <span className="provenance-stamp text-[10px] font-semibold text-[#8C2D19] dark:text-[#E0A444]">
              Post-Festival Retention
            </span>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
            <div className="grid grid-cols-1 gap-1 p-4 sm:grid-cols-12 sm:items-center sm:gap-4">
              <p className="font-semibold text-[var(--ink-primary)] sm:col-span-4 text-sm">
                Amazon.ae / Noon / Talabat
              </p>
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)] sm:col-span-8 sm:text-sm">
                High commissions, English seller portals, and no rural homestead pickup from unmarked Al Dhafra farms.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-1 p-4 sm:grid-cols-12 sm:items-center sm:gap-4">
              <p className="font-semibold text-[var(--ink-primary)] sm:col-span-4 text-sm">
                Instagram / WhatsApp DMs
              </p>
              <p className="text-xs leading-relaxed text-[var(--ink-secondary)] sm:col-span-8 sm:text-sm">
                Lost buyers 3 weeks post-festival, manual IBAN transfers, and unbatched courier booking chaos.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-1 bg-[var(--accent-gold-soft)] p-4 sm:grid-cols-12 sm:items-center sm:gap-4">
              <p className="font-semibold text-[#8C2D19] dark:text-[#E0A444] sm:col-span-4 text-sm">
                Min Al Dhafra
              </p>
              <p className="text-xs leading-relaxed text-[var(--ink-primary)] sm:col-span-8 sm:text-sm">
                Zero-app Arabic <span dir="rtl" lang="ar" className="font-arabic font-semibold">[جاهز / Ready]</span>,{' '}
                <strong>80% family payout</strong>, batched Local Youth Runners creating rural youth income, and could complement{' '}
                <strong>Khalifa Fund / Sougha</strong> &amp; <strong>ADAFSA</strong> compliance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* UAE Regulatory & Compliance Path */}
      <section className="heritage-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck
            className="h-5 w-5 text-[#8C2D19] dark:text-[#E0A444]"
            strokeWidth={1.9}
          />
          <h2 className="font-serif text-xl font-semibold text-[var(--ink-primary)]">
            UAE Compliance &amp; Scale Path
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
              <Building2
                className="h-4 w-4 text-[#8C2D19] dark:text-[#E0A444]"
                strokeWidth={1.85}
              />
              <span>Licensed Productive Families</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              Vendor onboarding targets licensed Al Dhafra{' '}
              <em>Osar Muntija</em> households registered via{' '}
              <strong className="text-[var(--ink-primary)]">
                Khalifa Fund
              </strong>{' '}
              and{' '}
              <strong className="text-[var(--ink-primary)]">
                Abu Dhabi DED (Mobdea / Tajer Abu Dhabi)
              </strong>
              .
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
              <CheckCircle2
                className="h-4 w-4 text-[#15803D] dark:text-[#4ADE80]"
                strokeWidth={1.85}
              />
              <span>ADAFSA Food-Safety Compliance</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              All consumable heritage SKUs (Khalas dates, Sidr honey, Emirati
              ghee, bezzer spices) follow{' '}
              <strong className="text-[var(--ink-primary)]">ADAFSA</strong>{' '}
              home-kitchen food-safety labeling, batch date stamps, and sealed
              jar QC verification by youth runners.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-primary)]">
              <Landmark
                className="h-4 w-4 text-[#C88A2E] dark:text-[#E0A444]"
                strokeWidth={1.85}
              />
              <span>UAE-Licensed PSP Split-Settlement</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              Automated 80/10/10 disbursement is planned to execute through regulated UAE payment
              rails (no payment processor connected yet —
              <strong className="text-[var(--ink-primary)]">
                Stripe Connect / Telr / Network International / Mamo
              </strong>
              ) so Min Al Dhafra never custodies or holds third-party funds.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
