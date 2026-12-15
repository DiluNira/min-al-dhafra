/* eslint-disable @next/next/no-page-custom-font */
import type { Metadata, Viewport } from 'next';
import type { CSSProperties } from 'react';
import { AnimatedDunesBackdrop } from '@/components/AnimatedDunesBackdrop';
import { AppShell } from '@/components/AppShell';
import './globals.css';

const GOOGLE_FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Cairo:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&family=Playfair+Display:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';

const FONT_VARS = {
  '--font-playfair': "'Playfair Display', Georgia, serif",
  '--font-jakarta': "'Plus Jakarta Sans', system-ui, sans-serif",
  '--font-plex-mono': "'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace",
  '--font-cairo': "'Cairo', system-ui, sans-serif",
} as CSSProperties;

export const metadata: Metadata = {
  title: 'Min Al Dhafra (من الظفرة) — Vendor & Youth Ops Platform',
  description:
    'Zero-app QR-to-WhatsApp & Apple/Google Wallet post-festival reorder pass paired with a Local Youth Runner fulfillment network for Al Dhafra productive families.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Min Al Dhafra',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon-512.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#1C1917',
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('min-al-dhafra-theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning style={FONT_VARS}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href={GOOGLE_FONTS_URL} />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png" />
        <link rel="icon" type="image/png" sizes="512x512" href="/icon-512.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="apple-mobile-web-app-title" content="Min Al Dhafra" />
        <meta name="theme-color" content="#1C1917" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="relative min-h-screen font-sans text-[var(--ink-primary)] antialiased">
        <AnimatedDunesBackdrop />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
