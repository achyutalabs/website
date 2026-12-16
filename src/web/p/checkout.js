// Cart, checkout, pay, order and track pages. Styles: /css/checkout.css (on top of base.css).
// Layout follows the Astryx "Checkout Form" (payment-form) pattern: a long sectioned form beside an
// order summary that stays in view on desktop; the summary sits just above the pay button on mobile.
import { html, raw } from '../html.js';
import { page, waLink } from '../layout.js';
import { formatINR } from '../../money.js';

const STYLES = ['/css/checkout.css'];
const CHECK = raw('<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>');
const RULES = html`<ul class="co-rules" role="list"><li>Made to order. Orders can't be cancelled once paid, because we start straight away.</li><li>Every gift is checked by hand before it ships, so we don't take returns.</li></ul>`;
const head = (title, { kicker, intro, back } = {}) => html`<header class="wrap co-head">
  ${back ? html`<a class="co-back" href="${back[0]}">${raw('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>')}${back[1]}</a>` : ''}
  ${kicker ? html`<span class="co-kicker">${kicker}</span>` : ''}
  <h1 class="t-h1">${title}</h1>
  ${intro ? html`<p class="t-lead">${intro}</p>` : ''}
</header>`;

// ---------- cart ----------
export function cart(ctx) {
  const s = ctx.settings;
  const body = html`${head('Your cart')}
<section class="wrap co-grid is-loading" id="cart" data-free="${s.free_delivery_over}" data-fee="${s.delivery_fee}" aria-label="Cart">
  <div class="co-main">
    <ul class="cart-lines" role="list" data-lines><li class="cart-wait t-body">Loading your cart…</li></ul>
    <div data-empty hidden class="co-empty">
      <h2 class="co-empty-h">Your cart is empty.</h2>
      <p class="t-body">Someone out there deserves a gift.</p>
      <a class="btn btn-primary" href="/shop">Find a gift</a>
    </div>
  </div>
  <aside class="co-sum" data-summary hidden aria-labelledby="sum-h">
    <h2 class="co-sum-h" id="sum-h">Summary</h2>
    <dl class="co-rows" aria-live="polite">
      <div class="co-row"><dt>Items</dt><dd data-sub></dd></div>
      <div class="co-row"><dt>Delivery</dt><dd data-ship></dd></div>
      <div class="co-row co-total"><dt>Total</dt><dd data-total></dd></div>
    </dl>
    <p class="co-note" data-free-note></p>
    <a class="btn btn-primary btn-block" href="/checkout">Checkout</a>
    <p class="co-fine">Pay by UPI on the next page. Made to order, so we start as soon as payment is in.</p>
  </aside>
</section>`;
  return page(ctx, { title: 'Cart', body, path: '/cart', noindex: true, styles: STYLES, scripts: ['/js/cart.js'] });
}

// ---------- checkout ----------
// One field: label (+ optional tag), optional hint, input, error line. Errors are filled by checkout.js.
function field(id, label, { attrs = '', type = 'text', hint, optional, wide } = {}) {
  const desc = [hint ? `${id}-hint` : '', `${id}-err`].filter(Boolean).join(' ');
  return html`<div class="fld co-fld${wide ? ' co-wide' : ''}">
  <label for="${id}">${label}${optional ? html` <span class="co-opt">Optional</span>` : ''}</label>
  ${hint ? html`<p class="co-hint" id="${id}-hint">${hint}</p>` : ''}
  <input class="inp" id="${id}" name="${id}" type="${type}" aria-describedby="${desc}" ${raw(attrs)}>
  <p class="co-err" id="${id}-err" data-err-for="${id}" hidden></p>
</div>`;
}

