# Judges guide: Min Al Dhafra (Track 2, Community)

Live site: https://min-al-dhafra.pages.dev  
On the login page press **"Judges & Evaluators — Inspect App (Read-Only)"** to open every page without an account. Write-access login details are in the submission form.

## What is real and what is simulated

| Part | Status |
|---|---|
| QR pass page, order flow, 80/10/10 split calculation, vendor dashboard | **Real code and working screens** |
| Accounts, vendors, orders | **Real**, stored in Neon Postgres. Each record has a `data_source` of `real`, `test` or `simulated`. |
| Vendors "Umm Saeed's Liwa Kitchen", "Um Rashid's Sadu Loom", "Al Dhafra Desert Apiary", plus their orders, runners and messages | **Simulated sample data** |
| WhatsApp | **Simulated.** A built-in simulator shows the messages. No live WhatsApp number is connected. |
| Payment (Apple Pay / PSP) | **Not connected.** Shown as planned. |
| Apple/Google Wallet pass | **Unsigned preview** `.pkpass` generator only. Signing is not done. |
| Unit economics (AED 9.15 margin, 6–10 parcels per run) | **Projected**, not measured |
| Reviewers "Endrum Weave" and "Zehras Collection" | **Real businesses** that reviewed the prototype and gave concept feedback (they did not place real orders). Their `vendors` rows are stored as `data_source = 'real'`, while the test pass `PASS-ZC-001` is stored as `data_source = 'test'` and hidden by default unless `?includeTest=1` is passed. |
| Users | **No field test with Al Dhafra artisan families has been done.** |
| Partnerships | **None claimed.** |

## Hardware

None. The system is software only. The only physical item is a QR sticker on a product jar or bag.

## How it works

```mermaid
flowchart LR
  B[Buyer scans jar QR] --> P[Mobile pass page]
  P --> R[WhatsApp reorder: simulator in the demo]
  R --> API[Cloudflare Pages Functions /api]
  API --> DB[(Neon Postgres: vendors, orders, passes, runners)]
  API --> A[Arabic WhatsApp message to the family with Ready button]
  A --> RUN[Local youth runner batches pickups]
  RUN --> H[Courier hub, delivery paid separately by the buyer]
  DB --> D[Vendor and runner dashboard: orders, earnings 80 / 10 / 10]
```

A product jar carries a QR sticker. The buyer scans it, opens a mobile pass with the vendor and a reorder button, and reorders through WhatsApp. The family gets a short Arabic message and taps Ready. A local youth runner collects batched parcels. The product price splits 80% family, 10% runner, 10% platform. The courier fee (AED 25–30) is paid by the buyer and shown separately.

## Technical notes (how to run)

```bash
npm install
cp .env.example .env.local
npm run dev
```

Verify with:

```bash
npx tsc --noEmit
npm run build:pages
node tests/backend-stress.test.mjs
```

Stack: Next.js, Cloudflare Pages + Pages Functions (`functions/api`), Neon Postgres (`db/schema.sql`). The app includes invite-code signup, rate limiting (`functions/_middleware.ts`) and vendor ownership checks.

## What to try (2 minutes)

1. **Home:** open the vendor tabs, the QR and the pass.
2. **Orders:** press "Mark Ready" on an order.
3. **Runners:** press "Mark Picked Up".
4. **Earnings:** move the slider and see the 80/10/10 split and the separate courier fee.
5. **Home:** toggle a product in stock / out of stock.

## Novelty

To our knowledge, selling through Instagram and WhatsApp messages and through online marketplaces already exists. What we combine: a QR sticker on the product that opens a pass and a WhatsApp reorder, an Arabic-first message for the family with one Ready button, and a batched local youth-runner pickup with a transparent 80/10/10 split. The pass generator is `functions/_lib/pkpass.ts`.

## Evidence from real users

Two small businesses outside the team (Endrum Weave and Zehras Collection) reviewed the prototype. They found the provenance pass and the split clear and liked the youth-runner idea. They asked for vendor order and earnings tracking (in the dashboard), a catalogue with images, variations, and out-of-stock updates (the stock toggle was added). The catalogue and variations are planned. This is concept feedback, not a field test with target families.
