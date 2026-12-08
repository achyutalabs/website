-- Shop pages: product fields, seasons, figurine previews. Run once on the live database:
-- npx wrangler d1 execute achyuta-store --remote --file=migrations/0002_pages.sql
ALTER TABLE products ADD COLUMN slug TEXT;
ALTER TABLE products ADD COLUMN hook TEXT;
ALTER TABLE products ADD COLUMN details TEXT;
ALTER TABLE products ADD COLUMN colours TEXT;        -- comma separated colour names
ALTER TABLE products ADD COLUMN season TEXT;         -- season key, e.g. christmas-2026
ALTER TABLE products ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 100;
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug ON products(slug);

-- Seasonal pre-order catalogues ("Seasons" tab of the Sheet). Dates are YYYY-MM-DD in IST.
CREATE TABLE IF NOT EXISTS seasons (
  key         TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  headline    TEXT,
  opens       TEXT NOT NULL,
  order_by    TEXT NOT NULL,
  ships       TEXT NOT NULL,
  event_date  TEXT,
  active      INTEGER NOT NULL DEFAULT 1
);

-- Figurine previews made on the site (photo and preview images live in private R2).
CREATE TABLE IF NOT EXISTS previews (
  id            TEXT PRIMARY KEY,               -- random, used in /figurines/p/{id}
  who           TEXT NOT NULL,
  style         TEXT NOT NULL,
  height        TEXT,
  photo_key     TEXT NOT NULL,
  preview_key   TEXT,
  whatsapp      TEXT,
  changes_used  INTEGER NOT NULL DEFAULT 0,
  notes         TEXT,
  status        TEXT NOT NULL DEFAULT 'made' CHECK (status IN ('making','made','approved','ordered','expired','failed')),
  device        TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_previews_created ON previews(created_at);
