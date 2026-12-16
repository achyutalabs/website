// Checkout: summary from the cart, field checks that mirror src/orders.js, then POST /api/orders and go to the pay page.
// Field states follow Astryx TextInput: errors appear after the first submit, under the field (aria-invalid + message),
// and clear as soon as the value is fixed. The pay button is disabled and busy while the order is being placed.
(function () {
  var f = document.getElementById('checkout'); if (!f) return;
  var free = +f.dataset.free, fee = +f.dataset.fee, sumBox = f.querySelector('[data-summary]'), err = f.querySelector('[data-error]'), btn = f.querySelector('[data-pay]');
  var c = AL.cart();
  if (!c.length) { location.href = '/cart'; return; }
  var el = function (k) { return f.elements[k]; };
  var saved = {}; try { saved = JSON.parse(localStorage.getItem('al_addr') || '{}'); } catch (e) {}
  ['pin', 'name', 'line1', 'line2', 'city', 'state', 'whatsapp', 'email'].forEach(function (k) { if (saved[k]) el(k).value = saved[k]; });
  var payLabel = 'Pay by UPI';

  Promise.all([AL.products(), fetch('/api/settings').then(function (r) { return r.json(); })]).then(function (r) {
    var by = {}; r[0].forEach(function (p) { by[p.sku] = p; }); var addon = r[1].settings.name_addon_price, sub = 0;
    var rows = c.map(function (i) {
      var p = by[i.sku]; if (!p) return '';
      var u = p.price_paise + (i.text && p.kind === 'ready' ? addon : 0); sub += u * i.qty;
      var meta = [i.colour ? esc(i.colour) : '', i.text ? '“' + esc(i.text) + '”' : ''].filter(Boolean).join(' · ');
      return '<li class="sum-line"><img src="' + esc((p.photos || '/img/photo-soon.svg').split(',')[0]) + '" alt="" width="56" height="70" loading="lazy">' +
        '<span class="sum-name">' + esc(p.name) + (meta ? '<span class="sum-q">' + meta + '</span>' : '') + '<span class="sum-q">Qty ' + i.qty + '</span></span><b>' + AL.inr(u * i.qty) + '</b></li>';
    }).join('');
    var ship = free && sub >= free ? 0 : fee;
    sumBox.innerHTML = '<ul class="sum-lines" role="list">' + rows + '</ul><dl class="co-rows"><div class="co-row"><dt>Items</dt><dd>' + AL.inr(sub) + '</dd></div>' +
      '<div class="co-row"><dt>Delivery</dt><dd>' + (ship ? AL.inr(ship) : 'Free') + '</dd></div><div class="co-row co-total"><dt>Total</dt><dd>' + AL.inr(sub + ship) + '</dd></div></dl>' +
      (free && fee && sub < free ? '<p class="co-note">Add ' + AL.inr(free - sub) + ' more for free delivery.</p>' : '');
    payLabel = 'Pay ' + AL.inr(sub + ship) + ' by UPI';
    if (!busy) btn.textContent = payLabel;
  }).catch(function () { sumBox.innerHTML = '<p class="t-small">We couldn\'t load your cart. Please refresh the page.</p>'; });

  el('pin').addEventListener('input', function () {
    var v = el('pin').value.replace(/\D/g, ''); if (v.length !== 6) return;
    fetch('https://api.postalpincode.in/pincode/' + v).then(function (r) { return r.json(); }).then(function (j) {
      var po = j && j[0] && j[0].PostOffice && j[0].PostOffice[0]; if (!po) return;
      if (!el('city').value) el('city').value = po.District; if (!el('state').value) el('state').value = po.State;
      if (tried) check('city');
    }).catch(function () {});
  });
  var count = f.querySelector('[data-count]'), msg = el('gift_message');
  msg.addEventListener('input', function () { count.textContent = msg.value.length + ' / 300'; });

  // Same rules as validateCheckout in src/orders.js.
  var v = function (k) { return el(k).value.trim(); };
  var RULES = {
    pin: [function () { return /^[1-9]\d{5}$/.test(v('pin')); }, 'Enter a 6-digit PIN code'],
    name: [function () { return v('name').length >= 2 && v('name').length <= 80; }, 'Enter the full name of the person receiving it'],
    line1: [function () { return v('line1').length >= 3 && v('line1').length <= 200; }, 'Enter the house, street and area'],
    city: [function () { return v('city').length >= 2; }, 'Enter the city'],
    whatsapp: [function () { return /^[6-9]\d{9}$/.test(v('whatsapp').replace(/^(\+?91)/, '').replace(/\D/g, '')); }, 'Enter a 10-digit mobile number, like 98765 43210'],
    email: [function () { return !v('email') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email')); }, 'Enter a valid email, or leave it empty'],
    gstin: [function () { return !v('gstin') || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v('gstin').toUpperCase()); }, 'Enter a 15-character GSTIN, or leave it empty'],
  };
  var SERVER = { address: 'line1' }; // server field name -> input id
  var tried = false, busy = false;
  function show(k, text) {
    var input = el(k), line = f.querySelector('[data-err-for="' + k + '"]');
    if (text) { input.setAttribute('aria-invalid', 'true'); line.textContent = text; line.hidden = false; }
    else { input.removeAttribute('aria-invalid'); line.textContent = ''; line.hidden = true; }
  }
  function check(k) { var ok = RULES[k][0](); show(k, ok ? '' : RULES[k][1]); return ok; }
  Object.keys(RULES).forEach(function (k) {
    var re = function () { if (tried || el(k).getAttribute('aria-invalid')) check(k); };
    el(k).addEventListener('input', function () { if (el(k).getAttribute('aria-invalid')) check(k); });
    el(k).addEventListener('blur', re);
  });
  function firstBad(keys) {
    var k = keys[0]; if (!k) return;
    if (k === 'gstin') f.querySelector('[data-gst]').open = true;
    // Focus without letting the sticky header cover the field.
    var input = el(k), hdr = document.querySelector('.hdr'), off = (hdr ? hdr.offsetHeight : 0) + 24;
    input.focus({ preventScroll: true });
    var box = input.closest('.fld') || input, y = box.getBoundingClientRect().top + window.scrollY - off;
    window.scrollTo({ top: Math.max(0, y), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function setBusy(on) {
    busy = on; btn.disabled = on;
    if (on) { btn.setAttribute('aria-busy', 'true'); btn.textContent = 'Placing your order…'; }
    else { btn.removeAttribute('aria-busy'); btn.textContent = payLabel; }
  }
  function alertMsg(text) { err.textContent = text; err.hidden = !text; }

  var NAMES = { items: 'at least one item' };
  f.addEventListener('submit', function (e) {
    e.preventDefault(); if (busy) return;
    tried = true; alertMsg('');
    var bad = Object.keys(RULES).filter(function (k) { return !check(k); });
    if (bad.length) { alertMsg(bad.length === 1 ? 'Please check the highlighted field.' : 'Please check the ' + bad.length + ' highlighted fields.'); firstBad(bad); return; }
    setBusy(true);
    var addr = { pin: v('pin'), name: v('name'), line1: v('line1'), line2: v('line2'), city: v('city'), state: v('state') };
    var body = { name: addr.name, whatsapp: el('whatsapp').value, email: v('email'), address: addr, gift_message: msg.value, hide_price: el('hide_price').checked,
      company: el('company').value, gstin: v('gstin'), items: c.map(function (i) { return { sku: i.sku, qty: i.qty, personal_text: i.text, options: i.colour ? { colour: i.colour } : undefined }; }) };
    localStorage.setItem('al_addr', JSON.stringify(Object.assign({ whatsapp: el('whatsapp').value, email: el('email').value }, addr)));
    fetch('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (r) {
        if (r.ok) { AL.save([]); location.href = r.j.pay_url; return; }
        var fields = r.j.fields || [], inputs = [], other = [];
        fields.forEach(function (x) {
          var k = SERVER[x] || x;
          if (RULES[k]) { show(k, RULES[k][1]); inputs.push(k); return; }
          other.push(NAMES[x] || (x.indexOf('unavailable') === 0 ? 'an item that is no longer available (remove it from the cart)' : x.indexOf('name_text') === 0 ? 'the name on an item (check its length)' : x));
        });
        alertMsg(other.length ? 'Please check ' + other.join(', ') + '.' : 'Please check the highlighted fields.');
        setBusy(false); firstBad(inputs);
      }).catch(function () { alertMsg('Something went wrong. Please try again, or message us on WhatsApp.'); setBusy(false); });
  });
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
})();
