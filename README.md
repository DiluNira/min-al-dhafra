# Min Al Dhafra (من الظفرة)

Built by **Team 404: Footprint Not Found** for **Tatweer Hackathon Edition 2** (Al Dhafra, UAE, Track 2: Community).

Min Al Dhafra is a prototype of a zero-app QR-to-WhatsApp and mobile-pass reorder system for Al Dhafra productive families (*Osar Muntija*), paired with a Local Youth Runner pickup network and an operations dashboard.

- **Live site (Cloudflare Pages):** https://min-al-dhafra.pages.dev
- **Demo video:** https://youtu.be/PR4ZWJt9X-c
- **For judges:** start with [JUDGES.md](JUDGES.md) (what is real vs simulated, how it works, how to run it).

## How to try it

1. Open https://min-al-dhafra.pages.dev. The site opens straight into a **read-only demo mode**, so no account is needed to look around.
2. **Home:** click through the five shop tabs. Each shop has its own QR code that opens a WhatsApp reorder, and a pass preview.
3. **QR & Pass:** see a shop's QR pass preview.
4. **Orders:** tick **Show Concept Reviewers / Test Data** to load the simulated sample orders, then press **Mark Ready** on a new order.
5. **Runners:** press **Mark Picked Up** to see an order leave the pickup list.
6. **Earnings:** read the 80 / 10 / 10 split and move the slider to test a different order value.
7. **WhatsApp:** see the three message flows (festival QR scan, 30-day reorder, runner pickup). These run in a built-in simulator, and no live WhatsApp number is connected.
8. To try your own shop, open the person icon at the top right and use **Create Account** (answer the short maths question and accept the privacy notice), choose **Family Artisan**, then sign in. A signed-in family account sees only its own shop.

A short screen-recorded walkthrough is linked at the top of this page.

## Changes since Milestone 3

Based on feedback from our two outside concept reviewers (`Endrum Weave` and `Zehras Collection`, stored as `vendors` with `data_source = 'real'`, while test pass `PASS-ZC-001` is stored as `data_source = 'test'` and hidden by default unless `?includeTest=1` is passed):

- Added an in-stock / out-of-stock toggle for products (they asked for out-of-stock updates).
- Added "Add Company" and multi-tenant accounts, with vendor ownership checks on edit and delete.
- Hid test and reviewer data behind a "Show Concept Reviewers / Test Data" checkbox.
- Labelled unit economics as projected or planned, and every demo page as simulated data.
- Added a human-verification step on registration and a privacy policy page.
- Added a "What is real and what is simulated" section and a JUDGES.md guide.

Next steps from their feedback (planned, not built): a product catalogue with images and descriptions, size and colour variations, and fuller vendor order and earnings tracking.

## Team

Diluksh Fernando (team leader), Harishma Kumar, AbdulWahab Khurram and Mohammed Ishtiaq. Commits authored as "DiluNira" were made by Diluksh Fernando. Commits authored as "Ishtiaq" were made by Mohammed Ishtiaq.

## What is real and what is simulated

- **Working code:** the QR pass preview, the order flow, the 80/10/10 split calculation, the WhatsApp webhook handlers and the operations dashboard.
- **Simulated:** the vendors, orders, runners and WhatsApp messages in the demo are sample data. WhatsApp replies run in a built-in simulator, with no live number connected. Apple Pay payment and Apple/Google Wallet issuing are not connected.
- **Testing so far:** no real customer orders have been placed. Two small businesses outside the team reviewed the prototype and gave concept feedback, stored as `data_source = 'real'`. Simulated records are `data_source = 'simulated'`.
- **Not done yet:** a field test with real Al Dhafra artisan families.

## The problem at Liwa International Festival

Liwa International Festival draws large crowds of visitors each season, yet most artisan stalls lose contact with buyers the day the tents close. Elderly families making dukhoon, dates, ghee, sidr honey, and Al Sadu crafts in Mezaira'a, Madinat Zayed, and Liwa Oasis rarely have e-commerce storefronts or accounts with inter-emirate couriers.

