# Cinematic App Treatment (`treatment.md`)

## 1. The Shift (App Mode)
- **Crew:** Al Dhafra operations lead, festival booth coordinators, and local youth runner dispatchers monitoring WhatsApp confirmations across Mezaira'a, Madinat Zayed, and Liwa Oasis.
- **Frequent jobs:** (1) Watching incoming tourist QR reorders trigger Arabic WhatsApp pings, (2) spotting parcels where the artisan tapped `[جاهز / Ready]` so a youth runner claims pickup immediately, (3) inspecting an order's 80/10/10 split and QC photo proof.
- **Logline:** During post-festival fulfillment, the coordinator needs to spot ready homestead parcels and track youth runner handoffs without elderly artisans or buyers leaving WhatsApp.

## 2. Direction & Mechanisms
- **Cast mechanisms (Kiarostami horizontal travel + Ozu locked framing):**
  - *Mechanism 1 (Horizontal Oasis Corridor):* The top of the workspace replaces generic equal KPI cards with a horizontal 4-station route (`Paid` → `WhatsApp AR` → `Artisan جاهز` → `Dispatched`) where clicking any station filters the queue in place.
  - *Mechanism 2 (Locked architectural frames & matched cuts):* Panels hold their exact position; switching vendors crossfades data cleanly inside fixed-height regions without jumping layout; selecting an order opens a right-hand close-up drawer (`OrderInspectorDrawer`) with matched header glyphs while keeping table scroll and filter state intact.
  - *Mechanism 3 (Opening Calibration Curtain — Shot One):* On first session load (and via the header `Replay intro` control), a brief 1.15s warm-charcoal shutter curtain calibrates the 3-node corridor (`Mezaira'a Homestead` → `Liwa Courier Hub` → `Dubai / Abu Dhabi`) with `transform: scaleX(...)` and clears via an upward `550ms` shutter wipe (`cubic-bezier(0.76, 0, 0.24, 1)`). Reloads within the same session skip the curtain so repeat shift work stays instant.

## 3. Motion Budget (GPU-only: `transform`, `opacity`)
- **Frequent controls (filters, buttons, row hover):** `120–160ms` `cubic-bezier(0.22, 1, 0.36, 1)`.
- **Inspector drawer cut:** `240ms` `translateX` slide with focus capture and `Escape` restore.
- **Live numbers (`AnimatedNumber`):** `420ms` ease-out quart interpolation on real revenue/payout updates.
- **Reduced motion:** All transitions and curtains snap cleanly under `prefers-reduced-motion: reduce`.
