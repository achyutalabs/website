-- Achyuta Labs store database (Cloudflare D1 / SQLite)
-- Money is stored in paise (integer) to avoid rounding errors.

CREATE TABLE IF NOT EXISTS products (
  sku           TEXT PRIMARY KEY,           -- from the Google Sheet, e.g. LAMP-ROSHNI
  name          TEXT NOT NULL,
  kind          TEXT NOT NULL CHECK (kind IN ('ready','name','photo','quote')),
  craft_line    TEXT NOT NULL DEFAULT 'printed',
  category      TEXT,
  occasions     TEXT,                       -- comma separated
  recipients    TEXT,                       -- comma separated
  price_paise   INTEGER NOT NULL CHECK (price_paise >= 0),
  mrp_paise     INTEGER,                    -- only when the discount is real
  photos        TEXT,                       -- comma separated URLs
  name_max_len  INTEGER,                    -- kind = name
  make_days     INTEGER,
  name_addon    INTEGER NOT NULL DEFAULT 0, -- 1 = ready product that can take a name for the add-on price
  active        INTEGER NOT NULL DEFAULT 1,
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no      TEXT UNIQUE NOT NULL,       -- AL1042
  client_ref    TEXT UNIQUE NOT NULL,       -- random id used while the order is being created
  status        TEXT NOT NULL DEFAULT 'awaiting_payment'
                CHECK (status IN ('awaiting_payment','paid','making','packed','shipped','delivered','cancelled','on_hold')),
  customer_name TEXT NOT NULL,
  whatsapp      TEXT NOT NULL,              -- 10-digit Indian mobile
  email         TEXT,
  ship_name     TEXT, ship_line1 TEXT, ship_line2 TEXT, ship_city TEXT, ship_state TEXT, ship_pin TEXT,
  gift_message  TEXT,
  hide_price    INTEGER NOT NULL DEFAULT 0,
  billing_gstin TEXT, billing_company TEXT,
  total_paise   INTEGER NOT NULL,
  upi_ref       TEXT,                       -- UTR / reference once paid
  paid_at       TEXT,
  tracking_url  TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS order_items (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id      INTEGER NOT NULL REFERENCES orders(id),
  sku           TEXT NOT NULL,
  name          TEXT NOT NULL,              -- copied at order time
  qty           INTEGER NOT NULL DEFAULT 1 CHECK (qty > 0),
  unit_paise    INTEGER NOT NULL,
  personal_text TEXT,                       -- name typed by customer
  options       TEXT                        -- JSON: font, colour, preview id...
);

CREATE TABLE IF NOT EXISTS invoices (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  invoice_no    TEXT UNIQUE NOT NULL,       -- AL/2026-27/0001
  fy            TEXT NOT NULL,              -- 2026-27
  seq           INTEGER NOT NULL,
  order_id      INTEGER NOT NULL REFERENCES orders(id),
  kind          TEXT NOT NULL DEFAULT 'invoice' CHECK (kind IN ('invoice','credit_note')),
  total_paise   INTEGER NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (fy, kind, seq)
);

-- Incoming payment alerts (bank SMS forwarded from the founder's phone)
CREATE TABLE IF NOT EXISTS payments_seen (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  raw_text      TEXT NOT NULL,
  amount_paise  INTEGER,
  ref           TEXT,
  matched_order TEXT,
  status        TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','confirmed','ignored')),
  received_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Every action, by whom (owner via Telegram, system, customer)
CREATE TABLE IF NOT EXISTS events (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no      TEXT,
  actor         TEXT NOT NULL,
  action        TEXT NOT NULL,
  detail        TEXT,
  at            TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Regional family words ("Words" tab of the sheet)
CREATE TABLE IF NOT EXISTS words (
  region        TEXT NOT NULL,              -- region key, e.g. south-te, north-hi, default
  word_key      TEXT NOT NULL,              -- mother, father, ...
  word          TEXT NOT NULL,
  PRIMARY KEY (region, word_key)
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);

-- Shop settings synced from the Sheet's Settings tab (see src/settings.js). Values: paise or whole numbers.
CREATE TABLE IF NOT EXISTS settings (
  key           TEXT PRIMARY KEY,
  value         INTEGER NOT NULL,
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Later changes live in migrations/ (apply them in order after this file).
