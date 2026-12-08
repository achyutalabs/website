(function () {
  var b = document.querySelector('[data-copy]'); if (!b) return;
  b.title = 'Tap to copy'; b.addEventListener('click', function () { navigator.clipboard && navigator.clipboard.writeText(b.textContent).then(function () { var t = b.textContent; b.textContent = 'Copied ✓'; setTimeout(function () { b.textContent = t; }, 1200); }); });
})();
