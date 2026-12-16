// Quote, help, policy, story, words and 404 pages.
/* eslint-disable no-unused-vars */
import { html, raw } from '../html.js';
import { page, waLink } from '../layout.js';
import { SHELVES, PEOPLE, OCCASIONS, BUDGETS, COLOUR_HEX, POLICIES } from '../catalog.js';
import { formatINR } from '../../money.js';
import { VARIANTS } from '../variants.js';
import { DAY, REASONS, addDays, arrival, card, currentSeason, fmtDate, fmtLong, grid, has, img, makeDays, personLabel, priceLabel, sectionHead, tile, todayIST } from '../parts.js';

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
