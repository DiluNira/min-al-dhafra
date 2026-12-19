'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  MessageCircle,
  Package,
} from 'lucide-react';
import {
  SlidingTabPill,
  StaggerItem,
  StaggerList,
} from '@/components/MotionPrimitives';
import { useVendorStore } from '@/context/VendorStoreContext';
import { Order, OrderStage } from '@/lib/types';
import { buildWhatsAppDeepLink } from '@/lib/whatsapp-client';
import SimulatedChip from '@/components/SimulatedChip';

type SimpleOrderFilter = 'ALL' | 'ACTIVE' | 'COMPLETED';

function getFriendlyStatus(stage: OrderStage): {
  label: string;
  badgeClass: string;
} {
  switch (stage) {
    case 'PAID':
      return {
        label: 'New Order',
        badgeClass:
          'border-[#C88A2E]/40 bg-[#C88A2E]/12 text-[#8C2D19] dark:border-[#E0A444]/40 dark:bg-[#E0A444]/15 dark:text-[#E0A444]',
      };
    case 'WHATSAPP_SENT':
      return {
        label: 'Waiting to Pack',
        badgeClass:
          'border-[#C88A2E]/40 bg-[#C88A2E]/12 text-[#8C2D19] dark:border-[#E0A444]/40 dark:bg-[#E0A444]/15 dark:text-[#E0A444]',
      };
    case 'VENDOR_READY':
      return {
        label: 'Ready for Runner',
        badgeClass:
          'border-[#8C2D19]/35 bg-[#8C2D19]/10 text-[#8C2D19] dark:border-[#B8432A]/45 dark:bg-[#B8432A]/20 dark:text-[#FAF8F5]',
      };
    case 'DISPATCHED':
      return {
        label: 'Completed',
        badgeClass:
          'border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] text-[#15803D] dark:text-[#22C55E]',
      };
  }
}

