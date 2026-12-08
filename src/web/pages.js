// Every page of the shop, rendered on the server. Data comes from D1 (synced from the Sheet).
import { html, raw } from './html.js';
import { page, waLink } from './layout.js';
import { SHELVES, PEOPLE, OCCASIONS, BUDGETS, COLOUR_HEX, POLICIES } from './catalog.js';
import { formatINR } from '../money.js';
import { istDate } from '../ids.js';
import { VARIANTS } from './variants.js';

// ---------- helpers ----------
const DAY = 86400000;
export const todayIST = () => istDate().toISOString().slice(0, 10);
const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
export const fmtDate = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const fmtLong = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const img = p => (p.photos || '').split(',')[0] || '/img/photo-soon.svg';
const makeDays = (p, s) => p.make_days ?? s.make_days;
const personLabel = (ctx, p) => p.word ? `For ${ctx.words[p.word]}` : p.label;
const priceLabel = p => p.kind === 'photo' || p.kind === 'quote' || !p.price_paise ? 'Price on WhatsApp' : formatINR(p.price_paise);
const has = (csv, k) => String(csv || '').split(',').includes(k);

export function arrival(p, s) {
  const ship = addDays(todayIST(), makeDays(p, s));
  return { ship, by: addDays(ship, s.delivery_days_max) };
}

function card(p, ctx, { cta } = {}) {
  const custom = p.kind === 'name' || p.name_addon;
  return html`<article class="al-pc">
  <a class="al-pc-well" href="/p/${p.slug}">${custom ? html`<span class="al-pc-kind">Can be personalised</span>` : ''}<img src="${img(p)}" alt="${p.name}" loading="lazy" width="300" height="300"></a>
  <h3 class="al-pc-t"><a href="/p/${p.slug}">${p.name}</a></h3>
  <div class="al-pc-price"><strong>${priceLabel(p)}</strong>${p.mrp_paise ? html`<s>${formatINR(p.mrp_paise)}</s>` : ''}</div>
  <div class="mto"><span class="dot"></span>Made to order · ships in ${makeDays(p, ctx.settings)} days</div>
  <a class="al-btn al-btn-primary al-btn-sm al-btn-block" href="/p/${p.slug}">${cta || 'View'}</a>
</article>`;
}
const grid = (list, ctx, o) => list.length ? html`<div class="grid">${list.map(p => card(p, ctx, o))}</div>`
  : html`<div class="empty"><p>Nothing here yet. Tell us what you're looking for and we may be able to make it.</p><a class="al-btn al-btn-outline al-btn-md" href="/idea">Share your idea</a></div>`;
const sectionHead = (kicker, title, link) => html`<div class="sec-h"><div>${kicker ? html`<span class="lbl">${kicker}</span>` : ''}<h2 class="h2">${title}</h2></div>${link ? html`<a href="${link[0]}" class="more">${link[1]} →</a>` : ''}</div>`;
const tile = s => html`<a href="${s.href || `/shop/${s.key}`}" class="al-occ" style="background:var(--pastel-${s.tint})"><span class="al-occ-copy"><b>${s.short || s.name}</b>${s.sub ? html`<span>${s.sub}</span>` : ''}</span>${s.img ? html`<img src="${s.img}" alt="" loading="lazy">` : ''}</a>`;

export function currentSeason(seasons, today = todayIST()) {
  const live = seasons.filter(s => s.opens <= today && today <= s.order_by);
  const next = seasons.filter(s => s.opens > today).sort((a, b) => a.opens < b.opens ? -1 : 1)[0];
  return { live: live[0] || null, next: next || null };
}

const REASONS = [
  ['Made fresh, just for you.', 'Your piece has never sat in a godown or been handled by anyone else.'],
  ['Your colour, no extra wait.', 'Nothing is pre-made, so you pick the colour, and a name where the gift takes one.'],
  ['Checked one by one, the day it ships.', 'Every piece is looked over by hand before packing. That\'s why we can honestly say we don\'t take returns.'],
  ['Fairer price, nothing wasted.', 'We don\'t print stock that sits on a shelf, so you don\'t pay for it.'],
];

// ---------- home ----------

