'use client';

import { OrderStage } from '@/lib/types';

interface StatusGlyphProps {
  stage: OrderStage;
}

/**
 * 12px lifecycle mark designed to read at a glance by shape first, tone second.
 */
export function StatusGlyph({ stage }: StatusGlyphProps) {
  if (stage === 'PAID') {
    return (
      <svg
        width="12"
        height="12"
        viewBox="0 0 12 12"
        className="shrink-0 text-[var(--ink-muted)]"
        aria-hidden="true"
      >
        <circle
          cx="6"
          cy="6"
          r="4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    );
  }

  if (stage === 'WHATSAPP_SENT') {
    return (
      <svg
        width="12"
        height="12"
        viewBox="0 0 12 12"
        className="shrink-0 text-[#C88A2E] dark:text-[#E0A444]"
        aria-hidden="true"
      >
        <circle
          cx="6"
          cy="6"
          r="4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path d="M6 1.5A4.5 4.5 0 0 1 6 10.5Z" fill="currentColor" />
      </svg>
    );
  }

  if (stage === 'VENDOR_READY') {
    return (
      <svg
        width="12"
        height="12"
        viewBox="0 0 12 12"
        className="shrink-0 text-[#8C2D19] dark:text-[#B8432A]"
        aria-hidden="true"
      >
        <circle
          cx="6"
          cy="6"
          r="4.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="6" cy="6" r="2.2" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 12 12"
      className="shrink-0 text-[#15803D] dark:text-[#22C55E]"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="10" height="10" rx="2.5" fill="currentColor" />
      <path
        d="M3.5 6.2 5.2 7.8 8.5 4.3"
        fill="none"
        stroke="#FAF8F5"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
