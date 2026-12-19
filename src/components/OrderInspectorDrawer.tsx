'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Camera, Check, MapPin, Sparkles, User, X } from 'lucide-react';
import {
  ORDER_STAGES,
  Order,
  OrderStage,
  VendorProfile,
} from '@/lib/types';
import { StatusGlyph } from './StatusGlyph';

interface OrderInspectorDrawerProps {
  order: Order | null;
  vendor: VendorProfile;
  onClose: () => void;
  onAdvanceOrder: (orderId: string, nextStage: OrderStage) => void;
}

const FRIENDLY_STAGE_LABELS: Record<OrderStage, string> = {
  PAID: 'Customer Paid (Apple Pay, simulated)',
  WHATSAPP_SENT: 'Shop Alerted on WhatsApp',
  VENDOR_READY: 'Packed & Ready for Runner',
  DISPATCHED: 'Picked Up & Sent to Customer',
};

const DRAWER_SPRING = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 32,
};

function getNextStageAction(
  stage: OrderStage
): { nextStage: OrderStage; label: string } | null {
  if (stage === 'PAID' || stage === 'WHATSAPP_SENT') {
    return {
      nextStage: 'VENDOR_READY',
      label: 'Mark Ready for Pickup',
    };
  }
  if (stage === 'VENDOR_READY') {
    return {
      nextStage: 'DISPATCHED',
      label: 'Mark Picked Up by Runner',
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
  const prefersReducedMotion = useReducedMotion();
  const [celebratingStage, setCelebratingStage] = useState<OrderStage | null>(null);
  const prevStageRef = useRef<{ id: string; stage: OrderStage } | null>(null);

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

  // Trigger a subtle gold ring + check celebration pulse whenever the order advances
  useEffect(() => {
    if (!order) {
      prevStageRef.current = null;
      setCelebratingStage(null);
      return;
    }

    const prev = prevStageRef.current;
    if (prev && prev.id === order.id && prev.stage !== order.stage) {
      setCelebratingStage(order.stage);
      const timer = window.setTimeout(() => {
        setCelebratingStage(null);
      }, 1100);
      prevStageRef.current = { id: order.id, stage: order.stage };
      return () => window.clearTimeout(timer);
    }

    prevStageRef.current = { id: order.id, stage: order.stage };
  }, [order]);

  const currentIdx = order ? ORDER_STAGES.indexOf(order.stage) : -1;
  const nextAction = order ? getNextStageAction(order.stage) : null;

  return (
    <AnimatePresence>
      {order && (
        <div
          key="order-inspector-root"
          className="fixed inset-0 z-40 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-order-title"
        >
          {/* Smooth backdrop blur fade */}
          <motion.button
            type="button"
            aria-label="Close order details"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 bg-[#141210]/55 backdrop-blur-[3px]"
          />

          {/* Spring slide-in drawer */}
          <motion.aside
            initial={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
            animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: '100%' }}
            transition={prefersReducedMotion ? { duration: 0.16 } : DRAWER_SPRING}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl will-change-transform"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-5 sm:px-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex items-center justify-center">
                    <StatusGlyph stage={order.stage} />
                    <AnimatePresence>
                      {celebratingStage && !prefersReducedMotion && (
                        <motion.span
                          key={`header-ring-${celebratingStage}`}
                          initial={{ scale: 0.7, opacity: 0.9 }}
                          animate={{ scale: 2.4, opacity: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.75, ease: 'easeOut' }}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#E0A444]"
                        />
                      )}
                    </AnimatePresence>
                  </div>
                  <span
                    id="drawer-order-title"
                    className="font-mono text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    {order.id}
                  </span>
                  <span className="heritage-pill-badge rounded-full px-2.5 py-0.5 text-xs font-medium">
                    {order.paymentMethod}
                  </span>
                  <AnimatePresence>
                    {celebratingStage && (
                      <motion.span
                        key={`pulse-badge-${celebratingStage}`}
                        initial={{ opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.22 }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E0A444]/60 bg-[#E0A444]/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#8C2D19] dark:text-[#E0A444]"
                      >
                        <Sparkles className="h-3 w-3" strokeWidth={2} />
                        <span>Stage Advanced</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                <p className="mt-2 font-serif text-lg font-semibold text-[var(--ink-primary)]">
                  {order.items}
                </p>
                <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                  {FRIENDLY_STAGE_LABELS[order.stage]}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="mad-btn mad-btn-secondary h-11 w-11 shrink-0 rounded-full p-0"
              >
                <X className="h-5 w-5" strokeWidth={1.85} />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
              {/* Delivery Route */}
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
                <p className="text-sm font-semibold text-[#8C2D19] dark:text-[#E0A444]">
                  Delivery Route
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--ink-primary)]">
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5">
                    <MapPin
                      className="h-4 w-4 text-[#8C2D19] dark:text-[#E0A444]"
                      strokeWidth={1.85}
                    />
                    {vendor.location}
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-[var(--ink-muted)]"
                    strokeWidth={1.85}
                  />
                  <span className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5">
                    {order.touristCity}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-2 text-sm text-[var(--ink-secondary)]">
                  <User className="h-4 w-4" strokeWidth={1.85} />
                  <span>
                    Youth Runner:{' '}
                    <strong className="font-semibold text-[var(--ink-primary)]">
                      {order.runnerName}
                    </strong>{' '}
                    ({order.runnerArea})
                  </span>
                </div>
              </div>

              {/* Payout Split */}
              <div>
                <p className="text-base font-semibold text-[var(--ink-primary)]">
                  80 / 10 / 10 Payout Split
                </p>
                <div className="mt-3 divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm">
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-[var(--ink-secondary)]">Order Total</span>
                    <span className="font-mono text-base font-semibold text-[var(--ink-primary)] tabular-nums">
                      AED {order.totalAed}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="font-semibold text-[#8C2D19] dark:text-[#E0A444]">
                      Family Share (80%)
                    </span>
                    <span className="font-mono text-base font-semibold text-[#8C2D19] dark:text-[#E0A444] tabular-nums">
                      AED {order.familyShareAed}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-[var(--ink-secondary)]">
                      Youth Runner (10%)
                    </span>
                    <span className="font-mono text-base font-medium text-[var(--ink-primary)] tabular-nums">
                      AED {order.runnerShareAed}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-[var(--ink-secondary)]">
                      Platform (10%)
                    </span>
                    <span className="font-mono text-base text-[var(--ink-muted)] tabular-nums">
                      AED {order.platformShareAed}
                    </span>
                  </div>
                </div>
              </div>

              {/* Order Steps with stage-advance celebration pulse */}
              <div>
                <p className="text-base font-semibold text-[var(--ink-primary)]">
                  Order Progress
                </p>
                <ol className="mt-3 space-y-2.5">
                  {ORDER_STAGES.map((stageKey, idx) => {
                    const done = idx <= currentIdx;
                    const active = idx === currentIdx;
                    const isCelebrating = celebratingStage === stageKey;

                    return (
                      <li
                        key={stageKey}
                        className={`relative flex items-start gap-3 overflow-hidden rounded-2xl border px-4 py-3 transition-colors ${
                          active
                            ? 'border-[#C88A2E] bg-[var(--bg-raised)] dark:border-[#E0A444]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        <div className="relative mt-1 flex items-center justify-center">
                          {isCelebrating ? (
                            <motion.span
                              initial={
                                prefersReducedMotion
                                  ? false
                                  : { scale: 0.6, opacity: 0 }
                              }
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{
                                type: 'spring',
                                stiffness: 460,
                                damping: 22,
                              }}
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#C88A2E] text-[#FAF8F5] dark:bg-[#E0A444] dark:text-[#141210]"
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                            </motion.span>
                          ) : (
                            <StatusGlyph stage={stageKey} />
                          )}

                          {isCelebrating && !prefersReducedMotion && (
                            <motion.span
                              initial={{ scale: 0.7, opacity: 0.85 }}
                              animate={{ scale: 2.3, opacity: 0 }}
                              transition={{ duration: 0.85, ease: 'easeOut' }}
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#C88A2E] dark:border-[#E0A444]"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm font-medium ${
                              done
                                ? 'text-[var(--ink-primary)]'
                                : 'text-[var(--ink-muted)]'
                            }`}
                          >
                            {FRIENDLY_STAGE_LABELS[stageKey]}
                          </p>
                          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                            {active
                              ? `Now · ${order.updatedAt}`
                              : done
                              ? 'Done'
                              : 'Next'}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {order.qcPhotoLabel && (
                <div className="rounded-2xl border border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] px-4 py-3.5 text-sm text-[#15803D] dark:text-[#22C55E]">
                  <div className="flex items-center gap-2 font-semibold">
                    <Camera className="h-4 w-4 shrink-0" strokeWidth={1.85} />
                    <span>Runner pickup photo confirmed</span>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-[var(--border-hairline)] px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6">
              {nextAction ? (
                <button
                  type="button"
                  onClick={() => onAdvanceOrder(order.id, nextAction.nextStage)}
                  className="mad-btn mad-btn-primary min-h-[54px] w-full rounded-2xl px-5 text-base"
                >
                  {nextAction.label}
                </button>
              ) : (
                <p className="text-center text-sm font-semibold text-[#15803D] dark:text-[#22C55E]">
                  Order completed and paid out
                </p>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
