# Min Al Dhafra (من الظفرة)

Built by **Team 404: Footprint Not Found** for **Tatweer Hackathon Edition 2** (Al Dhafra, UAE, Track 2: Community).

Min Al Dhafra is a zero-app QR-to-WhatsApp and Mobile Wallet reorder system for Al Dhafra productive families (*Osar Muntija*), paired with a Local Youth Runner pickup network and a live operations dashboard.

**For judges:** start with [JUDGES.md](JUDGES.md) (what is real vs simulated, how it works, how to run it).  
**Demo video:** (link added before the deadline)

## Changes since Milestone 3

Based on feedback from our two outside concept reviewers (`Endrum Weave` and `Zehras Collection` — stored as `vendors` with `data_source = 'real'`, while test pass `PASS-ZC-001` is stored as `data_source = 'test'` and hidden by default unless `?includeTest=1` is passed):

- Added an in-stock / out-of-stock toggle for products (they asked for out-of-stock updates).
- Added "Add Company" and multi-tenant accounts, with vendor ownership checks on edit and delete.
- Hid test and reviewer data behind a "Show Concept Reviewers / Test Data" checkbox.
- Labelled unit economics as projected or planned, and every demo page as simulated data.
- Added a human-verification step on registration and a privacy policy page.
- Added a "What is real and what is simulated" section and a JUDGES.md guide.

Next steps from their feedback (planned, not built): a product catalogue with images and descriptions, size and colour variations, and fuller vendor order and earnings tracking.

Commits authored as "DiluNira" were made by team member Diluksh Fernando.

## What is real and what is simulated
- Working code: the QR pass preview, the order flow, the 80/10/10 split calculation, the WhatsApp webhook handlers and the operations dashboard.
- Simulated: the vendors, orders, runners and WhatsApp messages in the demo are sample data. WhatsApp replies run in a built-in simulator, with no live number connected. Apple Pay payment and Apple/Google Wallet issuing are not connected.
- Testing so far: no real customer orders have been placed. Two small businesses outside the team reviewed the prototype and gave concept feedback, stored as `data_source = 'real'`. Simulated records are `data_source = 'simulated'`.
- Not done yet: a field test with real Al Dhafra artisan families.

## The problem at Liwa International Festival

Liwa International Festival attracts more than 700,000 visitors each season, yet most artisan stalls lose contact with buyers the day the tents close. Elderly families making dukhoon, dates, ghee, sidr honey, and Al Sadu crafts in Mezaira'a, Madinat Zayed, and Liwa Oasis rarely have e-commerce storefronts or accounts with inter-emirate couriers.

When a tourist finishes a jar of dukhoon three weeks later in Dubai or Abu Dhabi, there is no simple way to reorder from the same family. Asking elderly artisans to install a vendor app or manage courier waybills fails in practice, and courier drivers do not navigate unmarked rural homesteads for single small parcels.

## How the system works

1. **Festival sticker and mobile pass:** Every product jar or craft bag leaves the booth with a scannable QR sticker linked to the vendor's WhatsApp reorder flow, plus a live Mobile Web Pass (with 1-Tap QR WhatsApp Reorder, Save Pass Card PNG, and an Unsigned Preview `.pkpass` generator ready for Apple Pass Type ID signing).
2. **Tourist 30-day reorder:** The buyer scans the QR code or opens their mobile pass, pays via UAE PSP checkout (no app download or account creation), and sends the reorder trigger.
3. **Arabic WhatsApp alert for the artisan:** The Cloudflare Pages Function webhook at `/api/whatsapp/webhook` sends a simple Arabic WhatsApp message to the family with their 80% payout amount and a single `[جاهز / Ready]` reply button.
4. **Local Youth Runner pickup and QC:** Once the artisan taps `[جاهز / Ready]`, a registered local youth runner in Liwa, Mezaira'a, or Madinat Zayed collects batched parcels during a daily pickup window, takes a packaging photo for quality control, and drops them at the regional courier hub.
5. **Live operations sync:** Every step updates the Next.js Vendor & Youth Ops Dashboard in real time and tracks the revenue split across the family, runner, and platform.

## Unit economics (Product Split vs. Buyer-Paid Delivery)

Min Al Dhafra cleanly separates the **Product Revenue Split** from **Buyer-Paid Inter-Emirate Delivery** so courier postage is never deducted from the platform's 10% share.

### 1. Product Revenue Split (Sample AED 150 Reorder)

| Share | Percentage | Amount (AED 150) | Recipient & Economic Breakdown |
| --- | --- | --- | --- |
| **Productive Family** | **80%** | **AED 120.00** | Direct to target licensed Al Dhafra *Osar Muntija* household |
| **Local Youth Runner** | **10%** | **AED 15.00** | **Batched daily pickup window:** projected 6–10 parcels/run = **AED 90–150/run**, making rural homestead collection economically viable |
| **Platform Ops** | **10%** | **AED 15.00** | Explicitly itemized: **~AED 5.35** UAE PSP fee (~2.9% + AED 1) + **~AED 0.50** WhatsApp Cloud API utility templates = **projected ~AED 9.15 net contribution margin/order** |

### 2. Inter-Emirate Courier Fee (Buyer-Paid Separately)

- **AED 25–30 at checkout** (or **free above AED 300**) paid directly by the buyer for **Aramex / Emirates Post / Quiqup (planned)** hub-to-door inter-emirate delivery from Al Dhafra to Abu Dhabi, Dubai, Sharjah, and the Northern Emirates.
- Courier shipping is strictly ring-fenced from the AED 15 platform share.

