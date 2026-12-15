export interface BrandAssetsConfig {
  /** Path under /public (e.g. '/brand/logo-primary.svg') when provided */
  primaryLogoSrc: string | null;
  /** Compact mark for jar stickers (e.g. '/brand/mark.svg') */
  markLogoSrc: string | null;
  /** Light/inverted mark for dark Apple Wallet pass & intro curtain */
  lightLogoSrc: string | null;
  wordmarkEn: string;
  wordmarkAr: string;
}

/**
 * Drop your logo files into `public/brand/` and set the paths below
 * to replace the default geometric Al Dhafra oasis seal across the app.
 */
export const BRAND_ASSETS: BrandAssetsConfig = {
  primaryLogoSrc: null,
  markLogoSrc: null,
  lightLogoSrc: null,
  wordmarkEn: 'Min Al Dhafra',
  wordmarkAr: 'من الظفرة',
};
