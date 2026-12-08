(function () {
  var f = document.getElementById('checkout'); if (!f) return;
  var free = +f.dataset.free, fee = +f.dataset.fee, sumBox = f.querySelector('[data-summary]'), err = f.querySelector('[data-error]'), btn = f.querySelector('[data-pay]');
  var c = AL.cart();
  if (!c.length) { location.href = '/cart'; return; }
  var saved = {}; try { saved = JSON.parse(localStorage.getItem('al_addr') || '{}'); } catch (e) {}
  ['pin', 'name', 'line1', 'line2', 'city', 'state', 'whatsapp', 'email'].forEach(function (k) { if (saved[k]) f[k].value = saved[k]; });
  Promise.all([AL.products(), fetch('/api/settings').then(function (r) { return r.json(); })]).then(function (r) {
    var by = {}; r[0].forEach(function (p) { by[p.sku] = p; }); var addon = r[1].settings.name_addon_price, sub = 0;
    var html = c.map(function (i) { var p = by[i.sku]; if (!p) return ''; var u = p.price_paise + (i.text && p.kind === 'ready' ? addon : 0); sub += u * i.qty; return '<div class="row"><span>' + esc(p.name) + (i.text ? ' “' + esc(i.text) + '”' : '') + ' × ' + i.qty + '</span><b>' + AL.inr(u * i.qty) + '</b></div>'; }).join('');
    var ship = free && sub >= free ? 0 : fee;
    sumBox.innerHTML = html + '<div class="row"><span>Delivery</span><b>' + (ship ? AL.inr(ship) : 'Free') + '</b></div><div class="row total"><span>Total</span><b>' + AL.inr(sub + ship) + '</b></div>';
    btn.textContent = 'Pay ' + AL.inr(sub + ship) + ' by UPI';
  });
  f.pin.addEventListener('input', function () {
    var v = f.pin.value.replace(/\D/g, ''); if (v.length !== 6) return;
    fetch('https://api.postalpincode.in/pincode/' + v).then(function (r) { return r.json(); }).then(function (j) {
      var po = j && j[0] && j[0].PostOffice && j[0].PostOffice[0]; if (!po) return;
      if (!f.city.value) f.city.value = po.District; if (!f.state.value) f.state.value = po.State;
    }).catch(function () {});
  });
  var NAMES = { name: 'your name', whatsapp: 'a 10-digit WhatsApp number', pin: 'a 6-digit PIN code', address: 'your address', city: 'the city', email: 'a valid email', gstin: 'a valid GSTIN', items: 'at least one item' };
  f.addEventListener('submit', function (e) {
    e.preventDefault(); err.hidden = true; btn.disabled = true;
    var addr = { pin: f.pin.value.trim(), name: f.name.value.trim(), line1: f.line1.value.trim(), line2: f.line2.value.trim(), city: f.city.value.trim(), state: f.state.value.trim() };
    var body = { name: addr.name, whatsapp: f.whatsapp.value, email: f.email.value.trim(), address: addr, gift_message: f.gift_message.value, hide_price: f.hide_price.checked,
      company: f.company.value, gstin: f.gstin.value.trim(), items: c.map(function (i) { return { sku: i.sku, qty: i.qty, personal_text: i.text, options: i.colour ? { colour: i.colour } : undefined }; }) };
    localStorage.setItem('al_addr', JSON.stringify(Object.assign({ whatsapp: f.whatsapp.value, email: f.email.value }, addr)));
    fetch('/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (r) {
        if (r.ok) { AL.save([]); location.href = r.j.pay_url; return; }
        var f2 = (r.j.fields || []).map(function (x) { return NAMES[x] || (x.indexOf('unavailable') === 0 ? 'an item that is no longer available (remove it from the cart)' : x.indexOf('name_text') === 0 ? 'the name on an item (check its length)' : x); });
        err.textContent = 'Please check ' + f2.join(', ') + '.'; err.hidden = false; btn.disabled = false;
      }).catch(function () { err.textContent = 'Something went wrong. Please try again, or message us on WhatsApp.'; err.hidden = false; btn.disabled = false; });
  });
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
})();
