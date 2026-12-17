// Home page (v2, Melora layout). Sections, top to bottom:
// hero (editorial, owner picked A on 2026-12-16), live season band (only while a season is live), statement,
// made to order grid, services, shelves, how an order works, figurines feature, FAQ, monthly box, footer (layout).
import { html, raw } from '../html.js';
import { page, waLink, icon } from '../layout.js';
import { SHELVES, POLICIES } from '../catalog.js';
import { formatINR } from '../../money.js';
import { currentSeason, fmtLong, fmtDate, arrival, grid, img, sectionHead, swatchStyle } from '../parts.js';

const HEADLINE = ['Gifts', 'that', 'stay.'];
const words = () => HEADLINE.map((w, i) => html`<span class="hw" style="--i:${i}">${w}</span> `);

const heroCtas = (cls = '') => html`<div class="btns${cls}"><a class="btn btn-light" href="/shop">Shop gifts</a><a class="btn btn-ghost-light" href="/figurines">Make a figurine</a></div>`;

// A: editorial. Full-bleed photo under a jamun scrim, big serif headline bottom-left.
const heroA = () => html`<section class="hero hero-a" aria-labelledby="hero-a-h">
  <picture class="hero-a-bg"><source media="(min-width:800px)" srcset="/img/hero-desk.webp"><img src="/img/hero-phone.webp" alt="A gift box opened to show a couple figurine, next to a spiral vase and an Amma keychain" width="900" height="900" fetchpriority="high"></picture>
  <div class="wrap hero-a-copy">
    <p class="hero-kicker">Made to order in Palnadu</p>
    <h1 class="t-display hero-h" id="hero-a-h">${words()}</h1>
    <p class="hero-lead">Gifts chosen for the people you love, made when you order and delivered across India.</p>
    ${heroCtas()}
    <p class="hero-note">Pay by UPI · Ships across India</p>
  </div>
</section>`;


// Season band: shown only while a season is live (Seasons tab), so it swaps without code.
const seasonBand = (ctx, live, seasonal) => html`<section class="sec">
  <div class="wrap"><a class="season-band" href="/season/${live.key}">
    <span class="t-label">Pre-order · order by ${fmtLong(live.order_by)}</span>
    <b class="t-h2s">${live.headline || live.name}</b>
    <span class="t-small">Made in one batch for the season. Ships from ${fmtLong(live.ships)}.</span>
    <span class="link">See the collection</span>
  </a>
  ${seasonal.length ? html`<div class="season-grid">${grid(seasonal.slice(0, 4), ctx, { cta: 'Pre-order' })}</div>` : ''}</div>
</section>`;

const SERVICES = s => [
  ['Made to order', 'Nothing waits in a godown. We start your gift when you order it.'],
  ['Checked by hand', 'Every piece is looked over one by one, the day it ships.'],
  ['Pay by UPI', 'Scan one QR from any UPI app. We confirm on WhatsApp.'],
  ['Ships across India', s.free_delivery_over ? `By courier to your door. Free delivery over ${formatINR(s.free_delivery_over)}.` : 'By courier, to your door or straight to theirs.'],
];

const STEPS = s => [
  ['Choose a gift', 'Pick the colour, and add a name where the gift takes one. The page shows when it will arrive.'],
  ['Pay by UPI', 'You get a QR with the exact amount and your order number. We confirm on WhatsApp once it\'s in.'],
  ['We make it and send it', `Most gifts are made in ${s.make_days} days, checked by hand, then take ${s.delivery_days_min}–${s.delivery_days_max} days by courier.`],
];

const FAQS = s => [
  ['How long does it take?', `Most gifts are made in ${s.make_days} days, then take ${s.delivery_days_min}–${s.delivery_days_max} days by courier. Each product page shows the date before you pay.`],
  ['How do I pay?', 'By UPI from any app. You get a QR code with the exact amount and your order number. We confirm on WhatsApp once it\'s received.'],
  ['Can I see my figurine before you make it?', `Yes. Upload a photo on the figurines page and see a free preview in about 30 seconds. You get ${s.free_preview_changes} free changes, and you pay only after you approve.`],
  ['Can I send it straight to them?', 'Yes. Put their address at checkout, add a message card and hide the price on the invoice.'],
  ['Can I return a gift?', POLICIES.returns.short],
  ['Can I cancel?', POLICIES.cancellation.short],
];

