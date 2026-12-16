// Shared UI pieces adapted from 21st.dev components, rebuilt as plain HTML + /js/ui.js (no React).
// gallery(): from "Thumbnail Carousel" (21st.dev/r/ayushmxxn/thumbnail-carousel): swipe track, thumbnails with an active
// ring, gentle autoplay. Uses native scroll-snap so swipe works before JS loads.
import { html, raw } from './html.js';

// pics: [{ src, alt, w, h }]. first: 'high' (first image on screen) or 'lazy'. auto: autoplay seconds (0 = off).
export function gallery(pics, { label = 'Photos', cls = '', first = 'lazy', auto = 0, ratio = '1' } = {}) {
  const multi = pics.length > 1;
  return html`<div class="gal${multi ? ' is-multi' : ''}${cls ? ' ' + cls : ''}" ${multi ? raw('data-gallery') : ''} ${auto && multi ? raw(`data-auto="${auto}"`) : ''} style="--gal-ratio:${ratio}" role="region" aria-roledescription="carousel" aria-label="${label}">
  <div class="gal-track" tabindex="${multi ? 0 : -1}">${pics.map((p, i) => html`<figure class="gal-slide${i ? '' : ' is-on'}" ${multi ? raw(`aria-label="${i + 1} of ${pics.length}"`) : ''}><img src="${p.src}" alt="${p.alt || ''}" width="${p.w || 1000}" height="${p.h || 1000}" ${i || first !== 'high' ? raw('loading="lazy"') : raw('fetchpriority="high"')}></figure>`)}</div>
  ${multi ? html`<div class="gal-thumbs">${pics.map((p, i) => html`<button type="button" class="gal-thumb" data-i="${i}" aria-label="Show photo ${i + 1}${p.alt ? ': ' + p.alt : ''}" ${i ? '' : raw('aria-current="true"')}><img src="${p.src}" alt="" width="96" height="96" loading="lazy"></button>`)}</div>` : ''}
</div>`;
}