// Hero carousel. Slides: brand, the live season (from the Seasons tab, so it swaps without code), figurines.
function heroCarousel(ctx, live) {
  const slides = [
    { kicker: 'Made to order in Palnadu', title: 'Gifts that stay.', text: 'Gifts chosen for the people you love, made when you order and delivered across India.',
      ctas: [['/shop', 'Find a gift', 'primary'], ['/figurines', 'Custom figurines', 'outline']],
      img: '/img/hero-phone.webp', imgDesk: '/img/hero-desk.webp', alt: 'A gift box opened to show a couple figurine, next to a spiral vase and an Amma keychain', tint: 'surface' },
    live && { kicker: `Pre-order · order by ${fmtLong(live.order_by)}`, title: live.headline || live.name, text: `Made in one batch for the season. Ships from ${fmtLong(live.ships)}.`,
      ctas: [[`/season/${live.key}`, 'See the collection', 'primary']], img: '/img/xmas.webp', alt: `${live.name} pieces`, tint: 'lilac' },
    { kicker: 'From your photo', title: 'Your people, made small.', text: 'Upload a photo and see your figurine in about 30 seconds. Free, and you pay only after you approve it.',
      ctas: [['/figurines', 'Try it with your photo', 'primary']], img: '/img/family.webp', alt: 'A family figurine made from a photo', tint: 'rose' },
  ].filter(Boolean);
  return html`<section class="hc" aria-roledescription="carousel" aria-label="Highlights">
  <div class="hc-track" tabindex="0">${slides.map((s, i) => html`<div class="hc-slide al-hero al-hero-compact hero tint-${s.tint}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}" id="hc-${i}">
    <div class="al-hero-copy"><span class="al-kicker">${s.kicker}</span>${i ? html`<h2 class="hc-h">${s.title}</h2>` : html`<h1>${s.title}</h1>`}<p>${s.text}</p>
      <div class="al-hero-ctas">${s.ctas.map(([h, l, k]) => html`<a class="al-btn al-btn-${k} al-btn-md" href="${h}">${l}</a>`)}</div></div>
    <div class="al-hero-stage">${s.imgDesk ? html`<picture><source media="(min-width:900px)" srcset="${s.imgDesk}"><img src="${s.img}" alt="${s.alt}" width="900" height="900" fetchpriority="high"></picture>`
      : html`<img class="sq" src="${s.img}" alt="${s.alt}" width="900" height="900" loading="lazy">`}</div></div>`)}</div>
  ${slides.length > 1 ? html`<div class="hc-dots">${slides.map((s, i) => html`<a href="#hc-${i}" aria-label="Slide ${i + 1}" ${i ? '' : raw('aria-current="true"')}></a>`)}</div>` : ''}
</section>`;
}

