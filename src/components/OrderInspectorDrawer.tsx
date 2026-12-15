'use client';

import { useEffect } from 'react';
import { ArrowRight, Camera, MapPin, User, X } from 'lucide-react';
import {
  ORDER_STAGES,
  Order,
  OrderStage,
  STAGE_LABELS,
  VendorProfile,
} from '@/lib/types';
import { StatusGlyph } from './StatusGlyph';

interface OrderInspectorDrawerProps {
  order: Order | null;
  vendor: VendorProfile;
  onClose: () => void;
  onAdvanceOrder: (orderId: string, nextStage: OrderStage) => void;
}

function getNextStageAction(
  stage: OrderStage
): { nextStage: OrderStage; label: string } | null {
  if (stage === 'PAID') {
    return {
      nextStage: 'WHATSAPP_SENT',
      label: 'Send Arabic WhatsApp ping',
    };
  }
  if (stage === 'WHATSAPP_SENT') {
    return {
      nextStage: 'VENDOR_READY',
      label: 'Mark artisan [جاهز / Ready]',
    };
  }
  if (stage === 'VENDOR_READY') {
    return {
      nextStage: 'DISPATCHED',
      label: 'Verify runner pickup & QC',
    };
  }
  return null;
}

export function OrderInspectorDrawer({
  order,
  vendor,
  onClose,
  onAdvanceOrder,
}: OrderInspectorDrawerProps) {
  useEffect(() => {
    if (!order) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const currentIdx = ORDER_STAGES.indexOf(order.stage);
  const nextAction = getNextStageAction(order.stage);

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-order-title"
    >
      <button
        type="button"
        aria-label="Close order details"
        onClick={onClose}
        className="fixed inset-0 bg-[#1f1b16]/35 transition-opacity duration-200"
      />

      <aside className="drawer-enter relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#1f1b16]/10 bg-[#fdfbf7] shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#1f1b16]/10 px-6 py-5">
          <div>
            <div className="flex items-center gap-2">
              <StatusGlyph stage={order.stage} />
              <span
                id="drawer-order-title"
                className="font-mono text-sm font-medium text-[#1f1b16]"
              >
                {order.id}
              </span>
              <span className="rounded-md bg-[#efe9df] px-2 py-0.5 font-mono text-[11px] text-[#5e554a]">
                {order.paymentMethod}
              </span>
            </div>
            <p className="mt-1.5 text-base font-medium text-[#1f1b16]">
              {order.items}
            </p>
            <p className="mt-0.5 text-xs text-[#5e554a]">
              {STAGE_LABELS[order.stage]}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#1f1b16]/10 bg-[#fdfbf7] text-[#5e554a] transition-colors duration-150 hover:bg-[#efe9df] hover:text-[#1f1b16]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f4ee] p-4">
            <p className="text-xs font-medium text-[#5e554a]">
              Homestead to buyer route
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs font-medium text-[#1f1b16]">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#fdfbf7] px-2 py-1 border border-[#1f1b16]/10">
                <MapPin className="h-3.5 w-3.5 text-[#7c2d12]" strokeWidth={1.5} />
                {vendor.location}
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#7b7266]" strokeWidth={1.5} />
              <span className="rounded-md bg-[#fdfbf7] px-2 py-1 border border-[#1f1b16]/10">
                Liwa Courier Hub
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#7b7266]" strokeWidth={1.5} />
              <span className="rounded-md bg-[#fdfbf7] px-2 py-1 border border-[#1f1b16]/10">
                {order.touristCity}
              </span>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-[#5e554a]">
              <User className="h-3.5 w-3.5 text-[#5e554a]" strokeWidth={1.5} />
              <span>
                Youth runner: <strong className="font-medium text-[#1f1b16]">{order.runnerName}</strong> ({order.runnerArea})
              </span>
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#5e554a]">
              4-stage lifecycle
            </p>
            <ol className="mt-3 space-y-3">
              {ORDER_STAGES.map((stageKey, idx) => {
                const done = idx <= currentIdx;
                const active = idx === currentIdx;
                return (
                  <li
                    key={stageKey}
                    className={`flex items-start gap-3 rounded-[10px] border px-3.5 py-2.5 ${
                      active
                        ? 'border-[#7c2d12]/30 bg-[#efe9df]/70'
                        : 'border-[#1f1b16]/10 bg-[#fdfbf7]'
                    }`}
                  >
                    <div className="mt-0.5">
                      <StatusGlyph stage={stageKey} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-medium ${
                          done ? 'text-[#1f1b16]' : 'text-[#7b7266]'
                        }`}
                      >
                        {STAGE_LABELS[stageKey]}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#7b7266]">
                        {active
                          ? `Current · updated ${order.updatedAt}`
                          : done
                          ? 'Completed'
                          : 'Pending'}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <div>
            <p className="text-xs font-medium text-[#5e554a]">
              80 / 10 / 10 settlement split
            </p>
            <div className="mt-2.5 divide-y divide-[#1f1b16]/10 rounded-xl border border-[#1f1b16]/10 bg-[#fdfbf7] text-xs">
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[#5e554a]">Order total ({order.paymentMethod})</span>
                <span className="font-mono font-medium text-[#1f1b16] tabular-nums">
                  AED {order.totalAed}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="font-medium text-[#7c2d12]">
                  80% Productive family payout
                </span>
                <span className="font-mono font-medium text-[#7c2d12] tabular-nums">
                  AED {order.familyShareAed}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[#5e554a]">10% Youth runner pickup</span>
                <span className="font-mono font-medium text-[#1f1b16] tabular-nums">
                  AED {order.runnerShareAed}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-[#5e554a]">10% Payment &amp; API ops</span>
                <span className="font-mono text-[#5e554a] tabular-nums">
                  AED {order.platformShareAed}
                </span>
              </div>
            </div>
          </div>

          {order.qcPhotoLabel && (
            <div className="rounded-xl border border-[#15803d]/25 bg-[#f0fdf4] px-4 py-3 text-xs text-[#166534]">
              <div className="flex items-center gap-2 font-medium">
                <Camera className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>Runner packaging QC photo attached</span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-[#15803d]">
                {order.qcPhotoLabel}
              </p>
            </div>
          )}
        </div>

        <div className="border-t border-[#1f1b16]/10 px-6 py-4">
          {nextAction ? (
            <button
              type="button"
              onClick={() => onAdvanceOrder(order.id, nextAction.nextStage)}
              className="w-full rounded-[10px] bg-[#7c2d12] px-4 py-2.5 text-xs font-medium text-[#fdfbf7] transition-colors duration-150 hover:bg-[#63230e]"
            >
              {nextAction.label}
            </button>
          ) : (
            <p className="text-center font-mono text-xs text-[#15803d]">
              Settled and dispatched to courier hub
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
