// Site shell (every page): slide-in bag, quick add on cards, header dropdowns, search pop-up.
// Needs app.js (window.AL). Without JS the links still work: bag -> /cart, search -> /shop?focus=search.
(function () {
  var AL = window.AL; if (!AL) return;
  var products = null;
  function loadProducts() { if (!products) products = AL.products().catch(function () { products = null; return []; }); return products; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function openModal(d) { if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); } document.documentElement.style.overflow = 'hidden'; }
  function closeModal(d) { if (d.open) { if (d.close) d.close(); else d.removeAttribute('open'); } }
  function bindClose(d) {
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-bag-close],[data-search-close]')) closeModal(d); });
    d.addEventListener('close', function () { document.documentElement.style.overflow = ''; });
  }

  // ---------- bag drawer ----------
  var bag = document.querySelector('[data-bag]');
  var free = bag ? +bag.dataset.free : 0, addon = bag ? +bag.dataset.addon : 0;
  function unit(p, i) { return p.price_paise + (i.text && p.kind === 'ready' ? addon : 0); }
  function renderBag() {
    if (!bag) return Promise.resolve();
    return loadProducts().then(function (list) {
      var by = {}; list.forEach(function (p) { by[p.sku] = p; });
      var c = AL.cart().filter(function (i) { return by[i.sku]; });
      var lines = bag.querySelector('[data-bag-lines]'), sub = 0;
      lines.innerHTML = '';
      c.forEach(function (i, idx) {
        var p = by[i.sku], u = unit(p, i); sub += u * i.qty;
        var li = el('li', 'bag-line'), im = el('img'); im.src = (p.photos || '/img/photo-soon.svg').split(',')[0]; im.alt = ''; im.width = 76; im.height = 96;
        var bd = el('div'), top = el('div', 'bag-line-top'), nm = el('a', null, p.name); nm.href = '/p/' + p.slug;
        top.appendChild(nm); top.appendChild(el('b', null, AL.inr(u * i.qty)));
        bd.appendChild(top);
        var meta = [i.colour, i.text ? '“' + i.text + '”' : ''].filter(Boolean).join(' · '); if (meta) bd.appendChild(el('div', 'bag-meta', meta));
        var ctl = el('div', 'bag-ctl'), st = el('div', 'stepper'); st.setAttribute('role', 'group'); st.setAttribute('aria-label', 'Quantity of ' + p.name);
        var less = el('button', null, '−'), out = el('output', null, String(i.qty)), more = el('button', null, '+');
        less.type = more.type = 'button'; less.setAttribute('aria-label', 'One less'); more.setAttribute('aria-label', 'One more');
        less.disabled = i.qty <= 1; more.disabled = i.qty >= 10;
        less.onclick = function () { change(idx, -1, 'less'); }; more.onclick = function () { change(idx, 1, 'more'); };
        less.dataset.k = idx + 'less'; more.dataset.k = idx + 'more';
        st.appendChild(less); st.appendChild(out); st.appendChild(more);
        var rm = el('button', 'bag-rm', 'Remove'); rm.type = 'button'; rm.setAttribute('aria-label', 'Remove ' + p.name); rm.onclick = function () { remove(idx); };
        ctl.appendChild(st); ctl.appendChild(rm); bd.appendChild(ctl);
        li.appendChild(im); li.appendChild(bd); lines.appendChild(li);
      });
      var n = c.reduce(function (t, i) { return t + i.qty; }, 0);
      bag.querySelector('[data-bag-title]').textContent = n ? 'Your bag · ' + n + (n > 1 ? ' items' : ' item') : 'Your bag';
      bag.querySelector('[data-bag-empty]').hidden = !!c.length;
      bag.querySelector('[data-bag-foot]').hidden = !c.length;
      bag.querySelector('[data-bag-sub]').textContent = AL.inr(sub);
      bag.querySelector('[data-bag-free]').textContent = !c.length || !free ? '' : sub >= free ? 'Your order gets free delivery.' : 'You are ' + AL.inr(free - sub) + ' away from free delivery.';
      return c;
    });
  }
  function change(idx, d, k) {
    var c = AL.cart(); if (!c[idx]) return;
    c[idx].qty = Math.max(1, Math.min(10, c[idx].qty + d)); AL.save(c);
    renderBag().then(function () { var b = bag.querySelector('[data-k="' + idx + k + '"]'); if (b && !b.disabled) b.focus(); });
  }
  function remove(idx) { var c = AL.cart(); c.splice(idx, 1); AL.save(c); renderBag().then(function () { bag.querySelector('[data-bag-close]').focus(); }); }
  function showBag() {
    if (!bag) { location.href = '/cart'; return; }
    bag.querySelector('[data-bag-pick]').hidden = true; bag.querySelector('[data-bag-body]').hidden = false;
    renderBag().then(function () { openModal(bag); });
  }
  AL.openBag = showBag;
  // AL.addAndShow: add, then slide the bag in.
  AL.addAndShow = function (item) { AL.add(item); showBag(); };
  if (bag) bindClose(bag);
  var bagLink = document.querySelector('[data-bag-open]');
  if (bagLink && bag) bagLink.addEventListener('click', function (e) { e.preventDefault(); showBag(); });

  // ---------- quick add ----------
  function pick(q) {
    // A gift with colours to choose: show a small chooser inside the drawer first.
    var box = bag.querySelector('[data-bag-pick]'), chosen = q.colours[0][0];
    box.innerHTML = '';
    var im = el('img', 'bag-pick-img'); im.src = q.img; im.alt = ''; box.appendChild(im);
    box.appendChild(el('h3', 'bag-pick-t', q.name));
    box.appendChild(el('p', 'bag-row', AL.inr(q.price)));
    var lbl = el('p', 'lbl'); lbl.textContent = 'Colour: '; var cn = el('span', null, chosen); lbl.appendChild(cn); box.appendChild(lbl);
    var sw = el('div', 'swatches'); sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Colour');
    q.colours.forEach(function (c, i) {
      var b = el('button', 'sw'); b.type = 'button'; b.setAttribute('aria-pressed', i ? 'false' : 'true'); b.setAttribute('style', c[1]);
      b.appendChild(el('i')); b.appendChild(document.createTextNode(c[0]));
      b.onclick = function () { sw.querySelectorAll('.sw').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); chosen = c[0]; cn.textContent = c[0]; };
      sw.appendChild(b);
    });
    box.appendChild(sw);
    var acts = el('div', 'btns'), add = el('button', 'btn btn-primary btn-block', 'Add to bag'), more = el('a', 'link', 'See full details');
    add.type = 'button'; more.href = '/p/' + q.slug;
    add.onclick = function () { AL.add({ sku: q.sku, colour: chosen }); box.hidden = true; bag.querySelector('[data-bag-body]').hidden = false; bag.querySelector('[data-bag-foot]').hidden = false; renderBag().then(function () { bag.querySelector('[data-bag-close]').focus(); }); };
    acts.appendChild(add); acts.appendChild(more); box.appendChild(acts);
    bag.querySelector('[data-bag-title]').textContent = 'Choose a colour';
    bag.querySelector('[data-bag-body]').hidden = true; bag.querySelector('[data-bag-foot]').hidden = true; box.hidden = false;
    openModal(bag); add.focus();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-quick]'); if (!b) return;
    e.preventDefault();
    var q; try { q = JSON.parse(b.dataset.quick); } catch (x) { return; }
    if (!bag) { location.href = '/p/' + q.slug; return; }
    if (q.colours.length > 1) pick(q);
    else AL.addAndShow({ sku: q.sku, colour: q.colours[0] ? q.colours[0][0] : '' });
  });

  // ---------- header dropdowns ----------
  document.querySelectorAll('[data-mega]').forEach(function (m) {
    var btn = m.querySelector('.nav-caret');
    function set(open) { m.classList.toggle('is-open', open); m.classList.toggle('is-closed', !open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
    btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
    m.addEventListener('mouseleave', function () { m.classList.remove('is-open', 'is-closed'); btn.setAttribute('aria-expanded', 'false'); });
    m.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); btn.focus(); } });
    m.addEventListener('focusout', function (e) { if (!m.contains(e.relatedTarget)) { m.classList.remove('is-open', 'is-closed'); btn.setAttribute('aria-expanded', 'false'); } });
  });

  // ---------- search pop-up ----------
  var srch = document.querySelector('[data-search]');
  if (srch) {
    bindClose(srch);
    var inp = srch.querySelector('input'), out = srch.querySelector('[data-search-out]'), popular = out.innerHTML, t;
    var SYN = { amma: 'mother', mom: 'mother', mum: 'mother', mummy: 'mother', maa: 'mother', nanna: 'father', dad: 'father', papa: 'father', appa: 'father',
      wife: 'her', girlfriend: 'her', sister: 'her', husband: 'him', boyfriend: 'him', brother: 'him', office: 'desk', work: 'desk', home: 'decor', keychain: 'key', toy: 'fidget' };
    function run() {
      var q = inp.value.trim().toLowerCase();
      if (q.length < 2) { out.innerHTML = popular; return; }
      loadProducts().then(function (list) {
        var words = q.replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1 && ['gift', 'gifts', 'for', 'a', 'the'].indexOf(w) < 0; });
        var hits = list.filter(function (p) {
          var hay = (p.name + ' ' + (p.hook || '') + ' ' + (p.category || '') + ' ' + (p.recipients || '') + ' ' + (p.occasions || '') + ' ' + (p.colours || '')).toLowerCase();
          return words.every(function (w) { return hay.indexOf(SYN[w] || w) >= 0 || hay.indexOf(w) >= 0; });
        });
        out.innerHTML = '';
        if (!hits.length) { out.appendChild(el('p', 't-body', 'Nothing matches “' + inp.value.trim() + '” yet. Try another word, or ask us on WhatsApp: we may be able to make it.')); out.insertAdjacentHTML('beforeend', popular); return; }
        out.appendChild(el('p', 'mega-h', hits.length + (hits.length > 1 ? ' gifts' : ' gift')));
        var ul = el('ul', 'srch-res');
        hits.slice(0, 6).forEach(function (p) {
          var li = el('li'), a = el('a'); a.href = '/p/' + p.slug;
          var im = el('img'); im.src = (p.photos || '/img/photo-soon.svg').split(',')[0]; im.alt = ''; im.loading = 'lazy';
          a.appendChild(im); a.appendChild(el('b', null, p.name)); a.appendChild(el('span', null, p.kind === 'ready' && p.price_paise ? AL.inr(p.price_paise) : 'Price on WhatsApp'));
          li.appendChild(a); ul.appendChild(li);
        });
        out.appendChild(ul);
        var all = el('a', 'link srch-all', 'See all results'); all.href = '/shop?q=' + encodeURIComponent(inp.value.trim()); out.appendChild(all);
      });
    }
    inp.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 120); });
    document.querySelectorAll('[data-search-open]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); loadProducts(); openModal(srch); inp.focus(); inp.select(); });
    });
  }
})();

// Shop filter/sort dropdowns: one open at a time, close on outside click or Esc.
(() => {
  const dds = [...document.querySelectorAll('.shop-dd')];
  if (!dds.length) return;
  dds.forEach(d => d.addEventListener('toggle', () => { if (d.open) dds.forEach(o => o !== d && (o.open = false)); }));
  document.addEventListener('click', e => dds.forEach(d => d.open && !d.contains(e.target) && (d.open = false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') dds.forEach(d => { if (d.open) { d.open = false; d.querySelector('summary').focus(); } }); });
})();
