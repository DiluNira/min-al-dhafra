'use client';

import {
  Bike,
  Check,
  CheckCheck,
  ChevronDown,
  ExternalLink,
  MessageCircle,
  Phone,
  QrCode,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
} from 'lucide-react';
import { useVendorStore } from '@/context/VendorStoreContext';
import {
  DEFAULT_ADMIN_WHATSAPP_DIGITS,
  DEFAULT_ADMIN_WHATSAPP_NUMBER,
  buildWhatsAppDeepLink,
  formatWhatsAppDisplay,
} from '@/lib/whatsapp-client';

function formatEventTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Dubai',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function WhatsAppPage() {
  const {
    activeVendor,
    activeWhatsAppNumber,
    activeWhatsAppDigits,
    setActiveWhatsAppNumber,
    resetWhatsAppNumber,
    vendorMessages,
    vendorOrders,
    webhookEvents,
    demoStep,
    isSending,
    simulateReorder,
    simulateVendorReady,
    simulateRunnerPickup,
    advanceOrder,
    refreshWebhookEvents,
  } = useVendorStore();

  const isCustomNumber = activeWhatsAppDigits !== DEFAULT_ADMIN_WHATSAPP_DIGITS;
  const formattedNumber = formatWhatsAppDisplay(activeWhatsAppNumber);

  const directWhatsAppUrl = buildWhatsAppDeepLink(
    activeWhatsAppNumber,
    `REORDER ${activeVendor.featuredProduct.sku} | Pass ${activeVendor.passId} (${activeVendor.featuredProduct.name}) - Min Al Dhafra`
  );

  const handleFestivalQrScan = async () => {
    await simulateReorder();
  };

  const handleThirtyDayReorder = async () => {
    if (demoStep === 1) {
      await simulateVendorReady();
    } else {
      await simulateReorder();
    }
  };

  const handleRunnerPickup = async () => {
    if (demoStep === 2) {
      await simulateRunnerPickup();
      return;
    }
    const readyOrder = vendorOrders.find((o) => o.stage === 'VENDOR_READY');
    if (readyOrder) {
      advanceOrder(readyOrder.id, 'DISPATCHED');
      return;
    }
    await simulateReorder();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
          WhatsApp Messages
        </h1>
        <p className="mt-1 text-base text-[var(--ink-secondary)]">
          Test live WhatsApp messages for {activeVendor.name}.
        </p>
      </div>

      {/* Clean editable WhatsApp number + 3 big friendly action buttons + Open in WhatsApp */}
      <section className="heritage-card space-y-5 rounded-3xl p-5 sm:p-6">
        <div>
          <label
            htmlFor="whatsapp-phone-input"
            className="flex items-center gap-2 text-base font-semibold text-[var(--ink-primary)]"
          >
            <Phone
              className="h-4 w-4 text-[#8C2D19] dark:text-[#E0A444]"
              strokeWidth={1.9}
            />
            <span>WhatsApp Number</span>
          </label>
          <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
            <input
              id="whatsapp-phone-input"
              type="tel"
              value={activeWhatsAppNumber}
              onChange={(e) => setActiveWhatsAppNumber(e.target.value)}
              placeholder={DEFAULT_ADMIN_WHATSAPP_NUMBER}
              className="min-h-[52px] flex-1 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 font-mono text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
            {isCustomNumber && (
              <button
                type="button"
                onClick={resetWhatsAppNumber}
                className="mad-btn mad-btn-secondary min-h-[52px] rounded-2xl px-4 text-sm"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={1.85} />
                <span>Reset to Default</span>
              </button>
            )}
          </div>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            Active number:{' '}
            <strong className="font-mono text-[var(--ink-primary)]">
              {formattedNumber}
            </strong>
          </p>
        </div>

        {/* 3 big friendly action buttons */}
        <div className="space-y-3">
          <button
            type="button"
            disabled={isSending}
            onClick={() => void handleFestivalQrScan()}
            className={`mad-btn min-h-[56px] w-full justify-between rounded-2xl px-5 text-left text-base ${
              demoStep === 0 || demoStep === 3
                ? 'mad-btn-primary'
                : 'mad-btn-secondary'
            }`}
          >
            <span className="flex items-center gap-3">
              <QrCode className="h-5 w-5 shrink-0" strokeWidth={1.9} />
              <span>1. Festival QR Scan</span>
            </span>
            {demoStep >= 1 && <Check className="h-5 w-5 shrink-0" strokeWidth={2.2} />}
          </button>

          <button
            type="button"
            disabled={isSending}
            onClick={() => void handleThirtyDayReorder()}
            className={`mad-btn min-h-[56px] w-full justify-between rounded-2xl px-5 text-left text-base ${
              demoStep === 1 ? 'mad-btn-primary' : 'mad-btn-secondary'
            }`}
          >
            <span className="flex items-center gap-3">
              <ShoppingBag className="h-5 w-5 shrink-0" strokeWidth={1.9} />
              <span>2. 30-Day Reorder</span>
            </span>
            {demoStep >= 2 && <Check className="h-5 w-5 shrink-0" strokeWidth={2.2} />}
          </button>

          <button
            type="button"
            disabled={isSending}
            onClick={() => void handleRunnerPickup()}
            className={`mad-btn min-h-[56px] w-full justify-between rounded-2xl px-5 text-left text-base ${
              demoStep === 2 ? 'mad-btn-primary' : 'mad-btn-secondary'
            }`}
          >
            <span className="flex items-center gap-3">
              <Bike className="h-5 w-5 shrink-0" strokeWidth={1.9} />
              <span>3. Runner Pickup</span>
            </span>
            {demoStep === 3 && <Check className="h-5 w-5 shrink-0" strokeWidth={2.2} />}
          </button>
        </div>

        {/* Live Open in WhatsApp link */}
        <a
          href={directWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mad-btn mad-btn-whatsapp min-h-[56px] w-full rounded-2xl px-6 text-base"
        >
          <MessageCircle className="h-5 w-5" strokeWidth={2} />
          <span>Open in WhatsApp</span>
          <ExternalLink className="h-4 w-4" strokeWidth={1.9} />
        </a>
      </section>

      {/* Simple Chat Bubble Preview */}
      <section className="heritage-card overflow-hidden rounded-3xl">
        <div className="border-b border-[var(--border-hairline)] px-5 py-4 sm:px-6">
          <h2 className="font-serif text-xl font-semibold text-[var(--ink-primary)]">
            Recent Messages
          </h2>
        </div>

        <div className="space-y-4 bg-[var(--bg-subtle)] p-5 sm:p-6">
          {vendorMessages.slice(0, 6).map((msg) => {
            const isOutbound = msg.direction === 'outbound';
            return (
              <div
                key={msg.id}
                className={`message-enter rounded-2xl border p-4 ${
                  isOutbound
                    ? 'ml-4 border-[var(--border-hairline)] bg-[var(--bg-raised)] sm:ml-10'
                    : 'mr-4 border-[var(--border-hairline)] bg-[var(--bg-surface)] sm:mr-10'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-[var(--ink-primary)]">
                    {msg.senderName}
                  </span>
                  <span className="flex shrink-0 items-center gap-1 font-mono text-xs text-[var(--ink-muted)]">
                    {msg.timestamp}
                    <CheckCheck
                      className="h-4 w-4 text-[#15803D] dark:text-[#22C55E]"
                      strokeWidth={1.85}
                    />
                  </span>
                </div>

                {msg.bodyAr && (
                  <p
                    lang="ar"
                    dir="rtl"
                    className="mt-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-arabic text-base font-medium leading-relaxed text-[#8C2D19] dark:text-[#E0A444]"
                  >
                    {msg.bodyAr}
                  </p>
                )}

                <p className="mt-2.5 text-base leading-relaxed text-[var(--ink-primary)]">
                  {msg.bodyEn}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Collapsed Technical Webhook Log (hidden by default so non-technical users never see JSON clutter) */}
      <details className="heritage-card group rounded-2xl p-5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[var(--ink-secondary)]">
          <span>Technical Webhook Log ({webhookEvents.length})</span>
          <ChevronDown
            className="h-4 w-4 transition-transform group-open:rotate-180"
            strokeWidth={1.9}
          />
        </summary>

        <div className="mt-4 space-y-3 border-t border-[var(--border-hairline)] pt-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-xs text-[var(--ink-muted)]">
              POST /api/whatsapp/webhook
            </p>
            <button
              type="button"
              onClick={() => void refreshWebhookEvents()}
              className="mad-btn mad-btn-secondary h-9 rounded-xl px-3 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.85} />
              <span>Refresh</span>
            </button>
          </div>

          {webhookEvents.length === 0 ? (
            <p className="rounded-xl bg-[var(--bg-subtle)] p-4 text-sm text-[var(--ink-muted)]">
              No technical events recorded yet. Tap any test button above to log
              an event.
            </p>
          ) : (
            <ol className="space-y-2.5">
              {webhookEvents.map((evt) => (
                <li
                  key={evt.id}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 font-mono text-xs"
                >
                  <div className="flex items-center justify-between gap-2 text-[var(--ink-muted)]">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {evt.eventType}
                    </span>
                    <span>{formatEventTime(evt.receivedAt)} GST</span>
                  </div>
                  <p className="mt-1 font-sans text-xs text-[var(--ink-secondary)]">
                    {evt.summary}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </details>
    </div>
  );
}
