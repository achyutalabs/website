// Page routes. Returns a Response, or null when the path is not a page (the API handles it).
import qrcode from 'qrcode-generator';
import * as P from './pages.js';
import { str } from './html.js';
import { resolveWordSet, WORDS } from '../regions.js';
import { buildUpiLink } from '../upi.js';
import { formatINR } from '../money.js';
import { SHELVES, PEOPLE, OCCASIONS } from './catalog.js';

export const VERSION = '20261220a';

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}
// Link token for the pay and order pages, so order numbers alone can't be browsed.
export const orderToken = (env, order_no) => hmac(env.INVOICE_SECRET || 'dev-only-secret', `order:${order_no}`);

const htmlRes = (body, status = 200, cache = 'public, max-age=0, s-maxage=60') =>
  new Response(str(body), { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': cache, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' } });
const redirect = (to, status = 302) => new Response(null, { status, headers: { location: to } });

function context(request, env, settings, seasons) {
  const url = new URL(request.url);
  const cookie = (request.headers.get('cookie') || '').match(/(?:^|;\s*)words=([a-z]+)/);
  const w = resolveWordSet({ choice: cookie?.[1], country: request.cf?.country, regionCode: request.cf?.regionCode });
  const { live } = P.currentSeason(seasons);
  const ann = live ? `${live.name} pre-orders close ${P.fmtDate(live.order_by)}` : settings.free_delivery_over ? `Free delivery across India over ${formatINR(settings.free_delivery_over)}` : '';
  return { origin: url.origin, settings, words: WORDS[w.set], whatsapp: env.WHATSAPP_NUMBER || '919949898755', email: env.CONTACT_EMAIL || 'sayhello@achyutalabs.com', upiId: env.UPI_ID || '[UPI ID]',
    turnstileKey: env.TURNSTILE_SITE_KEY || '', v: VERSION, announcement: ann, noindex: env.NOINDEX === '1' };
}

