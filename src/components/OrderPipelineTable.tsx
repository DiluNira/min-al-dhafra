'use client';

import { ArrowRight, Camera, ChevronRight } from 'lucide-react';
import { PipelineFilter } from '@/context/VendorStoreContext';
import {
  ORDER_STAGES,
  Order,
  OrderStage,
  STAGE_LABELS,
  STAGE_SHORT_LABELS,
} from '@/lib/types';
import { StatusGlyph } from './StatusGlyph';

interface OrderPipelineTableProps {
  orders: Order[];
  filter: PipelineFilter;
  onChangeFilter: (next: PipelineFilter) => void;
  activeDemoOrderId: string | null;
  selectedOrderId: string | null;
  onSelectOrder: (orderId: string) => void;
  onAdvanceOrder?: (orderId: string, nextStage: OrderStage) => void;
}

function getQuickAdvance(
  stage: OrderStage
): { nextStage: OrderStage; label: string } | null {
  if (stage === 'PAID') {
    return { nextStage: 'WHATSAPP_SENT', label: 'Send WhatsApp Ping' };
  }
  if (stage === 'WHATSAPP_SENT') {
    return { nextStage: 'VENDOR_READY', label: 'Mark Ready (جاهز)' };
  }
  if (stage === 'VENDOR_READY') {
    return { nextStage: 'DISPATCHED', label: 'Dispatch Runner QC' };
  }
  return null;
}

