import type { Metadata } from 'next';
import { Cairo, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['500', '600', '700'],
  variable: '--font-cairo',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Min Al Dhafra (من الظفرة) — Vendor & Youth Ops Dashboard',
  description:
    'Zero-app QR-to-WhatsApp & Apple/Google Wallet post-festival reorder pass paired with a Local Youth Runner fulfillment network for Al Dhafra productive families.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${cairo.variable}`}>
      <body className="font-sans antialiased bg-[var(--surface-sand)] text-[var(--ink-primary)] min-h-screen">
        {children}
      </body>
    </html>
  );
}