When a tourist finishes a jar of dukhoon three weeks later in Dubai or Abu Dhabi, there is no simple way to reorder from the same family. Asking elderly artisans to install a vendor app or manage courier waybills fails in practice, and courier drivers do not navigate unmarked rural homesteads for single small parcels.

## How the system is designed to work

Steps marked *(planned)* or *(simulated in the demo)* are not live yet; see "What is real and what is simulated" above.

1. **Festival sticker and mobile pass:** Every product jar or craft bag leaves the booth with a scannable QR sticker linked to the vendor's WhatsApp reorder flow, plus a Mobile Web Pass (with 1-tap QR WhatsApp reorder, a Save Pass Card PNG option, and an unsigned preview `.pkpass` generator that would need Apple Pass Type ID signing before real use).
2. **Tourist 30-day reorder:** The buyer scans the QR code or opens their mobile pass, pays via UAE PSP checkout (no app download or account creation) *(planned: no payment is connected yet)*, and sends the reorder trigger.
3. **Arabic WhatsApp alert for the artisan:** The Cloudflare Pages Function webhook at `/api/whatsapp/webhook` sends a simple Arabic WhatsApp message to the family with their 80% payout amount and a single `[جاهز / Ready]` reply button *(simulated in the demo: no live WhatsApp number is connected)*.
4. **Local Youth Runner pickup and QC:** Once the artisan taps `[جاهز / Ready]`, a registered local youth runner in Liwa, Mezaira'a, or Madinat Zayed collects batched parcels during a daily pickup window, takes a packaging photo for quality control, and drops them at the regional courier hub *(planned; the Runners page in the demo uses sample data)*.
5. **Operations sync:** Every step updates the Next.js Vendor & Youth Ops Dashboard and tracks the revenue split across the family, runner, and platform.

## Unit economics (product split vs. buyer-paid delivery)

Min Al Dhafra separates the **Product Revenue Split** from **Buyer-Paid Inter-Emirate Delivery** so courier postage is never deducted from the platform's 10% share. All figures below are projections, not results from real orders.

### 1. Product revenue split (sample AED 150 reorder)

| Share | Percentage | Amount (AED 150) | Recipient and economic breakdown |
| --- | --- | --- | --- |
| **Productive Family** | **80%** | **AED 120.00** | Direct to the target licensed Al Dhafra *Osar Muntija* household |
| **Local Youth Runner** | **10%** | **AED 15.00** | **Batched daily pickup window:** projected 6–10 parcels/run = **AED 90–150/run**, making rural homestead collection economically viable |
| **Platform Ops** | **10%** | **AED 15.00** | Itemised: **~AED 5.35** UAE PSP fee (~2.9% + AED 1) + **~AED 0.50** WhatsApp Cloud API utility templates = **projected ~AED 9.15 net contribution margin/order** |

### 2. Inter-emirate courier fee (buyer-paid separately)

- **AED 25–30 at checkout** (or **free above AED 300**), paid directly by the buyer for **Aramex / Emirates Post / Quiqup (planned)** hub-to-door inter-emirate delivery from Al Dhafra to Abu Dhabi, Dubai, Sharjah, and the Northern Emirates.
- Courier shipping is strictly ring-fenced from the AED 15 platform share.

## Why Al Dhafra families need this

| Alternative | Why it falls short in Al Dhafra |
| --- | --- |
| **Amazon.ae / Noon / Talabat** | High commissions, English-only seller portals, and no rural homestead pickup from Liwa/Madinat Zayed |
| **Instagram / WhatsApp DMs** | Buyers lost 3 weeks after the festival, manual IBAN chasing, and ad-hoc courier chaos |
| **Min Al Dhafra** | Zero-app Arabic `[جاهز / Ready]`, **80% direct family payout**, batched Local Youth Runners creating rural youth income, and could complement **Khalifa Fund / Sougha** and **ADAFSA** compliance |

