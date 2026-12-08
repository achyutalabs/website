(function () {
  var el = document.querySelector('[data-deadline]'); if (!el) return;
  var end = Date.parse(el.dataset.deadline), out = el.querySelector('[data-left]');
  function tick() { var s = Math.max(0, (end - Date.now()) / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    out.textContent = d ? d + ' days ' + h + ' hours' : h + ' hours ' + m + ' minutes'; }
  tick(); setInterval(tick, 30000);
})();
