// Cart, checkout, pay, order and track pages.
/* eslint-disable no-unused-vars */
import { html, raw } from '../html.js';
import { page, waLink } from '../layout.js';
import { SHELVES, PEOPLE, OCCASIONS, BUDGETS, COLOUR_HEX, POLICIES } from '../catalog.js';
import { formatINR } from '../../money.js';
import { VARIANTS } from '../variants.js';
import { DAY, REASONS, addDays, arrival, card, currentSeason, fmtDate, fmtLong, grid, has, img, makeDays, personLabel, priceLabel, sectionHead, tile, todayIST } from '../parts.js';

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