export function checkout(ctx) {
  const s = ctx.settings;
  const body = html`${head('Checkout', { intro: 'One page. Pay by UPI at the end.', back: ['/cart', 'Back to cart'] })}
<form class="wrap co-grid" id="checkout" data-free="${s.free_delivery_over}" data-fee="${s.delivery_fee}" novalidate>
  <div class="co-main">
    <fieldset class="co-sec">
      <legend class="co-sec-h"><span class="co-n" aria-hidden="true">1</span>Delivery</legend>
      <p class="co-sec-p">Where should the gift go? It can go straight to them.</p>
      <div class="co-fields">
        ${field('pin', 'PIN code', { attrs: 'inputmode="numeric" maxlength="6" autocomplete="postal-code" required', hint: 'We fill in the city and state for you' })}
        ${field('name', 'Full name', { attrs: 'autocomplete="name" required', wide: true })}
        ${field('line1', 'House, street, area', { attrs: 'autocomplete="address-line1" required', wide: true })}
        ${field('line2', 'Landmark', { attrs: 'autocomplete="address-line2"', optional: true, wide: true })}
        ${field('city', 'City', { attrs: 'autocomplete="address-level2" required' })}
        ${field('state', 'State', { attrs: 'autocomplete="address-level1"' })}
        ${field('whatsapp', 'WhatsApp number', { type: 'tel', attrs: 'inputmode="tel" maxlength="13" autocomplete="tel-national" required placeholder="10-digit mobile"', hint: 'We confirm your payment and send updates here' })}
        ${field('email', 'Email', { type: 'email', attrs: 'autocomplete="email"', optional: true, hint: 'For the invoice' })}
      </div>
    </fieldset>
    <fieldset class="co-sec">
      <legend class="co-sec-h"><span class="co-n" aria-hidden="true">2</span>Gift options</legend>
      <p class="co-sec-p">All optional</p>
      <div class="co-fields">
        <div class="fld co-fld co-wide">
          <label for="gift_message">Message card <span class="co-opt">Optional</span></label>
          <textarea class="inp" id="gift_message" name="gift_message" maxlength="300" rows="4" aria-describedby="gift_message-count"></textarea>
          <p class="co-hint co-count" id="gift_message-count" data-count>0 / 300</p>
        </div>
        <label class="check co-wide co-check"><input type="checkbox" id="hide_price" name="hide_price"> Hide the price on the invoice</label>
        <details class="co-more co-wide" data-gst>
          <summary>Company invoice (GSTIN)</summary>
          <div class="co-fields">
            ${field('company', 'Company name', { wide: true })}
            ${field('gstin', 'GSTIN', { attrs: 'maxlength="15" autocapitalize="characters"', wide: true })}
          </div>
        </details>
      </div>
    </fieldset>
  </div>
  <aside class="co-sum" aria-labelledby="sum-h">
    <div class="co-sum-top"><h2 class="co-sum-h" id="sum-h">Order summary</h2><a class="co-edit" href="/cart">Edit cart</a></div>
    <div data-summary aria-live="polite"><p class="t-small">Loading your cart…</p></div>
    ${RULES}
    <p class="co-alert" data-error role="alert" hidden></p>
    <button class="btn btn-primary btn-block co-pay" type="submit" data-pay>Pay by UPI</button>
  </aside>
</form>`;
  return page(ctx, { title: 'Checkout', body, path: '/checkout', noindex: true, styles: STYLES, scripts: ['/js/checkout.js'] });
}

