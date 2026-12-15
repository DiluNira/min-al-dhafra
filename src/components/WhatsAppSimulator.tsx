'use client';

import { Camera, Check, CheckCheck, MessageSquare, Send, ShoppingBag } from 'lucide-react';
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
  const step1Active = demoStep === 0 || demoStep === 3;
  const canRunStep2 = demoStep === 1 && !isSending;
  const canRunStep3 = demoStep === 2 && !isSending;

  return (
    <section className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#1f1b16]/10 bg-[#fdfbf7]">
      <div className="border-b border-[#1f1b16]/10 px-5 py-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <MessageSquare
              className="h-4 w-4 shrink-0 text-[#5e554a]"
              strokeWidth={1.5}
            />
            <div>
              <h2 className="text-sm font-medium text-[#1f1b16] sm:text-base">
                Live WhatsApp stream &amp; simulator
              </h2>
              <p className="mt-0.5 font-mono text-[11px] text-[#7b7266]">
                POST /api/whatsapp/webhook · {vendor.location}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            disabled={isSending}
            onClick={onSimulateReorder}
            className={`flex w-full items-center justify-between gap-2 rounded-[10px] border px-3.5 py-2.5 text-left text-xs font-medium transition-colors duration-150 ${
              step1Active
                ? 'border-[#7c2d12] bg-[#7c2d12] text-[#fdfbf7] hover:bg-[#63230e]'
                : 'border-[#1f1b16]/10 bg-[#efe9df] text-[#1f1b16] hover:bg-[#e5ddd0]'
            } disabled:opacity-60`}
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>1. Simulate Tourist 30-Day Reorder (Dubai)</span>
            </span>
            <span className="flex items-center gap-1.5">
              {demoStep >= 1 && (
                <Check
                  className={`h-3.5 w-3.5 ${
                    step1Active ? 'text-[#fdfbf7]' : 'text-[#15803d]'
                  }`}
                  strokeWidth={2}
                />
              )}
              <kbd
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  step1Active
                    ? 'bg-[#fdfbf7]/15 text-[#fdfbf7]'
                    : 'bg-[#fdfbf7] text-[#7b7266]'
                }`}
              >
                1
              </kbd>
            </span>
          </button>

          <button
            type="button"
            disabled={!canRunStep2}
            onClick={onSimulateVendorReady}
            className={`flex w-full items-center justify-between gap-2 rounded-[10px] border px-3.5 py-2.5 text-left text-xs font-medium transition-colors duration-150 ${
              canRunStep2
                ? 'border-[#7c2d12] bg-[#7c2d12] text-[#fdfbf7] hover:bg-[#63230e]'
                : demoStep >= 2
                ? 'border-[#1f1b16]/10 bg-[#efe9df] text-[#1f1b16]'
                : 'cursor-not-allowed border-[#1f1b16]/10 bg-[#f7f4ee] text-[#7b7266]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Send className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>
                2. Simulate Artisan Tapping{' '}
                <span lang="ar" dir="rtl" className="font-arabic">
                  [جاهز / Ready]
                </span>
              </span>
            </span>
            <span className="flex items-center gap-1.5">
              {demoStep >= 2 && (
                <Check className="h-3.5 w-3.5 text-[#15803d]" strokeWidth={2} />
              )}
              <kbd
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  canRunStep2
                    ? 'bg-[#fdfbf7]/15 text-[#fdfbf7]'
                    : 'bg-[#fdfbf7] text-[#7b7266]'
                }`}
              >
                2
              </kbd>
            </span>
          </button>

          <button
            type="button"
            disabled={!canRunStep3}
            onClick={onSimulateRunnerPickup}
            className={`flex w-full items-center justify-between gap-2 rounded-[10px] border px-3.5 py-2.5 text-left text-xs font-medium transition-colors duration-150 ${
              canRunStep3
                ? 'border-[#7c2d12] bg-[#7c2d12] text-[#fdfbf7] hover:bg-[#63230e]'
                : demoStep === 3
                ? 'border-[#1f1b16]/10 bg-[#efe9df] text-[#1f1b16]'
                : 'cursor-not-allowed border-[#1f1b16]/10 bg-[#f7f4ee] text-[#7b7266]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Camera className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span>3. Simulate Youth Runner Pickup &amp; Photo QC</span>
            </span>
            <span className="flex items-center gap-1.5">
              {demoStep === 3 && (
                <Check className="h-3.5 w-3.5 text-[#15803d]" strokeWidth={2} />
              )}
              <kbd
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  canRunStep3
                    ? 'bg-[#fdfbf7]/15 text-[#fdfbf7]'
                    : 'bg-[#fdfbf7] text-[#7b7266]'
                }`}
              >
                3
              </kbd>
            </span>
          </button>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto bg-[#f7f4ee] p-4 max-h-[520px]">
        {messages.map((msg) => {
          const isOutbound = msg.direction === 'outbound';
          return (
            <div
              key={msg.id}
              className={`message-enter rounded-xl border p-3.5 text-xs ${
                isOutbound
                  ? 'ml-4 border-[#1f1b16]/10 bg-[#efe9df]'
                  : 'mr-4 border-[#1f1b16]/10 bg-[#fdfbf7]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-medium text-[#1f1b16]">
                    {msg.senderName}
                  </span>
                  <span className="rounded bg-[#fdfbf7] px-1.5 py-0.5 font-mono text-[10px] text-[#5e554a]">
                    {msg.senderRole}
                  </span>
                </div>
                <div className="flex items-center gap-1 font-mono text-[10px] text-[#7b7266] tabular-nums">
                  <span>{msg.timestamp}</span>
                  <CheckCheck
                    className="h-3.5 w-3.5 text-[#15803d]"
                    strokeWidth={1.5}
                  />
                </div>
              </div>

              {msg.bodyAr && (
                <p
                  lang="ar"
                  dir="rtl"
                  className="mt-2 rounded-lg border border-[#1f1b16]/10 bg-[#fdfbf7] px-3 py-2 font-arabic text-[13px] font-medium leading-relaxed text-[#7c2d12]"
                >
                  {msg.bodyAr}
                </p>
              )}

              <p className="mt-2 leading-relaxed text-[#1f1b16]">
                {msg.bodyEn}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1f1b16]/10 pt-2 font-mono text-[10px] text-[#7b7266]">
                <div className="flex items-center gap-2">
                  {msg.orderId && (
                    <span className="font-medium text-[#1f1b16]">
                      {msg.orderId}
                    </span>
                  )}
                  {msg.attachmentLabel && (
                    <span className="inline-flex items-center gap-1 text-[#15803d]">
                      <Camera className="h-3 w-3" strokeWidth={1.5} />
                      {msg.attachmentLabel}
                    </span>
                  )}
                </div>
                {msg.webhookStatus && (
                  <span className="text-[#15803d]">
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
