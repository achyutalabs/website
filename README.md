# Achyuta Labs store backend (not deployed)

Backend only. No pages. Nothing is public. One private Cloudflare D1 database exists: `achyuta-store` (id 3d9afe83-265e-41fe-8ed6-27562bd6e899), schema applied. The Worker has never been deployed (workers_dev and preview URLs are off).

## What it does
- Products: reads the Google Sheet (published as CSV) every 15 minutes into the database. Required columns: sku, name, kind (ready/name/photo/quote), price. Rows missing from the Sheet are hidden, not deleted.
- Orders: `POST /api/orders` checks the cart, takes prices from the database (never from the browser), and returns the order number (AL1001...) plus a UPI pay link with the amount and order number.
- Payments: bank SMS forwarder posts to `/hooks/sms`. The bot asks Ravali "Received Rs X for AL1042?" with Yes/No. Nothing is marked paid without her tap.
- Invoices: on Yes, a numbered invoice (AL/2026-27/0001) is made as a PDF at a signed link. Non-GST format until the CA confirms.
- Telegram bot (owner chat only): /today, /unpaid, /status AL1042, 8 AM IST morning list.
- Settings (nothing hard-coded): a "Settings" tab in the same Sheet (columns: setting, value) holds free-delivery amount (default Rs 599), delivery fee, name add-on price (default Rs 99), make days, delivery days, free preview changes, max quantity. Synced every 15 minutes. Bad values are ignored and reported; missing ones use the defaults. Pages read them from `GET /api/settings`. Template: sheet-templates/settings-tab.csv.
- Name add-on: a ready product with `name_addon = yes` in the Products tab can take a name; the add-on shows as its own invoice line.
- Regional words: `/api/words` picks Amma/Nanna, Mummy/Papa etc. from shopper choice > PIN > Cloudflare region > default.

## Run tests
npm install && npm test     (13 tests, local database, no network)

## Before going live (needs Maruthi)
1. Telegram bot token from @BotFather + the owner chat id.
2. The personal UPI ID.
3. A domain on Cloudflare.
4. The Products tab and the Settings tab each published as CSV (File > Share > Publish to web).
5. Set secrets: wrangler secret put UPI_ID / TELEGRAM_BOT_TOKEN / TELEGRAM_WEBHOOK_SECRET / OWNER_CHAT_ID / SMS_TOKEN / INVOICE_SECRET / PRODUCTS_CSV_URL / SETTINGS_CSV_URL
6. Deploy only after approval.

## Risks
- Some UPI apps (GPay especially) may block pay links to personal UPI IDs or cap amounts. Test the link and QR on GPay, PhonePe and Paytm first.
- Bank SMS wording varies by bank; matching always waits for the owner's Yes.
- GST tax-invoice format pending the CA.

## Not built (on purpose)
Pages, figurine preview, WhatsApp sending (needs Meta business account), AI free-text in Telegram.
