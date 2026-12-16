// Figurines page: photo -> free preview -> changes -> price on WhatsApp.
// Hooks used by /js/figurines.js: #fig (data-changes, data-preview, data-site-key, data-wa), data-step, data-steps,
// data-up, data-photo-thumb, data-photo-label, data-turnstile, data-error, data-make, data-preview-img, data-left,
// data-quick, data-phone-fld, data-change, data-change-error, data-more, data-approve; ids photo, consent, note, fwa.
import { html, raw } from '../html.js';
import { page, waLink } from '../layout.js';
import { gallery } from '../ui.js';

const EXAMPLES = [
  { src: '/img/family.webp', alt: 'A family figurine: parents and two children on a round base', w: 800, h: 800 },
  { src: '/img/couple.webp', alt: 'A couple figurine', w: 1000, h: 1000 },
  { src: '/img/real-mini-figurine.webp', alt: 'A small single figurine in orange', w: 1000, h: 1000 },
  { src: '/img/pet.webp', alt: 'A dog figurine', w: 800, h: 800 },
];

const STEPS = [['choose', 'Your photo'], ['preview', 'Free preview'], ['order', 'Price on WhatsApp']];

export function figurines(ctx, { preview } = {}) {
  const s = ctx.settings;
  const n = s.free_preview_changes;
  const chips = (name, label, opts) => html`<fieldset class="fig-group"><legend class="fig-legend">${label}</legend><div class="chips">${opts.map(([v, l, note], i) => html`<label class="chip"><input type="radio" name="${name}" value="${v}" ${i ? '' : raw('checked')}>${l}${note ? html`<small>${note}</small>` : ''}</label>`)}</div></fieldset>`;
  const body = html`<div class="wrap fig-page">
<header class="fig-head">
  <span class="t-label muted">From your photo</span>
  <h1 class="t-h1">Your people, made small.</h1>
  <p class="t-lead">Upload a photo and see your figurine in about 30 seconds. The preview is free, you get ${n} free changes, and you pay only after you approve it.</p>
</header>

<div class="fig-layout">
<div class="fig-main">
  <ol class="fig-steps" data-steps aria-label="Steps">${STEPS.map(([k, l], i) => html`<li data-s="${k}"${i ? '' : raw(' aria-current="step"')}><span class="fig-steps-n" aria-hidden="true">${i + 1}</span><span>${l}</span></li>`)}</ol>

  <form class="fig" id="fig" data-changes="${n}" ${preview ? raw(`data-preview="${preview.id}"`) : ''} data-site-key="${ctx.turnstileKey || ''}" data-wa="${ctx.whatsapp}" novalidate>
    <div class="fig-card" data-step="choose">
      ${chips('who', 'Who\'s in it?', [['one', 'Just one'], ['couple', 'Two of you'], ['family', 'Family', '3–4 people'], ['pet', 'With a pet']])}
      ${chips('style', 'Style', [['colour', 'Full colour'], ['kit', 'Paint-it-yourself kit'], ['painted', 'Hand-painted']])}
      ${chips('height', 'Height', [['10', '10 cm'], ['15', '15 cm']])}
      <div class="fig-group">
        <span class="fig-legend" id="photo-lbl">Your photo</span>
        <label class="fig-up" for="photo" data-up>
          <input type="file" id="photo" accept="image/jpeg,image/png,image/webp" aria-labelledby="photo-lbl">
          <img data-photo-thumb alt="Your photo" hidden>
          <span class="fig-up-plus" aria-hidden="true"></span>
          <span class="fig-up-copy"><b data-photo-label>Upload a photo</b><span>Faces clearly visible, good light, the whole body if you want the outfit.</span></span>
        </label>
      </div>
      <div class="fig-consent">
        <label class="check"><input type="checkbox" id="consent" required> This is my photo, or I have permission to use it.</label>
        <p class="t-small">Used only to make your preview and figurine. Deleted after 7 days unless you order. Never used to train AI.</p>
      </div>
      <div class="cf-turnstile" data-turnstile></div>
      <p class="fig-err" data-error role="alert" hidden></p>
      <button class="btn btn-primary btn-block fig-go" type="submit" data-make>See my preview</button>
      <p class="t-small fig-center">Free preview. No payment now.</p>
    </div>

    <div class="fig-card fig-wait" data-step="wait" hidden aria-live="polite">
      <div class="fig-spin" aria-hidden="true"></div>
      <p><b>Making your preview.</b></p>
      <p class="t-small">This takes about half a minute. Please keep this page open.</p>
    </div>

    <div class="fig-card" data-step="preview" hidden>
      <figure class="fig-preview"><img data-preview-img alt="Your figurine preview" width="1024" height="1024"></figure>
      <p class="t-small">This is a picture of how it will look. Your figurine is made by hand from it, so small details may differ.</p>
      <div class="fig-change" data-change-box>
        <div class="fig-change-head"><b>Want a change?</b> <span class="t-small" data-left></span></div>
        <div class="chips">${['Hair', 'Outfit colour', 'Pose', 'Add a pet', 'Smile'].map(c => html`<button type="button" class="chip" data-quick="${c}">${c}</button>`)}</div>
        <div class="fld" data-phone-fld hidden><label for="fwa">Your WhatsApp number, so we can send you the preview link</label><input class="inp" id="fwa" type="tel" inputmode="tel" autocomplete="tel" maxlength="13" placeholder="10-digit mobile"></div>
        <div class="fld"><label for="note">Or tell us what to change</label><input class="inp" id="note" maxlength="200" placeholder="e.g. make her saree red"></div>
        <p class="fig-err" data-change-error role="alert" hidden></p>
        <button type="button" class="btn btn-line btn-block" data-change>Make this change</button>
        <p class="t-small" data-more hidden>That's all the free changes. Want more? <a href="${waLink(ctx, 'Hi, I would like more changes to my figurine preview.')}">Chat with us on WhatsApp</a>.</p>
      </div>
      <button type="button" class="btn btn-wa btn-block fig-go" data-approve>Love it. Get my price on WhatsApp</button>
      <p class="t-small fig-center">Free preview. You pay only after you approve. Ready in about ${s.make_days + 3} days after payment.</p>
    </div>
  </form>
</div>

<aside class="fig-aside" aria-labelledby="how-h">
  ${gallery(EXAMPLES, { label: 'Figurines we have made', cls: 'fig-example', first: 'high', auto: 5 })}
  <div class="fig-how">
    <h2 class="t-h2s" id="how-h">How it works</h2>
    <ol class="fig-how-list">
      <li>Pick who's in it and the style.</li>
      <li>Upload a photo and see your preview in about 30 seconds.</li>
      <li>Ask for up to ${n} free changes.</li>
      <li>Approve it, and we send the price and a UPI link on WhatsApp.</li>
      <li>We make it by hand and ship it across India.</li>
    </ol>
    <p class="t-small">Questions first? <a href="${waLink(ctx, 'Hi, I have a question about figurines.')}">Ask us on WhatsApp</a>.</p>
  </div>
</aside>
</div>
</div>`;
  return page(ctx, { title: 'Custom figurines from your photo', body, path: '/figurines', noindex: !!preview,
    styles: ['/css/ui.css', '/css/figurines.css'], scripts: ['/js/ui.js', '/js/figurines.js'] });
}
