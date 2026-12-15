'use client';

import { useEffect, useState } from 'react';
import { BRAND_ASSETS } from '@/lib/brand';
import { BrandLogo } from './BrandLogo';

/**
 * Automatic emblem-branded page-reload splash (~850ms).
 * Plays once per full browser load/reload when AppShell mounts.
 * No manual replay/reload button is exposed anywhere in the UI.
 */
export function CinematicLoader() {
  const [phase, setPhase] = useState<'active' | 'exiting' | 'hidden'>('active');

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setPhase('hidden');
      return;
    }

    const exitTimer = window.setTimeout(() => {
      setPhase('exiting');
    }, 560);

    const unmountTimer = window.setTimeout(() => {
      setPhase('hidden');
    }, 860);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(unmountTimer);
    };
  }, []);

  if (phase === 'hidden') return null;

  return (
    <div
      role="status"
      aria-label="Loading Min Al Dhafra"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAF8F5] text-[#1C1917] transition-all duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] dark:bg-[#141210] dark:text-[#FAF8F5] ${
        phase === 'exiting'
          ? 'pointer-events-none opacity-0 scale-[1.02]'
          : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle Arabian pointed-arch & saffron-gold ring framing the Dallah wax-seal */}
      <div className="relative flex flex-col items-center justify-center">
        <div className="relative flex h-44 w-44 items-center justify-center">
          <svg
            viewBox="0 0 180 180"
            className="pointer-events-none absolute inset-0 h-full w-full"
            fill="none"
            aria-hidden="true"
          >
            {/* Outer saffron-gold ring */}
            <circle
              cx="90"
              cy="90"
              r="82"
              className="ring-pulse stroke-[#C88A2E]/45 dark:stroke-[#E0A444]/45"
              strokeWidth="1.25"
            />
            {/* Inner dashed provenance ring */}
            <circle
              cx="90"
              cy="90"
              r="74"
              className="ring-pulse stroke-[#8C2D19]/35 dark:stroke-[#B8432A]/45"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            {/* Animated Arabian pointed arch silhouette */}
            <path
              d="M36 142 V84 C36 62 56 44 90 22 C124 44 144 62 144 84 V142"
              className="arch-draw stroke-[#C88A2E] dark:stroke-[#E0A444]"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div className="seal-reveal relative z-10">
            <BrandLogo mode="auto" size="xl" framed={false} />
          </div>
        </div>

        <div className="cinematic-rise mt-5 flex flex-col items-center text-center">
          <div className="flex items-baseline gap-2.5">
            <span className="font-serif text-2xl font-semibold tracking-tight text-[#1C1917] dark:text-[#FAF8F5]">
              {BRAND_ASSETS.wordmarkEn}
            </span>
            <span
              lang="ar"
              dir="rtl"
              className="font-arabic text-xl font-semibold text-[#8C2D19] dark:text-[#E0A444]"
            >
              {BRAND_ASSETS.wordmarkAr}
            </span>
          </div>
          <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-[#786D62] dark:text-[#B8AFA6]">
            Al Dhafra Provenance · 80 / 10 / 10
          </p>
        </div>
      </div>
    </div>
  );
}
