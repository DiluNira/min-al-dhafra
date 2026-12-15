import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/context/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        sandstone: '#FAF8F5',
        obsidian: '#141210',
        obsidianCard: '#1E1B18',
        terracotta: {
          DEFAULT: '#8C2D19',
          dark: '#B8432A',
          hover: '#732212',
        },
        saffron: {
          DEFAULT: '#C88A2E',
          bright: '#E0A444',
        },
        espresso: '#1C1917',
        warmStone: '#B8AFA6',
        whatsapp: {
          DEFAULT: '#15803D',
          bright: '#22C55E',
        },
      },
      fontFamily: {
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
        sans: ['var(--font-jakarta)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-plex-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        arabic: ['var(--font-cairo)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
