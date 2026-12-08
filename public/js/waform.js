(function () {
  var f = document.querySelector('[data-wa-form]'); if (!f) return;
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var lines = [f.dataset.waForm + ':'];
    f.querySelectorAll('input,textarea').forEach(function (i) { if (i.value.trim()) lines.push(i.name + ': ' + i.value.trim()); });
    location.href = 'https://wa.me/' + f.dataset.wa + '?text=' + encodeURIComponent(lines.join('\n'));
  });
})();
