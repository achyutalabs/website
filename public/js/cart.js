// Cart page: lines from localStorage (AL.cart), prices from /api/products. Server re-checks every price at checkout.
(function () {
  var box = document.getElementById('cart'); if (!box) return;
  var free = +box.dataset.free, fee = +box.dataset.fee;
  var lines = box.querySelector('[data-lines]'), empty = box.querySelector('[data-empty]'), sum = box.querySelector('[data-summary]');
  function node(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function render(products, focusKey) {
    var by = {}; products.forEach(function (p) { by[p.sku] = p; });
    var c = AL.cart().filter(function (i) { return by[i.sku]; }); AL.save(c);
    box.classList.remove('is-loading');
    box.classList.toggle('is-empty', !c.length);
    empty.hidden = !!c.length; sum.hidden = !c.length;
    if (!c.length) { lines.innerHTML = ''; lines.hidden = true; if (focusKey) empty.querySelector('a').focus(); return; }
    lines.hidden = false;
    var sub = 0, frag = document.createDocumentFragment();
    c.forEach(function (i, idx) {
      var p = by[i.sku], unit = p.price_paise + (i.text && p.kind === 'ready' ? (window.AL_ADDON || 9900) : 0); sub += unit * i.qty;
      var href = p.slug ? '/p/' + p.slug : null;
      var li = node('li', 'cart-line');
      var media = node(href ? 'a' : 'span', 'cart-img'); if (href) { media.href = href; media.tabIndex = -1; media.setAttribute('aria-hidden', 'true'); }
      var im = node('img'); im.alt = ''; im.width = 240; im.height = 300; im.src = (p.photos || '/img/photo-soon.svg').split(',')[0]; media.appendChild(im);
      var bd = node('div', 'cart-body'), top = node('div', 'cart-top');
      var nm = node(href ? 'a' : 'span', 'cart-name', p.name); if (href) nm.href = href;
      top.appendChild(nm); top.appendChild(node('b', 'cart-price lp', AL.inr(unit * i.qty)));
      bd.appendChild(top);
      bd.appendChild(node('div', 'cart-meta', [i.colour, i.text ? '“' + i.text + '”' : ''].filter(Boolean).join(' · ')));
      if (i.qty > 1) bd.appendChild(node('div', 'cart-unit', AL.inr(unit) + ' each'));
      var ctl = node('div', 'cart-ctl'), q = node('div', 'qty'); q.setAttribute('role', 'group'); q.setAttribute('aria-label', 'Quantity of ' + p.name);
      var less = node('button', null, '−'), more = node('button', null, '+'), out = node('output', null, String(i.qty));
      less.type = more.type = 'button'; less.setAttribute('aria-label', 'Less'); more.setAttribute('aria-label', 'More');
      less.disabled = i.qty <= 1; more.disabled = i.qty >= 10; out.setAttribute('aria-live', 'polite');
      less.dataset.f = idx + '-less'; more.dataset.f = idx + '-more';
      less.onclick = function () { if (i.qty > 1) { i.qty--; AL.save(c); render(products, idx + '-less'); } };
      more.onclick = function () { i.qty = Math.min(10, i.qty + 1); AL.save(c); render(products, idx + '-more'); };
      q.appendChild(less); q.appendChild(out); q.appendChild(more);
      var rm = node('button', 'link-btn', 'Remove'); rm.type = 'button'; rm.setAttribute('aria-label', 'Remove ' + p.name);
      rm.onclick = function () { c.splice(idx, 1); AL.save(c); render(products, 'rm'); };
      ctl.appendChild(q); ctl.appendChild(rm); bd.appendChild(ctl);
      li.appendChild(media); li.appendChild(bd); frag.appendChild(li);
    });
    lines.innerHTML = ''; lines.appendChild(frag);
    var ship = free && sub >= free ? 0 : fee;
    box.querySelector('[data-sub]').textContent = AL.inr(sub);
    box.querySelector('[data-ship]').textContent = ship ? AL.inr(ship) : 'Free';
    box.querySelector('[data-free-note]').textContent = free && fee && sub < free ? 'Add ' + AL.inr(free - sub) + ' more for free delivery.' : '';
    box.querySelector('[data-total]').textContent = AL.inr(sub + ship);
    // Keep keyboard focus on the control that was used (the list is rebuilt on every change).
    if (focusKey) {
      var keep = lines.querySelector('[data-f="' + focusKey + '"]');
      if (keep && keep.disabled) keep = lines.querySelector('[data-f="' + focusKey.replace(/(less|more)$/, function (m) { return m === 'less' ? 'more' : 'less'; }) + '"]');
      if (keep && !keep.disabled) keep.focus();
      else { var first = lines.querySelector('.qty button:not(:disabled), .link-btn'); if (first) first.focus(); }
    }
  }
  fetch('/api/settings').then(function (r) { return r.json(); }).then(function (j) { window.AL_ADDON = j.settings.name_addon_price; return AL.products(); }).then(function (p) { render(p); })
    .catch(function () { lines.innerHTML = ''; lines.appendChild(node('li', 'cart-wait t-body', 'We couldn\'t load your cart. Please refresh the page.')); });
})();
