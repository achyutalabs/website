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
