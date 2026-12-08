// Figurine preview on the site: photo in, AI preview out (Gemini image model), up to N free changes,
// approve -> Ravali gets the preview + photo on Telegram and the customer continues on WhatsApp.
// Photos and previews are kept in a private R2 bucket (PHOTOS) and deleted after preview_link_days
// unless the preview was approved. Prompt adapted from the TinyTwin test (research/false-door).

const J = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const STYLE = {
  kit: 'an UNPAINTED figurine: the whole figure is one matte light-grey primer colour, smooth surfaces ready to be painted, no colours at all',
  colour: 'a FULL-COLOUR 3D-printed figurine in solid flat colours (no gradients), slightly matte plastic, clean colour blocks for hair, skin, clothes and details',
  painted: 'a HAND-PAINTED fine-detail figurine with soft shading, detailed eyes, painted jewellery and fabric patterns, and a satin varnish finish',
};
const WHO = { one: 'the person', couple: 'both people', family: 'all the people', pet: 'the person and the pet' };
export const LABELS = { who: { one: 'Just one', couple: 'Two of you', family: 'Family', pet: 'With a pet' }, style: { colour: 'Full colour', kit: 'Paint-it-yourself kit', painted: 'Hand-painted' } };

export function buildPrompt({ who, style, changes = [] }) {
  return [
    `Redesign ${WHO[who] || 'the people'} in this photo as a cute chibi-style 3D collectible toy figurine (like a designer vinyl toy, but original).`,
    'Do NOT copy the photo\'s realistic body proportions. Use toy proportions: an oversized round head that is about 40% of the total height, a small rounded body, short stubby arms and legs, smooth simplified surfaces with no wrinkles or skin texture.',
    'Faces are simple and cute: small glossy dark eyes, tiny nose, a gentle smile, soft rosy cheeks.',
    'Keep what makes each person recognisable: match each person\'s skin tone exactly as in the photo (do not darken or lighten it), hairstyle, hair colour and hair accessories such as flowers, beard or moustache, glasses, bindi and jewellery, and their outfit with its colours and patterns, simplified into clean shapes.',
    who === 'one' ? 'The figure stands happily on a round white base.' : 'They stand side by side, close together and happy, on one round white base.',
    `The figurine is ${STYLE[style] || STYLE.colour}.`,
    'Square image. The figurine fills most of the frame, centred, seen from the front at a slight three-quarter angle, soft studio light, plain warm cream background, nothing else in the scene, no text, no logos.',
    changes.length ? `Changes requested by the customer (apply only if they are about the figurine's appearance): ${changes.map(c => `"${c}"`).join('; ')}.` : '',
  ].filter(Boolean).join(' ');
}

const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(36).padStart(2, '0')).join('').slice(0, 20);
const b64 = buf => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function gemini(env, prompt, mime, data) {
  if (env.FAKE_PREVIEW === '1') return { mime, data }; // local testing without spending money
  const model = env.PREVIEW_MODEL || 'gemini-3.1-flash-image';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mime, data } }] }],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '1:1' } } }),
  });
  if (!r.ok) { console.error('gemini status', r.status); return null; }
  const j = await r.json();
  const part = (j.candidates?.[0]?.content?.parts || []).find(p => p.inlineData || p.inline_data);
  const img = part && (part.inlineData || part.inline_data);
  return img ? { mime: img.mimeType || img.mime_type || 'image/png', data: img.data } : null;
}

async function turnstileOk(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return true;
  const f = new FormData(); f.append('secret', env.TURNSTILE_SECRET); f.append('response', String(token || '')); if (ip) f.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: f });
  return (await r.json()).success === true;
}

function parseDataUrl(s) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(s || ''));
  return m && m[2].length <= 3_000_000 ? { mime: m[1], data: m[2] } : null;
}

async function putImg(env, key, img) { if (env.PHOTOS) await env.PHOTOS.put(key, fromB64(img.data), { httpMetadata: { contentType: img.mime } }); }
async function getImg(env, key) {
  if (!env.PHOTOS || !key) return null;
  const o = await env.PHOTOS.get(key); if (!o) return null;
  return { mime: o.httpMetadata?.contentType || 'image/jpeg', data: b64(await o.arrayBuffer()) };
}

