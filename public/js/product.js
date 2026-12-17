// Product page: colour swatches (label, photo variant, WhatsApp text), name field, add to cart.
(function () {
  var root = document.querySelector('[data-product]'); if (!root) return;
  var p = JSON.parse(root.dataset.product), colour = (root.querySelector('.swatch.is-on') || {}).dataset;
  colour = colour ? colour.colour : '';
  root.querySelectorAll('.swatch').forEach(function (b) {
    b.addEventListener('click', function () {
      root.querySelectorAll('.swatch').forEach(function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('is-on'); b.setAttribute('aria-pressed', 'true'); colour = b.dataset.colour;
      var n = root.querySelector('[data-colour-name]'); if (n) n.textContent = colour;
      var v = p.variants && p.variants[colour], gal = root.querySelector('[data-gallery]'), im = root.querySelector('.pdp-media img, .pdp-gal .gal-slide img');
      if (im) { if (!im.dataset.orig) im.dataset.orig = im.src; im.src = v || im.dataset.orig; im.alt = p.name + (v ? ' in ' + colour : ''); }
      if (v && gal && gal.go) gal.go(0);
      var wa = root.querySelector('[data-wa]');
      if (wa && wa.dataset.msg) wa.href = wa.href.split('?')[0] + '?text=' + encodeURIComponent(wa.dataset.msg + ' in ' + colour + ' (' + p.sku + ').');
    });
  });
  var btn = root.querySelector('[data-add]'); if (!btn) return;
  var t = root.querySelector('#ptext'), spell = root.querySelector('#spell');
  if (t) t.addEventListener('input', function () { t.setCustomValidity(''); t.removeAttribute('aria-invalid'); });
  if (spell) spell.addEventListener('change', function () { alertBox(''); });
  btn.addEventListener('click', function () {
    var text = t ? t.value.trim() : '';
    if (p.kind === 'name' && !text) { t.focus(); t.setAttribute('aria-invalid', 'true'); t.setCustomValidity('Please type the name to print.'); t.reportValidity(); return; }
    if (text && spell && !spell.checked) { spell.focus(); alertBox('Please tick “I’ve checked the spelling” first.'); return; }
    var item = { sku: p.sku, colour: colour, text: text || undefined }, label = btn.innerHTML;
    if (AL.addAndShow) { AL.addAndShow(item); btn.textContent = 'Added'; setTimeout(function () { btn.innerHTML = label; }, 1500); }
    else { AL.add(item); btn.disabled = true; btn.textContent = 'Added'; setTimeout(function () { location.href = '/cart'; }, 350); }
  });
  function alertBox(msg) {
    var box = root.querySelector('.custom'); if (!box) return;
    var e = box.querySelector('.err');
    if (!e) { if (!msg) return; e = document.createElement('p'); e.className = 'err'; e.setAttribute('role', 'alert'); box.appendChild(e); }
    e.textContent = msg;
  }
})();