export default function OrdersPage() {
  const {
    activeVendor,
    vendorOrders,
    activeWhatsAppNumber,
    setInspectedOrderId,
    advanceOrder,
    showTestData,
    toggleShowTestData,
  } = useVendorStore();

  const [filter, setFilter] = useState<SimpleOrderFilter>('ALL');

  const activeCount = vendorOrders.filter((o) => o.stage !== 'DISPATCHED').length;
  const completedCount = vendorOrders.filter(
    (o) => o.stage === 'DISPATCHED'
  ).length;

  const filteredOrders = vendorOrders.filter((order) => {
    if (filter === 'ACTIVE') return order.stage !== 'DISPATCHED';
    if (filter === 'COMPLETED') return order.stage === 'DISPATCHED';
    return true;
  });

  const buildRunnerWhatsAppUrl = (order: Order) =>
    buildWhatsAppDeepLink(
      activeWhatsAppNumber,
      `Salam ${order.runnerName}, order ${order.id} (${order.items}) is ready for pickup at ${activeVendor.name} in ${activeVendor.location}. Delivery to ${order.touristCity}. Runner fee: AED ${order.runnerShareAed}.`
    );

  const filterOptions: Array<{
    key: SimpleOrderFilter;
    label: string;
    count: number;
  }> = [
    { key: 'ALL', label: 'All', count: vendorOrders.length },
    { key: 'ACTIVE', label: 'Active', count: activeCount },
    { key: 'COMPLETED', label: 'Completed', count: completedCount },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
            Orders
          </h1>
        <SimulatedChip />
          <p className="mt-1 text-base text-[var(--ink-secondary)]">
            {activeVendor.name}
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2.5 self-start rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink-secondary)] sm:self-auto">
          <input
            type="checkbox"
            checked={showTestData}
            onChange={toggleShowTestData}
            className="h-4 w-4 accent-[#8C2D19]"
          />
          <span>Show Concept Reviewers / Test Data</span>
        </label>
      </div>

      {/* Simple 3-pill filter with SlidingTabPill */}
      <div
        role="tablist"
        aria-label="Filter orders"
        className="grid grid-cols-3 gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5"
      >
        {filterOptions.map((option) => {
          const isSelected = filter === option.key;
          return (
            <button
              key={option.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setFilter(option.key)}
              className={`mad-btn relative min-h-[48px] rounded-xl px-3 text-sm sm:text-base ${
                isSelected
                  ? 'text-[#FAF8F5]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {isSelected && (
                <SlidingTabPill
                  layoutId="orders-filter-active-pill"
                  className="absolute inset-0 rounded-xl border border-[#C88A2E] bg-gradient-to-b from-[#8C2D19] to-[#762312] shadow-sm dark:border-[#E0A444] dark:from-[#B8432A] dark:to-[#9B3620]"
                />
              )}
              <span className="relative z-10">{option.label}</span>
              <span
                className={`relative z-10 font-mono text-xs ${
                  isSelected ? 'text-[#FAF8F5]/90' : 'text-[var(--ink-muted)]'
                }`}
              >
                ({option.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Clean vertical stack of spacious order cards with StaggerList */}
      {filteredOrders.length === 0 ? (
        <section className="heritage-card rounded-3xl p-8 text-center">
          <Package
            className="mx-auto h-10 w-10 text-[#C88A2E] dark:text-[#E0A444]"
            strokeWidth={1.6}
          />
          <p className="mt-3 font-serif text-xl font-semibold text-[var(--ink-primary)]">
            No orders here right now
          </p>
          <p className="mt-1 text-base text-[var(--ink-secondary)]">
            New customer orders will appear in this list automatically.
          </p>
        </section>
      ) : (
        <StaggerList key={filter} className="space-y-4">
          {filteredOrders.map((order) => {
            const status = getFriendlyStatus(order.stage);
            const needsPacking =
              order.stage === 'PAID' || order.stage === 'WHATSAPP_SENT';
            const readyForRunner = order.stage === 'VENDOR_READY';

            return (
              <StaggerItem key={order.id}>
                <article className="heritage-card rounded-3xl p-5 sm:p-6">
                  {/* Top row: Status Badge + Price */}
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold ${status.badgeClass}`}
                    >
                      {status.label}
                    </span>
                    <span className="font-serif text-2xl font-bold text-[#8C2D19] dark:text-[#E0A444] tabular-nums">
                      AED {order.totalAed}
                    </span>
                  </div>

                  {/* Customer & Item */}
                  <div className="mt-4">
                    <p className="text-sm font-medium text-[var(--ink-muted)]">
                      Customer in {order.touristCity} · {order.id}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold leading-snug text-[var(--ink-primary)]">
                      {order.items}
                    </h2>
                  </div>

                  {/* Clear Primary Action + Details */}
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    {needsPacking && (
                      <button
                        type="button"
                        onClick={() => advanceOrder(order.id, 'VENDOR_READY')}
                        className="mad-btn mad-btn-primary min-h-[52px] flex-1 rounded-2xl px-5 text-base"
                      >
                        <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
                        <span>Mark Ready</span>
                      </button>
                    )}

                    {readyForRunner && (
                      <a
                        href={buildRunnerWhatsAppUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mad-btn mad-btn-whatsapp min-h-[52px] flex-1 rounded-2xl px-5 text-base"
                      >
                        <MessageCircle className="h-5 w-5" strokeWidth={2} />
                        <span>Call Runner</span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => setInspectedOrderId(order.id)}
                      className={`mad-btn mad-btn-secondary min-h-[52px] rounded-2xl px-5 text-base ${
                        order.stage === 'DISPATCHED' ? 'w-full' : 'sm:w-auto'
                      }`}
                    >
                      <span>Details</span>
                      <ChevronRight className="h-4 w-4" strokeWidth={2} />
                    </button>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerList>
      )}
    </div>
  );
}
