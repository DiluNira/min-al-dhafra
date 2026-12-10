# Min Al Dhafra (من الظفرة)

Built by **Team 404: Footprint Not Found** for **Tatweer Hackathon Edition 2** (Al Dhafra, UAE, Track 2: Community).

Min Al Dhafra is a zero-app QR-to-WhatsApp and Apple/Google Wallet reorder system for Al Dhafra productive families (*Osar Muntija*), paired with a Local Youth Runner pickup network and a live operations dashboard.

## The problem at Liwa International Festival

Liwa International Festival attracts more than 700,000 visitors each season, yet most artisan stalls lose contact with buyers the day the tents close. Elderly families making dukhoon, dates, ghee, sidr honey, and Al Sadu crafts in Mezaira'a, Madinat Zayed, and Liwa Oasis rarely have e-commerce storefronts or accounts with inter-emirate couriers.

When a tourist finishes a jar of dukhoon three weeks later in Dubai or Abu Dhabi, there is no simple way to reorder from the same family. Asking elderly artisans to install a vendor app or manage courier waybills fails in practice, and courier drivers do not navigate unmarked rural homesteads for single small parcels.

## How the system works

1. **Festival sticker and wallet pass:** Every product jar or craft bag leaves the booth with a scannable QR sticker linked to the vendor's WhatsApp reorder flow, plus an optional Apple Wallet / Google Wallet pass (*Al Dhafra Taste & Experience Pass*).
2. **Tourist 30-day reorder:** The buyer scans the QR code or opens their wallet pass, pays in Apple Pay (no app download or account creation), and sends the reorder trigger.
3. **Arabic WhatsApp alert for the artisan:** The backend webhook at `/api/whatsapp/webhook` sends a simple Arabic WhatsApp message to the family with their 80% payout amount and a single `[جاهز / Ready]` reply button.
4. **Local Youth Runner pickup and QC:** Once the artisan taps `[جاهز / Ready]`, a registered local youth runner in Liwa, Mezaira'a, or Madinat Zayed gets a pickup ping, collects the parcel from the homestead, takes a packaging photo for quality control, and drops it at the regional courier hub.
5. **Live operations sync:** Every step updates the Next.js Vendor & Youth Ops Dashboard in real time and tracks the revenue split across the family, runner, and platform.

## 80 / 10 / 10 unit economics