// ---------- pay ----------
export function pay(ctx, { o, upi, qrSvg, token }) {
  const apps = [['GPay', 'tez://upi/pay'], ['PhonePe', 'phonepe://pay'], ['Paytm', 'paytmmp://pay']];
  const qs = upi.slice(upi.indexOf('?'));
  const paid = o.status !== 'awaiting_payment';
  const amount = formatINR(o.total_paise);
  if (paid) {
    const body = html`${head('Payment received', { kicker: `Order ${o.order_no}` })}
<section class="wrap co-done"><p class="t-lead">Thank you. We've received your payment and started on your gift.</p><a class="btn btn-primary" href="/order/${o.order_no}?t=${token}">See your order</a></section>`;
    return page(ctx, { title: `Pay for ${o.order_no}`, body, path: `/pay/${o.order_no}`, noindex: true, styles: STYLES, scripts: ['/js/pay.js'] });
  }
  const body = html`${head(`Pay ${amount} by UPI`, { kicker: `Order ${o.order_no}` })}
<section class="wrap pay">
  <div class="pay-qr">
    <div class="qr" role="img" aria-label="UPI QR code for ${amount}, order ${o.order_no}">${raw(qrSvg)}</div>
    <p class="t-small">Scan with any UPI app. The amount and order number are filled in.</p>
  </div>
  <div class="pay-side">
    <dl class="pay-facts">
      <div><dt>Amount</dt><dd class="pay-amt">${amount}</dd></div>
      <div><dt>Order number</dt><dd>${o.order_no}</dd></div>
    </dl>
    <div class="pay-apps">
      <a class="btn btn-primary btn-block" href="${upi}">Pay with any UPI app</a>
      <div class="pay-app-row">${apps.map(([n, base]) => html`<a class="btn btn-line" href="${base + qs}">${n}</a>`)}</div>
    </div>
    <div class="pay-upi">
      <span class="t-small">Or pay to UPI ID</span>
      <div class="pay-upi-row"><b class="pay-vpa">${ctx.upiId}</b><button type="button" class="btn btn-sand btn-sm" data-copy="${ctx.upiId}" aria-label="Copy UPI ID ${ctx.upiId}">Copy</button></div>
      <span class="t-small">Amount ${amount} · Note: ${o.order_no}</span>
    </div>
  </div>
  <div class="pay-end">
    <a class="btn btn-ink btn-block" href="/order/${o.order_no}?t=${token}">I've paid</a>
    <p class="co-fine">We confirm every payment by hand and message you on WhatsApp, usually within a few hours. If the money has left your account but you hear nothing, send us the UPI reference on <a href="${waLink(ctx, `Hi, I paid for order ${o.order_no}. UPI reference: `)}">WhatsApp</a>.</p>
  </div>
</section>`;
  return page(ctx, { title: `Pay for ${o.order_no}`, body, path: `/pay/${o.order_no}`, noindex: true, styles: STYLES, scripts: ['/js/pay.js'] });
}

// ---------- order status ----------
const STEPS = [
  ['awaiting_payment', 'Order placed', 'We have your order'],
  ['paid', 'Paid', 'We confirm every payment by hand'],
  ['making', 'Being made', 'Made to order in our Palnadu studio'],
  ['packed', 'Checked and packed', 'Looked over by hand before it is packed'],
  ['shipped', 'On the way', 'With the courier'],
  ['delivered', 'Delivered', ''],
];
// Vertical stepper (Astryx Stepper, vertical): every step up to the status is done, the next one is current.
function timeline(o) {
  if (o.status === 'cancelled' || o.status === 'on_hold') return html`<p class="co-alert">This order is ${o.status.replace('_', ' ')}. Message us on WhatsApp for details.</p>`;
  const at = STEPS.findIndex(([k]) => k === o.status);
  return html`<ol class="steps" aria-label="Order progress">${STEPS.map(([k, l, d], i) => {
    const st = i <= at ? 'done' : i === at + 1 ? 'now' : 'todo';
    return html`<li class="step" data-status="${st}"${st === 'now' ? raw(' aria-current="step"') : ''}>
  <span class="step-dot" aria-hidden="true">${st === 'done' ? CHECK : ''}</span>
  <span class="step-txt"><b class="step-l">${l}</b><span class="sr">${st === 'done' ? ' (done)' : st === 'now' ? ' (next)' : ''}</span>${d ? html`<span class="step-d">${d}</span>` : ''}${k === 'shipped' && o.tracking_url && i <= at ? html`<a class="step-a" href="${o.tracking_url}" rel="noopener">Track parcel</a>` : ''}</span>
</li>`;
  })}</ol>`;
}

