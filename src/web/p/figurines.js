// Figurines page.
/* eslint-disable no-unused-vars */
import { html, raw } from '../html.js';
import { page, waLink } from '../layout.js';
import { SHELVES, PEOPLE, OCCASIONS, BUDGETS, COLOUR_HEX, POLICIES } from '../catalog.js';
import { formatINR } from '../../money.js';
import { VARIANTS } from '../variants.js';
import { DAY, REASONS, addDays, arrival, card, currentSeason, fmtDate, fmtLong, grid, has, img, makeDays, personLabel, priceLabel, sectionHead, tile, todayIST } from '../parts.js';

// ---------- figurines ----------
export function figurines(ctx, { preview } = {}) {
  const s = ctx.settings;
  const chips = (name, label, opts) => html`<div class="al-chips" role="radiogroup" aria-label="${label}"><span class="al-chips-lbl">${label}</span><div class="al-chips-row">${opts.map(([v, l, note], i) => html`<label class="al-chip${i ? '' : ' is-on'}"><input type="radio" name="${name}" value="${v}" ${i ? '' : raw('checked')} class="al-sr">${l}${note ? html`<small>${note}</small>` : ''}</label>`)}</div></div>`;
  const body = html`<div class="fig-page"><section class="sec page-h"><span class="lbl">From your photo</span><h1 class="h1">Your people, made small.</h1>
<p>Upload a photo and see your figurine in about 30 seconds. The preview is free, you get ${s.free_preview_changes} free changes, and you pay only after you approve it.</p></section>
<form class="sec fig" id="fig" data-changes="${s.free_preview_changes}" ${preview ? raw(`data-preview="${preview.id}"`) : ''} data-site-key="${ctx.turnstileKey || ''}">
  <div data-step="choose">
    ${chips('who', 'Who\'s in it?', [['one', 'Just one'], ['couple', 'Two of you'], ['family', 'Family', '3–4 people'], ['pet', 'With a pet']])}
    ${chips('style', 'Style', [['colour', 'Full colour'], ['kit', 'Paint-it-yourself kit'], ['painted', 'Hand-painted']])}
    ${chips('height', 'Height', [['10', '10 cm'], ['15', '15 cm']])}
    <label class="al-up" for="photo"><input type="file" id="photo" accept="image/jpeg,image/png,image/webp" class="al-sr"><span class="al-up-plus" aria-hidden="true">+</span><b data-photo-label>Upload a photo</b><span>Faces clearly visible, good light, the whole body if you want the outfit.</span></label>
    <label class="check"><input type="checkbox" id="consent" required> This is my photo, or I have permission to use it.</label>
    <p class="muted small">Used only to make your preview and figurine. Deleted after 7 days unless you order. Never used to train AI.</p>
    <div class="cf-turnstile" data-turnstile></div>
    <p class="err" data-error hidden></p>
    <button class="al-btn al-btn-primary al-btn-md al-btn-block" type="submit" data-make>See my preview</button>
  </div>
  <div data-step="wait" hidden class="center"><div class="spinner" aria-hidden="true"></div><p><b>Making your preview.</b> This takes about half a minute.</p></div>
  <div data-step="preview" hidden>
    <img data-preview-img alt="Your figurine preview" class="preview-img">
    <p class="muted small">This is a picture of how it will look. Your figurine is made by hand from it, so small details may differ.</p>
    <div class="box" data-change-box>
      <b>Want a change?</b> <span class="muted small" data-left></span>
      <div class="al-chips-row">${['Hair', 'Outfit colour', 'Pose', 'Add a pet', 'Smile'].map(c => html`<button type="button" class="al-chip" data-quick="${c}">${c}</button>`)}</div>
      <div class="fld" data-phone-fld hidden><label for="fwa">Your WhatsApp number, so we can send you the preview link</label><input class="inp" id="fwa" inputmode="tel" maxlength="13" placeholder="10-digit mobile"></div>
      <div class="fld"><label for="note">Or tell us what to change</label><input class="inp" id="note" maxlength="200" placeholder="e.g. make her saree red"></div>
      <button type="button" class="al-btn al-btn-outline al-btn-md al-btn-block" data-change>Make this change</button>
      <p class="muted small" data-more hidden>That's all the free changes. Want more? <a href="${waLink(ctx, 'Hi, I would like more changes to my figurine preview.')}">Chat with us on WhatsApp</a>.</p>
    </div>
    <button type="button" class="al-btn al-btn-whatsapp al-btn-md al-btn-block" data-approve>Love it. Get my price on WhatsApp</button>
    <p class="muted small center">Free preview. You pay only after you approve. Ready in about ${s.make_days + 3} days after payment.</p>
  </div>
</form>
<section class="sec box how"><b>How it works</b><ol><li>Pick who's in it and the style.</li><li>Upload a photo and see your preview in about 30 seconds.</li><li>Ask for up to ${s.free_preview_changes} free changes.</li><li>Approve it, and we send the price and a UPI link on WhatsApp.</li><li>We make it by hand and ship it across India.</li></ol><img src="/img/family.webp" alt="" loading="lazy" width="600" height="600"></section></div>`;
  return page(ctx, { title: 'Custom figurines from your photo', body, path: '/figurines', tab: 'fig', noindex: !!preview,
    scripts: ['/js/figurines.js'] });
}
