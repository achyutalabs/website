// Hero carousel: dots follow the swipe; autoplay every 6 s, stops for good once the visitor touches it.
(() => {
  const t = document.querySelector('.hc-track'); if (!t) return;
  const dots = [...document.querySelectorAll('.hc-dots a')], n = t.children.length; if (n < 2) return;
  const cur = () => Math.round(t.scrollLeft / t.clientWidth);
  const go = i => t.scrollTo({ left: i * t.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  t.addEventListener('scroll', () => { const i = cur(); dots.forEach((d, j) => d.setAttribute('aria-current', i === j ? 'true' : 'false')); }, { passive: true });
  dots.forEach((d, i) => d.addEventListener('click', e => { e.preventDefault(); stop(); go(i); }));
  let timer = setInterval(() => { if (!document.hidden) go((cur() + 1) % n); }, 6000);
  const stop = () => { clearInterval(timer); timer = null; };
  ['pointerdown', 'wheel', 'keydown', 'focusin'].forEach(ev => t.addEventListener(ev, stop, { passive: true }));
  t.addEventListener('mouseenter', stop);
})();
