// Season page: "Closes in" countdown, refreshed every 30 seconds.
(function () {
  var el = document.querySelector('[data-deadline]'); if (!el) return;
  var end = Date.parse(el.dataset.deadline), out = el.querySelector('[data-left]');
  function n(v, w) { return v + ' ' + w + (v === 1 ? '' : 's'); }
  function tick() {
    var s = Math.max(0, (end - Date.now()) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    if (!s) { el.textContent = 'Pre-orders have closed.'; return clearInterval(timer); }
    out.textContent = d ? n(d, 'day') + ' ' + n(h, 'hour') : h ? n(h, 'hour') + ' ' + n(m, 'minute') : n(Math.max(1, m), 'minute');
  }
  var timer = setInterval(tick, 30000); tick();
})();
