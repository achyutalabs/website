// Shop, product, season and monthly box pages (v2, Melora layout). Styles: /css/shop.css.
import { html, raw } from '../html.js';
import { page, waLink, icon } from '../layout.js';
import { SHELVES, PEOPLE, OCCASIONS, BUDGETS, COLOUR_HEX, POLICIES } from '../catalog.js';
import { formatINR } from '../../money.js';
import { VARIANTS } from '../variants.js';
import { gallery } from '../ui.js';
import { arrival, fmtDate, fmtLong, grid, has, img, personLabel, priceLabel, sectionHead, todayIST } from '../parts.js';

const CSS = ['/css/shop.css'];
const PDP_CSS = ['/css/ui.css', '/css/shop.css'];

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

  const qs = (k, v) => { const n = { ...q, [k]: v }; delete n.q; delete n.focus; Object.keys(n).forEach(x => !n[x] && delete n[x]); const s = new URLSearchParams(n).toString(); return `/shop${s ? `?${s}` : ''}`; };
  const on = (k, v) => (v ? q[k] === v : !q[k]);
  const chip = (k, v, label) => html`<a class="chip${on(k, v) ? ' is-on' : ''}" href="${qs(k, q[k] === v ? '' : v)}"${on(k, v) ? raw(' aria-current="true"') : ''}>${label}</a>`;
  const filtered = !!(q.shelf || q.for || q.occasion || q.budget || q.sort || q.q);
  const path = q.q || q.budget || q.sort ? '/shop' : shelf ? `/shop/${shelf.key}` : person ? `/gifts-for/${person.key}` : occ ? `/occasions/${occ.key}` : '/shop';
  const count = `${list.length} ${list.length === 1 ? 'gift' : 'gifts'}`;

  const nOn = ['for', 'budget', 'occasion'].filter(k => q[k]).length;
  const sortName = q.sort === 'low' ? 'Price: low to high' : q.sort === 'high' ? 'Price: high to low' : 'Our pick';
  const pick = (k, v, label) => html`<a class="shop-opt${on(k, v) ? ' is-on' : ''}" href="${qs(k, v)}"${on(k, v) ? raw(' aria-current="true"') : ''}>${label}</a>`;
  const showSearch = !!(q.q || q.focus === 'search');

  const body = html`<section class="wrap shop-top">
  <div class="shop-title"><h1 class="t-h2s">${title}</h1>${intro ? html`<p class="t-small shop-intro">${intro}</p>` : ''}</div>
  ${showSearch ? html`<form class="shop-search" role="search" action="/shop" method="get">
      <label class="sr" for="shop-q">Search gifts</label>
      <input id="shop-q" class="inp" type="search" name="q" value="${q.q || ''}" placeholder="Search: amma, desk, under 500…" autocomplete="off" enterkeyhint="search"${q.focus === 'search' ? raw(' autofocus') : ''}>
      <button class="shop-search-b" type="submit" aria-label="Search">${icon('search', 20)}</button>
    </form>` : ''}
  <div class="shop-bar" aria-label="Filters" role="group">
    <nav class="shop-shelves scroll-x" aria-label="Shelves">${chip('shelf', '', 'All')}${SHELVES.filter(s => s.key !== 'figurines').map(s => chip('shelf', s.key, s.short || s.name))}<a class="chip" href="/figurines">Figurines</a></nav>
    <div class="shop-tools">
      <details class="shop-dd"><summary class="chip${nOn ? ' is-on' : ''}">Filter${nOn ? html` · ${nOn}` : ''}<span class="shop-caret" aria-hidden="true"></span></summary>
        <div class="shop-pop">
          <p class="shop-pop-l">For</p><div class="shop-opts">${pick('for', '', 'Anyone')}${PEOPLE.map(p => pick('for', p.key, personLabel(ctx, p)))}</div>
          <p class="shop-pop-l">Budget</p><div class="shop-opts">${pick('budget', '', 'Any')}${BUDGETS.map(b => pick('budget', b.key, b.label))}</div>
        </div></details>
      <details class="shop-dd shop-dd-r"><summary class="chip"><span>Sort<span class="shop-sortv">: ${sortName}</span></span><span class="shop-caret" aria-hidden="true"></span></summary>
        <div class="shop-pop"><div class="shop-opts shop-opts-col">${pick('sort', '', 'Our pick')}${pick('sort', 'low', 'Price: low to high')}${pick('sort', 'high', 'Price: high to low')}</div></div></details>
    </div>
  </div>
  <div class="shop-count"><p class="t-small" aria-live="polite">${count}</p>${filtered ? html`<a class="link t-small" href="/shop">Clear all</a>` : ''}</div>
</section>
<section class="wrap shop-results">
  ${!list.length ? html`<div class="empty"><p class="t-body">${q.q ? html`Nothing matched “${q.q}”.` : 'No gifts match these filters yet.'} Try fewer filters, or tell us what you're looking for and we may be able to make it.</p><div class="btns"><a class="btn btn-sand" href="/shop">See all gifts</a><a class="btn btn-wa" href="${waLink(ctx, `Hi, I'm looking for ${q.q || 'a gift'}.`)}">Ask on WhatsApp</a></div></div>` : grid(list, ctx)}
