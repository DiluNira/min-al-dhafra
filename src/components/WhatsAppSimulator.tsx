'use client';

import {
  Camera,
  Check,
  CheckCheck,
  ExternalLink,
  MessageCircle,
  MessageSquare,
  Phone,
  RotateCcw,
  Send,
  ShoppingBag,
} from 'lucide-react';
import { DemoStep, useVendorStore } from '@/context/VendorStoreContext';
import { VendorProfile, WhatsAppMessage } from '@/lib/types';
import {
  DEFAULT_ADMIN_WHATSAPP_DIGITS,
  DEFAULT_ADMIN_WHATSAPP_NUMBER,
  buildWhatsAppDeepLink,
  formatWhatsAppDisplay,
} from '@/lib/whatsapp-client';

interface WhatsAppSimulatorProps {
  vendor: VendorProfile;
  messages: WhatsAppMessage[];
  demoStep: DemoStep;
  isSending: boolean;
  onSimulateReorder: () => void;
  onSimulateVendorReady: () => void;
  onSimulateRunnerPickup: () => void;
}

export function WhatsAppSimulator({
  vendor,
  messages,
  demoStep,
  isSending,
  onSimulateReorder,
  onSimulateVendorReady,
  onSimulateRunnerPickup,
}: WhatsAppSimulatorProps) {
  const {
    activeWhatsAppNumber,
    activeWhatsAppDigits,
    setActiveWhatsAppNumber,
    resetWhatsAppNumber,
  } = useVendorStore();

  const step1Active = demoStep === 0 || demoStep === 3;
  const canRunStep2 = demoStep === 1 && !isSending;
  const canRunStep3 = demoStep === 2 && !isSending;

  const isCustomNumber = activeWhatsAppDigits !== DEFAULT_ADMIN_WHATSAPP_DIGITS;
  const formattedNumber = formatWhatsAppDisplay(activeWhatsAppNumber);

  const reorderDeepLink = buildWhatsAppDeepLink(
    activeWhatsAppNumber,
    `REORDER ${vendor.featuredProduct.sku} | Pass ${vendor.passId} (${vendor.featuredProduct.name}) - Min Al Dhafra`
  );
  const artisanReadyDeepLink = buildWhatsAppDeepLink(
    activeWhatsAppNumber,
    `جاهز / Ready — ${vendor.name} (${vendor.boothCode}) order packed and ready for Youth Runner pickup.`
  );

  return (
    <section className="heritage-card flex h-full flex-col overflow-hidden rounded-2xl">
      <div className="border-b border-[var(--border-hairline)] px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--status-ok-border)] bg-[var(--status-ok-bg)] text-[#15803D] dark:text-[#22C55E]">
              <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <div>
              <h2 className="font-serif text-base font-semibold text-[var(--ink-primary)]">
                WhatsApp Cloud Simulator
              </h2>
              <p className="mt-0.5 font-mono text-[11px] text-[var(--ink-muted)]">
                POST /api/whatsapp/webhook · {vendor.location}
              </p>
            </div>
          </div>

          <a
            href={reorderDeepLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mad-btn mad-btn-whatsapp h-8 rounded-full px-3 text-[11px]"
          >
            <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span>Open in WhatsApp</span>
            <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
          </a>
        </div>

        {/* Editable Active WhatsApp Number Bar */}
        <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="active-whatsapp-number"
              className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8C2D19] dark:text-[#E0A444]"
            >
              <Phone className="h-3 w-3" strokeWidth={1.85} />
              <span>Active WhatsApp Number</span>
            </label>
            <span className="font-mono text-[10px] text-[#15803D] dark:text-[#22C55E]">
              wa.me/{activeWhatsAppDigits}
            </span>
          </div>

          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              id="active-whatsapp-number"
              type="tel"
              value={activeWhatsAppNumber}
              onChange={(e) => setActiveWhatsAppNumber(e.target.value)}
              placeholder={DEFAULT_ADMIN_WHATSAPP_NUMBER}
              className="h-9 flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 font-mono text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
            <div className="flex items-center gap-1.5">
              {isCustomNumber && (
                <button
                  type="button"
                  onClick={resetWhatsAppNumber}
                  className="mad-btn mad-btn-ghost h-9 rounded-lg px-2.5 text-[11px]"
                  title={`Reset to default admin number (${DEFAULT_ADMIN_WHATSAPP_NUMBER})`}
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Default</span>
                </button>
              )}
              <a
                href={artisanReadyDeepLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mad-btn mad-btn-secondary h-9 rounded-lg px-3 text-[11px]"
                title={`Send live [جاهز / Ready] ping to ${formattedNumber}`}
              >
                <span>Test Live Ping</span>
                <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
              </a>
            </div>
          </div>
          <p className="mt-1.5 text-[11px] text-[var(--ink-muted)]">
            Live target:{' '}
            <strong className="font-mono text-[var(--ink-primary)]">
              {formattedNumber}
            </strong>{' '}
            — updates all QR stickers, deep links &amp; webhook simulations.
          </p>
        </div>

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            disabled={isSending}
            onClick={onSimulateReorder}
            className={`mad-btn min-h-[44px] w-full justify-between px-3.5 py-2.5 text-left text-xs ${
              step1Active ? 'mad-btn-primary' : 'mad-btn-secondary'
            }`}
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>1. Simulate Tourist 30-Day Reorder (Dubai)</span>
            </span>
            {demoStep >= 1 && (
              <Check
                className={`h-4 w-4 shrink-0 ${
                  step1Active
                    ? 'text-[#FAF8F5]'
                    : 'text-[#15803D] dark:text-[#22C55E]'
                }`}
                strokeWidth={2}
              />
            )}
          </button>

          <button
            type="button"
            disabled={!canRunStep2}
            onClick={onSimulateVendorReady}
            className={`mad-btn min-h-[44px] w-full justify-between px-3.5 py-2.5 text-left text-xs ${
              canRunStep2 ? 'mad-btn-primary' : 'mad-btn-secondary'
            }`}
          >
            <span className="flex items-center gap-2">
              <Send className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>
                2. Simulate Artisan Tapping{' '}
                <span lang="ar" dir="rtl" className="font-arabic font-semibold">
                  [جاهز / Ready]
                </span>
              </span>
            </span>
            {demoStep >= 2 && (
              <Check
                className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#22C55E]"
                strokeWidth={2}
              />
            )}
          </button>

          <button
            type="button"
            disabled={!canRunStep3}
            onClick={onSimulateRunnerPickup}
            className={`mad-btn min-h-[44px] w-full justify-between px-3.5 py-2.5 text-left text-xs ${
              canRunStep3 ? 'mad-btn-primary' : 'mad-btn-secondary'
            }`}
          >
            <span className="flex items-center gap-2">
              <Camera className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>3. Simulate Youth Runner Pickup &amp; Photo QC</span>
            </span>
            {demoStep === 3 && (
              <Check
                className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#22C55E]"
                strokeWidth={2}
              />
            )}
          </button>
        </div>
      </div>

      <div className="max-h-[540px] flex-1 space-y-3 overflow-y-auto bg-[var(--bg-subtle)] p-4">
        {messages.map((msg) => {
          const isOutbound = msg.direction === 'outbound';
          return (
            <div
              key={msg.id}
              className={`message-enter rounded-xl border p-3.5 text-xs ${
                isOutbound
                  ? 'ml-3 border-[var(--border-hairline)] bg-[var(--bg-raised)] sm:ml-6'
                  : 'mr-3 border-[var(--border-hairline)] bg-[var(--bg-surface)] sm:mr-6'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {msg.senderName}
                  </span>
                  <span className="heritage-pill-badge rounded px-1.5 py-0.5 font-mono text-[10px]">
                    {msg.senderRole}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1 font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                  <span>{msg.timestamp}</span>
                  <CheckCheck
                    className="h-3.5 w-3.5 text-[#15803D] dark:text-[#22C55E]"
                    strokeWidth={1.75}
                  />
                </div>
              </div>

              {msg.bodyAr && (
                <p
                  lang="ar"
                  dir="rtl"
                  className="mt-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-arabic text-[13px] font-medium leading-relaxed text-[#8C2D19] dark:text-[#E0A444]"
                >
                  {msg.bodyAr}
                </p>
              )}

              <p className="mt-2 leading-relaxed text-[var(--ink-primary)]">
                {msg.bodyEn}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2 font-mono text-[10px] text-[var(--ink-muted)]">
                <div className="flex items-center gap-2">
                  {msg.orderId && (
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {msg.orderId}
                    </span>
                  )}
                  {msg.attachmentLabel && (
                    <span className="inline-flex items-center gap-1 text-[#15803D] dark:text-[#22C55E]">
                      <Camera className="h-3 w-3" strokeWidth={1.75} />
                      {msg.attachmentLabel}
                    </span>
                  )}
                </div>
                {msg.webhookStatus && (
                  <span className="text-[#15803D] dark:text-[#22C55E]">
                    Webhook {msg.webhookStatus}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
