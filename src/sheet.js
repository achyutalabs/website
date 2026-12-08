// Products come from one Google Sheet, published as CSV
// (File > Share > Publish to web > Products tab > CSV). One row per product.
import { toPaise } from './money.js';

// RFC 4180 CSV parser (quoted fields, commas and newlines inside quotes, "" escapes).
export function parseCsv(text) {
  const rows = [];
  let row = [], field = '', i = 0, q = false;
  text = String(text).replace(/^﻿/, '');
  while (i < text.length) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i += 2; continue; }
      if (c === '"') { q = false; i++; continue; }
      field += c; i++; continue;
    }
    if (c === '"') { q = true; i++; continue; }
    if (c === ',') { row.push(field); field = ''; i++; continue; }
    if (c === '\r') { i++; continue; }
    if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; continue; }
    field += c; i++;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(v => v.trim() !== ''));
}

const KINDS = { 'ready': 'ready', 'ready to gift': 'ready', 'name': 'name', 'add a name': 'name',
  'photo': 'photo', 'from a photo': 'photo', 'quote': 'quote', 'made from scratch': 'quote', 'quote on request': 'quote' };

export const slugify = v => String(v || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const list = v => String(v || '').split(/[,;|]/).map(s => s.trim().toLowerCase()).filter(Boolean).join(',');
const yes = v => !/^(no|n|false|0|off|hide|hidden)$/i.test(String(v || 'yes').trim());

// Returns { products, errors } so a bad row never breaks the whole shop.
export function rowsToProducts(rows) {
  const products = [], errors = [];
  if (!rows.length) return { products, errors: ['The sheet is empty'] };
  const head = rows[0].map(h => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
  const col = name => head.indexOf(name);
  for (const need of ['sku', 'name', 'kind', 'price']) if (col(need) < 0) errors.push(`Missing column: ${need}`);
  if (errors.length) return { products, errors };
  const seen = new Set();
  rows.slice(1).forEach((r, idx) => {
    const line = idx + 2;
    const get = k => (col(k) >= 0 ? String(r[col(k)] ?? '').trim() : '');
    const sku = get('sku').toUpperCase();
    if (!sku) { errors.push(`Row ${line}: no SKU`); return; }
    if (seen.has(sku)) { errors.push(`Row ${line}: SKU ${sku} is repeated`); return; }
    const kind = KINDS[get('kind').toLowerCase()];
    if (!kind) { errors.push(`Row ${line} (${sku}): kind must be ready, name, photo or quote`); return; }
    const price = toPaise(get('price'));
    if (kind !== 'quote' && kind !== 'photo' && yes(get('active')) && !(price > 0)) { errors.push(`Row ${line} (${sku}): price is missing or not a number`); return; }
    const mrp = toPaise(get('mrp'));
    if (Number.isNaN(mrp)) { errors.push(`Row ${line} (${sku}): MRP is not a number`); return; }
    const nameMax = get('name_max_len') ? Number(get('name_max_len')) : null;
    const makeDays = get('make_days') ? Number(get('make_days')) : null;
    seen.add(sku);
    products.push({
      sku, name: get('name'), kind,
      craft_line: (get('craft_line') || 'printed').toLowerCase(),
      category: get('category').toLowerCase() || null,
      occasions: list(get('occasions')) || null,
      recipients: list(get('recipients')) || null,
      price_paise: price || 0,
      mrp_paise: mrp && mrp > price ? mrp : null, // MRP only when it is a real discount
      photos: String(get('photos')).split(/[\s,|]+/).filter(u => /^(https:\/\/|\/img\/)[^"'<>\s]+$/.test(u)).join(',') || null,
      name_max_len: Number.isInteger(nameMax) && nameMax > 0 ? nameMax : null,
      make_days: Number.isInteger(makeDays) && makeDays >= 0 ? makeDays : null,
      name_addon: kind === 'ready' && col('name_addon') >= 0 && /^(yes|y|true|1)$/i.test(get('name_addon')) ? 1 : 0,
      active: yes(get('active')) ? 1 : 0,
      slug: slugify(get('slug') || get('name')) || sku.toLowerCase(),
      hook: get('hook').slice(0, 160) || null,
      details: get('details').slice(0, 2000) || null,
      colours: list(get('colours') || get('colors')) || null,
      season: get('season').toLowerCase() || null,
      sort_order: Number.isInteger(Number(get('sort'))) && get('sort') !== '' ? Number(get('sort')) : 100,
    });
  });
  return { products, errors };
}