// Featured gift (Melora "Everyone's favourite", without the popularity claim): buy it right here.
// Which gift: Settings key featured_sku, else the spiral vase, else the first priced gift with colours.
function pickFeatured(products, s) {
  const ok = p => p && p.kind === 'ready' && p.price_paise > 0 && p.photos && !p.season;
  return [products.find(p => p.sku === s.featured_sku), products.find(p => p.sku === 'VASE-SPIRAL'), products.find(p => ok(p) && String(p.colours || '').includes(','))].find(ok) || null;
}
const featured = (ctx, p) => {
  const colours = String(p.colours || '').split(',').map(x => x.trim()).filter(Boolean);
  const { ship, by } = arrival(p, ctx.settings);
  return html`<section class="sec" data-rv><div class="wrap">
  ${sectionHead('Featured gift', 'One to start with', ['/shop', 'Shop all'])}
  <div class="fg" data-feature='${JSON.stringify({ sku: p.sku })}'>
    <a class="fg-img" href="/p/${p.slug}" tabindex="-1" aria-hidden="true"><img src="${img(p)}" alt="" loading="lazy" width="1000" height="1250"></a>
    <div class="fg-card">
      <h3 class="fg-t"><a href="/p/${p.slug}">${p.name}</a></h3>
      ${p.hook ? html`<p class="t-body">${p.hook}</p>` : ''}
      <p class="fg-price">${formatINR(p.price_paise)}</p>
      ${colours.length > 1 ? html`<div class="fg-opt"><p class="lbl">Colour: <span data-fg-colour>${colours[0]}</span></p><div class="fg-sw" role="group" aria-label="Colour">${colours.map((c, i) => html`<button type="button" class="sw" data-c="${c}" aria-pressed="${i ? 'false' : 'true'}" style="${swatchStyle(c)}"><i></i>${c}</button>`)}</div></div>` : ''}
      <div class="fg-buy"><div class="stepper" role="group" aria-label="Quantity"><button type="button" data-fg-less aria-label="One less" disabled>−</button><output data-fg-qty>1</output><button type="button" data-fg-more aria-label="One more">+</button></div>
        <button type="button" class="btn btn-primary fg-add" data-fg-add>Add to bag</button></div>
      <p class="t-small">Made to order. Ships by ${fmtDate(ship)}, arrives by about ${fmtDate(by)}.</p>
      <a class="link" href="/p/${p.slug}">See full details</a>
    </div>
  </div>
</div></section>`;
};

// Shelves: first one is the tall card, the rest stack beside it.
const shelfCard = (s, big) => html`<a href="${s.href || `/shop/${s.key}`}" class="shelf${big ? ' shelf-big' : ''}">
  <img src="${s.img}" alt="" loading="lazy" width="1000" height="1000">
  <span class="shelf-copy"><b class="shelf-t">${s.short || s.name}</b><span>${s.sub}</span></span>
</a>`;

