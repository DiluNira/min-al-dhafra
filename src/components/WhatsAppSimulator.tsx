'use client';

import {
  Camera,
  Check,
  CheckCheck,
  MessageSquare,
  Send,
  ShoppingBag,
} from 'lucide-react';
import { VendorProfile, WhatsAppMessage } from '@/lib/types';

export type DemoStep = 0 | 1 | 2 | 3;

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
  const canRunStep2 = demoStep === 1 && !isSending;
  const canRunStep3 = demoStep === 2 && !isSending;

  return (
    <section className="flex h-full flex-col rounded-2xl border border-[#e7e0d6] bg-white shadow-sm">
      <div className="border-b border-[#e7e0d6] px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1c1917]">
                Live WhatsApp Stream &amp; Interactive Simulator
              </h2>
              <p className="text-xs text-[#57534e]">
                Posts real payloads to{' '}
                <code className="rounded bg-[#faf6f1] px-1 py-0.5 text-[11px] text-[#7c2d12]">
                  /api/whatsapp/webhook
                </code>{' '}
                &amp; syncs live
              </p>
            </div>
          </div>
          <span className="rounded-md bg-[#faf6f1] px-2 py-1 text-[11px] font-semibold text-[#7c2d12]">
            {vendor.location}
          </span>
        </div>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            disabled={isSending}
            onClick={onSimulateReorder}
            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
              demoStep === 0 || demoStep === 3
                ? 'border-[#7c2d12] bg-[#7c2d12] text-white hover:bg-[#5c1f0b]'
                : 'border-[#e7e0d6] bg-[#faf6f1] text-[#1c1917] hover:border-[#7c2d12]'
            } disabled:opacity-60`}
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 shrink-0" />
              <span>1. Simulate Tourist 30-Day Reorder (Dubai)</span>
            </span>
            {demoStep >= 1 && (
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                <Check className="h-3 w-3" />
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={!canRunStep2}
            onClick={onSimulateVendorReady}
            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
              canRunStep2
                ? 'border-[#d97706] bg-[#d97706] text-white hover:bg-[#b45309]'
                : demoStep >= 2
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'cursor-not-allowed border-[#e7e0d6] bg-[#faf6f1] text-[#78716c]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Send className="h-4 w-4 shrink-0" />
              <span>
                2. Simulate Artisan Tapping{' '}
                <span lang="ar" dir="rtl" className="font-arabic">
                  [جاهز / Ready]
                </span>
              </span>
            </span>
            {demoStep >= 2 && (
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Check className="h-3 w-3" />
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={!canRunStep3}
            onClick={onSimulateRunnerPickup}
            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
              canRunStep3
                ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
                : demoStep === 3
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'cursor-not-allowed border-[#e7e0d6] bg-[#faf6f1] text-[#78716c]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Camera className="h-4 w-4 shrink-0" />
              <span>3. Simulate Youth Runner Pickup &amp; Photo QC</span>
            </span>
            {demoStep === 3 && (
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Check className="h-3 w-3" />
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto bg-[#faf6f1] p-4 max-h-[460px]">
        {messages.map((msg) => {
          const isOutbound = msg.direction === 'outbound';
          return (
            <div
              key={msg.id}
              className={`rounded-xl border p-3 text-xs shadow-sm ${
                isOutbound
                  ? 'ml-4 border-[#fed7aa] bg-[#fff7ed]'
                  : 'mr-4 border-[#e7e0d6] bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold text-[#1c1917]">
                  <span>{msg.senderName}</span>
                  <span className="rounded bg-[#f5f0e8] px-1.5 py-0.5 text-[10px] font-medium text-[#7c2d12]">
                    {msg.senderRole}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-[10px] text-[#57534e] tabular-nums">
                  <span>{msg.timestamp}</span>
                  <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
                </div>
              </div>

              {msg.bodyAr && (
                <p
                  lang="ar"
                  dir="rtl"
                  className="mt-2 rounded-lg bg-white/80 px-2.5 py-2 font-arabic text-sm font-semibold leading-relaxed text-[#7c2d12]"
                >
                  {msg.bodyAr}
                </p>
              )}

              <p className="mt-1.5 leading-relaxed text-[#292524]">
                {msg.bodyEn}
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#f1ebe2] pt-1.5 text-[10px] text-[#57534e]">
                <div className="flex items-center gap-2">
                  {msg.orderId && (
                    <span className="font-semibold text-[#7c2d12]">
                      {msg.orderId}
                    </span>
                  )}
                  {msg.attachmentLabel && (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-800">
                      <Camera className="h-3 w-3" />
                      {msg.attachmentLabel}
                    </span>
                  )}
                </div>
                {msg.webhookStatus && (
                  <span className="font-medium text-emerald-700">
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
