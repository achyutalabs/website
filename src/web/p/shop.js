// Shop, product, season and monthly box pages.
/* eslint-disable no-unused-vars */
import { html, raw } from '../html.js';
import { page, waLink } from '../layout.js';
import { SHELVES, PEOPLE, OCCASIONS, BUDGETS, COLOUR_HEX, POLICIES } from '../catalog.js';
import { formatINR } from '../../money.js';
import { VARIANTS } from '../variants.js';
import { DAY, REASONS, addDays, arrival, card, currentSeason, fmtDate, fmtLong, grid, has, img, makeDays, personLabel, priceLabel, sectionHead, tile, todayIST } from '../parts.js';

// ---------- shop ----------
export function shop(ctx, { products, q }) {
  let list = products.filter(p => p.kind !== 'photo');
  let title = 'All gifts', intro = 'Every gift here is made to order in our studio, then checked by hand and shipped.';
  const shelf = SHELVES.find(s => s.key === q.shelf);
  const person = PEOPLE.find(p => p.key === q.for);
  const occ = OCCASIONS.find(o => o.key === q.occasion);
  const budget = BUDGETS.find(b => b.key === q.budget);
  if (shelf) { list = list.filter(p => p.category === shelf.key); title = shelf.name; intro = shelf.intro; }
  if (person) { list = list.filter(p => has(p.recipients, person.key)); title = `Gifts ${personLabel(ctx, person).toLowerCase()}`; intro = person.intro; }
  if (occ) { list = list.filter(p => has(p.occasions, occ.key) || p.season?.startsWith(occ.key)); title = `${occ.name} gifts`; intro = occ.intro; }
  if (budget) list = list.filter(p => p.price_paise && (budget.max ? p.price_paise < budget.max : p.price_paise >= budget.min));
  if (q.q) {
    const words = String(q.q).toLowerCase().replace(/[^a-z0-9₹ ]/g, ' ').split(/\s+/).filter(w => w.length > 1);
    const num = words.map(Number).find(n => n > 50);
    const syn = { amma: 'mother', mom: 'mother', mummy: 'mother', maa: 'mother', aai: 'mother', mother: 'mother', nanna: 'father', dad: 'father', papa: 'father', appa: 'father', baba: 'father', father: 'father', achan: 'father' };
    list = list.filter(p => {
      const hay = `${p.name} ${p.hook || ''} ${p.category || ''} ${p.recipients || ''} ${p.occasions || ''}`.toLowerCase();
      return words.every(w => /^\d+$/.test(w) || ['gift', 'gifts', 'for', 'under', 'below', 'rs'].includes(w) || hay.includes(syn[w] || w));
    }).filter(p => !num || (p.price_paise && p.price_paise <= num * 100));
    title = `Results for “${q.q}”`; intro = '';
  }
  if (q.sort === 'low') list.sort((a, b) => a.price_paise - b.price_paise);
  if (q.sort === 'high') list.sort((a, b) => b.price_paise - a.price_paise);
  const qs = (k, v) => { const n = { ...q, [k]: v }; delete n.q; Object.keys(n).forEach(x => !n[x] && delete n[x]); const s = new URLSearchParams(n).toString(); return `/shop${s ? `?${s}` : ''}`; };
  const chip = (k, v, label) => html`<a class="al-chip${q[k] === v ? ' is-on' : ''}" href="${qs(k, q[k] === v ? '' : v)}">${label}</a>`;
  const body = html`<section class="sec page-h"><h1 class="h1">${title}</h1>${intro ? html`<p class="muted">${intro}</p>` : ''}</section>
<section class="sec filters">
  <div class="al-chips-row scroll">${SHELVES.filter(s => s.key !== 'figurines').map(s => chip('shelf', s.key, s.short || s.name))}<a class="al-chip" href="/figurines">Figurines</a></div>
  <div class="al-chips-row scroll">${PEOPLE.map(p => chip('for', p.key, personLabel(ctx, p)))}</div>
  <div class="al-chips-row scroll">${BUDGETS.map(b => chip('budget', b.key, b.label))}${chip('sort', 'low', 'Price: low to high')}${chip('sort', 'high', 'Price: high to low')}</div>
</section>
<section class="sec">${grid(list, ctx)}</section>
${q.q && !list.length ? '' : ''}`;
  return page(ctx, { title, body, path: '/shop', tab: 'shop', noindex: !!(q.q || q.sort || q.budget) });
}