export function home(ctx, { products, seasons }) {
  const { live, next } = currentSeason(seasons);
  const used = new Set(['/img/hero-phone.webp', '/img/hero-desk.webp', '/img/family.webp', '/img/xmas.webp', ...PEOPLE.map(x => x.img), ...SHELVES.map(x => x.img)]);
  const seasonal = live ? products.filter(p => p.season === live.key) : [];
  const seasonTileImg = (seasonal[4] && img(seasonal[4])) || '/img/xmas.webp';
  const fresh = products.filter(p => p.kind !== 'photo' && !p.season && p.photos && !used.has(img(p)) && used.add(img(p))).slice(0, 8);
  fresh.length = fresh.length >= 4 ? fresh.length - (fresh.length % 4) : fresh.length;
  
  const body = html`
${heroCarousel(ctx, live)}
<ul class="al-trust"><li>Made to order</li><li>Checked by hand</li><li>Pay by UPI</li><li>Ships across India</li></ul>
<section class="sec">${sectionHead('', 'Who\'s it for?')}
  <div class="rail">${PEOPLE.map(p => html`<a href="/gifts-for/${p.key}" class="al-pb"><span class="al-pb-disc" style="background:var(--pastel-${p.tint})"><img src="${p.img}" alt="" loading="lazy"></span><span class="al-pb-lbl">${personLabel(ctx, p)}</span></a>`)}</div></section>
${live ? html`<section class="sec"><a class="season-card" href="/season/${live.key}"><span class="lbl">Pre-order now</span><b>${live.headline || live.name}</b><span>Order by ${fmtLong(live.order_by)} · ships from ${fmtLong(live.ships)}</span><span class="more">See the collection →</span></a></section>` : ''}
<section class="sec">${sectionHead('', 'Shop by shelf')}<div class="tiles">${SHELVES.map(tile)}${live ? tile({ href: `/season/${live.key}`, name: 'This season', sub: live.name, tint: 'lilac', img: seasonTileImg }) : ''}</div></section>
<section class="sec mto-block"><span class="lbl">Everything is made to order</span><h2 class="h2">Made when you order. Not before.</h2>
  <ol class="reasons">${REASONS.map(([t, d], i) => html`<li><span class="num">${i + 1}</span><div><b>${t}</b><p>${d}</p></div></li>`)}</ol></section>
${seasonal.length ? html`<section class="sec">${sectionHead('This season', live.name, [`/season/${live.key}`, 'All'])}${grid(seasonal.slice(0, 4), ctx, { cta: 'Pre-order' })}</section>` : ''}

<section class="sec">${sectionHead('', 'New gifts', ['/shop', 'Shop all'])}${grid(fresh, ctx)}</section>
<section class="sec box-band"><span class="lbl">Coming soon</span><h2 class="h2">A surprise every month.</h2><p>One or two printed surprises around a theme, for you or someone you love.</p><a class="al-btn al-btn-outline al-btn-md" href="/box">Tell me when it opens</a></section>
<section class="sec doors"><a href="/corporate" class="door"><b>Gifts for your team.</b><span>Welcome kits, awards and festive gifts. From 10 pieces.</span><span class="more">Get a quote →</span></a>
  <a href="/idea" class="door"><b>Have something in mind?</b><span>Describe it or send a sketch. We'll tell you what's possible.</span><span class="more">Share your idea →</span></a></section>
<section class="sec story"><h2 class="h2">Some gifts are bought. Some are chosen.</h2><p>Achyuta Labs is a gifting studio in Palnadu, Andhra Pradesh. Every piece we send is chosen, made and packed with care you can feel.</p><a href="/story" class="more">Read our story →</a></section>
${next && !live ? html`<section class="sec"><p class="muted">Next season: <b>${next.name}</b>, opens ${fmtLong(next.opens)}.</p></section>` : ''}`;
  return page(ctx, { body, path: '/', tab: 'home', scripts: ['/js/hero.js'] });
}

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

// ---------- cart / checkout / pay / order ----------
export function cart(ctx) {
  const s = ctx.settings;
  const body = html`<section class="sec page-h"><h1 class="h1">Your cart</h1></section>
<section class="sec" id="cart" data-free="${s.free_delivery_over}" data-fee="${s.delivery_fee}">
  <div data-lines><p class="muted">Loading…</p></div>
  <div data-empty hidden class="empty"><p>Your cart is empty. Someone out there deserves a gift.</p><a class="al-btn al-btn-primary al-btn-md" href="/shop">Find a gift</a></div>
  <div data-summary hidden class="box summary"><div class="row"><span>Items</span><b data-sub></b></div><div class="row"><span>Delivery</span><b data-ship></b></div><p class="muted small" data-free-note></p><div class="row total"><span>Total</span><b data-total></b></div>
    <a class="al-btn al-btn-primary al-btn-md al-btn-block" href="/checkout">Checkout</a></div>
</section>`;
  return page(ctx, { title: 'Cart', body, path: '/cart', noindex: true, tab: 'cart', scripts: ['/js/cart.js'] });
}

