// Shared page frame (v2, Melora-style): head, announcement, header with menu, footer, WhatsApp button.
// Options: styles (extra area stylesheets, e.g. ['/css/home.css']), scripts, header: 'solid' | 'over'
// ('over' = transparent header on top of a dark full-bleed hero; turns solid on scroll), nav (current path for aria-current).
import { html, raw } from './html.js';
import { SHELVES, PEOPLE, BUDGETS, OCCASIONS } from './catalog.js';

export const waLink = (ctx, text) => `https://wa.me/${ctx.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

const PATHS = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm9 16-4.3-4.3',
  bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
  wa: 'M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
};
export const icon = (name, size = 22) => raw(`<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`);
const WA_SOLID = raw('<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9 0-1.4.7-2 1-2.3.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>');

export const NAV = [['/shop', 'Shop all'], ['/figurines', 'Figurines'], ['/shop/decor', 'Home décor'], ['/shop/desk', 'Desk'], ['/shop/fidget', 'Fidgets'], ['/shop/return-gift', 'Keychains'], ['/season', 'This season'], ['/story', 'About']];
const personLabel = (ctx, p) => p.word ? `For ${ctx.words[p.word]}` : p.label;
const OCC = OCCASIONS.filter(o => o.key !== 'christmas');

// Desktop dropdowns (Melora "mega" panels). Shown on hover and keyboard focus; the button toggles them for touch and keyboard.
const mega = (id, label, href, cols, pic) => html`<div class="nav-item has-mega" data-mega>
  <a href="${href}">${label}</a><button type="button" class="nav-caret" aria-expanded="false" aria-controls="${id}" aria-label="More in ${label}"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>
  <div class="mega" id="${id}"><div class="wrap mega-in">
    ${cols.map(([h, links]) => html`<div class="mega-col"><p class="mega-h">${h}</p><ul role="list">${links.map(([u, l]) => html`<li><a href="${u}">${l}</a></li>`)}</ul></div>`)}
    ${pic ? html`<a class="mega-pic" href="${pic.href}"><img src="${pic.img}" alt="" loading="lazy" width="400" height="400"><span><b>${pic.title}</b><span>${pic.sub}</span></span></a>` : ''}
  </div></div>
</div>`;
const navDesk = (ctx, cur) => html`<nav class="wrap hdr-nav" aria-label="Main">
  ${mega('mega-shop', 'Shop all', '/shop', [['By shelf', SHELVES.map(x => [x.href || `/shop/${x.key}`, x.name])], ['By budget', BUDGETS.map(b => [`/shop?budget=${b.key}`, b.label])]],
    { href: '/figurines', img: '/img/family.webp', title: 'Figurines from your photo', sub: 'See a free preview first' })}
  ${NAV.slice(1, 6).map(([h, l]) => html`<a href="${h}"${cur(h)}>${l}</a>`)}
  ${mega('mega-ideas', 'Gift ideas', '/shop', [['Who it\'s for', PEOPLE.map(x => [`/gifts-for/${x.key}`, personLabel(ctx, x)])], ['Occasion', OCC.map(o => [`/occasions/${o.key}`, o.name])]],
    { href: '/gifts-for/couple', img: '/img/couple.webp', title: 'For a couple', sub: 'Anniversaries and weddings' })}
  ${NAV.slice(6).map(([h, l]) => html`<a href="${h}"${cur(h)}>${l}</a>`)}
</nav>`;

// Slide-in bag and search pop-up (both <dialog>; logic in /js/shell.js).
const bagDialog = ctx => html`<dialog class="bag" data-bag aria-labelledby="bag-h" data-free="${ctx.settings.free_delivery_over || 0}" data-fee="${ctx.settings.delivery_fee || 0}" data-addon="${ctx.settings.name_addon_price || 0}">
  <div class="bag-panel">
    <div class="bag-head"><h2 class="bag-h" id="bag-h" data-bag-title>Your bag</h2><button type="button" class="ibtn" data-bag-close aria-label="Close bag">${icon('close')}</button></div>
    <div class="bag-pick" data-bag-pick hidden></div>
    <div class="bag-body" data-bag-body><p class="t-small bag-free" data-bag-free></p><ul class="bag-lines" role="list" data-bag-lines></ul>
      <div class="bag-empty" data-bag-empty hidden><p class="t-body">Your bag is empty. Someone out there deserves a gift.</p><a class="btn btn-sand" href="/shop">Find a gift</a></div></div>
    <div class="bag-foot" data-bag-foot><div class="bag-row"><span>Subtotal</span><b data-bag-sub></b></div><p class="t-small">Delivery is worked out at checkout. Pay by UPI.</p>
      <a class="btn btn-primary btn-block" href="/checkout">Checkout</a><a class="btn btn-sand btn-block" href="/cart">View bag</a></div>
  </div>
</dialog>`;
const searchDialog = () => html`<dialog class="srch" data-search aria-label="Search gifts">
  <div class="wrap srch-in">
    <form class="srch-form" action="/shop" role="search" data-search-form><label class="sr" for="srch-q">Search gifts</label>${icon('search')}
      <input id="srch-q" class="srch-inp" name="q" type="search" placeholder="Search gifts, e.g. vase, pen stand, for dad" autocomplete="off" enterkeyhint="search">
      <button type="button" class="ibtn" data-search-close aria-label="Close search">${icon('close')}</button></form>
    <div class="srch-out" data-search-out aria-live="polite">
      <p class="mega-h">Popular</p><div class="chips">${SHELVES.map(x => html`<a class="chip" href="${x.href || `/shop/${x.key}`}">${x.short || x.name}</a>`)}<a class="chip" href="/gifts-for/couple">For a couple</a></div>
    </div>
  </div>
