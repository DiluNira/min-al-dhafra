'use client';

import { BRAND_ASSETS } from '@/lib/brand';

interface BrandLogoProps {
  /**
   * 'auto' switches automatically with the active Light/Dark theme via CSS.
   * 'light' forces the Light Mode emblem (e.g. on white printable jar stickers).
   * 'dark' forces the Dark Mode emblem (e.g. on dark obsidian Wallet passes).
   */
  mode?: 'auto' | 'light' | 'dark';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  framed?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', string> = {
  xs: 'h-7 w-7',
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-14 w-14',
  xl: 'h-24 w-24',
};

function toWebp(src: string): string {
  return src.replace(/\.png$/i, '.webp');
}

export function BrandLogo({
  mode = 'auto',
  size = 'md',
  framed = true,
  className = '',
}: BrandLogoProps) {
  const sizeClass = SIZE_CLASSES[size];
  const frameClass = framed
    ? 'rounded-full ring-1 ring-[var(--border-strong)] shadow-sm overflow-hidden'
    : 'rounded-full overflow-hidden';

  if (mode === 'light') {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center bg-[#FFFFFF] ${sizeClass} ${frameClass} ${className}`}
      >
        <picture className="h-full w-full">
          <source srcSet={toWebp(BRAND_ASSETS.lightModeLogoSrc)} type="image/webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND_ASSETS.lightModeLogoSrc}
            alt={BRAND_ASSETS.wordmarkEn}
            className="h-full w-full object-contain"
            decoding="async"
          />
        </picture>
      </span>
    );
  }

  if (mode === 'dark') {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center bg-[#141210] ${sizeClass} ${frameClass} ${className}`}
      >
        <picture className="h-full w-full">
          <source srcSet={toWebp(BRAND_ASSETS.darkModeLogoSrc)} type="image/webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND_ASSETS.darkModeLogoSrc}
            alt={BRAND_ASSETS.wordmarkEn}
            className="h-full w-full object-contain"
            decoding="async"
          />
        </picture>
      </span>
    );
  }

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center bg-[#FFFFFF] dark:bg-[#141210] ${sizeClass} ${frameClass} ${className}`}
    >
      <picture className="block h-full w-full dark:hidden">
        <source srcSet={toWebp(BRAND_ASSETS.lightModeLogoSrc)} type="image/webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={BRAND_ASSETS.lightModeLogoSrc}
          alt={BRAND_ASSETS.wordmarkEn}
          className="h-full w-full object-contain"
          decoding="async"
        />
      </picture>
      <picture className="hidden h-full w-full dark:block">
        <source srcSet={toWebp(BRAND_ASSETS.darkModeLogoSrc)} type="image/webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={BRAND_ASSETS.darkModeLogoSrc}
          alt={BRAND_ASSETS.wordmarkEn}
          className="h-full w-full object-contain"
          decoding="async"
        />
      </picture>
    </span>
  );
}