</section>`;
  return page(ctx, { title, description: intro || undefined, body, path, styles: CSS, noindex: !!(q.q || q.sort || q.budget) });
}

// ---------- product ----------
// "black + orange" -> two-tone swatch.
const swatchStyle = c => { const [a, b] = c.toLowerCase().split('+').map(x => COLOUR_HEX[x.trim()] || 'var(--sand-2)'); return `--c:${a};--c2:${b || a}`; };

export function product(ctx, { p, related }) {
  const s = ctx.settings;
  const colours = String(p.colours || '').split(',').map(c => c.trim()).filter(Boolean);
  const { ship, by } = arrival(p, s);
  const photos = (p.photos || '').split(',').filter(Boolean);
  const pics = photos.length ? photos : ['/img/photo-soon.svg'];
  const takesText = p.kind === 'name' || p.name_addon;
  const shelf = SHELVES.find(x => x.key === p.category);
  const quote = p.kind === 'quote';
  const cta = p.season ? 'Pre-order' : 'Add to cart';
  const body = html`<div class="wrap pdp-wrap">
<nav class="crumbs t-small" aria-label="Breadcrumb"><a href="/shop">Shop</a>${p.category ? html`<span aria-hidden="true">/</span><a href="/shop/${p.category}">${shelf?.name || p.category}</a>` : ''}</nav>
<div class="pdp" data-product='${JSON.stringify({ sku: p.sku, name: p.name, price: p.price_paise, kind: p.kind, addon: p.name_addon ? s.name_addon_price : 0, max: p.name_max_len || 14, variants: VARIANTS[p.sku] || {} })}'>
  ${pics.length > 1 ? gallery(pics.map((u, i) => ({ src: u, alt: i ? `${p.name}, photo ${i + 1}` : p.name, w: 760, h: 950 })), { label: `Photos of ${p.name}`, cls: 'pdp-gal', first: 'high', ratio: '4/5' })
    : html`<div class="pdp-media" aria-label="Photos"><figure class="pdp-shot"><img src="${pics[0]}" alt="${p.name}" width="760" height="950" fetchpriority="high"></figure></div>`}
  <div class="pdp-info">
    <div class="pdp-head">
      <span class="tag tag-jamun">${p.season ? 'Pre-order' : 'Made to order'}</span>
      <h1 class="t-h1 pdp-t">${p.name}</h1>
      ${p.hook ? html`<p class="t-lead pdp-hook">${p.hook}</p>` : ''}
      <p class="pdp-price">${priceLabel(p)}${p.mrp_paise ? html` <s>${formatINR(p.mrp_paise)}</s>` : ''}</p>
    </div>
    ${colours.length ? html`<fieldset class="pdp-opt"><legend class="lbl">Colour: <span data-colour-name>${colours[0]}</span></legend><div class="pdp-swatches">${colours.map((c, i) => html`<button type="button" class="swatch${i ? '' : ' is-on'}" data-colour="${c}" aria-pressed="${i ? 'false' : 'true'}" style="${swatchStyle(c)}"><span aria-hidden="true"></span>${c}</button>`)}</div></fieldset>` : ''}
    ${takesText ? html`<div class="fld custom pdp-opt"><label for="ptext">${p.kind === 'name' ? 'Name or text to print' : html`Add a name or text <span class="muted">(optional, +${formatINR(s.name_addon_price)})</span>`}</label>
      <input id="ptext" class="inp" maxlength="${p.name_max_len || 14}" placeholder="Up to ${p.name_max_len || 14} letters" autocomplete="off" ${p.kind === 'name' ? raw('required') : ''}>
      <label class="check"><input type="checkbox" id="spell"> I've checked the spelling. We print it exactly as typed.</label></div>` : ''}
    <div class="pdp-mto"><b>Made when you order. Not before.</b>
      <dl><div><dt>Ships by</dt><dd>${fmtDate(ship)}</dd></div><div><dt>Arrives by about</dt><dd>${fmtDate(by)}</dd></div></dl>
      <p class="t-small">Delivered across India. Every piece is checked by hand before it ships, so we don't take returns.</p></div>
    ${quote ? html`<a class="btn btn-wa btn-block pdp-cta" data-wa data-msg="Hi, I'd like a price for ${p.name}" href="${waLink(ctx, `Hi, I'd like a price for ${p.name}${colours[0] ? ` in ${colours[0]}` : ''} (${p.sku}).`)}">${icon('wa', 18)}Ask for a price on WhatsApp</a>`
      : html`<div class="sticky-buy pdp-buy"><button type="button" class="btn btn-primary btn-block pdp-cta" data-add>${cta} · ${priceLabel(p)}</button></div>`}
    <div class="acc pdp-acc">
      <details open><summary>About this gift</summary><p>${p.details || 'Printed in plant-based PLA in our Palnadu studio, then cleaned and checked by hand.'}</p></details>
      <details><summary>Care</summary><p>Keep indoors, out of direct sun and away from heat. Wipe with a dry cloth.</p></details>
      <details><summary>Delivery and returns</summary><p>${POLICIES.shipping.short} ${POLICIES.returns.short}</p></details>
    </div>
    <p class="t-small pdp-rev">No reviews yet. Bought this one? We'd love a photo on <a href="${waLink(ctx, `Hi, here's a photo of my ${p.name}.`)}">WhatsApp</a>.</p>
  </div>
</div></div>
${related.length ? html`<section class="sec wrap">${sectionHead('', 'Goes well with', p.category ? [`/shop/${p.category}`, `More ${shelf ? (shelf.short || shelf.name).toLowerCase() : 'gifts'}`] : null)}${grid(related, ctx)}</section>` : ''}`;
  return page(ctx, { title: p.name, description: p.hook || undefined, body, path: `/p/${p.slug}`, styles: PDP_CSS, scripts: ['/js/ui.js', '/js/product.js'] });
}

