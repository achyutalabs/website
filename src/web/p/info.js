// Quote, help, policy, story, words and 404 pages. Styles: /css/info.css.
import { html, raw } from '../html.js';
import { page, waLink } from '../layout.js';
import { SHELVES, POLICIES } from '../catalog.js';
import { formatINR } from '../../money.js';
import { REASONS } from '../parts.js';

const CSS = ['/css/info.css'];
// Page heading on the reading measure: optional label, serif title, intro (string or html).
const head = (kicker, title, intro) => html`<header class="info-head">${kicker ? html`<span class="t-label muted">${kicker}</span>` : ''}<h1 class="t-h1">${title}</h1>${intro ? html`<p class="t-lead">${intro}</p>` : ''}</header>`;

// ---------- quotes ----------
function quotePage(ctx, { path, title, kicker, intro, fields, intent, image, alt }) {
  const body = html`<div class="wrap info-page">${head(kicker, title, intro)}
<div class="info-split">
<form class="info-form" data-wa-form="${intent}" data-wa="${ctx.whatsapp}">
  ${fields.map(([id, label, type]) => type === 'area'
    ? html`<div class="fld"><label for="${id}">${label}</label><textarea class="inp" id="${id}" name="${label}" rows="4" required></textarea></div>`
    : html`<div class="fld"><label for="${id}">${label}</label><input class="inp" id="${id}" name="${label}" type="${type || 'text'}"${type === 'number' ? raw(' inputmode="numeric" min="1"') : ''}></div>`)}
  <button class="btn btn-wa btn-block info-send">Send on WhatsApp</button>
  <p class="t-small">This opens WhatsApp with your details filled in. We reply with questions or a quote within 24 hours. If you have a sketch or file, attach it in the chat.</p>
</form>
<aside class="info-aside">
  <figure class="info-fig"><img src="${image}" alt="${alt}" width="1000" height="1000" loading="lazy"></figure>
  <p class="t-small">Prefer to talk first? <a href="${waLink(ctx, `Hi Achyuta Labs, ${intent.toLowerCase()}.`)}">Message us on WhatsApp</a> or email <a href="mailto:${ctx.email}">${ctx.email}</a>.</p>
</aside>
</div></div>`;
  return page(ctx, { title, body, path, styles: CSS, scripts: ['/js/waform.js'] });
}
export const corporate = ctx => quotePage(ctx, { path: '/corporate', kicker: 'Corporate', title: 'Gifts for your team.', intent: 'Corporate gift enquiry',
  intro: 'Welcome kits, awards, festive gifts and desk pieces, with your logo where it fits. From 10 pieces, made to order.',
  image: '/img/desk-card-holder.webp', alt: 'An orange card holder with business cards',
  fields: [['company', 'Company'], ['what', 'What is it for?'], ['qty', 'How many?', 'number'], ['when', 'Needed by', 'date'], ['budget', 'Budget per piece (₹)'], ['more', 'Anything else?', 'area']] });
export const idea = ctx => quotePage(ctx, { path: '/idea', kicker: 'Your idea', title: 'Tell us what you have in mind.', intent: 'Custom idea',
  intro: 'Describe it, and send a photo, sketch or file in the chat. We\'ll tell you what\'s possible and what it costs.',
  image: '/img/real-knot-vases.webp', alt: 'Two white knot vases with green sprigs',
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
const policyLinks = (current) => html`<nav class="info-links" aria-label="Policies"><h2 class="t-label">Policies</h2><ul role="list">${Object.entries(POLICIES).filter(([k]) => k !== current).map(([k, v]) => html`<li><a href="/policies/${k}"><span>${v.title}</span><span class="info-arrow" aria-hidden="true">→</span></a></li>`)}</ul></nav>`;

export const help = ctx => page(ctx, { title: 'Help and FAQ', path: '/help', styles: CSS, scripts: ['/js/ui.js'], body: html`<div class="wrap info-page info-faq">
<div class="info-faq-side">${head('Help', 'Help and FAQ', 'Short answers to what people ask most. Can\'t find yours? Ask us on WhatsApp.')}<a class="btn btn-wa" href="${waLink(ctx, 'Hi, I have a question.')}">Chat on WhatsApp</a><p class="t-small">Or email <a href="mailto:${ctx.email}">${ctx.email}</a></p></div>
<div class="info-faq-main">
  <div class="acc">${FAQ(ctx.settings).map(([q, a]) => html`<details><summary>${q}</summary><p>${a}</p></details>`)}</div>
  ${policyLinks()}
</div></div>` });

export const policy = (ctx, key) => {
  const p = POLICIES[key];
  return p && page(ctx, { title: p.title, path: `/policies/${key}`, styles: CSS, body: html`<div class="wrap info-page info-narrow">${head('Policy', p.title)}
<div class="info-short"><h2 class="t-label">The short version</h2><p>${p.short}</p></div>
<p class="t-small info-ask">Questions? <a href="${waLink(ctx)}">WhatsApp us</a> or email <a href="mailto:${ctx.email}">${ctx.email}</a>.</p>
${policyLinks(key)}</div>` });
};

export const story = ctx => page(ctx, { title: 'Our story', path: '/story', styles: CSS, body: html`<article class="info-story">
<header class="wrap info-story-head"><span class="t-label muted">Our story</span><h1 class="t-display">Some gifts are bought. Some are chosen.</h1></header>
<figure class="wrap info-story-fig"><img src="/img/hero-desk.webp" alt="Hands lifting a couple figurine out of a gift box, with a vase and a name keychain beside it" width="1600" height="900"></figure>
<div class="wrap info-prose">
<p class="info-prose-lead">Achyuta Labs is a gifting studio from Palnadu, Andhra Pradesh, started by Ravali in 2026. We make gifts that feel chosen: picked for one person, made with care, and good enough to keep.</p>
<p><i>Achyuta</i> means "that which does not fall away". That's the idea behind every piece: gifts that stay.</p>
<p>Everything is made in our studio after you order, checked by hand and packed by hand.</p>
<p class="info-sign">From Palnadu, with care.</p>
<div class="btns"><a class="btn btn-primary" href="/shop">Shop gifts</a><a class="btn btn-sand" href="/figurines">Make a figurine</a></div>
</div></article>` });

export function words(ctx, sets) {
  return page(ctx, { title: 'Family words', path: '/words', noindex: true, styles: CSS, body: html`<div class="wrap info-page info-narrow">${head('Family words', 'Which family words should we use?', 'Only the words on the site change: "For Amma", "For Mummy" or "For Mom". Gifts and prices stay the same.')}
<form class="info-words" method="post" action="/words">${Object.entries(sets).map(([k, w]) => html`<button class="info-word${ctx.words.label === w.label ? ' is-on' : ''}" name="set" value="${k}"${ctx.words.label === w.label ? raw(' aria-pressed="true"') : ''}><b>${w.label}</b><span>${w.mother} · ${w.father}</span></button>`)}</form></div>` });
}

export const notFound = ctx => page(ctx, { title: 'Not found', path: '/404', noindex: true, styles: CSS, body: html`<div class="wrap info-page info-404">
${head('Page not found', 'This page wandered off.', 'Let\'s find you a gift instead.')}
<div class="btns"><a class="btn btn-primary" href="/">Go to home</a><a class="btn btn-sand" href="/shop">Shop all gifts</a></div>
<ul class="info-404-shelves" role="list">${SHELVES.map(s => html`<li><a href="${s.href || `/shop/${s.key}`}">${s.short || s.name}</a></li>`)}</ul>
</div>` });