// ---------- product ----------
export function product(ctx, { p, related }) {
  const s = ctx.settings;
  const colours = String(p.colours || '').split(',').filter(Boolean);
  const { ship, by } = arrival(p, s);
  const photos = (p.photos || '').split(',').filter(Boolean);
  const takesText = p.kind === 'name' || p.name_addon;
  const body = html`<nav class="crumbs"><a href="/shop">Shop</a>${p.category ? html` / <a href="/shop/${p.category}">${(SHELVES.find(x => x.key === p.category) || {}).name || p.category}</a>` : ''}</nav>
<div class="pdp" data-product='${JSON.stringify({ sku: p.sku, name: p.name, price: p.price_paise, kind: p.kind, addon: p.name_addon ? s.name_addon_price : 0, max: p.name_max_len || 14, variants: VARIANTS[p.sku] || {} })}'>
  <div class="pdp-media">${(photos.length ? photos : ['/img/photo-soon.svg']).map((u, i) => html`<img src="${u}" alt="${p.name}" width="600" height="600" ${i ? raw('loading="lazy"') : raw('fetchpriority="high"')}>`)}</div>
  <div class="pdp-info">
    <span class="al-tag al-tag-offer">Made to order</span>
    <h1 class="h1">${p.name}</h1>${p.hook ? html`<p class="hook">${p.hook}</p>` : ''}
    <div class="price">${priceLabel(p)}${p.mrp_paise ? html` <s>${formatINR(p.mrp_paise)}</s>` : ''}</div>
    ${colours.length ? html`<div class="al-chips"><span class="al-chips-lbl">Colour: <span data-colour-name>${colours[0]}</span></span><div class="al-chips-row">${colours.map((c, i) => html`<button type="button" class="swatch${i ? '' : ' is-on'}" data-colour="${c}" aria-pressed="${i ? 'false' : 'true'}" style="--c:${COLOUR_HEX[c.toLowerCase()] || '#ccc'}"><span></span>${c}</button>`)}</div></div>` : ''}
    ${takesText ? html`<div class="fld custom"><label for="ptext">${p.kind === 'name' ? 'Name or text to print' : html`Add a name or text <span class="muted">(optional, +${formatINR(s.name_addon_price)})</span>`}</label>
      <input id="ptext" class="inp" maxlength="${p.name_max_len || 14}" placeholder="Up to ${p.name_max_len || 14} letters" ${p.kind === 'name' ? raw('required') : ''}>
      <label class="check"><input type="checkbox" id="spell"> I've checked the spelling. We print it exactly as typed.</label></div>` : ''}
    <div class="box mto-box"><b>Made when you order. Not before.</b><p>Ships by <b>${fmtDate(ship)}</b> · arrives by about <b>${fmtDate(by)}</b> across India.</p><p class="muted">Every piece is checked by hand before it ships, so we don't take returns.</p></div>
    ${p.kind === 'quote' ? html`<a class="al-btn al-btn-whatsapp al-btn-md al-btn-block" data-msg="Hi, I'd like a price for ${p.name}" href="${waLink(ctx, `Hi, I'd like a price for ${p.name}${colours[0] ? ` in ${colours[0]}` : ''} (${p.sku}).`)}">Ask for a price on WhatsApp</a>`
      : html`<div class="sticky-buy"><div><b>${priceLabel(p)}</b><span class="muted">Ships ${fmtDate(ship)}</span></div><button class="al-btn al-btn-primary al-btn-md" data-add>${p.season ? 'Pre-order' : 'Add to cart'}</button></div>`}
    <details open><summary>About this gift</summary><p>${p.details || 'Printed in plant-based PLA in our Palnadu studio, then cleaned and checked by hand.'}</p></details>
    <details><summary>Care</summary><p>Keep indoors, out of direct sun and away from heat. Wipe with a dry cloth.</p></details>
    <details><summary>Delivery and returns</summary><p>${POLICIES.shipping.short} ${POLICIES.returns.short}</p></details>
    <p class="muted small">No reviews yet. Bought this one? We'd love a photo on WhatsApp.</p>
  </div></div>
${related.length ? html`<section class="sec">${sectionHead('', 'Goes well with')}${grid(related, ctx)}</section>` : ''}`;
  return page(ctx, { title: p.name, description: p.hook || undefined, body, path: `/p/${p.slug}`, scripts: ['/js/product.js'] });
}

// ---------- season ----------
export function season(ctx, { s, products, next }) {
  if (!s) {
    const body = html`<section class="sec page-h"><span class="lbl">Seasonal pre-orders</span><h1 class="h1">Nothing open right now.</h1>
      ${next ? html`<p>Next season: <b>${next.name}</b>, opens on ${fmtLong(next.opens)}.</p>` : html`<p>The next season will be announced soon.</p>`}
      <a class="al-btn al-btn-whatsapp al-btn-md" href="${waLink(ctx, `Hi, please tell me when ${next ? next.name : 'the next season'} pre-orders open.`)}">Tell me on WhatsApp</a></section>`;
    return page(ctx, { title: 'This season', body, path: '/season' });
  }
  const closed = todayIST() > s.order_by;
  const body = html`<section class="sec season-hero"><span class="lbl">Pre-order</span><h1 class="h1">${s.headline || s.name}</h1>
  <p class="dates"><span>Order by <b>${fmtLong(s.order_by)}</b></span><span>Ships from <b>${fmtLong(s.ships)}</b></span></p>
  ${closed ? html`<p class="warn">Orders for ${s.name} have closed.</p>` : html`<p class="countdown" data-deadline="${s.order_by}T23:59:59+05:30">Closes in <b data-left>…</b></p>`}</section>
<section class="sec box how"><b>How pre-order works</b><ol><li>Pick your gifts and colours, pay by UPI.</li><li>We print the whole season in one batch, only for these orders.</li><li>Each piece is checked by hand and ships from ${fmtLong(s.ships)}.</li></ol></section>
<section class="sec">${grid(products, ctx, { cta: closed ? 'View' : 'Pre-order' })}</section>
${next ? html`<section class="sec"><p class="muted">Next season: <b>${next.name}</b>, opens ${fmtLong(next.opens)}.</p></section>` : ''}`;
  return page(ctx, { title: s.name, body, path: `/season/${s.key}`, scripts: ['/js/season.js'] });
}

// ---------- monthly box (coming soon) ----------
export function box(ctx) {
  const body = html`<section class="sec page-h"><span class="lbl">Coming soon</span><h1 class="h1">A surprise every month.</h1>
<p>One or two printed surprises around a theme, for yourself or sent to someone you love. Pick a size and 3, 6 or 12 months. Pay the whole plan upfront, or each month by a UPI link on WhatsApp.</p>
<a class="al-btn al-btn-whatsapp al-btn-md" href="${waLink(ctx, 'Hi, please tell me when the monthly surprise box opens.')}">Tell me when it opens</a></section>`;
  return page(ctx, { title: 'Monthly box', body, path: '/box' });
}
