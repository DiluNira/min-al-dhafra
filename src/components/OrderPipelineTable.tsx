'use client';

import { Camera, ChevronRight } from 'lucide-react';
import {
  ORDER_STAGES,
  Order,
  OrderStage,
  STAGE_LABELS,
  STAGE_SHORT_LABELS,
} from '@/lib/types';
import { StatusGlyph } from './StatusGlyph';

export type PipelineFilter = OrderStage | 'ALL' | 'ACTIVE';

interface OrderPipelineTableProps {
  orders: Order[];
  filter: PipelineFilter;
  onChangeFilter: (next: PipelineFilter) => void;
  activeDemoOrderId: string | null;
  selectedOrderId: string | null;
  onSelectOrder: (orderId: string) => void;
}

export function OrderPipelineTable({
  orders,
  filter,
  onChangeFilter,
  activeDemoOrderId,
  selectedOrderId,
  onSelectOrder,
}: OrderPipelineTableProps) {
  const filteredOrders = orders.filter((order) => {
    if (filter === 'ACTIVE') return order.stage !== 'DISPATCHED';
    if (filter === 'ALL') return true;
    return order.stage === filter;
  });

  const activeCount = orders.filter((o) => o.stage !== 'DISPATCHED').length;
  const dispatchedCount = orders.filter((o) => o.stage === 'DISPATCHED').length;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7]">
      <div className="flex flex-col gap-3 border-b border-[#1f1b16]/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="text-sm font-medium text-[#1f1b16] sm:text-base">
            Order &amp; fulfillment pipeline
          </h2>
          <p className="mt-0.5 text-xs text-[#5e554a]">
            Click any row or press{' '}
            <kbd className="rounded bg-[#efe9df] px-1.5 py-0.5 font-mono text-[10px] text-[#1f1b16]">
              j
            </kbd>{' '}
            /{' '}
            <kbd className="rounded bg-[#efe9df] px-1.5 py-0.5 font-mono text-[10px] text-[#1f1b16]">
              k
            </kbd>{' '}
            to inspect route, split, and QC proof
          </p>
        </div>

        <div
          className="inline-flex flex-wrap rounded-[10px] border border-[#1f1b16]/10 bg-[#efe9df] p-1 text-xs font-medium"
          role="group"
          aria-label="Filter pipeline orders"
        >
          <button
            type="button"
            onClick={() => onChangeFilter('ALL')}
            className={`rounded-md px-3 py-1.5 transition-colors duration-150 ${
              filter === 'ALL'
                ? 'bg-[#1f1b16] text-[#fdfbf7]'
                : 'text-[#5e554a] hover:text-[#1f1b16]'
            }`}
          >
            All ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => onChangeFilter('ACTIVE')}
            className={`rounded-md px-3 py-1.5 transition-colors duration-150 ${
              filter === 'ACTIVE'
                ? 'bg-[#1f1b16] text-[#fdfbf7]'
                : 'text-[#5e554a] hover:text-[#1f1b16]'
            }`}
          >
            In fulfillment ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => onChangeFilter('DISPATCHED')}
            className={`rounded-md px-3 py-1.5 transition-colors duration-150 ${
              filter === 'DISPATCHED'
                ? 'bg-[#1f1b16] text-[#fdfbf7]'
                : 'text-[#5e554a] hover:text-[#1f1b16]'
            }`}
          >
            Dispatched ({dispatchedCount})
          </button>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-[#1f1b16]">
            No orders match this stage filter
          </p>
          <p className="mt-1 text-xs text-[#5e554a]">
            Currently filtering by{' '}
            <span className="font-mono text-[#1f1b16]">
              {filter === 'ACTIVE' ? 'In fulfillment' : STAGE_LABELS[filter as OrderStage]}
            </span>
            .
          </p>
          <button
            type="button"
            onClick={() => onChangeFilter('ALL')}
            className="mt-4 rounded-[10px] border border-[#1f1b16]/15 bg-[#efe9df] px-3.5 py-2 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#e5ddd0]"
          >
            Clear filter
          </button>
        </div>
      ) : (
        <>
          {/* Mobile record list (< md) */}
          <ul className="divide-y divide-[#1f1b16]/10 md:hidden">
            {filteredOrders.map((order) => {
              const isSelected = order.id === selectedOrderId;
              const isDemo = order.id === activeDemoOrderId;
              return (
                <li key={order.id}>
                  <button
                    type="button"
                    onClick={() => onSelectOrder(order.id)}
                    className={`flex w-full items-start justify-between gap-3 px-4 py-4 text-left transition-colors duration-150 ${
                      isSelected
                        ? 'bg-[#efe9df]'
                        : isDemo
                        ? 'bg-[#efe9df]/50'
                        : 'hover:bg-[#f7f4ee]'
                    }`}
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusGlyph stage={order.stage} />
                        <span className="font-mono text-xs font-medium text-[#1f1b16]">
                          {order.id}
                        </span>
                        <span className="text-xs text-[#5e554a]">
                          {order.touristCity}
                        </span>
                        {isDemo && (
                          <span className="rounded bg-[#7c2d12] px-1.5 py-0.5 font-mono text-[10px] text-[#fdfbf7]">
                            Live demo
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-[#1f1b16]">
                        {order.items}
                      </p>
                      <p className="text-xs text-[#5e554a]">
                        {STAGE_LABELS[order.stage]} · {order.runnerName}
                      </p>
                      <p className="font-mono text-[11px] text-[#7b7266] tabular-nums">
                        80% Family AED {order.familyShareAed} · 10% Runner AED{' '}
                        {order.runnerShareAed} · 10% Ops AED{' '}
                        {order.platformShareAed}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span className="font-mono text-sm font-medium text-[#1f1b16] tabular-nums">
                        AED {order.totalAed}
                      </span>
                      <ChevronRight
                        className="h-4 w-4 text-[#7b7266]"
                        strokeWidth={1.5}
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Desktop ledger table (>= md) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[740px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[#1f1b16]/10 bg-[#f7f4ee] text-xs font-medium text-[#5e554a]">
                  <th className="px-6 py-2.5 font-medium">Order</th>
                  <th className="px-4 py-2.5 font-medium">
                    Items &amp; youth runner
                  </th>
                  <th className="px-4 py-2.5 font-medium">4-stage progress</th>
                  <th className="px-6 py-2.5 text-right font-medium">
                    80% / 10% / 10% split (AED)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f1b16]/10">
                {filteredOrders.map((order) => {
                  const stageIdx = ORDER_STAGES.indexOf(order.stage);
                  const isDemo = order.id === activeDemoOrderId;
                  const isSelected = order.id === selectedOrderId;
                  const needsPickup = order.stage === 'VENDOR_READY';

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
                          ? 'bg-[#efe9df]'
                          : isDemo
                          ? 'bg-[#efe9df]/55 hover:bg-[#efe9df]'
                          : 'hover:bg-[#f7f4ee]'
                      }`}
                    >
                      <td className="px-6 py-3.5 align-top">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-medium text-[#1f1b16] tabular-nums">
                            {order.id}
                          </span>
                          {isDemo && (
                            <span className="rounded bg-[#7c2d12] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#fdfbf7]">
                              Live
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-[#5e554a]">
                          {order.touristCity}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-[#7b7266] tabular-nums">
                          {order.paymentMethod} · {order.updatedAt}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <p className="font-medium text-[#1f1b16]">
                          {order.items}
                        </p>
                        <p className="mt-1 text-xs text-[#5e554a]">
                          {order.runnerName} ({order.runnerArea})
                        </p>
                        {order.qcPhotoLabel && (
                          <span className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-[#15803d]">
                            <Camera className="h-3 w-3" strokeWidth={1.5} />
                            {order.qcPhotoLabel}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-center gap-2">
                          <StatusGlyph stage={order.stage} />
                          <span
                            className={`text-xs font-medium ${
                              order.stage === 'DISPATCHED'
                                ? 'text-[#15803d]'
                                : needsPickup
                                ? 'text-[#7c2d12]'
                                : 'text-[#1f1b16]'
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
                                  className={`h-1 w-full rounded-full ${
                                    completed
                                      ? order.stage === 'DISPATCHED'
                                        ? 'bg-[#15803d]'
                                        : current && needsPickup
                                        ? 'bg-[#7c2d12]'
                                        : 'bg-[#5e554a]'
                                      : 'bg-[#e7e0d6]'
                                  }`}
                                />
                                <p
                                  className={`mt-1 truncate text-[10px] ${
                                    completed
                                      ? 'font-medium text-[#1f1b16]'
                                      : 'text-[#7b7266]'
                                  }`}
                                  title={STAGE_LABELS[stageKey]}
                                >
                                  {STAGE_SHORT_LABELS[stageKey]}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </td>

                      <td className="px-6 py-3.5 text-right align-top">
                        <p className="font-mono text-sm font-medium text-[#1f1b16] tabular-nums">
                          {order.totalAed}
                        </p>
                        <div className="mt-1 space-y-0.5 font-mono text-[11px] tabular-nums">
                          <p className="text-[#7c2d12]">
                            80% Family: {order.familyShareAed}
                          </p>
                          <p className="text-[#5e554a]">
                            10% Runner: {order.runnerShareAed}
                          </p>
                          <p className="text-[#7b7266]">
                            10% Platform: {order.platformShareAed}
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