async function tgPhotos(env, caption, imgs, keyboard) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.OWNER_CHAT_ID) return;
  const f = new FormData();
  f.append('chat_id', env.OWNER_CHAT_ID);
  const media = imgs.filter(Boolean).map((img, i) => { f.append(`p${i}`, new Blob([fromB64(img.data)], { type: img.mime }), `p${i}.jpg`); return { type: 'photo', media: `attach://p${i}`, ...(i ? {} : { caption }) }; });
  if (media.length) { f.append('media', JSON.stringify(media)); await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMediaGroup`, { method: 'POST', body: f }); }
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: env.OWNER_CHAT_ID, text: media.length ? caption : `${caption}\n(no images: photo storage is not set up)`, ...(keyboard ? { reply_markup: keyboard } : {}) }) });
}

export async function figurineApi(request, env, store, ctx) {
  const url = new URL(request.url);
  const seg = url.pathname.split('/').filter(Boolean); // api, figurine, preview, {id}, {action}
  const settings = await store.settings();
  const db = env.DB;
  const ip = request.headers.get('cf-connecting-ip') || 'local';

  // GET /api/figurine/img/{id}: the preview image (ids are unguessable).
  if (request.method === 'GET' && seg[2] === 'img' && /^[a-z0-9]{12,40}$/.test(seg[3] || '')) {
    const row = await db.prepare(`SELECT preview_key FROM previews WHERE id=? AND status IN ('made','approved','ordered')`).bind(seg[3]).first();
    const o = row && env.PHOTOS ? await env.PHOTOS.get(row.preview_key) : null;
    return o ? new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType || 'image/png', 'cache-control': 'private, max-age=3600' } }) : J({ error: 'not_found' }, 404);
  }
  if (seg[2] !== 'preview') return J({ error: 'not_found' }, 404);

  // GET /api/figurine/preview/{id}: resume a saved preview.
  if (request.method === 'GET' && seg[3]) {
    const p = await db.prepare(`SELECT id,who,style,height,changes_used,status,created_at,whatsapp FROM previews WHERE id=?`).bind(seg[3]).first();
    const fresh = p && Date.parse(p.created_at + 'Z') > Date.now() - settings.preview_link_days * 86400000;
    if (!p || !fresh || !['made', 'approved', 'ordered'].includes(p.status)) return J({ error: 'expired' }, 404);
    const { whatsapp, ...pub } = p;
    return J({ ...pub, has_whatsapp: !!whatsapp, image: `/api/figurine/img/${p.id}`, changes_left: Math.max(0, settings.free_preview_changes - p.changes_used) });
  }
  if (request.method !== 'POST') return J({ error: 'method' }, 405);
  let b; try { b = await request.json(); } catch { return J({ error: 'bad_json' }, 400); }

  // POST /api/figurine/preview: first preview.
  if (!seg[3]) {
    if (!env.GEMINI_API_KEY && env.FAKE_PREVIEW !== '1') return J({ error: 'not_configured' }, 501);
    if (!b.consent) return J({ error: 'consent' }, 400);
    const who = LABELS.who[b.who] ? b.who : 'one', style = LABELS.style[b.style] ? b.style : 'colour', height = ['10', '15'].includes(String(b.height)) ? String(b.height) : '10';
    const photo = parseDataUrl(b.photo); if (!photo) return J({ error: 'bad_photo' }, 400);
    if (!(await turnstileOk(env, b.turnstile, ip))) return J({ error: 'robot' }, 403);
    const day = await db.prepare(`SELECT COUNT(*) n, SUM(device=?) mine FROM previews WHERE created_at >= datetime('now','-1 day')`).bind(ip).first();
    if (day.n >= settings.preview_daily_cap) return J({ error: 'daily_cap' }, 429);
    if ((day.mine || 0) >= settings.preview_per_device_daily) return J({ error: 'device_cap' }, 429);
    const id = newId();
    await db.prepare(`INSERT INTO previews (id,who,style,height,photo_key,status,device) VALUES (?,?,?,?,?,'making',?)`).bind(id, who, style, height, `photo/${id}`, ip).run();
    const out = await gemini(env, buildPrompt({ who, style }), photo.mime, photo.data);
    if (!out) { await db.prepare(`UPDATE previews SET status='failed' WHERE id=?`).bind(id).run(); return J({ error: 'image_service' }, 502); }
    await Promise.all([putImg(env, `photo/${id}`, photo), putImg(env, `preview/${id}/0`, out)]);
    await db.prepare(`UPDATE previews SET status='made', preview_key=?, updated_at=datetime('now') WHERE id=?`).bind(`preview/${id}/0`, id).run();
    return J({ id, image: `data:${out.mime};base64,${out.data}`, changes_left: settings.free_preview_changes });
  }

  const p = await db.prepare(`SELECT * FROM previews WHERE id=?`).bind(seg[3]).first();
  if (!p || !['made', 'approved'].includes(p.status)) return J({ error: 'not_found' }, 404);
  const phone = String(b.whatsapp || '').replace(/^(\+?91)/, '').replace(/\D/g, '');
  const validPhone = /^[6-9]\d{9}$/.test(phone);

  // POST /api/figurine/preview/{id}/change
  if (seg[4] === 'change') {
    if (p.changes_used >= settings.free_preview_changes) return J({ error: 'no_changes_left' }, 429);
    if (!p.whatsapp && !validPhone) return J({ error: 'whatsapp' }, 400);
    const note = String(b.note || '').slice(0, 200).trim(); if (!note) return J({ error: 'note' }, 400);
    const photo = (await getImg(env, p.photo_key)) || parseDataUrl(b.photo); if (!photo) return J({ error: 'photo_gone' }, 410);
    const notes = [...JSON.parse(p.notes || '[]'), note];
    const out = await gemini(env, buildPrompt({ who: p.who, style: p.style, changes: notes }), photo.mime, photo.data);
    if (!out) return J({ error: 'image_service' }, 502);
    const key = `preview/${p.id}/${p.changes_used + 1}`;
    await putImg(env, key, out);
    await db.prepare(`UPDATE previews SET preview_key=?, changes_used=changes_used+1, notes=?, whatsapp=COALESCE(whatsapp,?), updated_at=datetime('now') WHERE id=?`)
      .bind(key, JSON.stringify(notes), validPhone ? phone : null, p.id).run();
    return J({ id: p.id, image: `data:${out.mime};base64,${out.data}`, changes_left: settings.free_preview_changes - p.changes_used - 1 });
  }

  // POST /api/figurine/preview/{id}/approve -> Telegram, then the page opens WhatsApp.
  if (seg[4] === 'approve') {
    await db.prepare(`UPDATE previews SET status='approved', whatsapp=COALESCE(?,whatsapp), updated_at=datetime('now') WHERE id=?`).bind(validPhone ? phone : null, p.id).run();
    const caption = `Figurine preview approved: ${LABELS.who[p.who]}, ${LABELS.style[p.style]}, ${p.height} cm${p.whatsapp || validPhone ? `, WhatsApp ${p.whatsapp || phone}` : ''}. Changes used ${p.changes_used}. They will message you for the price.`;
    const work = tgPhotos(env, caption, [await getImg(env, p.preview_key), await getImg(env, p.photo_key)]).catch(e => console.error('tg', e.message));
    ctx?.waitUntil ? ctx.waitUntil(work) : await work;
    const link = `${url.origin}/figurines/p/${p.id}`;
    return J({ ok: true, text: `Hi Achyuta Labs, I love my figurine preview and would like the price.\n${LABELS.who[p.who]} · ${LABELS.style[p.style]} · ${p.height} cm\nPreview: ${link}` });
  }
  return J({ error: 'not_found' }, 404);
}

// Daily clean-up: previews not approved are deleted after preview_link_days (photos included).
export async function cleanPreviews(env, store) {
  const s = await store.settings();
  const { results } = await env.DB.prepare(`SELECT id, photo_key, changes_used FROM previews WHERE status IN ('making','made','failed') AND created_at < datetime('now', ?)`).bind(`-${s.preview_link_days} days`).all();
  for (const r of results) {
    if (env.PHOTOS) await env.PHOTOS.delete([r.photo_key, ...Array.from({ length: r.changes_used + 1 }, (_, i) => `preview/${r.id}/${i}`)]);
    await env.DB.prepare(`UPDATE previews SET status='expired' WHERE id=?`).bind(r.id).run();
  }
  return results.length;
}