## UAE compliance and scale path

- **Licensed productive families:** Vendor onboarding targets licensed Al Dhafra productive families registered through **Khalifa Fund** and **Abu Dhabi DED (Mobdea / Tajer Abu Dhabi)**.
- **Food safety:** All consumable heritage goods (Khalas dates, Sidr honey, Emirati ghee, bezzer spices) would follow **ADAFSA** food-safety compliance, batch labelling, and youth-runner packaging QC photo verification.
- **Payment settlement:** Automated 80/10/10 split settlement is planned to run through **UAE-licensed PSP rails** (**Stripe Connect / Telr / Network International / Mamo**; no live payment rail is connected yet) so Min Al Dhafra never holds or custodies third-party funds.
- No agency or partner has agreed to anything yet; these are planned routes.

## Architecture and security

- **Frontend:** Next.js 15 static export (`out/`), Tailwind CSS, Lucide React, Recharts, `qrcode.react`.
- **Edge API:** Cloudflare Pages Functions (`functions/api/*`) backed by **Neon Serverless Postgres** (`@neondatabase/serverless`) with automatic `demo_fallback` mode when `DATABASE_URL` is unset.
- **Security hardening:**
  - **Registration protection:** a human-verification (maths) question, a privacy-policy consent step, and rate limiting on registration. Postgres row-level security is enabled on `users`.
  - **Fail-closed `AUTH_SECRET`:** When `DATABASE_URL` is configured, `AUTH_SECRET` (>= 32 chars) is mandatory; `/api/auth/login` and `/api/auth/register` return HTTP `500` rather than signing cookies with a fallback string.
  - **Meta webhook verification:** `GET /api/whatsapp/webhook` requires an explicit `WHATSAPP_VERIFY_TOKEN` whenever `WHATSAPP_TOKEN` / `WHATSAPP_ACCESS_TOKEN` is configured, and `POST /api/whatsapp/webhook` verifies `X-Hub-Signature-256` HMAC-SHA256 via Web Crypto whenever `WHATSAPP_APP_SECRET` is set. Unauthenticated simulator payloads run in `demoOnly: true` mode and never change live database rows.
  - **PII protection and conflict safety:** Unauthenticated `GET` responses mask phone numbers and customer names and exclude `data_source = 'test'` records by default (`?includeTest=1` to view). Unauthenticated `POST /api/orders` and `POST /api/passes` return `409 Conflict` instead of overwriting existing IDs or pass codes.
  - **Strict CORS and CSRF origin guard:** Exact allowlist (`https://min-al-dhafra.pages.dev`, `http://localhost:3000`, `http://127.0.0.1:3000`) with `Vary: Origin` and no wildcard `.pages.dev` origin matching.
- **Honest architecture note (Worker isolate memory):** In-memory `globalThis` structures in `functions/_middleware.ts` and `functions/api/whatsapp/*` (per-IP sliding-window rate limiters and fallback webhook log buffers) are **best-effort per Cloudflare Worker isolate** and reset on cold starts or across edge locations. At production scale, persistent webhook audit logs would live in Neon Postgres (`whatsapp_events`) and distributed rate-limit counters would move to **Cloudflare KV** or **Cloudflare WAF Rate Limiting Rules**.

## Local setup and verification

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
- `ADMIN_WHATSAPP_NUMBER` and `NEXT_PUBLIC_ADMIN_WHATSAPP`: Configurable operations WhatsApp number (defaults to the synthetic placeholder `+971 50 000 0000`)
- `INVITE_CODE`: Optional invite code for partner self-registration

## Deploying to Cloudflare Pages

This repository ships static frontend assets from `out/` alongside edge **Cloudflare Pages Functions** in `functions/api/*`.

- **Build command:** `npm run build:pages`
- **Build output directory:** `out`
- **Live URL:** `https://min-al-dhafra.pages.dev`

## Demo video

https://youtu.be/PR4ZWJt9X-c

## License

License: MIT (see [LICENSE](LICENSE))