export function checkout(ctx) {
  const s = ctx.settings;
  const f = (id, label, attrs = '', type = 'text') => html`<div class="fld"><label for="${id}">${label}</label><input class="inp" id="${id}" name="${id}" type="${type}" ${raw(attrs)}></div>`;
  const body = html`<section class="sec page-h"><h1 class="h1">Checkout</h1><p class="muted">One page. Pay by UPI at the end.</p></section>
<form class="sec checkout" id="checkout" data-free="${s.free_delivery_over}" data-fee="${s.delivery_fee}" novalidate>
  <fieldset><legend>Delivery</legend>
    ${f('pin', 'PIN code', 'inputmode="numeric" maxlength="6" autocomplete="postal-code" required')}
    ${f('name', 'Full name', 'autocomplete="name" required')}
    ${f('line1', 'House, street, area', 'autocomplete="address-line1" required')}
    ${f('line2', 'Landmark (optional)', 'autocomplete="address-line2"')}
    <div class="two">${f('city', 'City', 'autocomplete="address-level2" required')}${f('state', 'State', 'autocomplete="address-level1"')}</div>
    ${f('whatsapp', 'WhatsApp number', 'inputmode="tel" maxlength="13" autocomplete="tel-national" required placeholder="10-digit mobile"', 'tel')}
    ${f('email', 'Email (optional, for the invoice)', 'autocomplete="email"', 'email')}
  </fieldset>
  <fieldset><legend>Gift options</legend>
    <div class="fld"><label for="gift_message">Message card (optional)</label><textarea class="inp" id="gift_message" maxlength="300" rows="3"></textarea></div>
    <label class="check"><input type="checkbox" id="hide_price"> Hide the price on the invoice</label>
    <details><summary>Company invoice (GSTIN)</summary>${f('company', 'Company name')}${f('gstin', 'GSTIN', 'maxlength="15"')}</details>
  </fieldset>
  <div class="box summary" data-summary><p class="muted">Loading your cart…</p></div>
  <ul class="rules"><li>Made to order. Orders can't be cancelled once paid, because we start straight away.</li><li>Every gift is checked by hand before it ships, so we don't take returns.</li></ul>
  <p class="err" data-error hidden></p>
  <button class="al-btn al-btn-primary al-btn-md al-btn-block" type="submit" data-pay>Pay by UPI</button>
</form>`;
  return page(ctx, { title: 'Checkout', body, path: '/checkout', noindex: true, scripts: ['/js/checkout.js'] });
}

export function pay(ctx, { o, upi, qrSvg, token }) {
  const apps = [['GPay', 'tez://upi/pay'], ['PhonePe', 'phonepe://pay'], ['Paytm', 'paytmmp://pay']];
  const qs = upi.slice(upi.indexOf('?'));
  const paid = o.status !== 'awaiting_payment';
  const body = html`<section class="sec page-h"><span class="lbl">Order ${o.order_no}</span><h1 class="h1">${paid ? 'Payment received' : `Pay ${formatINR(o.total_paise)} by UPI`}</h1></section>
${paid ? html`<section class="sec"><p>Thank you. We've received your payment and started on your gift.</p><a class="al-btn al-btn-primary al-btn-md" href="/order/${o.order_no}?t=${token}">See your order</a></section>` : html`
<section class="sec pay">
  <div class="qr" aria-label="UPI QR code">${raw(qrSvg)}</div>
  <p class="muted center">Scan with any UPI app. The amount and order number are filled in.</p>
  <div class="apps"><a class="al-btn al-btn-primary al-btn-md al-btn-block" href="${upi}">Pay with any UPI app</a>${apps.map(([n, base]) => html`<a class="al-btn al-btn-outline al-btn-md" href="${base + qs}">${n}</a>`)}</div>
  <div class="box upi-id"><span class="muted small">Or pay to UPI ID</span><b data-copy>${ctx.upiId}</b><span class="muted small">Amount ${formatINR(o.total_paise)} · Note: ${o.order_no}</span></div>
  <a class="al-btn al-btn-ink al-btn-md al-btn-block" href="/order/${o.order_no}?t=${token}">I've paid</a>
  <p class="muted small center">We confirm every payment by hand and message you on WhatsApp, usually within a few hours. If the money has left your account but you hear nothing, send us the UPI reference on <a href="${waLink(ctx, `Hi, I paid for order ${o.order_no}. UPI reference: `)}">WhatsApp</a>.</p>
</section>`}`;
  return page(ctx, { title: `Pay for ${o.order_no}`, body, path: `/pay/${o.order_no}`, noindex: true, scripts: ['/js/pay.js'] });
}

const STEPS = [['awaiting_payment', 'Order placed'], ['paid', 'Paid'], ['making', 'Being made'], ['packed', 'Checked and packed'], ['shipped', 'On the way'], ['delivered', 'Delivered']];
function timeline(o) {
  const at = STEPS.findIndex(([k]) => k === o.status);
  if (o.status === 'cancelled' || o.status === 'on_hold') return html`<p class="warn">This order is ${o.status.replace('_', ' ')}. Message us on WhatsApp for details.</p>`;
  return html`<ol class="steps">${STEPS.map(([k, l], i) => html`<li class="${i < at ? 'done' : i === at ? 'now' : ''}">${l}${k === 'shipped' && o.tracking_url && i <= at ? html` · <a href="${o.tracking_url}" rel="noopener">Track parcel</a>` : ''}</li>`)}</ol>`;
}

