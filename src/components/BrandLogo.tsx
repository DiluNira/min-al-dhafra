'use client';

import { BRAND_ASSETS } from '@/lib/brand';

interface BrandLogoProps {
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'mark';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
};

/**
 * Flat geometric Al Dhafra oasis-arch & Al Sadu weave seal.
 * Automatically swaps to uploaded files once configured in `src/lib/brand.ts`.
 */
export function BrandLogo({
  tone = 'dark',
  size = 'md',
  variant = 'primary',
}: BrandLogoProps) {
  const customSrc =
    tone === 'light'
      ? BRAND_ASSETS.lightLogoSrc ?? BRAND_ASSETS.primaryLogoSrc
      : variant === 'mark'
      ? BRAND_ASSETS.markLogoSrc ?? BRAND_ASSETS.primaryLogoSrc
      : BRAND_ASSETS.primaryLogoSrc;

  if (customSrc) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={customSrc}
        alt={BRAND_ASSETS.wordmarkEn}
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-lg object-contain`}
      />
    );
  }

  const strokeColor = tone === 'light' ? '#efe9df' : '#7c2d12';
  const fillBg = tone === 'light' ? 'rgba(239, 233, 222, 0.08)' : '#efe9df';
  const borderColor =
    tone === 'light' ? 'rgba(239, 233, 222, 0.2)' : 'rgba(31, 27, 22, 0.1)';

  return (
    <div
      className={`${SIZE_CLASSES[size]} flex shrink-0 items-center justify-center rounded-[10px] border`}
      style={{ backgroundColor: fillBg, borderColor }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 28 28"
        className="h-[62%] w-[62%]"
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 22V13a9 9 0 0 1 18 0v9" />
        <path d="M9 22v-8a5 5 0 0 1 10 0v8" />
        <path d="M14 4v5M10 15.5l4-3.5 4 3.5-4 3.5-4-3.5Z" />
        <path d="M4 22h20" />
      </svg>
    </div>
  );
}
