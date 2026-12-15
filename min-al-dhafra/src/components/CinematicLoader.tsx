'use client';

import { useCallback, useEffect, useState } from 'react';
import { BRAND_ASSETS } from '@/lib/brand';
import { BrandLogo } from './BrandLogo';

interface CinematicLoaderProps {
  replayToken: number;
}

const SESSION_INTRO_KEY = 'mad-intro-seen';

export function CinematicLoader({ replayToken }: CinematicLoaderProps) {
  const [phase, setPhase] = useState<'hidden' | 'active' | 'exiting'>('hidden');

  const dismiss = useCallback(() => {
    setPhase((current) => (current === 'active' ? 'exiting' : current));
  }, []);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setPhase('hidden');
      return;
    }

    const alreadySeen =
      typeof window !== 'undefined' &&
      window.sessionStorage.getItem(SESSION_INTRO_KEY) === '1';

    if (alreadySeen && replayToken === 0) {
      setPhase('hidden');
      return;
    }

    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(SESSION_INTRO_KEY, '1');
    }

    setPhase('active');

    const exitTimer = window.setTimeout(() => {
      setPhase('exiting');
    }, 1050);

    const unmountTimer = window.setTimeout(() => {
      setPhase('hidden');
    }, 1620);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [replayToken]);

  useEffect(() => {
    if (phase !== 'active') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === ' ') {
        event.preventDefault();
        dismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, dismiss]);

  if (phase === 'hidden') return null;

  return (
    <div
      role="status"
      aria-label="Opening Min Al Dhafra operations ledger"
      className={`fixed inset-0 z-50 flex flex-col justify-between bg-[#161513] px-6 py-8 text-[#efe9df] transition-transform duration-[540ms] [transition-timing-function:cubic-bezier(0.76,0,0.24,1)] sm:px-10 sm:py-10 ${
        phase === 'exiting'
          ? '-translate-y-full pointer-events-none'
          : 'translate-y-0'
      }`}
    >
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between border-b border-[#efe9df]/10 pb-4">
        <div className="flex items-center gap-3">
          <BrandLogo tone="light" size="sm" />
          <span className="font-mono text-xs text-[#aaa398]">
            Al Dhafra · Liwa International Festival
          </span>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="rounded-md border border-[#efe9df]/15 px-2.5 py-1 font-mono text-xs text-[#aaa398] transition-colors duration-150 hover:border-[#efe9df]/40 hover:text-[#efe9df]"
        >
          Skip (Esc)
        </button>
      </div>

      <div className="mx-auto w-full max-w-5xl py-8">
        <div className="overflow-hidden">
          <p className="cinematic-rise font-mono text-xs text-[#d6b38c]">
            WhatsApp Cloud API v21.0 · 80 / 10 / 10 Ledger
          </p>
        </div>

        <div className="mt-3 flex flex-wrap items-baseline gap-3 overflow-hidden">
          <h2 className="cinematic-rise text-3xl font-medium tracking-[-0.02em] text-[#efe9df] sm:text-5xl">
            {BRAND_ASSETS.wordmarkEn}
          </h2>
          <span
            lang="ar"
            dir="rtl"
            className="cinematic-rise font-arabic text-2xl font-medium text-[#d6b38c] sm:text-4xl"
          >
            {BRAND_ASSETS.wordmarkAr}
          </span>
        </div>

        <p className="cinematic-rise mt-3 max-w-xl text-sm text-[#aaa398]">
          Syncing homestead artisan readiness and youth runner dispatch routes
          from Mezaira&apos;a and Madinat Zayed.
        </p>

        <div className="mt-8">
          <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-[#efe9df]/15">
            <div className="corridor-sweep h-full w-full bg-[#d6b38c]" />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[11px] text-[#aaa398]">
            <span>01 Mezaira&apos;a Homestead</span>
            <span className="text-center">02 Liwa Courier Hub</span>
            <span className="text-right">03 Dubai / Abu Dhabi</span>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl items-center justify-between border-t border-[#efe9df]/10 pt-4 font-mono text-[11px] text-[#8a847a]">
        <span>Team 404: Footprint Not Found</span>
        <span>Tatweer Hackathon Edition 2</span>
      </div>
    </div>
  );
}
