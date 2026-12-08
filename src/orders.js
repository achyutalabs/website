// Validates a checkout request against the product list. Prices always come from
// the database, never from the browser.

import { defaultSettings } from './settings.js';

// settings: values from the Sheet's Settings tab (see settings.js). Money is in paise.
export function validateCheckout(body, productsBySku, settings = {}) {
  const cfg = { ...defaultSettings(), ...settings };
  const errors = [];
  const b = body || {};
  const s = v => String(v ?? '').trim();
  const name = s(b.name), whatsapp = s(b.whatsapp).replace(/^(\+?91)/, '').replace(/\D/g, '');
  const a = b.address || {};
  if (name.length < 2 || name.length > 80) errors.push('name');
  if (!/^[6-9]\d{9}$/.test(whatsapp)) errors.push('whatsapp');
  if (!/^[1-9]\d{5}$/.test(s(a.pin))) errors.push('pin');
  if (s(a.line1).length < 3 || s(a.line1).length > 200) errors.push('address');
  if (s(a.city).length < 2) errors.push('city');
  const email = s(b.email);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('email');
  const gstin = s(b.gstin).toUpperCase();
  if (gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) errors.push('gstin');

  const items = Array.isArray(b.items) ? b.items : [];
  if (items.length < 1 || items.length > 20) errors.push('items');
  const lines = [];
  for (const it of items.slice(0, 20)) {
    const p = productsBySku[String(it.sku || '').toUpperCase()];
    const qty = Number(it.qty ?? 1);
    if (!p || !p.active) { errors.push(`unavailable:${it.sku}`); continue; }
    if (p.kind === 'photo' || p.kind === 'quote') { errors.push(`not_in_cart:${p.sku}`); continue; }
    if (!Number.isInteger(qty) || qty < 1 || qty > cfg.max_qty_per_item) { errors.push(`qty:${p.sku}`); continue; }
    let personal = s(it.personal_text) || null;
    const tooLong = personal && p.name_max_len && [...personal].length > p.name_max_len;
    if (p.kind === 'name' && (!personal || tooLong)) { errors.push(`name_text:${p.sku}`); continue; }
    if (p.kind === 'ready' && personal && (!p.name_addon || tooLong)) { errors.push(`name_text:${p.sku}`); continue; }
    lines.push({ sku: p.sku, name: p.name, qty, unit_paise: p.price_paise, personal_text: personal,
      options: it.options ? JSON.stringify(it.options).slice(0, 500) : null });
    // Optional name on a ready product: its own line so the invoice shows the add-on price.
    if (p.kind === 'ready' && personal && cfg.name_addon_price > 0)
      lines.push({ sku: 'NAME-ADDON', name: `Name added (${p.name})`, qty, unit_paise: cfg.name_addon_price, personal_text: null, options: null });
  }
  const subtotal = lines.reduce((t, l) => t + l.unit_paise * l.qty, 0);
  const shipping = cfg.free_delivery_over && subtotal >= cfg.free_delivery_over ? 0 : cfg.delivery_fee;
  if (shipping) lines.push({ sku: 'SHIPPING', name: 'Delivery', qty: 1, unit_paise: shipping, personal_text: null, options: null });
  return {
    ok: errors.length === 0, errors,
    order: { customer_name: name, whatsapp, email: email || null,
      ship_name: s(a.name) || name, ship_line1: s(a.line1), ship_line2: s(a.line2) || null,
      ship_city: s(a.city), ship_state: s(a.state) || null, ship_pin: s(a.pin),
      gift_message: s(b.gift_message).slice(0, 300) || null, hide_price: b.hide_price ? 1 : 0,
      billing_gstin: gstin || null, billing_company: s(b.company).slice(0, 120) || null,
      total_paise: subtotal + shipping },
    lines,
  };
}
