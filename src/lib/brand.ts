export interface BrandAssetsConfig {
  /** Finalized Light Mode Dallah & Arabian arch wax-seal PNG */
  lightModeLogoSrc: string;
  /** Finalized Dark Mode Dallah & Arabian arch wax-seal PNG */
  darkModeLogoSrc: string;
  wordmarkEn: string;
  wordmarkAr: string;
  tagline: string;
}

export const BRAND_ASSETS: BrandAssetsConfig = {
  lightModeLogoSrc: '/logos/min-al-dhafra-logo-light.png',
  darkModeLogoSrc: '/logos/min-al-dhafra-logo-dark.png',
  wordmarkEn: 'Min Al Dhafra',
  wordmarkAr: 'من الظفرة',
  tagline: 'Al Dhafra Provenance & Post-Festival Commerce',
};
