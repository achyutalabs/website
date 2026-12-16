// Figurine preview flow: choose -> photo -> preview (30 s) -> up to N free changes -> approve -> WhatsApp.
(function () {
  var f = document.getElementById('fig'); if (!f) return;
  var AT = { choose: 0, wait: 1, preview: 1, order: 2 };
  var steps = document.querySelectorAll('[data-steps] li');
  var mark = function (s) {
    steps.forEach(function (li, i) {
      var at = AT[s] || 0;
      if (i === at) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      li.classList.toggle('is-done', i < at);
    });
  };
  var step = function (s) {
    f.querySelectorAll('[data-step]').forEach(function (d) { d.hidden = d.dataset.step !== s; }); mark(s);
    if (s !== 'choose') { var top = (document.querySelector('[data-steps]') || f).getBoundingClientRect().top + window.scrollY - 100; window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }
  };
  var err = f.querySelector('[data-error]'), cerr = f.querySelector('[data-change-error]');
  var photo = null, id = f.dataset.preview || null, left = +f.dataset.changes, phone = '', tsToken = '';
  var showErr = function (m, el) {
    el = el || err; el.textContent = m; el.hidden = !m;
    if (m) { var r = el.getBoundingClientRect(); if (r.top < 80 || r.bottom > window.innerHeight) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  };
  var MSG = { daily_cap: 'We’ve made all the previews we can for today. Please try again tomorrow, or message us on WhatsApp.', device_cap: 'You’ve made today’s free previews on this device. Come back tomorrow, or message us on WhatsApp.',
    image_service: 'The preview service is busy. Please try again in a minute.', bad_photo: 'Please use a JPG, PNG or WebP photo.', robot: 'Please complete the check above and try again.', not_configured: 'Previews are not switched on yet. Please message us on WhatsApp with your photo.' };

  // Turnstile (only when a site key is set)
  if (f.dataset.siteKey) {
    var s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=alTs'; s.async = true;
    window.alTs = function () { window.turnstile.render(f.querySelector('[data-turnstile]'), { sitekey: f.dataset.siteKey, size: 'flexible', callback: function (t) { tsToken = t; } }); };
    document.head.appendChild(s);
  }

  // Shrink the photo in the browser to 1024 px JPEG: faster upload, cheaper preview.
  f.querySelector('#photo').addEventListener('change', function (e) {
    var file = e.target.files[0]; if (!file) return;
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var k = Math.min(1, 1024 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      photo = c.toDataURL('image/jpeg', 0.86); URL.revokeObjectURL(url);
      f.querySelector('[data-up]').classList.add('has-file');
      var th = f.querySelector('[data-photo-thumb]'); th.src = photo; th.hidden = false;
      f.querySelector('[data-photo-label]').textContent = 'Photo added. Tap to change';
      showErr('');
    };
    img.onerror = function () { showErr(MSG.bad_photo); };
    img.src = url;
  });

  function post(path, body) {
    return fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); });
  }
  function showPreview(src, changesLeft) {
    f.querySelector('[data-preview-img]').src = src; left = changesLeft; step('preview');
    f.querySelector('[data-left]').textContent = left + ' free change' + (left === 1 ? '' : 's') + ' left';
    f.querySelector('[data-more]').hidden = left > 0; f.querySelector('[data-change]').hidden = left <= 0;
    f.querySelector('[data-phone-fld]').hidden = !!phone || left <= 0;
    if (id && location.pathname.indexOf('/figurines/p/') !== 0) history.replaceState(null, '', '/figurines/p/' + id);
  }

  f.addEventListener('submit', function (e) {
    e.preventDefault(); showErr('');
    if (!photo) return showErr('Please add a photo first.');
    if (!f.querySelector('#consent').checked) return showErr('Please confirm you have permission to use this photo.');
    step('wait');
    post('/api/figurine/preview', { who: f.who.value, style: f.style.value, height: f.height.value, photo: photo, consent: true, turnstile: tsToken })
      .then(function (r) { if (!r.ok) { step('choose'); return showErr(MSG[r.j.error] || 'Something went wrong. Please try again.'); } id = r.j.id; showPreview(r.j.image, r.j.changes_left); })
      .catch(function () { step('choose'); showErr('No connection. Please try again.'); });
  });

  f.querySelectorAll('[data-quick]').forEach(function (b) { b.addEventListener('click', function () { var n = f.querySelector('#note'); n.value = (n.value ? n.value + ', ' : '') + 'change the ' + b.dataset.quick.toLowerCase() + ': '; n.focus(); }); });
  f.querySelector('[data-change]').addEventListener('click', function () {
    var note = f.querySelector('#note').value.trim(), wa = f.querySelector('#fwa').value.replace(/\D/g, '').slice(-10);
    showErr('', cerr);
    if (!phone && !/^[6-9]\d{9}$/.test(wa)) { f.querySelector('#fwa').focus(); return showErr('Please add your 10-digit WhatsApp number, so we can send you the preview link.', cerr); }
    if (!note) { f.querySelector('#note').focus(); return showErr('Tell us what to change, or tap one of the options above.', cerr); }
    phone = phone || wa; step('wait');
    post('/api/figurine/preview/' + id + '/change', { note: note, whatsapp: phone, photo: photo })
      .then(function (r) { if (!r.ok) { step('preview'); return showErr(MSG[r.j.error] || 'That change didn’t work. Please try again.', cerr); } f.querySelector('#note').value = ''; showPreview(r.j.image, r.j.changes_left); })
      .catch(function () { step('preview'); showErr('No connection. Please try again.', cerr); });
  });
  f.querySelector('[data-approve]').addEventListener('click', function () {
    var b = this; b.disabled = true; showErr('', cerr);
    post('/api/figurine/preview/' + id + '/approve', { whatsapp: phone }).then(function (r) {
      b.disabled = false; if (!r.ok) return showErr('Please try again.', cerr);
      mark('order');
      location.href = 'https://wa.me/' + f.dataset.wa + '?text=' + encodeURIComponent(r.j.text);
    }).catch(function () { b.disabled = false; showErr('No connection. Please try again.', cerr); });
  });

  // Coming back to a saved preview link.
  if (id) fetch('/api/figurine/preview/' + id).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (r) {
    if (!r.ok) { id = null; history.replaceState(null, '', '/figurines'); return showErr('That preview has expired. Make a new one below.'); }
    phone = r.j.has_whatsapp ? 'saved' : ''; showPreview(r.j.image, r.j.changes_left);
  }).catch(function () {});
})();