// ---------- season ----------
const steps = ships => [
  ['Pick and pay', 'Choose your gifts and colours, then pay by UPI.'],
  ['One batch', 'We make the whole season in one batch, only for these orders.'],
  ['Checked and sent', ships ? `Each piece is checked by hand and ships from ${ships}.` : 'Each piece is checked by hand and ships on the date set for the season.'],
];
const howItWorks = ships => html`<section class="sec wrap season-how" aria-labelledby="how-t">
  <h2 class="t-h2s" id="how-t">How pre-order works</h2>
  <ol class="season-steps" role="list">${steps(ships).map(([t, d], i) => html`<li><span class="season-n">${String(i + 1).padStart(2, '0')}</span><b>${t}</b><p class="t-small">${d}</p></li>`)}</ol>
</section>`;

export function season(ctx, { s, products, next }) {
  if (!s) {
    const body = html`<section class="wrap season-empty">
  <span class="t-label muted">Seasonal pre-orders</span>
  <h1 class="t-h1">Nothing open right now.</h1>
  ${next ? html`<p class="t-lead">Next season: <b>${next.name}</b>, opens on ${fmtLong(next.opens)}.</p>` : html`<p class="t-lead">The next season will be announced soon.</p>`}
  <div class="btns"><a class="btn btn-wa" href="${waLink(ctx, `Hi, please tell me when ${next ? next.name : 'the next season'} pre-orders open.`)}">${icon('wa', 18)}Tell me on WhatsApp</a><a class="btn btn-sand" href="/shop">Shop all gifts</a></div>
</section>
${howItWorks()}`;
    return page(ctx, { title: 'This season', body, path: '/season', styles: CSS });
  }
  const closed = todayIST() > s.order_by;
  const hero = products[0] ? img(products[0]) : '/img/xmas.webp';
  const body = html`<section class="wrap season-top"><div class="season-hero dark">
  <div class="season-copy">
    <span class="t-label">${closed ? 'Pre-orders closed' : 'Pre-order now'}</span>
    <h1 class="t-h1">${s.headline || s.name}</h1>
    <dl class="season-dates"><div><dt>Order by</dt><dd>${fmtLong(s.order_by)}</dd></div><div><dt>Ships from</dt><dd>${fmtLong(s.ships)}</dd></div>${s.event_date ? html`<div><dt>In time for</dt><dd>${fmtLong(s.event_date)}</dd></div>` : ''}</dl>
    ${closed ? html`<p class="season-warn">Orders for ${s.name} have closed.</p>` : html`<p class="countdown" data-deadline="${s.order_by}T23:59:59+05:30">Closes in <b data-left>…</b></p>`}
    ${products.length && !closed ? html`<a class="btn btn-light" href="#gifts">See the gifts</a>` : ''}
  </div>
  <div class="season-img"><img src="${hero}" alt="" width="760" height="950" fetchpriority="high"></div>
</div></section>
${howItWorks(fmtLong(s.ships))}
<section class="sec wrap" id="gifts">${sectionHead('', `${s.name} gifts`, null, closed ? '' : `Order by ${fmtLong(s.order_by)} and it ships from ${fmtLong(s.ships)}.`)}${grid(products, ctx, { cta: closed ? 'View' : 'Pre-order' })}</section>
${next ? html`<section class="sec wrap"><p class="t-body season-next">Next season: <b>${next.name}</b>, opens ${fmtLong(next.opens)}.</p></section>` : ''}`;
  return page(ctx, { title: s.name, body, path: `/season/${s.key}`, styles: CSS, scripts: ['/js/season.js'] });
}

