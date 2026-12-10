'use client';

import { useState } from 'react';
import { Camera, CheckCircle2, MapPin, ShieldCheck, User } from 'lucide-react';
import {
  ORDER_STAGES,
  Order,
  OrderStage,
  STAGE_LABELS,
  STAGE_SHORT_LABELS,
} from '@/lib/types';

interface OrderPipelineTableProps {
  orders: Order[];
  activeDemoOrderId: string | null;
}

type OrderFilter = 'ALL' | 'ACTIVE' | 'DISPATCHED';

function getStageIndex(stage: OrderStage): number {
  return ORDER_STAGES.indexOf(stage);
}

export function OrderPipelineTable({
  orders,
  activeDemoOrderId,
}: OrderPipelineTableProps) {
  const [filter, setFilter] = useState<OrderFilter>('ALL');

  const filteredOrders = orders.filter((order) => {
    if (filter === 'ACTIVE') return order.stage !== 'DISPATCHED';
    if (filter === 'DISPATCHED') return order.stage === 'DISPATCHED';
    return true;
  });

  const activeCount = orders.filter((o) => o.stage !== 'DISPATCHED').length;
  const dispatchedCount = orders.filter((o) => o.stage === 'DISPATCHED').length;

  return (
    <section className="rounded-2xl border border-[#e7e0d6] bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-[#e7e0d6] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#1c1917]">
            Order &amp; Youth Runner Fulfillment Pipeline
          </h2>
          <p className="mt-0.5 text-xs text-[#57534e]">
            4-stage live WhatsApp workflow with 80% Family / 10% Youth Runner /
            10% Platform split on every order
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border border-[#e7e0d6] bg-[#faf6f1] p-1 text-xs font-medium"
          role="group"
          aria-label="Filter pipeline orders"
        >
          <button
            type="button"
            onClick={() => setFilter('ALL')}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              filter === 'ALL'
                ? 'bg-[#7c2d12] text-white'
                : 'text-[#57534e] hover:text-[#1c1917]'
            }`}
          >
            All ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('ACTIVE')}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              filter === 'ACTIVE'
                ? 'bg-[#7c2d12] text-white'
                : 'text-[#57534e] hover:text-[#1c1917]'
            }`}
          >
            In Fulfillment ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('DISPATCHED')}
            className={`rounded-md px-3 py-1.5 transition-colors ${
              filter === 'DISPATCHED'
                ? 'bg-[#7c2d12] text-white'
                : 'text-[#57534e] hover:text-[#1c1917]'
            }`}
          >
            Dispatched ({dispatchedCount})
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#e7e0d6] bg-[#faf6f1] text-xs font-semibold text-[#57534e]">
              <th className="px-5 py-3">Order &amp; Tourist</th>
              <th className="px-4 py-3">Items &amp; Youth Runner</th>
              <th className="px-4 py-3">4-Stage Pipeline Status</th>
              <th className="px-5 py-3 text-right">
                80% / 10% / 10% Split
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f1ebe2]">
            {filteredOrders.map((order) => {
              const stageIdx = getStageIndex(order.stage);
              const isHighlighted = order.id === activeDemoOrderId;

              return (
                <tr
                  key={order.id}
                  className={`transition-colors ${
                    isHighlighted
                      ? 'bg-[#fffbeb]'
                      : 'hover:bg-[#faf6f1]/60'
                  }`}
                >
                  <td className="px-5 py-4 align-top">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#1c1917] tabular-nums">
                        {order.id}
                      </span>
                      {isHighlighted && (
                        <span className="rounded bg-[#d97706] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          LIVE DEMO
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-xs text-[#57534e]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#7c2d12]" />
                      <span>{order.touristCity}</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px] text-[#57534e]">
                      <span className="rounded border border-[#e7e0d6] bg-white px-1.5 py-0.5 font-medium text-[#1c1917]">
                        {order.paymentMethod}
                      </span>
                      <span className="tabular-nums">{order.updatedAt}</span>
                    </div>
                  </td>

                  <td className="px-4 py-4 align-top">
                    <p className="font-semibold text-[#1c1917]">{order.items}</p>
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#57534e]">
                      <User className="h-3.5 w-3.5 shrink-0 text-[#d97706]" />
                      <span>
                        {order.runnerName} ({order.runnerArea})
                      </span>
                    </div>
                    {order.qcPhotoLabel && (
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                        <Camera className="h-3 w-3" />
                        <span>{order.qcPhotoLabel}</span>
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-4 align-top">
                    <div className="flex items-center gap-1.5">
                      {order.stage === 'DISPATCHED' ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <ShieldCheck className="h-4 w-4 shrink-0 text-[#d97706]" />
                      )}
                      <span
                        className={`text-xs font-semibold ${
                          order.stage === 'DISPATCHED'
                            ? 'text-emerald-800'
                            : 'text-[#7c2d12]'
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
                                    ? 'bg-emerald-600'
                                    : current
                                    ? 'bg-[#d97706]'
                                    : 'bg-[#7c2d12]'
                                  : 'bg-[#e7e0d6]'
                              }`}
                            />
                            <p
                              className={`mt-1 truncate text-[10px] ${
                                completed
                                  ? 'font-semibold text-[#1c1917]'
                                  : 'text-[#78716c]'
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

                  <td className="px-5 py-4 text-right align-top">
                    <p className="font-bold text-[#1c1917] tabular-nums">
                      AED {order.totalAed}
                    </p>
                    <div className="mt-1.5 flex flex-col items-end gap-1 text-[11px] tabular-nums">
                      <span className="rounded bg-[#fff7ed] px-2 py-0.5 font-semibold text-[#7c2d12]">
                        80% Family: AED {order.familyShareAed}
                      </span>
                      <span className="rounded bg-[#fef3c7] px-2 py-0.5 font-semibold text-[#b45309]">
                        10% Runner: AED {order.runnerShareAed}
                      </span>
                      <span className="text-[#57534e]">
                        10% Platform: AED {order.platformShareAed}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
