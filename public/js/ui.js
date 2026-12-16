// Shared UI, adapted from 21st.dev components (no React):
// 1) [data-gallery]: "Thumbnail Carousel". Swipe (native scroll-snap), thumbnails, arrow keys, gentle autoplay
//    that stops on first touch and never runs for people who prefer less motion.
// 2) .acc: "Single Open Accordion". One answer open at a time, smooth open/close, arrow keys move between questions.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-gallery]').forEach(g => {
    const track = g.querySelector('.gal-track'), slides = [...track.children], thumbs = [...g.querySelectorAll('.gal-thumb')];
    let cur = 0, timer = 0;
    const mark = i => {
      if (i === cur) return; cur = i;
      slides.forEach((s, k) => s.classList.toggle('is-on', k === i));
      thumbs.forEach((t, k) => k === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
    };
    const go = (i, smooth = true) => { i = (i + slides.length) % slides.length; track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: smooth && !still ? 'smooth' : 'auto' }); mark(i); };
    const stop = () => { clearInterval(timer); timer = 0; };
    let raf = 0;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => mark(Math.round(track.scrollLeft / track.clientWidth))); }, { passive: true });
    thumbs.forEach(t => t.addEventListener('click', () => { stop(); go(+t.dataset.i); }));
    track.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); stop(); go(cur + (e.key === 'ArrowRight' ? 1 : -1)); } });
    ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach(ev => g.addEventListener(ev, stop, { passive: true, once: true }));
    g.go = go; // product.js jumps back to photo 1 when a colour photo is shown
    const secs = +g.dataset.auto;
    if (secs && !still && 'IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { if (e.isIntersecting && !timer && !g.dataset.stopped) timer = setInterval(() => go(cur + 1), secs * 1000); else if (!e.isIntersecting) stop(); }, { threshold: 0.6 }).observe(g);
      g.addEventListener('pointerdown', () => { g.dataset.stopped = 1; }, { once: true });
      g.addEventListener('focusin', () => { g.dataset.stopped = 1; }, { once: true });
    }
  });

  document.querySelectorAll('.acc').forEach(acc => {
    const items = [...acc.querySelectorAll(':scope > details')];
    const sums = items.map(d => d.querySelector('summary'));
    const animate = (d, open) => {
      const body = d.querySelector('summary').nextElementSibling;
      if (still || !body || !body.animate) { d.open = open; return; }
      d._anim && d._anim.cancel();
      d._closing = !open;
      if (open) d.open = true;
      const h = body.scrollHeight;
      body.style.overflow = 'hidden';
      d._anim = body.animate(open ? [{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }] : [{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }],
        { duration: 280, easing: 'cubic-bezier(.2,.7,.2,1)' });
      d._anim.onfinish = () => { body.style.overflow = ''; d._anim = null; d._closing = false; if (!open) d.open = false; };
    };
    items.forEach((d, i) => {
      sums[i].addEventListener('click', e => {
        e.preventDefault();
        const opening = !d.open || d._closing;
        items.forEach(o => { if (o !== d && o.open) animate(o, false); });
        animate(d, opening);
      });
      sums[i].addEventListener('keydown', e => {
        const k = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: sums.length - 1 }[e.key];
        if (k === undefined) return;
        e.preventDefault(); sums[(k + sums.length) % sums.length].focus();
      });
    });
  });
})();
