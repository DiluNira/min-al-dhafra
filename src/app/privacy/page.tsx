import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6 py-2">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8C2D19] hover:underline dark:text-[#E0A444]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Sign In</span>
          </Link>
          <span className="font-mono text-xs uppercase tracking-wider text-[var(--ink-muted)]">
            Effective Dec 2026
          </span>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-2 pt-1">
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
            Privacy Policy &amp; Data Notice
          </h1>
          <span
            lang="ar"
            dir="rtl"
            className="font-arabic text-base font-medium text-[#8C2D19] dark:text-[#E0A444]"
          >
            سياسة الخصوصية وحماية البيانات
          </span>
        </div>

        <p className="text-sm text-[var(--ink-secondary)]">
          How Min Al Dhafra collects, protects, and uses your personal data in
          alignment with UAE Federal Decree-Law No. 45 of 2021 on the Protection
          of Personal Data (UAE PDPL).
        </p>
      </div>

      <section className="heritage-card rounded-2xl p-5 sm:p-7 space-y-5 text-sm leading-relaxed text-[var(--ink-secondary)]">
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 text-xs text-[var(--ink-secondary)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D] dark:text-[#4ADE80]" />
          <span>
            <strong className="text-[var(--ink-primary)]">
              Hackathon Pilot Notice:
            </strong>{' '}
            Min Al Dhafra is an MVP developed by Team 404 (Footprint Not Found)
            for Tatweer Hackathon Edition 2 in Al Dhafra, UAE. No real payment
            card numbers or government IDs are collected in this pilot. This
            policy will be reviewed by UAE legal counsel before commercial
            launch.
          </span>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
            1. What Personal Data We Collect
          </h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong className="text-[var(--ink-primary)]">
                Account credentials:
              </strong>{' '}
              Full name, UAE mobile number or email address, role (Family
              Artisan or Youth Runner), and a salted PBKDF2-SHA256 hash of your
              PIN or password (we never store plaintext passwords).
            </li>
            <li>
              <strong className="text-[var(--ink-primary)]">
                Shop &amp; order details:
              </strong>{' '}
              Family shop profile, product availability, order status, and
              delivery emirate/city needed to coordinate fulfillment.
            </li>
            <li>
              <strong className="text-[var(--ink-primary)]">
                Anti-bot &amp; security signals:
              </strong>{' '}
              IP-based rate-limit counters (kept transiently in edge memory) and
              signed human-verification tokens to prevent automated abuse.
            </li>
          </ul>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
            2. Purpose &amp; Lawful Basis
          </h2>
          <p>
            We process your data strictly on the basis of your{' '}
            <strong className="text-[var(--ink-primary)]">
              explicit consent
            </strong>{' '}
            at registration and to deliver the platform features you request:
            signing you in, managing your family shop or runner queue, and
            opening WhatsApp reorder workflows. We never sell personal data or
            use it for third-party advertising.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
            3. Infrastructure &amp; Third-Party Processors
          </h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong className="text-[var(--ink-primary)]">
                Cloudflare Pages:
              </strong>{' '}
              Hosts the web application and edge API functions with TLS
              encryption and strict security headers.
            </li>
            <li>
              <strong className="text-[var(--ink-primary)]">
                Neon Serverless Postgres:
              </strong>{' '}
              Stores account, vendor, order, and pass records over encrypted
              connections.
            </li>
            <li>
              <strong className="text-[var(--ink-primary)]">
                WhatsApp (Meta):
              </strong>{' '}
              Used only when you tap a WhatsApp link or when an operator enables
              Meta Cloud API notifications.
            </li>
          </ul>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
            4. Security, Multi-Tenant Isolation &amp; Retention
          </h2>
          <p>
            Sessions use HMAC-SHA256 signed{' '}
            <code className="rounded bg-[var(--bg-subtle)] px-1 py-0.5 font-mono text-xs">
              HttpOnly; Secure; SameSite=Lax
            </code>{' '}
            cookies. Public views mask phone numbers and buyer names. Vendor
            accounts can only modify or delete shops they own. Account data is
            retained only while your pilot account remains active or until you
            request deletion.
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
            5. Your Rights Under UAE PDPL
          </h2>
          <p>
            Under UAE Federal Decree-Law No. 45 of 2021, you have the right to
            request access to your personal data, correct inaccurate details,
            request erasure/deletion of your account, restrict processing, or
            withdraw consent at any time. To exercise these rights during the
            pilot, contact the platform administrator at{' '}
            <span className="font-mono text-xs text-[var(--ink-primary)]">
              admin@minaldhafra.ae
            </span>
            .
          </p>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
            6. Cookies &amp; Local Storage
          </h2>
          <p>
            We use one strictly necessary authentication cookie (
            <code className="rounded bg-[var(--bg-subtle)] px-1 py-0.5 font-mono text-xs">
              mad_session
            </code>
            ) and browser{' '}
            <code className="rounded bg-[var(--bg-subtle)] px-1 py-0.5 font-mono text-xs">
              localStorage
            </code>{' '}
            for your light/dark theme preference. No third-party tracking
            cookies or ad pixels are loaded.
          </p>
        </div>
      </section>
    </div>
  );
}
