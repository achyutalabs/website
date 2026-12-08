// Shared page frame: head, announcement bar, header, footer, phone tab bar, WhatsApp button.
import { html, raw } from './html.js';
import { SHELVES } from './catalog.js';

export const waLink = (ctx, text) => `https://wa.me/${ctx.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

const ICON = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  shop: 'M4 7h16l-1.5 12.5a1 1 0 0 1-1 .5h-11a1 1 0 0 1-1-.5zM9 7V5a3 3 0 0 1 6 0v2',
  fig: 'M12 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm-5 16v-3a5 5 0 0 1 10 0v3',
  cart: 'M3 4h2l2.4 11h11L21 7H6.2M9 20a1 1 0 1 0 0-.01M18 20a1 1 0 1 0 0-.01',
  wa: 'M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z',
};
const icon = (d, w = 22) => raw(`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`);
const WA_SOLID = raw('<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9 0-1.4.7-2 1-2.3.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>');

export function page(ctx, { title, description, body, path = '/', noindex = false, scripts = [], tab = '' }) {
  const t = title ? `${title} · Achyuta Labs` : 'Achyuta Labs · Gifts that stay.';
  const d = description || 'Gifts made to order in our Palnadu studio and delivered across India. Pay by UPI, talk to a real person on WhatsApp.';
  const ann = ctx.announcement;
  const nav = [['/shop', 'Shop'], ['/figurines', 'Figurines'], ['/season', 'This season'], ['/box', 'Monthly box'], ['/corporate', 'Corporate']];
  const tabs = [['/', 'Home', ICON.home, 'home'], ['/shop', 'Shop', ICON.shop, 'shop'], ['/figurines', 'Figurines', ICON.fig, 'fig'],
    [waLink(ctx, 'Hi Achyuta Labs, I have a question.'), 'WhatsApp', ICON.wa, 'wa'], ['/cart', 'Cart', ICON.cart, 'cart']];
  return html`<!doctype html><html lang="en-IN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${t}</title><meta name="description" content="${d}">
${noindex || ctx.noindex ? raw('<meta name="robots" content="noindex">') : ''}
<link rel="canonical" href="${ctx.origin}${path}">
<meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:image" content="${ctx.origin}/img/icon-512.png">
<meta name="theme-color" content="#7A1F4E">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/hanken-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css?v=${ctx.v}">
</head><body>
${ann ? html`<div class="al-ann" role="note">${ann}</div>` : ''}
<header class="hdr">
  <a href="/" class="hdr-logo" aria-label="Achyuta Labs home"><img src="/img/logo.svg" alt="Achyuta Labs" width="140" height="35"></a>
  <nav class="hdr-nav" aria-label="Main">${nav.map(([h, l]) => html`<a href="${h}">${l}</a>`)}</nav>
  <form class="hdr-search" action="/shop" role="search"><label class="al-sr" for="q">Search</label><input id="q" name="q" type="search" placeholder="Try &quot;gift for ${ctx.words.mother} under 999&quot;"></form>
  <a href="/cart" class="hdr-cart" aria-label="Cart">${icon(ICON.cart)}<b data-cart-count hidden>0</b></a>
</header>
<main id="main">${body}</main>
<footer class="al-ftr">
  <div class="al-ftr-brand"><img src="/img/logo-white.svg" alt="Achyuta Labs" width="140" height="35" loading="lazy"><p>Gifts that stay. Made to order in Palnadu, Andhra Pradesh, delivered across India.</p></div>
  <div class="al-ftr-col"><b>Shop</b>${SHELVES.map(s => html`<a href="${s.href || `/shop/${s.key}`}">${s.short || s.name}</a>`)}</div>
  <div class="al-ftr-col"><b>Ways to buy</b><a href="/season">This season</a><a href="/box">Monthly box</a><a href="/corporate">Corporate</a><a href="/idea">Your idea</a></div>
  <div class="al-ftr-col"><b>Help</b><a href="/track">Track order</a><a href="/help">Help and FAQ</a><a href="/policies/shipping">Delivery and care</a><a href="/policies/returns">Returns</a><a href="/story">Our story</a><a href="${waLink(ctx)}">WhatsApp us</a></div>
  <div class="al-ftr-words">Family words: <b>${ctx.words.label}</b> · <a href="/words">Change</a></div>
  <div class="al-ftr-legal">© ${new Date().getFullYear()} Achyuta Labs · <a href="/policies/privacy">Privacy</a> · <a href="/policies/terms">Terms</a> · <a href="/policies/cancellation">Cancellations</a></div>
</footer>
<a class="al-wa-fab" href="${waLink(ctx, 'Hi Achyuta Labs, I have a question.')}" aria-label="Chat on WhatsApp">${WA_SOLID}</a>
<nav class="tabbar" aria-label="Quick links">${tabs.map(([h, l, i, k]) => html`<a href="${h}"${k === tab ? raw(' aria-current="page"') : ''}>${icon(i)}<span>${l}</span>${k === 'cart' ? raw('<b data-cart-count hidden>0</b>') : ''}</a>`)}</nav>
<script src="/js/app.js?v=${ctx.v}" defer></script>
${scripts.map(s => html`<script src="${s}?v=${ctx.v}" defer></script>`)}
</body></html>`;
}