export function home(ctx, { products, seasons }) {
  const s = ctx.settings;
  const { live } = currentSeason(seasons);
  const seasonal = live ? products.filter(p => p.season === live.key) : [];
  // Every image appears once on the page: hero, statement, shelves and feature images are reserved first.
  const STATEMENT_IMGS = ['/img/real-snail-tape.webp', '/img/keychain.webp', '/img/penstand.webp'];
  const FEATURE_IMGS = ['/img/family.webp', '/img/pet.webp'];
  const used = new Set(['/img/hero-phone.webp', '/img/hero-desk.webp', ...STATEMENT_IMGS, ...FEATURE_IMGS, ...SHELVES.map(x => x.img)]);
  const feat = pickFeatured(products, s);
  if (feat) used.add(img(feat));
  const pool = products.filter(p => p.kind !== 'photo' && !p.season && p.photos);
  const priced = pool.filter(p => p.price_paise > 0), rest = pool.filter(p => !(p.price_paise > 0));
  const fresh = [...priced, ...rest].filter(p => !used.has(img(p)) && used.add(img(p))).slice(0, 8);
  fresh.length = fresh.length >= 4 ? fresh.length - (fresh.length % 4) : fresh.length;
  const [i1, i2, i3] = STATEMENT_IMGS;
  const inl = src => html`<img class="st-img" src="${src}" alt="" loading="lazy" width="120" height="80">`;

  const body = html`
${heroA()}
${live ? seasonBand(ctx, live, seasonal) : ''}

<section class="statement" data-rv>
  <div class="wrap wrap-narrow">
    <p class="t-statement">Some gifts are bought. ${inl(i1)} Some are chosen. ${inl(i2)} We make the second kind, one order at a time, ${inl(i3)} in our studio in Palnadu.</p>
    <a class="btn btn-sand" href="/story">Read our story</a>
  </div>
</section>

<section class="sec home-mto" data-rv><div class="wrap">
  ${sectionHead('', 'Made to order this week', ['/shop', 'Shop all'], 'Each piece is made when you order it and checked by hand before it ships.')}
  ${grid(fresh, ctx)}
</div></section>

<section class="sec" data-rv><div class="wrap">
  <ul class="services" role="list">${SERVICES(s).map(([t, d]) => html`<li><b>${t}</b><p>${d}</p></li>`)}</ul>
</div></section>

<section class="sec" data-rv><div class="wrap">
  ${sectionHead('', 'Shop by shelf', ['/shop', 'Shop all'])}
  <div class="shelves">${shelfCard(SHELVES[0], true)}<div class="shelves-side">${SHELVES.slice(1).map(x => shelfCard(x))}</div></div>
</div></section>

<section class="sec" data-rv><div class="wrap">
  ${sectionHead('', 'How an order works', null, 'Three steps, and you know the delivery date before you pay.')}
  <ol class="steps" role="list">${STEPS(s).map(([t, d], i) => html`<li><span class="step-n">${i + 1}</span><b>${t}</b><p>${d}</p></li>`)}</ol>
</div></section>

${feat ? featured(ctx, feat) : ''}

<section class="sec" data-rv><div class="wrap">
  ${sectionHead('', 'Figurines from your photo', ['/figurines', 'How it works'])}
  <div class="feature">
    <figure class="feature-img"><img src="${FEATURE_IMGS[0]}" alt="A family figurine made from a photo" loading="lazy" width="800" height="800"></figure>
    <div class="feature-card">
      <h3 class="feature-t">Your people, made small.</h3>
      <p class="t-body">Upload a photo and see your figurine in about 30 seconds. The preview is free, you get ${s.free_preview_changes} free changes, and you pay only after you approve it.</p>
      <ol class="feature-steps" role="list"><li>Upload a photo</li><li>See your preview</li><li>Approve, then order</li></ol>
      <a class="btn btn-primary" href="/figurines">Try it with your photo</a>
    </div>
    <figure class="feature-img feature-img-2"><img src="${FEATURE_IMGS[1]}" alt="A dog figurine made from a photo" loading="lazy" width="800" height="800"></figure>
  </div>
</div></section>

<section class="sec" data-rv><div class="wrap">
  <div class="faq">
    <div class="faq-note">
      <span class="faq-avatar" aria-hidden="true">R</span>
      <p>Hi, I'm Ravali. If your question isn't here, message me on WhatsApp and I'll help you pick a gift, a colour or a date.</p>
      <a class="btn btn-wa" href="${waLink(ctx, 'Hi Ravali, I have a question about a gift.')}">${icon('wa', 16)} Chat on WhatsApp</a>
    </div>
    <div>
      <h2 class="t-h2 faq-h">Questions, answered</h2>
      <div class="acc">${FAQS(s).map(([q, a]) => html`<details><summary>${q}</summary><p>${a}</p></details>`)}</div>
      <a class="link faq-more" href="/help">All questions</a>
    </div>
  </div>
</div></section>

<section class="sec" data-rv><div class="wrap">
  <div class="box-band">
    <p class="box-k">Monthly gift box · coming soon</p>
    <h2 class="box-t">A surprise every month.</h2>
    <p class="box-p">One or two made-to-order surprises around a theme, for you or someone you love.</p>
    <div class="btns box-btns"><a class="btn btn-light" href="/box">Tell me when it opens</a><a class="btn btn-ghost-light" href="${waLink(ctx, 'Hi, please tell me on WhatsApp when the monthly gift box opens.')}">Updates on WhatsApp</a></div>
  </div>
</div></section>`;
  return page(ctx, { body, path: '/', header: 'over', styles: ['/css/home.css'], scripts: ['/js/ui.js', '/js/home.js'] });
}