export function orderPage(ctx, { o, items, token }) {
  const s = ctx.settings;
  const body = html`<section class="sec page-h"><span class="lbl">Order ${o.order_no}</span><h1 class="h1">${o.status === 'awaiting_payment' ? 'Thank you. Your order is placed.' : 'Thank you. Your order is confirmed.'}</h1>
<p>${o.status === 'awaiting_payment' ? 'We start making it as soon as we see your payment, and we\'ll confirm on WhatsApp.' : 'We\'re making it now and will message you on WhatsApp when it ships.'}</p></section>
<section class="sec box"><ul class="lines">${items.map(i => html`<li><span>${i.name}${i.personal_text ? html` <span class="muted">“${i.personal_text}”</span>` : ''} × ${i.qty}</span><b>${formatINR(i.unit_paise * i.qty)}</b></li>`)}</ul><div class="row total"><span>Total</span><b>${formatINR(o.total_paise)}</b></div></section>
<section class="sec">${timeline(o)}</section>
${o.status === 'awaiting_payment' ? html`<section class="sec"><a class="al-btn al-btn-outline al-btn-md" href="/pay/${o.order_no}?t=${token}">Back to payment</a></section>` : ''}
<section class="sec"><p class="muted small">Keep your order number <b>${o.order_no}</b>. You can check it any time on <a href="/track">Track order</a> with your phone number.</p></section>`;
  return page(ctx, { title: `Order ${o.order_no}`, body, path: `/order/${o.order_no}`, noindex: true, scripts: ['/js/order.js'] });
}

export function track(ctx, { o, error, form = {} } = {}) {
  const body = html`<section class="sec page-h"><h1 class="h1">Track your order</h1><p class="muted">Enter your order number and the WhatsApp number you ordered with.</p></section>
<form class="sec checkout" method="post" action="/track">
  <div class="fld"><label for="order">Order number</label><input class="inp" id="order" name="order" placeholder="AL1042" value="${form.order || ''}" required></div>
  <div class="fld"><label for="phone">WhatsApp number</label><input class="inp" id="phone" name="phone" inputmode="tel" value="${form.phone || ''}" required></div>
  ${error ? html`<p class="err">${error}</p>` : ''}
  <button class="al-btn al-btn-primary al-btn-md al-btn-block">Show status</button></form>
${o ? html`<section class="sec box"><b>${o.order_no}</b> · ${formatINR(o.total_paise)}${timeline(o)}</section>` : ''}`;
  return page(ctx, { title: 'Track order', body, path: '/track', noindex: !!o });
}

