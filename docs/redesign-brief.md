# Redesign brief (v2, Melora layout in Achyuta Labs brand)

Read this whole file before touching code. Plan the owner approved: https://claude.ai/artifact/NonSYUoVXQGprwfmZozJJc

## What we're doing
Rebuild the look of every page on the layout of the Melora template (a 21st.dev drinkware shop), in our brand:
jamun + cream, Instrument Serif for display type, Hanken Grotesk for everything else. We copy the *layout, pacing and
type scale*, never Melora's code, copy or images. The engine (Worker, D1, cart, checkout, UPI, Telegram) stays.

## Foundation (already built, do not edit these files)
- `public/css/base.css` — tokens, type classes, buttons, header, footer, product card (`.pc`, `.pgrid`), panels, forms (`.fld .inp .check .chip .chips`), accordion (`.acc`), `.wrap`, `.sec`.
- `src/web/layout.js` — `page(ctx, { title, body, path, styles, scripts, header })`. Pass your area stylesheet in `styles`, e.g. `styles: ['/css/shop.css']`. `header: 'over'` = transparent header over a dark full-bleed hero (home only).
- `src/web/parts.js` — shared helpers: `card`, `grid`, `sectionHead(kicker, title, [href,label], intro)`, `tile`, `img`, `priceLabel`, `makeDays`, `arrival`, `currentSeason`, `REASONS`, dates.
If you truly need a shared change, do it in your own area CSS/JS and say so in your report. Do not edit another area's files.

## Melora reference, measured (desktop 1440 / mobile 375)
- Page gutter 52px desktop / 16px mobile, max width 1440 (`.wrap`). Sections are far apart: 140px desktop / 80px mobile (`.sec`).
- Header: 88px bar (logo centred, icons right) + 48px nav row centred, 14px links. Mobile 64px bar: menu | logo | search + bag.
- Hero: full viewport (900px desktop, 812 mobile), dark (Melora espresso #2F2521 -> our `--night`), full-bleed moody photo, headline Instrument Serif 121px/0.98, letter-spacing -0.02em (mobile 52px), words animate in one by one; lead 19px at 86% white; one light button (`.btn-light`), a small note line below.
- Statement section: centred serif paragraph 74px/1.1 (mobile 34px), max-width 1120, padding 180 top / 120 bottom; small inline images between words; a `.btn-sand` under it.
- Product row "Most loved": serif h2 64px (mobile 38), intro 16px at 64%; grid 4 columns, gap 28px rows / 6px columns (mobile 2 columns, 22/6); images 4:5; "ADD TO BAG" bar appears on hover at the bottom of the image; name 15px; price 15px.
- Services strip: 4 cards on `--cream`-ish panel, radius 14, padding 44/22, 16px title + 13.5px text, gap 14 (mobile 2x2, gap 8), section padding 140/80.
- Categories: one tall image card (700x860) + two stacked cards beside it, radius 14, white 34px/300 title over the image bottom-left with 15px text. Mobile: stacked, full width.
- Reviews: (we DROP this; see mapping).
- Feature ("Everyone's favourite"): serif h2 64px; 3-column grid 421/405/486: big image, a text card with serif 55px product title + 15px text + price + button, and a second image. Panels on cream, radius 10. Mobile stacked, title 40px.
- FAQ: 2 columns (320 | 570, gap 126, max 1120): left = round 108px photo + "Hi, I'm Nora..." note 15px; right = serif h2 64 + accordion, rows 22px padding, 15.5px questions. Mobile one column, gap 40.
- Newsletter: full-bleed dark image band, serif 54px title in cream, 14.5px text, input + small button. (We replace content, see mapping.)
- Footer: sand background, 4 columns 374/250/250/343, gap 40, 15px links at 64%.
- Buttons: 46px tall, radius 7, 12px uppercase, letter-spacing 0.16em. Secondary on sand `#ECE6DD`.
- Motion: gentle, one easing, words/sections fade up on first view; everything still when `prefers-reduced-motion`.

## Section mapping for Achyuta Labs (owner-approved)
| Melora | Ours |
|---|---|
| Hero | Dark jamun hero, photo of our gifts, headline "Gifts that stay.", buttons Shop gifts / Make a figurine |
| Statement | Short brand line (from the approved story: some gifts are bought, some are chosen) |
| Most loved | "Made to order this week" from real products. NO "bestseller", no ratings |
| Services | Made to order · Checked by hand · Pay by UPI · Ships across India (short real text each) |
| Categories | Our shelves: Figurines, Home décor, Desk, Fidgets, Keychains |
| Reviews | DROPPED (no fake reviews). Replace with "How an order works", 3 steps |
| Feature | Figurines feature: upload a photo, see a preview, then order |
| FAQ | "Hi, I'm Ravali" + real FAQs + WhatsApp button (no photo of Ravali exists: use a jamun circle with "R" or a product photo, never a fake face) |
| Newsletter | "Monthly gift box, coming soon" + WhatsApp updates link (no discount promise) |
| Footer | Already built |

## Content rules (hard)
- Tagline "Gifts that stay." Positioning: premium gifting brand, 3D printing is just how some things are made; don't over-talk personalisation (only figurines are made from a photo).
- No fake reviews, ratings, "bestseller", counts of customers, or invented facts. No free redo/refund/replacement promise. No returns; no cancellation once paid. Pay by personal UPI. WhatsApp +91 99498 98755 (use `waLink(ctx, text)`).
- No idols, no kids' toys. No other makers' photos. Use only images in `public/img/` (all ours).
- Copy is English, plain, warm, short. Keep existing approved copy where it exists in the page modules.
- Unpriced products show "Price on WhatsApp" (kind quote).

## Engineering rules
- Server-rendered HTML only (no React). Tiny vanilla JS, `defer`. Mobile first. Fast: no new libraries unless asked; images `loading="lazy"` except the first one on screen.
- Keep every `data-*` hook and element id the existing JS uses (cart, checkout, pay, figurines, product) unless you update that JS in the same change and test it.
- Tokens only in area CSS: no raw hex colours, no raw font sizes outside the type tokens. 4px grid.
- `npm test` must pass. Check every page you touch at 360px and 1440px with Playwright screenshots (also look at them yourself) and fix what looks off: alignment, spacing, cut images, overflow, tap targets >= 44px.

## Local run
`npm ci` (if node_modules is missing), `npm run seed` once, then `npx wrangler dev --port <your port>`.
Playwright is preinstalled: `require('playwright')`, `chromium.launch()`.