## Why Al Dhafra Families Need This

| Alternative | Why It Falls Short in Al Dhafra |
| --- | --- |
| **Amazon.ae / Noon / Talabat** | High commissions, English-only seller portals, and no rural homestead pickup from Liwa/Madinat Zayed |
| **Instagram / WhatsApp DMs** | Buyers lost 3 weeks post-festival, manual IBAN chase, and ad-hoc courier chaos |
| **Min Al Dhafra** | Zero-app Arabic `[جاهز / Ready]`, **80% direct family payout**, batched Local Youth Runners creating rural youth income, and could complement **Khalifa Fund / Sougha** & **ADAFSA** compliance |

## UAE Compliance & Scale Path

- **Licensed Productive Families:** Vendor onboarding targets licensed Al Dhafra productive families registered through **Khalifa Fund** and **Abu Dhabi DED (Mobdea / Tajer Abu Dhabi)**.
- **Food Safety:** All consumable heritage goods (Khalas dates, Sidr honey, Emirati ghee, bezzer spices) follow **ADAFSA** food-safety compliance, batch labeling, and youth-runner packaging QC photo verification.
- **Payment Settlement:** Automated 80/10/10 split-settlement is planned to execute through **UAE-licensed PSP rails** (**Stripe Connect / Telr / Network International / Mamo**; no live payment rail is connected yet) so Min Al Dhafra never holds or custodies third-party funds.

## Architecture & Security

- **Frontend:** Next.js 15 static export (`out/`), Tailwind CSS, Lucide React, Recharts, `qrcode.react`.
- **Edge API:** Cloudflare Pages Functions (`functions/api/*`) backed by **Neon Serverless Postgres** (`@neondatabase/serverless`) with automatic `demo_fallback` mode when `DATABASE_URL` is unset.
- **Security Hardening:**
  - **Fail-closed `AUTH_SECRET`:** When `DATABASE_URL` is configured, `AUTH_SECRET` (>= 32 chars) is mandatory — `/api/auth/login` and `/api/auth/register` return HTTP `500` rather than signing cookies with a fallback string.
  - **Meta Webhook Verification:** `GET /api/whatsapp/webhook` requires explicit `WHATSAPP_VERIFY_TOKEN` whenever `WHATSAPP_TOKEN` / `WHATSAPP_ACCESS_TOKEN` is configured, and `POST /api/whatsapp/webhook` verifies `X-Hub-Signature-256` HMAC-SHA256 via Web Crypto whenever `WHATSAPP_APP_SECRET` is set. Unauthenticated simulator payloads run in `demoOnly: true` mode and never mutate live DB rows.
  - **PII Protection & Conflict Safety:** Unauthenticated `GET` responses mask phone numbers and customer names and exclude `data_source = 'test'` records by default (`?includeTest=1` to view). Unauthenticated `POST /api/orders` and `POST /api/passes` return `409 Conflict` instead of overwriting existing IDs or pass codes.
  - **Strict CORS & CSRF Origin Guard:** Exact allowlist (`https://min-al-dhafra.pages.dev`, `http://localhost:3000`, `http://127.0.0.1:3000`) with `Vary: Origin` and no wildcard `.pages.dev` origin matching.
- **Honest Architecture Note (Worker Isolate Memory):** In-memory `globalThis` structures in `functions/_middleware.ts` and `functions/api/whatsapp/*` (per-IP sliding-window rate limiters and fallback webhook log buffers) are **best-effort per Cloudflare Worker isolate** and reset on cold starts or across edge PoPs. At production scale, persistent webhook audit logs live in Neon Postgres (`whatsapp_events`) and distributed rate-limit counters move to **Cloudflare KV** or **Cloudflare WAF Rate Limiting Rules**.

## Local setup & verification

```bash
npm install
cp .env.example .env.local
npm run dev
```

To verify TypeScript, the Cloudflare Pages static build, and the offline adversarial backend test suite:

```bash
npx tsc --noEmit
npm run build:pages
node tests/backend-stress.test.mjs
```

## Environment variables (`.env.example`)

- `DATABASE_URL`: Neon Serverless Postgres connection string (leave unset for `demo_fallback` mode)
- `AUTH_SECRET`: Random 32+ character HMAC-SHA256 session secret (required whenever `DATABASE_URL` is set)
- `WHATSAPP_ACCESS_TOKEN` / `WHATSAPP_TOKEN`: Meta Graph API token
- `WHATSAPP_PHONE_NUMBER_ID`: WhatsApp Business phone number ID
- `WHATSAPP_VERIFY_TOKEN`: Meta webhook verification token (required in production)
- `WHATSAPP_APP_SECRET`: Meta App Secret for `X-Hub-Signature-256` HMAC verification
- `ADMIN_WHATSAPP_NUMBER` & `NEXT_PUBLIC_ADMIN_WHATSAPP`: Configurable operations WhatsApp number (defaults to synthetic placeholder `+971 50 000 0000`)
- `INVITE_CODE`: Optional invite code for partner self-registration

## Deploying to Cloudflare Pages

This repository ships static frontend assets from `out/` alongside edge **Cloudflare Pages Functions** in `functions/api/*`.

- **Build command:** `npm run build:pages`
- **Build output directory:** `out`
- **Live URL:** `https://min-al-dhafra.pages.dev`

## License

License: MIT (see [LICENSE](LICENSE))
