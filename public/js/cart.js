(function () {
  var box = document.getElementById('cart'); if (!box) return;
  var free = +box.dataset.free, fee = +box.dataset.fee;
  function render(products) {
    var by = {}; products.forEach(function (p) { by[p.sku] = p; });
    var c = AL.cart().filter(function (i) { return by[i.sku]; }); AL.save(c);
    var lines = box.querySelector('[data-lines]');
    box.querySelector('[data-empty]').hidden = !!c.length; box.querySelector('[data-summary]').hidden = !c.length;
    if (!c.length) { lines.innerHTML = ''; return; }
    var sub = 0, frag = document.createDocumentFragment();
    c.forEach(function (i, idx) {
      var p = by[i.sku], unit = p.price_paise + (i.text && p.kind === 'ready' ? (window.AL_ADDON || 9900) : 0); sub += unit * i.qty;
      var el = document.createElement('div'); el.className = 'cart-line';
      el.innerHTML = '<img alt=""><div><b></b><div class="muted small"></div><div class="qty"><button type="button" aria-label="Less">−</button><span></span><button type="button" aria-label="More">+</button></div> <button type="button" class="link-btn">Remove</button></div><b class="lp"></b>';
      el.querySelector('img').src = (p.photos || '/img/photo-soon.svg').split(',')[0];
      el.querySelector('b').textContent = p.name;
      el.querySelector('.muted').textContent = [i.colour, i.text ? '“' + i.text + '”' : ''].filter(Boolean).join(' · ');
      el.querySelector('.qty span').textContent = i.qty;
      el.querySelector('.lp').textContent = AL.inr(unit * i.qty);
      var b = el.querySelectorAll('.qty button');
      b[0].onclick = function () { i.qty > 1 ? i.qty-- : c.splice(idx, 1); AL.save(c); render(products); };
      b[1].onclick = function () { i.qty = Math.min(10, i.qty + 1); AL.save(c); render(products); };
      el.querySelector('.link-btn').onclick = function () { c.splice(idx, 1); AL.save(c); render(products); };
      frag.appendChild(el);
    });
    lines.innerHTML = ''; lines.appendChild(frag);
    var ship = free && sub >= free ? 0 : fee;
    box.querySelector('[data-sub]').textContent = AL.inr(sub);
    box.querySelector('[data-ship]').textContent = ship ? AL.inr(ship) : 'Free';
    box.querySelector('[data-free-note]').textContent = free && sub < free ? 'Add ' + AL.inr(free - sub) + ' more for free delivery.' : '';
    box.querySelector('[data-total]').textContent = AL.inr(sub + ship);
  }
  fetch('/api/settings').then(function (r) { return r.json(); }).then(function (j) { window.AL_ADDON = j.settings.name_addon_price; return AL.products(); }).then(render);
})();