// ---------- figurines ----------
export function figurines(ctx, { preview } = {}) {
  const s = ctx.settings;
  const chips = (name, label, opts) => html`<div class="al-chips" role="radiogroup" aria-label="${label}"><span class="al-chips-lbl">${label}</span><div class="al-chips-row">${opts.map(([v, l, note], i) => html`<label class="al-chip${i ? '' : ' is-on'}"><input type="radio" name="${name}" value="${v}" ${i ? '' : raw('checked')} class="al-sr">${l}${note ? html`<small>${note}</small>` : ''}</label>`)}</div></div>`;
  const body = html`<div class="fig-page"><section class="sec page-h"><span class="lbl">From your photo</span><h1 class="h1">Your people, made small.</h1>
<p>Upload a photo and see your figurine in about 30 seconds. The preview is free, you get ${s.free_preview_changes} free changes, and you pay only after you approve it.</p></section>
<form class="sec fig" id="fig" data-changes="${s.free_preview_changes}" ${preview ? raw(`data-preview="${preview.id}"`) : ''} data-site-key="${ctx.turnstileKey || ''}">
  <div data-step="choose">
    ${chips('who', 'Who\'s in it?', [['one', 'Just one'], ['couple', 'Two of you'], ['family', 'Family', '3–4 people'], ['pet', 'With a pet']])}
    ${chips('style', 'Style', [['colour', 'Full colour'], ['kit', 'Paint-it-yourself kit'], ['painted', 'Hand-painted']])}
    ${chips('height', 'Height', [['10', '10 cm'], ['15', '15 cm']])}
    <label class="al-up" for="photo"><input type="file" id="photo" accept="image/jpeg,image/png,image/webp" class="al-sr"><span class="al-up-plus" aria-hidden="true">+</span><b data-photo-label>Upload a photo</b><span>Faces clearly visible, good light, the whole body if you want the outfit.</span></label>
    <label class="check"><input type="checkbox" id="consent" required> This is my photo, or I have permission to use it.</label>
    <p class="muted small">Used only to make your preview and figurine. Deleted after 7 days unless you order. Never used to train AI.</p>
    <div class="cf-turnstile" data-turnstile></div>
    <p class="err" data-error hidden></p>
    <button class="al-btn al-btn-primary al-btn-md al-btn-block" type="submit" data-make>See my preview</button>
  </div>
  <div data-step="wait" hidden class="center"><div class="spinner" aria-hidden="true"></div><p><b>Making your preview.</b> This takes about half a minute.</p></div>
  <div data-step="preview" hidden>
    <img data-preview-img alt="Your figurine preview" class="preview-img">
    <p class="muted small">This is a picture of how it will look. Your figurine is made by hand from it, so small details may differ.</p>
    <div class="box" data-change-box>
      <b>Want a change?</b> <span class="muted small" data-left></span>
      <div class="al-chips-row">${['Hair', 'Outfit colour', 'Pose', 'Add a pet', 'Smile'].map(c => html`<button type="button" class="al-chip" data-quick="${c}">${c}</button>`)}</div>
      <div class="fld" data-phone-fld hidden><label for="fwa">Your WhatsApp number, so we can send you the preview link</label><input class="inp" id="fwa" inputmode="tel" maxlength="13" placeholder="10-digit mobile"></div>
      <div class="fld"><label for="note">Or tell us what to change</label><input class="inp" id="note" maxlength="200" placeholder="e.g. make her saree red"></div>
      <button type="button" class="al-btn al-btn-outline al-btn-md al-btn-block" data-change>Make this change</button>
      <p class="muted small" data-more hidden>That's all the free changes. Want more? <a href="${waLink(ctx, 'Hi, I would like more changes to my figurine preview.')}">Chat with us on WhatsApp</a>.</p>
    </div>
    <button type="button" class="al-btn al-btn-whatsapp al-btn-md al-btn-block" data-approve>Love it. Get my price on WhatsApp</button>
    <p class="muted small center">Free preview. You pay only after you approve. Ready in about ${s.make_days + 3} days after payment.</p>
  </div>
</form>
<section class="sec box how"><b>How it works</b><ol><li>Pick who's in it and the style.</li><li>Upload a photo and see your preview in about 30 seconds.</li><li>Ask for up to ${s.free_preview_changes} free changes.</li><li>Approve it, and we send the price and a UPI link on WhatsApp.</li><li>We make it by hand and ship it across India.</li></ol><img src="/img/family.webp" alt="" loading="lazy" width="600" height="600"></section></div>`;
  return page(ctx, { title: 'Custom figurines from your photo', body, path: '/figurines', tab: 'fig', noindex: !!preview,
    scripts: ['/js/figurines.js'] });
}

// ---------- quotes ----------
function quotePage(ctx, { path, title, kicker, intro, fields, intent }) {
  const body = html`<section class="sec page-h"><span class="lbl">${kicker}</span><h1 class="h1">${title}</h1><p>${intro}</p></section>
<form class="sec checkout" data-wa-form="${intent}" data-wa="${ctx.whatsapp}">
  ${fields.map(([id, label, type]) => type === 'area' ? html`<div class="fld"><label for="${id}">${label}</label><textarea class="inp" id="${id}" name="${label}" rows="4" required></textarea></div>` : html`<div class="fld"><label for="${id}">${label}</label><input class="inp" id="${id}" name="${label}" type="${type || 'text'}"></div>`)}
  <button class="al-btn al-btn-whatsapp al-btn-md al-btn-block">Send on WhatsApp</button>
  <p class="muted small">This opens WhatsApp with your details filled in. We reply with questions or a quote within 24 hours. If you have a sketch or file, attach it in the chat.</p>
</form>`;
  return page(ctx, { title, body, path, scripts: ['/js/waform.js'] });
}
export const corporate = ctx => quotePage(ctx, { path: '/corporate', kicker: 'Corporate', title: 'Gifts for your team.', intent: 'Corporate gift enquiry',
  intro: 'Welcome kits, awards, festive gifts and desk pieces, with your logo where it fits. From 10 pieces, made to order.',
  fields: [['company', 'Company'], ['what', 'What is it for?'], ['qty', 'How many?', 'number'], ['when', 'Needed by', 'date'], ['budget', 'Budget per piece (₹)'], ['more', 'Anything else?', 'area']] });
