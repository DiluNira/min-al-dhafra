# Min Al Dhafra (من الظفرة) — Design System (`DESIGN.md`)

## Direction (from `unslop-ui` & `impeccable`)

- **Product:** A zero-app QR-to-WhatsApp reorder ledger and Local Youth Runner dispatch board for Al Dhafra productive families (*Osar Muntija*).
- **Character:** Grounded, exact, tactile.
- **World:** Sun-bleached limestone ledger paper, date-syrup ink, and stamped terracotta wax seals from Mezaira'a and Liwa Oasis.
- **Moments:**
  1. The **Settlement Ledger & Oasis Dispatch Corridor** (showing the 80/10/10 payout split and live parcel progression across 4 stations).
  2. The **Physical Jar Label & Apple Wallet Pass Studio** (a tangible print sticker and dark-espresso wallet pass).
- **Signature:** A 12px geometric lifecycle mark that tells order state by shape first, paired with the `80:10:10` hairline ledger bar.

---

## Color Tokens

| Role | Token | Value | Usage |
| --- | --- | --- | --- |
| Page ground | `--bg-ground` | `#f7f4ee` | Limestone paper background |
| Card surface | `--bg-surface` | `#fdfbf7` | Raised panels and header |
| Raised control | `--bg-raised` | `#efe9df` | Filter tracks, completed step tiles, keycaps |
| Hairline border | `--hairline` | `rgba(31, 27, 22, 0.09)` | 1px structural rules |
| Primary ink | `--ink-primary` | `#1f1b16` | Headlines, figures, primary data |
| Secondary ink | `--ink-secondary` | `#5e554a` | Descriptions, table sub-rows |
| Muted ink | `--ink-muted` | `#7b7266` | Captions, mono metadata |
| Single accent | `--accent-terracotta` | `#7c2d12` | Primary action, 80% family share, active pickup attention |
| Positive semantic | `--status-ok` | `#15803d` | Connected WhatsApp API, dispatched state |

Rules:
- No hue-to-hue gradients on surfaces or buttons, no gradient text, no colored glows, no emoji icons.
- Light follows state: the terracotta accent marks orders needing runner pickup (`VENDOR_READY`) and the primary next action.

---

## Typography

- **Interface:** `Plus Jakarta Sans` (`400` regular, `500` medium, `600` semibold). No `700`–`900` weights on UI chrome; hierarchy comes from size and contrast.
- **Figures & meta:** `IBM Plex Mono` (`400`, `500`) with `tabular-nums` for order IDs, timestamps, SKUs, and AED columns.
- **Arabic:** `Cairo` (`500`, `600`) for RTL Arabic vendor names, product names, and WhatsApp confirmations (`جاهز`).
- **Case:** Sentence case on all headings, table headers, labels, and tags. Never uppercase wide-tracked labels.

---

## Spacing & Radius

- Base grid: **4px** (`4, 8, 12, 16, 20, 24, 32`).
- Outer panel radius: `16px` (`rounded-2xl`).
- Inner control/row radius: `10px` (`rounded-[10px]`).
- Keycap/tag radius: `6px` (`rounded-md`).

---

## Attaching Custom Brand Logos

When logo files are ready, drop them into `public/brand/` and update `BRAND_ASSETS` in [`src/lib/brand.ts`](src/lib/brand.ts):
- `primaryLogoSrc`: horizontal or badge lockup for light header surfaces
- `markLogoSrc`: compact icon mark for jar labels
- `lightLogoSrc`: inverted/light lockup for the dark Wallet Pass and opening calibration curtain
