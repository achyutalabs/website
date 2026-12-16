// Pay page: copy the UPI ID. The button keeps the ID in data-copy and says "Copied" for a moment.
(function () {
  var b = document.querySelector('[data-copy]'); if (!b) return;
  var label = b.textContent;
  b.addEventListener('click', function () {
    var id = b.getAttribute('data-copy');
    var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = label; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(id).then(done, function () {});
  });
})();
