// Home page.
/* eslint-disable no-unused-vars */
import { html, raw } from '../html.js';
import { page, waLink } from '../layout.js';
import { SHELVES, PEOPLE, OCCASIONS, BUDGETS, COLOUR_HEX, POLICIES } from '../catalog.js';
import { formatINR } from '../../money.js';
import { VARIANTS } from '../variants.js';
import { DAY, REASONS, addDays, arrival, card, currentSeason, fmtDate, fmtLong, grid, has, img, makeDays, personLabel, priceLabel, sectionHead, tile, todayIST } from '../parts.js';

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