// ---------- monthly box (coming soon) ----------
export function box(ctx) {
  const body = html`<section class="wrap box-top">
  <div class="box-copy">
    <span class="tag tag-jamun">Coming soon</span>
    <h1 class="t-h1">A surprise every month.</h1>
    <p class="t-lead">One or two printed surprises around a theme, for yourself or sent to someone you love. Pick a size and 3, 6 or 12 months. Pay the whole plan upfront, or each month by a UPI link on WhatsApp.</p>
    <div class="btns"><a class="btn btn-wa" href="${waLink(ctx, 'Hi, please tell me when the monthly surprise box opens.')}">${icon('wa', 18)}Tell me when it opens</a><a class="btn btn-sand" href="/shop">Shop gifts now</a></div>
  </div>
  <div class="box-imgs" aria-hidden="true">
    <img src="/img/vase.webp" alt="" width="760" height="950" fetchpriority="high">
    <img src="/img/dragon.webp" alt="" width="760" height="950" loading="lazy">
    <img src="/img/fidget-pyramid.webp" alt="" width="760" height="950" loading="lazy">
  </div>
</section>
<section class="sec wrap"><ul class="box-points" role="list">
  <li><b>A theme each month</b><p class="t-small">One or two printed surprises, chosen around the month's theme.</p></li>
  <li><b>3, 6 or 12 months</b><p class="t-small">Pick a size and how long it runs. For yourself or someone you love.</p></li>
  <li><b>Pay your way</b><p class="t-small">The whole plan upfront, or each month by a UPI link on WhatsApp.</p></li>
</ul></section>`;
  return page(ctx, { title: 'Monthly box', body, path: '/box', styles: CSS });
}