export function OrderPipelineTable({
  orders,
  filter,
  onChangeFilter,
  activeDemoOrderId,
  selectedOrderId,
  onSelectOrder,
  onAdvanceOrder,
}: OrderPipelineTableProps) {
  const filteredOrders = orders.filter((order) => {
    if (filter === 'ACTIVE') return order.stage !== 'DISPATCHED';
    if (filter === 'ALL') return true;
    return order.stage === filter;
  });

  const activeCount = orders.filter((o) => o.stage !== 'DISPATCHED').length;
  const dispatchedCount = orders.filter((o) => o.stage === 'DISPATCHED').length;

  return (
    <section className="heritage-card overflow-hidden rounded-2xl">
      <div className="flex flex-col gap-3 border-b border-[var(--border-hairline)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="font-serif text-base font-semibold text-[var(--ink-primary)] sm:text-lg">
            Order &amp; Fulfillment Pipeline
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Tap any order to inspect homestead route, 80/10/10 product split (inter-emirate courier AED 25–30 buyer-paid separately), and runner QC proof
          </p>
        </div>

        <div
          className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 text-xs"
          role="group"
          aria-label="Filter pipeline orders"
        >
          {(
            [
              { id: 'ALL', label: `All (${orders.length})` },
              { id: 'ACTIVE', label: `Active (${activeCount})` },
              { id: 'DISPATCHED', label: `Dispatched (${dispatchedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeFilter(tab.id)}
              className={`mad-btn min-h-[34px] rounded-lg px-3 py-1 text-xs ${
                filter === tab.id ? 'mad-btn-primary' : 'mad-btn-ghost'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="font-serif text-base font-medium text-[var(--ink-primary)]">
            No orders match this stage filter
          </p>
          <p className="mt-1 text-xs text-[var(--ink-secondary)]">
            Currently filtering by{' '}
            <span className="font-mono text-[var(--ink-primary)]">
              {filter === 'ACTIVE'
                ? 'Active'
                : STAGE_LABELS[filter as OrderStage]}
            </span>
            .
          </p>
          <button
            type="button"
            onClick={() => onChangeFilter('ALL')}
            className="mad-btn mad-btn-secondary mt-4 h-9 rounded-xl px-4 text-xs"
          >
            Show all orders
          </button>
        </div>
      ) : (
        <>
          {/* Mobile stacked order cards (< md) — zero horizontal overflow on 375px */}
          <div className="space-y-3 p-3.5 md:hidden">
            {filteredOrders.map((order) => {
              const isSelected = order.id === selectedOrderId;
              const isDemo = order.id === activeDemoOrderId;
              const quickAction = getQuickAdvance(order.stage);
              const stageIdx = ORDER_STAGES.indexOf(order.stage);

              return (
                <article
                  key={order.id}
                  className={`rounded-xl border p-4 transition-colors duration-150 ${
                    isSelected
                      ? 'border-[#C88A2E] bg-[var(--bg-raised)] dark:border-[#E0A444]'
                      : isDemo
                      ? 'border-[#8C2D19]/40 bg-[var(--bg-subtle)] dark:border-[#E0A444]/40'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectOrder(order.id)}
                    className="w-full text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusGlyph stage={order.stage} />
                          <span className="font-mono text-xs font-semibold text-[var(--ink-primary)]">
                            {order.id}
                          </span>
                          <span className="text-xs text-[var(--ink-secondary)]">
                            · {order.touristCity}
                          </span>
                          {isDemo && (
                            <span className="rounded bg-[#8C2D19] px-1.5 py-0.5 font-mono text-[10px] text-[#FAF8F5] dark:bg-[#B8432A]">
                              Live
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-sm font-medium text-[var(--ink-primary)]">
                          {order.items}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="font-mono text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                          AED {order.totalAed}
                        </span>
                        <ChevronRight
                          className="h-4 w-4 text-[var(--ink-muted)]"
                          strokeWidth={1.75}
                        />
                      </div>
                    </div>

                    {/* 4-stage progress pills */}
                    <div className="mt-3 grid grid-cols-4 gap-1">
                      {ORDER_STAGES.map((stageKey, index) => {
                        const completed = index <= stageIdx;
                        return (
                          <div
                            key={stageKey}
                            className={`h-1.5 rounded-full ${
                              completed
                                ? order.stage === 'DISPATCHED'
                                  ? 'bg-[#15803D] dark:bg-[#22C55E]'
                                  : 'bg-[#8C2D19] dark:bg-[#E0A444]'
                                : 'bg-[var(--bg-raised)]'
                            }`}
                          />
                        );
                      })}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--ink-secondary)]">
                      <span>{STAGE_SHORT_LABELS[order.stage]}</span>
                      <span className="font-mono text-[var(--ink-muted)]">
                        {order.runnerName}
                      </span>
                    </div>

                    <p className="mt-1.5 font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                      80% Family AED {order.familyShareAed} · 10% Runner AED{' '}
                      {order.runnerShareAed}
                    </p>
                  </button>

                  {onAdvanceOrder && quickAction && (
                    <div className="mt-3 border-t border-[var(--border-hairline)] pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          onAdvanceOrder(order.id, quickAction.nextStage)
                        }
                        className="mad-btn mad-btn-primary min-h-[42px] w-full px-3 py-2 text-xs"
                      >
                        <span>{quickAction.label}</span>
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Desktop ledger table (>= md) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[740px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-xs font-medium text-[var(--ink-secondary)]">
                  <th className="px-6 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">
                    Items &amp; Youth Runner
                  </th>
                  <th className="px-4 py-3 font-medium">4-Stage Progress</th>
                  <th className="px-6 py-3 text-right font-medium">
                    Product 80/10/10 (AED)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filteredOrders.map((order) => {
                  const stageIdx = ORDER_STAGES.indexOf(order.stage);
                  const isDemo = order.id === activeDemoOrderId;
                  const isSelected = order.id === selectedOrderId;
                  const needsPickup = order.stage === 'VENDOR_READY';
                  const quickAction = getQuickAdvance(order.stage);

                  return (
                    <tr
                      key={order.id}
                      onClick={() => onSelectOrder(order.id)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectOrder(order.id);
                        }
                      }}
                      className={`cursor-pointer transition-colors duration-150 ${
                        isSelected
                          ? 'bg-[var(--bg-raised)]'
                          : isDemo
                          ? 'bg-[var(--bg-subtle)] hover:bg-[var(--bg-raised)]'
                          : 'hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      <td className="px-6 py-4 align-top">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[var(--ink-primary)] tabular-nums">
                            {order.id}
                          </span>
                          {isDemo && (
                            <span className="rounded bg-[#8C2D19] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#FAF8F5] dark:bg-[#B8432A]">
                              Live
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                          {order.touristCity}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)] tabular-nums">
                          {order.paymentMethod} · {order.updatedAt}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <p className="font-medium text-[var(--ink-primary)]">
                          {order.items}
                        </p>
                        <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                          {order.runnerName} ({order.runnerArea})
                        </p>
                        {order.qcPhotoLabel && (
                          <span className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-[#15803D] dark:text-[#22C55E]">
                            <Camera className="h-3 w-3" strokeWidth={1.75} />
                            {order.qcPhotoLabel}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4 align-top">
                        <div className="flex items-center gap-2">
                          <StatusGlyph stage={order.stage} />
                          <span
                            className={`text-xs font-medium ${
                              order.stage === 'DISPATCHED'
                                ? 'text-[#15803D] dark:text-[#22C55E]'
                                : needsPickup
                                ? 'text-[#8C2D19] dark:text-[#E0A444]'
                                : 'text-[var(--ink-primary)]'
                            }`}
                          >
                            {STAGE_LABELS[order.stage]}
                          </span>
                        </div>

                        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                          {ORDER_STAGES.map((stageKey, index) => {
                            const completed = index <= stageIdx;
                            const current = index === stageIdx;
                            return (
                              <div key={stageKey} className="min-w-0">
                                <div
                                  className={`h-1.5 w-full rounded-full ${
                                    completed
                                      ? order.stage === 'DISPATCHED'
                                        ? 'bg-[#15803D] dark:bg-[#22C55E]'
                                        : current && needsPickup
                                        ? 'bg-[#8C2D19] dark:bg-[#B8432A]'
                                        : 'bg-[#C88A2E] dark:bg-[#E0A444]'
                                      : 'bg-[var(--bg-raised)]'
                                  }`}
                                />
                                <p
                                  className={`mt-1 truncate text-[10px] ${
                                    completed
                                      ? 'font-medium text-[var(--ink-primary)]'
                                      : 'text-[var(--ink-muted)]'
                                  }`}
                                  title={STAGE_LABELS[stageKey]}
                                >
                                  {STAGE_SHORT_LABELS[stageKey]}
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        {onAdvanceOrder && quickAction && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAdvanceOrder(order.id, quickAction.nextStage);
                            }}
                            className="mad-btn mad-btn-secondary mt-2.5 h-7 rounded-lg px-2.5 text-[11px]"
                          >
                            <span>{quickAction.label}</span>
                            <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
                          </button>
                        )}
                      </td>

                      <td className="px-6 py-4 text-right align-top">
                        <p className="font-mono text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                          AED {order.totalAed}
                        </p>
                        <div className="mt-1 space-y-0.5 font-mono text-[11px] tabular-nums">
                          <p className="text-[#8C2D19] dark:text-[#E0A444]">
                            80% Family: {order.familyShareAed}
                          </p>
                          <p className="text-[var(--ink-secondary)]">
                            10% Runner: {order.runnerShareAed}
                          </p>
                          <p className="text-[var(--ink-muted)]">
                            10% Ops: {order.platformShareAed}
                          </p>
                          <p className="text-[10px] text-[var(--ink-muted)]">
                            +Buyer Courier (AED 25–30)
                          </p>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
