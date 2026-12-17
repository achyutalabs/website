// Shared helpers and building blocks used by every page module in ./p/.
import { html, raw } from './html.js';
import { page, waLink } from './layout.js';
import { SHELVES, PEOPLE, OCCASIONS, BUDGETS, COLOUR_HEX, POLICIES } from './catalog.js';
import { formatINR } from '../money.js';
import { istDate } from '../ids.js';
import { VARIANTS } from './variants.js';

// ---------- helpers ----------
export const DAY = 86400000;
export const todayIST = () => istDate().toISOString().slice(0, 10);
export const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
export const fmtDate = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
export const fmtLong = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export const img = p => (p.photos || '').split(',')[0] || '/img/photo-soon.svg';
export const makeDays = (p, s) => p.make_days ?? s.make_days;
export const personLabel = (ctx, p) => p.word ? `For ${ctx.words[p.word]}` : p.label;
export const priceLabel = p => p.kind === 'photo' || p.kind === 'quote' || !p.price_paise ? 'Price on WhatsApp' : formatINR(p.price_paise);
export const has = (csv, k) => String(csv || '').split(',').includes(k);

export function arrival(p, s) {
  const ship = addDays(todayIST(), makeDays(p, s));
  return { ship, by: addDays(ship, s.delivery_days_max) };
}

// "black + orange" -> two-tone swatch colours for CSS (--c, --c2).
export const swatchStyle = c => { const [a, b] = String(c).toLowerCase().split('+').map(x => COLOUR_HEX[x.trim()] || 'var(--sand-2)'); return `--c:${a};--c2:${b || a}`; };
const colourList = p => String(p.colours || '').split(',').map(x => x.trim()).filter(Boolean);
// Data for quick add (shell.js): only gifts that can go straight in the bag (ready, priced, no name to type).
export const quickData = p => p.kind === 'ready' && p.price_paise > 0
  ? JSON.stringify({ sku: p.sku, name: p.name, slug: p.slug, price: p.price_paise, img: img(p), colours: colourList(p).map(c => [c, swatchStyle(c)]) }) : '';

// Product card (base.css .pc). Image 4:5, name, price, made-to-order line.
// Ready gifts get a quick add button (bar on hover on desktop, round + on touch); others link to their page.
export function card(p, ctx, { cta } = {}) {
  const custom = p.kind === 'name' || p.name_addon;
  const q = quickData(p);
  return html`<article class="pc">
  <a class="pc-media" href="/p/${p.slug}" tabindex="-1" aria-hidden="true">${custom ? html`<span class="tag">Add a name</span>` : ''}<img src="${img(p)}" alt="" loading="lazy" width="760" height="950"></a>
  <h3 class="pc-t"><a href="/p/${p.slug}">${p.name}</a></h3>
  <div class="pc-meta"><span class="pc-price">${priceLabel(p)}</span></div>
  <span class="pc-mto">Made to order · ships in ${makeDays(p, ctx.settings)} days</span>
  ${q ? html`<button type="button" class="pc-act pc-quick" data-quick='${q}' aria-label="${colourList(p).length > 1 ? `Choose a colour and add ${p.name} to bag` : `Add ${p.name} to bag`}"><span class="pc-quick-l">${cta && cta !== 'View' ? cta : 'Add to bag'}</span><span class="pc-quick-i" aria-hidden="true">+</span></button>`
    : html`<a class="pc-act" href="/p/${p.slug}">${cta || (p.kind === 'quote' ? 'Ask for a price' : 'View gift')}</a>`}
</article>`;
}
export const grid = (list, ctx, o) => list.length ? html`<div class="pgrid">${list.map(p => card(p, ctx, o))}</div>`
  : html`<div class="empty"><p class="t-body">Nothing here yet. Tell us what you're looking for and we may be able to make it.</p><a class="btn btn-sand" href="/idea">Share your idea</a></div>`;
// Section heading: optional label, serif title, optional intro, optional link on the right.
export const sectionHead = (kicker, title, link, intro) => html`<div class="sec-head-row"><div class="sec-head">${kicker ? html`<span class="t-label muted">${kicker}</span>` : ''}<h2 class="t-h2">${title}</h2>${intro ? html`<p class="t-body">${intro}</p>` : ''}</div>${link ? html`<a href="${link[0]}" class="link">${link[1]}</a>` : ''}</div>`;
export const tile = s => html`<a href="${s.href || `/shop/${s.key}`}" class="cat"><img src="${s.img}" alt="" loading="lazy"><span class="cat-copy"><b class="t-h3">${s.short || s.name}</b>${s.sub ? html`<span class="t-small">${s.sub}</span>` : ''}</span></a>`;

export function currentSeason(seasons, today = todayIST()) {
  const live = seasons.filter(s => s.opens <= today && today <= s.order_by);
  const next = seasons.filter(s => s.opens > today).sort((a, b) => a.opens < b.opens ? -1 : 1)[0];
  return { live: live[0] || null, next: next || null };
}

export const REASONS = [
  ['Made fresh, just for you.', 'Your piece has never sat in a godown or been handled by anyone else.'],
  ['Your colour, no extra wait.', 'Nothing is pre-made, so you pick the colour, and a name where the gift takes one.'],
  ['Checked one by one, the day it ships.', 'Every piece is looked over by hand before packing. That\'s why we can honestly say we don\'t take returns.'],
  ['Fairer price, nothing wasted.', 'We don\'t print stock that sits on a shelf, so you don\'t pay for it.'],
];