export function orderPage(ctx, { o, items, token }) {
  const waiting = o.status === 'awaiting_payment';
  const itemsTotal = items.reduce((t, i) => t + i.unit_paise * i.qty, 0);
  const ship = o.total_paise - itemsTotal;
  const body = html`${head(waiting ? 'Thank you. Your order is placed.' : 'Thank you. Your order is confirmed.', { kicker: `Order ${o.order_no}`,
    intro: waiting ? 'We start making it as soon as we see your payment, and we\'ll confirm on WhatsApp.' : 'We\'re making it now and will message you on WhatsApp when it ships.' })}
<section class="wrap co-grid ord">
  <div class="co-main">
    <h2 class="co-sec-h">Status</h2>
    ${timeline(o)}
    ${waiting ? html`<a class="btn btn-primary" href="/pay/${o.order_no}?t=${token}">Back to payment</a>` : ''}
    <p class="co-fine">Keep your order number <b>${o.order_no}</b>. You can check it any time on <a href="/track">Track order</a> with your phone number.</p>
  </div>
  <aside class="co-sum" aria-labelledby="sum-h">
    <h2 class="co-sum-h" id="sum-h">Your order</h2>
    <ul class="sum-lines" role="list">${items.map(i => html`<li class="sum-line"><span class="sum-name">${i.name}${i.personal_text ? html` <span class="muted">“${i.personal_text}”</span>` : ''}<span class="sum-q">Qty ${i.qty}</span></span><b>${formatINR(i.unit_paise * i.qty)}</b></li>`)}</ul>
    <dl class="co-rows">
      ${ship >= 0 ? html`<div class="co-row"><dt>Delivery</dt><dd>${ship ? formatINR(ship) : 'Free'}</dd></div>` : ''}
      <div class="co-row co-total"><dt>Total</dt><dd>${formatINR(o.total_paise)}</dd></div>
    </dl>
    ${o.ship_line1 ? html`<div class="ord-addr"><h3 class="co-sub-h">Delivering to</h3><p class="t-small">${o.ship_name}<br>${o.ship_line1}${o.ship_line2 ? html`, ${o.ship_line2}` : ''}<br>${o.ship_city}${o.ship_state ? html`, ${o.ship_state}` : ''} ${o.ship_pin}</p></div>` : ''}
  </aside>
</section>`;
  return page(ctx, { title: `Order ${o.order_no}`, body, path: `/order/${o.order_no}`, noindex: true, styles: STYLES, scripts: ['/js/order.js'] });
}

// ---------- track ----------
export function track(ctx, { o, error, form = {} } = {}) {
  const bad = error ? raw(' aria-invalid="true" aria-describedby="track-err"') : '';
  const body = html`${head('Track your order', { intro: 'Enter your order number and the WhatsApp number you ordered with.' })}
<section class="wrap trk">
  <form class="co-card trk-form" method="post" action="/track">
    <div class="fld co-fld"><label for="order">Order number</label><input class="inp" id="order" name="order" placeholder="AL1042" autocapitalize="characters" value="${form.order || ''}" required${bad}></div>
    <div class="fld co-fld"><label for="phone">WhatsApp number</label><input class="inp" id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" value="${form.phone || ''}" required${bad}></div>
    ${error ? html`<p class="co-alert" id="track-err" role="alert">${error}</p>` : ''}
    <button class="btn btn-primary btn-block">Show status</button>
  </form>
  ${o ? html`<div class="co-card trk-res"><div class="trk-top"><b>${o.order_no}</b><span>${formatINR(o.total_paise)}</span></div>${timeline(o)}</div>` : ''}
</section>`;
  return page(ctx, { title: 'Track order', body, path: '/track', noindex: !!o, styles: STYLES });
}