</dialog>`;

export function page(ctx, { title, description, body, path = '/', noindex = false, scripts = [], styles = [], header = 'solid' }) {
  const t = title ? `${title} · Achyuta Labs` : 'Achyuta Labs · Gifts that stay.';
  const d = description || 'Gifts made to order in our Palnadu studio and delivered across India. Pay by UPI.';
  const ann = ctx.announcement;
  const cur = h => (h === path || (h !== '/shop' && path.startsWith(h + '/'))) ? raw(' aria-current="page"') : '';
  const over = header === 'over';
  return html`<!doctype html><html lang="en-IN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${t}</title><meta name="description" content="${d}">
${noindex || ctx.noindex ? raw('<meta name="robots" content="noindex">') : ''}
<link rel="canonical" href="${ctx.origin}${path}">
<meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:image" content="${ctx.origin}/img/icon-512.png">
<meta name="theme-color" content="#2E1222">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/hanken-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/instrument-serif-latin.woff2" as="font" type="font/woff2" crossorigin>
<script>document.documentElement.classList.add('js')</script>
<link rel="stylesheet" href="/css/base.css?v=${ctx.v}">
${styles.map(s => html`<link rel="stylesheet" href="${s}?v=${ctx.v}">`)}
</head><body>
<a class="skip" href="#main">Skip to content</a>
${ann && !over ? html`<div class="ann" role="note">${ann}</div>` : ''}
<header class="hdr${over ? ' hdr-over' : ''}" ${over ? raw('data-over') : ''}>
  <div class="wrap hdr-bar">
    <div class="hdr-left">
      <details class="menu"><summary class="ibtn" aria-label="Menu">${icon('menu')}</summary>
        <nav class="menu-panel" aria-label="Menu">${NAV.map(([h, l]) => html`<a href="${h}"${cur(h)}>${l}</a>`)}
          <p class="menu-h">Gift ideas</p><div class="menu-ideas">${PEOPLE.map(x => html`<a class="chip" href="/gifts-for/${x.key}">${personLabel(ctx, x)}</a>`)}</div>
          <div class="menu-sub"><a href="/track">Track order</a><a href="/help">Help and FAQ</a><a href="/corporate">Corporate gifts</a><a href="${waLink(ctx, 'Hi Achyuta Labs, I have a question.')}">WhatsApp us</a></div></nav></details>
    </div>
    <a href="/" class="hdr-logo" aria-label="Achyuta Labs home"><img class="logo-dark" src="/img/logo.svg" alt="Achyuta Labs" width="176" height="44"><img class="logo-light" src="/img/logo-white.svg" alt="" width="176" height="44"></a>
    <div class="hdr-right">
      <a class="ibtn" href="/shop?focus=search" aria-label="Search" data-search-open>${icon('search')}</a>
      <a class="ibtn" href="/cart" aria-label="Bag" data-bag-open>${icon('bag')}<b class="count" data-cart-count hidden>0</b></a>
    </div>
  </div>
  ${navDesk(ctx, cur)}
</header>
<main id="main">${body}</main>
<footer class="ftr"><div class="wrap">
  <div class="ftr-cols">
    <div class="ftr-brand"><img src="/img/logo.svg" alt="Achyuta Labs" width="176" height="44" loading="lazy"><p>Some gifts are bought. Some are chosen. We make the second kind, one order at a time, in our studio in Palnadu, Andhra Pradesh.</p></div>
    <div><h2>Shop</h2><ul>${SHELVES.map(s => html`<li><a href="${s.href || `/shop/${s.key}`}">${s.short || s.name}</a></li>`)}<li><a href="/season">This season</a></li><li><a href="/corporate">Corporate</a></li></ul></div>
    <div><h2>Help</h2><ul><li><a href="/track">Track order</a></li><li><a href="/help">Help and FAQ</a></li><li><a href="/policies/shipping">Delivery and care</a></li><li><a href="/policies/returns">Returns</a></li><li><a href="/story">Our story</a></li></ul></div>
    <div><h2>Talk to us</h2><ul><li><a href="${waLink(ctx, 'Hi Achyuta Labs, I have a question.')}">WhatsApp +91 ${ctx.whatsapp.replace(/^91/, '').replace(/(\d{5})(\d{5})/, '$1 $2')}</a></li><li><a href="mailto:${ctx.email}">${ctx.email}</a></li><li><a href="/idea">Have an idea? Tell us</a></li><li><span class="t-small">Palnadu, Andhra Pradesh</span></li></ul></div>
  </div>
  <div class="ftr-legal"><span>© ${new Date().getFullYear()} Achyuta Labs · Gifts that stay.</span><nav aria-label="Legal"><a href="/policies/privacy">Privacy</a><a href="/policies/terms">Terms</a><a href="/policies/cancellation">Cancellations</a><a href="/words">Family words: ${ctx.words.label}</a></nav></div>
</div></footer>
${path === '/cart' || path === '/checkout' ? '' : bagDialog(ctx)}
${searchDialog()}
<a class="wa-fab" href="${waLink(ctx, 'Hi Achyuta Labs, I have a question.')}" aria-label="Chat on WhatsApp">${WA_SOLID}</a>
<script src="/js/app.js?v=${ctx.v}" defer></script>
<script src="/js/shell.js?v=${ctx.v}" defer></script>
${scripts.map(s => html`<script src="${s}?v=${ctx.v}" defer></script>`)}
</body></html>`;
}