export const idea = ctx => quotePage(ctx, { path: '/idea', kicker: 'Your idea', title: 'Tell us what you have in mind.', intent: 'Custom idea',
  intro: 'Describe it, and send a photo, sketch or file in the chat. We\'ll tell you what\'s possible and what it costs.',
  fields: [['what', 'What is it?', 'area'], ['who', 'Who is it for?'], ['when', 'Needed by', 'date'], ['budget', 'Rough budget (₹)']] });

// ---------- help, policies, story, words, 404 ----------
const FAQ = s => [
  ['Why is everything made to order?', REASONS.map(r => r[0]).join(' ')],
  ['How long does it take?', `Most gifts are made in ${s.make_days} days, then take ${s.delivery_days_min}–${s.delivery_days_max} days by courier. Each product page shows the date before you pay.`],
  ['How do I pay?', 'By UPI from any app. You get a QR code with the exact amount and your order number. We confirm on WhatsApp once it\'s received.'],
  ['Can I see my figurine before you make it?', `Yes. Upload a photo on the figurines page and see a free preview in about 30 seconds. You get ${s.free_preview_changes} free changes, and you pay only after you approve.`],
  ['Can I send it straight to them?', 'Yes. Put their address at checkout, add a message card and hide the price on the invoice.'],
  ['Do you deliver across India?', `Yes. Delivery is free on orders over ${formatINR(s.free_delivery_over)}.`],
  ['Can I return a gift?', POLICIES.returns.short],
  ['Can I cancel?', POLICIES.cancellation.short],
  ['Do you take bulk or corporate orders?', 'Yes, from 10 pieces. Use the corporate page and we\'ll reply with a quote within 24 hours.'],
];
export const help = ctx => page(ctx, { title: 'Help and FAQ', path: '/help', body: html`<section class="sec page-h"><h1 class="h1">Help and FAQ</h1><p>Can't find it here? <a href="${waLink(ctx, 'Hi, I have a question.')}">Chat with us on WhatsApp</a>.</p></section>
<section class="sec faq">${FAQ(ctx.settings).map(([q, a]) => html`<details><summary>${q}</summary><p>${a}</p></details>`)}</section>
<section class="sec"><h2 class="h2">Policies</h2><ul class="links">${Object.entries(POLICIES).map(([k, v]) => html`<li><a href="/policies/${k}">${v.title}</a></li>`)}</ul></section>` });
export const policy = (ctx, key) => { const p = POLICIES[key]; return p && page(ctx, { title: p.title, path: `/policies/${key}`, body: html`<section class="sec page-h"><h1 class="h1">${p.title}</h1><div class="box"><b>The short version</b><p>${p.short}</p></div><p class="muted small">Questions? <a href="${waLink(ctx)}">WhatsApp us</a>.</p></section>` }); };
export const story = ctx => page(ctx, { title: 'Our story', path: '/story', body: html`<section class="sec page-h prose"><h1 class="h1">Some gifts are bought. Some are chosen.</h1>
<p>Achyuta Labs is a gifting studio from Palnadu, Andhra Pradesh, started by Ravali in 2026. We make gifts that feel chosen: picked for one person, made with care, and good enough to keep.</p>
<p><i>Achyuta</i> means "that which does not fall away". That's the idea behind every piece: gifts that stay.</p>
<p>Everything is made in our studio after you order, checked by hand and packed by hand.</p><p><b>From Palnadu, with care.</b></p></section>` });
export function words(ctx, sets) {
  return page(ctx, { title: 'Family words', path: '/words', noindex: true, body: html`<section class="sec page-h"><h1 class="h1">Which family words should we use?</h1><p class="muted">Only the words on the site change: "For Amma", "For Mummy" or "For Mom". Gifts and prices stay the same.</p></section>
<form class="sec" method="post" action="/words"><div class="al-chips-row">${Object.entries(sets).map(([k, w]) => html`<button class="al-chip${ctx.words.label === w.label ? ' is-on' : ''}" name="set" value="${k}">${w.label}<small>${w.mother} · ${w.father}</small></button>`)}</div></form>` });
}
export const notFound = ctx => page(ctx, { title: 'Not found', path: '/404', noindex: true, body: html`<section class="sec page-h"><h1 class="h1">This page wandered off.</h1><p>Let's find you a gift instead.</p><a class="al-btn al-btn-primary al-btn-md" href="/">Go to home</a></section>` });
