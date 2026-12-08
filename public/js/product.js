(function () {
  var root = document.querySelector('[data-product]'); if (!root) return;
  var p = JSON.parse(root.dataset.product), colour = (root.querySelector('.swatch.is-on') || {}).dataset;
  colour = colour ? colour.colour : '';
  root.querySelectorAll('.swatch').forEach(function (b) {
    b.addEventListener('click', function () {
      root.querySelectorAll('.swatch').forEach(function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('is-on'); b.setAttribute('aria-pressed', 'true'); colour = b.dataset.colour;
      var n = root.querySelector('[data-colour-name]'); if (n) n.textContent = colour;
      var v = p.variants && p.variants[colour], im = root.querySelector('.pdp-media img');
      if (im) { if (!im.dataset.orig) im.dataset.orig = im.src; im.src = v || im.dataset.orig; im.alt = p.name + (v ? ' in ' + colour : ''); }
      var wa = root.querySelector('.al-btn-whatsapp');
      if (wa && wa.dataset.msg) wa.href = wa.href.split('?')[0] + '?text=' + encodeURIComponent(wa.dataset.msg + ' in ' + colour + ' (' + p.sku + ').');
    });
  });
  var btn = root.querySelector('[data-add]'); if (!btn) return;
  btn.addEventListener('click', function () {
    var t = root.querySelector('#ptext'), text = t ? t.value.trim() : '';
    var spell = root.querySelector('#spell');
    if (p.kind === 'name' && !text) { t.focus(); t.setCustomValidity('Please type the name to print.'); t.reportValidity(); return; }
    if (text && spell && !spell.checked) { spell.focus(); alertBox('Please tick “I’ve checked the spelling” first.'); return; }
    AL.add({ sku: p.sku, colour: colour, text: text || undefined });
    btn.textContent = 'Added ✓'; setTimeout(function () { location.href = '/cart'; }, 350);
  });
  function alertBox(msg) { var e = root.querySelector('.custom .err'); if (!e) { e = document.createElement('p'); e.className = 'err'; root.querySelector('.custom').appendChild(e); } e.textContent = msg; }
})();
