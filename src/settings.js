// Shop settings: numbers Ravali can change from the "Settings" tab of the Google Sheet
// (two columns: setting, value). Nothing here is hard-coded into pages or checkout.
// If the Sheet is missing a setting, or a value is not valid, the default below is used.
import { parseCsv } from './sheet.js';
import { toPaise } from './money.js';

// type: money = rupees in the Sheet, paise in code. int = whole number. public = pages may show it.
export const SETTINGS = {
  free_delivery_over:   { type: 'money', def: 599,  public: true,  note: 'Free delivery when the cart is this much or more. 0 = never free.' },
  delivery_fee:         { type: 'money', def: 0,    public: true,  note: 'Delivery charge below the free-delivery amount.' },
  name_addon_price:     { type: 'money', def: 99,   public: true,  note: 'Extra for adding a name to a product marked name_addon = yes.' },
  make_days:            { type: 'int',   def: 3,    public: true,  note: 'Days to make, when a product has no make_days of its own.' },
  delivery_days_min:    { type: 'int',   def: 3,    public: true,  note: 'Courier days, low end (shown as "3-7 days").' },
  delivery_days_max:    { type: 'int',   def: 7,    public: true,  note: 'Courier days, high end.' },
  free_preview_changes: { type: 'int',   def: 2,    public: true,  note: 'Free design changes before bespoke pricing.' },
  max_qty_per_item:     { type: 'int',   def: 10,   public: false, note: 'Most of one product in a single order.' },
  preview_daily_cap:    { type: 'int',   def: 100,  public: false, note: 'Most figurine previews made on the site per day (cost guard, about Rs 4-7 each).' },
  preview_per_device_daily: { type: 'int', def: 2,  public: false, note: 'New figurine previews one device can start per day.' },
  preview_link_days:    { type: 'int',   def: 7,    public: true,  note: 'Days a preview link stays open; unapproved photos are deleted after this.' },
};

const parse = (type, raw) => {
  const s = String(raw ?? '').trim();
  if (s === '') return null;
  if (type === 'money') { const p = toPaise(s); return Number.isInteger(p) && p >= 0 && p <= 10000000 ? p : null; }
  const n = Number(s); return Number.isInteger(n) && n >= 0 && n <= 1000 ? n : null;
};

export const defaultSettings = () => Object.fromEntries(Object.entries(SETTINGS)
  .map(([k, d]) => [k, d.type === 'money' ? d.def * 100 : d.def]));

// Sheet rows -> { values: {key: stored value}, errors }. Bad rows are reported, never applied.
export function rowsToSettings(rows) {
  const values = {}, errors = [];
  rows.slice(1).forEach((r, i) => {
    const key = String(r[0] || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    if (!key) return;
    const def = SETTINGS[key];
    if (!def) { errors.push(`Row ${i + 2}: unknown setting "${r[0]}"`); return; }
    const v = parse(def.type, r[1]);
    if (v === null) { errors.push(`Row ${i + 2} (${key}): "${r[1]}" is not a valid ${def.type === 'money' ? 'rupee amount' : 'whole number'}`); return; }
    values[key] = v;
  });
  if (values.delivery_days_min > (values.delivery_days_max ?? Infinity)) {
    errors.push('delivery_days_min is more than delivery_days_max; both ignored');
    delete values.delivery_days_min; delete values.delivery_days_max;
  }
  return { values, errors };
}

export const parseSettingsCsv = text => rowsToSettings(parseCsv(text));

// Public view for pages: money in paise plus a ready "₹599" style label is left to the page.
export const publicSettings = all => Object.fromEntries(Object.entries(all).filter(([k]) => SETTINGS[k]?.public));