Every reorder uses a transparent split shown per row in the operations dashboard. On a standard AED 150 post-festival reorder (such as Umm Saeed's Royal Liwa Dukhoon plus 2kg Khalas Dates):

| Share | Percentage | Amount (AED 150 order) | Recipient |
| --- | --- | --- | --- |
| Productive family payout | 80% | AED 120 | Al Dhafra artisan household |
| Local Youth Runner fee | 10% | AED 15 (AED 15 to 25 range) | Youth runner covering homestead pickup to courier hub |
| Platform and payment ops | 10% | AED 15 | Apple Pay fees, WhatsApp Cloud API, QR/Wallet hosting |

## Tech stack

- **Framework:** Next.js 15 (App Router, TypeScript)
- **Styling and UI:** Tailwind CSS, Lucide React, Recharts, `qrcode.react`
- **State for Check-in 2 MVP:** Pre-populated realistic Al Dhafra vendor and runner records persisted in browser `localStorage` (`min-al-dhafra-ops-v1`), paired with an in-memory webhook event store so zero external database setup is needed during judging
- **Messaging API:** Meta WhatsApp Business Cloud API (`v21.0`) webhook route at `src/app/api/whatsapp/webhook/route.ts`

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000` to view the Vendor & Youth Ops Dashboard.

To verify a production build:

```bash
npm run lint
npm run build
```

## WhatsApp Business Cloud API webhook setup

Environment variables are listed in `.env.example`:

- `WHATSAPP_TOKEN`: Meta Graph API permanent or temporary access token
- `WHATSAPP_PHONE_NUMBER_ID`: WhatsApp Business phone number ID from the Meta App Dashboard
- `WHATSAPP_VERIFY_TOKEN`: Verification string checked during Meta webhook registration (defaults to `min-al-dhafra-verify-2026` in local sandbox mode)

### Webhook verification (`GET /api/whatsapp/webhook`)

```bash
curl "http://localhost:3000/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=min-al-dhafra-verify-2026&hub.challenge=tatweer2026"
```

Expected response: HTTP `200` with plain text `tatweer2026`.

### Incoming message webhook (`POST /api/whatsapp/webhook`)

The `POST` handler accepts Meta Cloud API webhook payloads (`entry[].changes[].value.messages[]`) for three events:

1. Tourist QR/WhatsApp reorder text (`REORDER ...`, `DUKHOON`, `KHALAS`) -> dispatches an Arabic WhatsApp order alert to the artisan with `[جاهز / Ready]`.
2. Artisan interactive button reply or text (`جاهز` or `Ready`) -> dispatches a pickup alert to the assigned Youth Runner.
3. Youth Runner image attachment or pickup confirmation (`type: "image"` or `pickup`) -> records the QC media ID and settles the 80% / 10% / 10% split.

Example test payload for artisan confirmation:

```bash
curl -X POST http://localhost:3000/api/whatsapp/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "object": "whatsapp_business_account",
    "orderId": "ORD-8850",
    "entry": [{
      "changes": [{
        "value": {
          "messages": [{
            "id": "wamid.test.ready",
            "from": "971504128891",
            "type": "text",
            "text": { "body": "جاهز" }
          }]
        }
      }]
    }]
  }'
```

When `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` are unset, outbound Graph API calls run in sandbox mode (`simulated: true`) so demos work offline without throwing errors.

## Deploying to Cloudflare Pages (`.pages.dev`)

This repository ships static frontend assets from `out/` alongside edge **Cloudflare Pages Functions** in `functions/api/whatsapp/` so `/api/whatsapp/webhook` and `/api/whatsapp/events` run natively on `*.pages.dev` without deprecated adapters.

1. Create a free Cloudflare account at `https://dash.cloudflare.com/sign-up`.
2. Push this project to GitHub (`min-al-dhafra`).
3. Choose one deployment method:
   - **GitHub integration (Cloudflare Dashboard):** Go to **Workers & Pages -> Create -> Pages -> Connect to Git**, select `min-al-dhafra`, set **Build command** to `npm run build:pages`, and set **Build output directory** to `out`. Add `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, and `WHATSAPP_VERIFY_TOKEN` under **Settings -> Environment variables**.
   - **Wrangler CLI:** Log in with `npx wrangler login` and run `npm run deploy:pages`.

Your live URL will be published at `https://min-al-dhafra.pages.dev`.

## Dec 11 to Dec 14 live testing plan at Liwa International Festival

- **Dec 11 (Booth onboarding and sticker print):** Print 300 waterproof QR jar stickers for three pilot *Osar Muntija* stalls across dukhoon, Khalas dates, and Al Sadu crafts. Register three local youth runners in Mezaira'a and Madinat Zayed on WhatsApp.
- **Dec 12 (Festival buyer capture):** Place tabletop tents at the booths inviting visitors to scan and save the *Al Dhafra Taste & Experience Pass* to Apple Wallet or Google Wallet at checkout. Track pass saves per 100 booth visitors.
- **Dec 13 (Live WhatsApp and runner dry runs):** Trigger end-to-end test orders from Abu Dhabi and Dubai numbers, time artisan `[جاهز / Ready]` response latency in Arabic, and measure youth runner pickup-to-hub turnaround with photo QC.
- **Dec 14 (Feedback review and Check-in metrics):** Audit packaging damage rates, runner fee viability (AED 15 to 25 per parcel), and artisan comprehension of the Arabic button flow before scaling across additional Al Dhafra stalls.
