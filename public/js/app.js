// Shared: cart in localStorage, cart badge, money format, radio chips.
(function () {
  var KEY = 'al_cart_v1';
  var AL = window.AL = {
    cart: function () { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } },
    save: function (c) { localStorage.setItem(KEY, JSON.stringify(c)); AL.badge(); },
    add: function (item) {
      var c = AL.cart(), same = c.find(function (i) { return i.sku === item.sku && i.colour === item.colour && (i.text || '') === (item.text || ''); });
      if (same) same.qty = Math.min(10, same.qty + (item.qty || 1)); else c.push(Object.assign({ qty: 1 }, item));
      AL.save(c);
    },
    badge: function () {
      var n = AL.cart().reduce(function (t, i) { return t + i.qty; }, 0);
      document.querySelectorAll('[data-cart-count]').forEach(function (b) { b.textContent = n; b.hidden = !n; });
    },
    inr: function (p) { var r = Math.round(p) / 100; return '₹' + r.toLocaleString('en-IN', { maximumFractionDigits: 2 }); },
    products: function () { return fetch('/api/products').then(function (r) { return r.json(); }).then(function (j) { return j.products; }); },
  };
  AL.badge();
  var over = document.querySelector('[data-over]');
  if (over) { var solid = function () { over.classList.toggle('is-solid', window.scrollY > 40 || !!document.querySelector('.menu[open]')); }; solid(); window.addEventListener('scroll', solid, { passive: true }); document.addEventListener('toggle', solid, true); }
  document.addEventListener('change', function (e) {
    var r = e.target; if (r.type !== 'radio' || !r.closest('.al-chips-row')) return;
    r.closest('.al-chips-row').querySelectorAll('.al-chip').forEach(function (c) { c.classList.toggle('is-on', c.contains(document.querySelector('input[name="' + r.name + '"]:checked'))); });
  });
})();