export async function pages(request, env, store) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (path.startsWith('/api/') || path.startsWith('/hooks/') || path.startsWith('/invoice/')) return null;
  if (!['GET', 'HEAD', 'POST'].includes(request.method)) return null;
  const [settings, seasons] = await Promise.all([store.settings(), store.seasons()]);
  const ctx = context(request, env, settings, seasons);
  const q = Object.fromEntries(url.searchParams);
  const seg = path.split('/').filter(Boolean);
  const products = () => store.activeProducts();

  if (request.method === 'POST') {
    if (path === '/track') {
      const f = await request.formData();
      const order = String(f.get('order') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const phone = String(f.get('phone') || '').replace(/\D/g, '').slice(-10);
      const o = /^AL\d{4,}$/.test(order) && phone.length === 10 ? await store.getOrder(order) : null;
      if (!o || o.whatsapp !== phone) return htmlRes(P.track(ctx, { error: 'We couldn\'t find that order with that number. Check both, or message us on WhatsApp.', form: { order, phone } }), 200, 'no-store');
      return htmlRes(P.track(ctx, { o, form: { order, phone } }), 200, 'no-store');
    }
    if (path === '/words') {
      const set = String((await request.formData()).get('set') || '');
      if (!WORDS[set]) return redirect('/words');
      return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': `words=${set}; Path=/; Max-Age=31536000; SameSite=Lax; Secure` } });
    }
    return null;
  }

  if (path === '/') return htmlRes(P.home(ctx, { products: await products(), seasons }), 200, 'private, max-age=0');
  if (path === '/shop') return htmlRes(P.shop(ctx, { products: await products(), q }), 200, 'private, max-age=0');
  if (seg[0] === 'shop' && seg.length === 2 && SHELVES.some(s => s.key === seg[1])) return htmlRes(P.shop(ctx, { products: await products(), q: { ...q, shelf: seg[1] } }), 200, 'private, max-age=0');
  if (seg[0] === 'gifts-for' && PEOPLE.some(p => p.key === seg[1])) return htmlRes(P.shop(ctx, { products: await products(), q: { ...q, for: seg[1] } }), 200, 'private, max-age=0');
  if (seg[0] === 'occasions' && OCCASIONS.some(o => o.key === seg[1])) return htmlRes(P.shop(ctx, { products: await products(), q: { ...q, occasion: seg[1] } }), 200, 'private, max-age=0');
  if (seg[0] === 'p' && seg[1]) {
    const p = await store.productBySlug(seg[1]);
    if (!p) return htmlRes(P.notFound(ctx), 404);
    const all = await products();
    const related = all.filter(x => x.sku !== p.sku && x.kind !== 'photo' && (x.category === p.category || (p.season && x.season === p.season))).slice(0, 4);
    return htmlRes(P.product(ctx, { p, related }));
  }
  if (path === '/season' || seg[0] === 'season') {
    const { live, next } = P.currentSeason(seasons);
    const s = seg[1] ? seasons.find(x => x.key === seg[1]) : live;
    if (seg[1] && !s) return htmlRes(P.notFound(ctx), 404);
    const list = s ? (await products()).filter(p => p.season === s.key) : [];
    return htmlRes(P.season(ctx, { s, products: list, next: s && next?.key === s.key ? null : next }));
  }
  if (path === '/box') return htmlRes(P.box(ctx));
  if (path === '/figurines') return htmlRes(P.figurines(ctx));
  if (seg[0] === 'figurines' && seg[1] === 'p' && /^[a-z0-9]{12,40}$/.test(seg[2] || '')) return htmlRes(P.figurines(ctx, { preview: { id: seg[2] } }), 200, 'no-store');
  if (path === '/cart') return htmlRes(P.cart(ctx), 200, 'no-store');
  if (path === '/checkout') return htmlRes(P.checkout(ctx), 200, 'no-store');
  if ((seg[0] === 'pay' || seg[0] === 'order') && /^AL\d{4,}$/.test(seg[1] || '')) {
    const o = await store.getOrder(seg[1]);
    const token = await orderToken(env, seg[1]);
    if (!o || q.t !== token) return htmlRes(P.notFound(ctx), 404, 'no-store');
    if (seg[0] === 'order') return htmlRes(P.orderPage(ctx, { o, items: (await store.orderItems(o.id)).filter(i => i.sku !== 'SHIPPING'), token }), 200, 'no-store');
    let upi = '#', svg = '<p>UPI is not set up yet.</p>';
    if (env.UPI_ID) {
      upi = buildUpiLink({ vpa: env.UPI_ID, payee: env.UPI_PAYEE_NAME, amountPaise: o.total_paise, orderNo: o.order_no });
      const qr = qrcode(0, 'M'); qr.addData(upi); qr.make();
      svg = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    }
    return htmlRes(P.pay(ctx, { o, upi, qrSvg: svg, token }), 200, 'no-store');
  }
  if (path === '/track') return htmlRes(P.track(ctx));
  if (path === '/corporate') return htmlRes(P.corporate(ctx));
  if (path === '/idea') return htmlRes(P.idea(ctx));
  if (path === '/help') return htmlRes(P.help(ctx));
  if (seg[0] === 'policies' && seg[1]) { const r = P.policy(ctx, seg[1]); return r ? htmlRes(r) : htmlRes(P.notFound(ctx), 404); }
  if (path === '/story') return htmlRes(P.story(ctx));
  if (path === '/words') return htmlRes(P.words(ctx, WORDS), 200, 'no-store');
  if (path === '/robots.txt') return new Response(ctx.noindex ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nDisallow: /cart\nDisallow: /checkout\nDisallow: /pay/\nDisallow: /order/\nSitemap: ${ctx.origin}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain' } });
  if (path === '/sitemap.xml') {
    const urls = ['/', '/shop', '/figurines', '/season', '/corporate', '/idea', '/help', '/story', ...SHELVES.filter(s => !s.href).map(s => `/shop/${s.key}`), ...PEOPLE.map(p => `/gifts-for/${p.key}`), ...(await products()).filter(p => p.slug).map(p => `/p/${p.slug}`)];
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${ctx.origin}${u}</loc></url>`).join('')}</urlset>`, { headers: { 'content-type': 'application/xml' } });
  }
  return htmlRes(P.notFound(ctx), 404);
}
