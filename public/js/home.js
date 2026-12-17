// Home: sections fade up the first time they scroll into view. Skipped when the visitor prefers less motion.
(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const els = [...document.querySelectorAll('[data-rv]')].filter(el => el.getBoundingClientRect().top > innerHeight);
  if (!els.length) return;
  document.documentElement.classList.add('rv');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  els.forEach(el => io.observe(el));
  document.querySelectorAll('[data-rv]').forEach(el => { if (!els.includes(el)) el.classList.add('in'); });
})();

// Featured gift: colour, quantity, add to bag (slides the bag in).
(() => {
  const f = document.querySelector('[data-feature]'); if (!f || !window.AL) return;
  const d = JSON.parse(f.dataset.feature); let colour = (f.querySelector('.sw[aria-pressed="true"]') || {}).dataset?.c || '', qty = 1;
  const out = f.querySelector('[data-fg-qty]'), less = f.querySelector('[data-fg-less]'), more = f.querySelector('[data-fg-more]'), name = f.querySelector('[data-fg-colour]');
  f.querySelectorAll('.sw').forEach(b => b.addEventListener('click', () => { f.querySelectorAll('.sw').forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); colour = b.dataset.c; if (name) name.textContent = colour; }));
  const set = n => { qty = Math.max(1, Math.min(10, n)); out.textContent = qty; less.disabled = qty <= 1; more.disabled = qty >= 10; };
  less.addEventListener('click', () => set(qty - 1)); more.addEventListener('click', () => set(qty + 1));
  f.querySelector('[data-fg-add]').addEventListener('click', () => { const item = { sku: d.sku, colour, qty }; if (AL.addAndShow) AL.addAndShow(item); else { AL.add(item); location.href = '/cart'; } set(1); });
})();
