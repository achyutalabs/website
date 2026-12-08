// Achyuta Labs store (Cloudflare Worker): shop pages, API, Telegram bot, invoices, scheduled Sheet sync.
import { makeStore } from './store.js';
import { validateCheckout } from './orders.js';
import { buildUpiLink } from './upi.js';
import { parseCsv, rowsToProducts } from './sheet.js';
import { parseBankSms, matchPayment } from './sms.js';
import { resolveWordSet, WORDS } from './regions.js';
import { handleUpdate, payButtons, statusButtons } from './telegram.js';
import { makeInvoicePdf } from './invoice.js';
import { parseSettingsCsv, publicSettings } from './settings.js';
import { formatINR, toPaise } from './money.js';
import { pages, orderToken } from './web/router.js';
import { rowsToSeasons } from './seasons.js';
import { figurineApi, cleanPreviews } from './figurine.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

// Constant-time string compare for secrets.
function same(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('');
}
export const invoiceToken = (env, order_no) => hmac(env.INVOICE_SECRET, `invoice:${order_no}`);

function telegram(env) {
  const api = m => `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${m}`;
  const call = (m, body) => fetch(api(m), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return {
    send: (chat_id, text, reply_markup) => call('sendMessage', { chat_id, text, ...(reply_markup ? { reply_markup } : {}) }),
    answer: id => call('answerCallbackQuery', { callback_query_id: id }),
  };
}

export async function syncProducts(env, store) {
  if (!env.PRODUCTS_CSV_URL) return { skipped: true };
  const res = await fetch(env.PRODUCTS_CSV_URL, { cf: { cacheTtl: 0 } });
  if (!res.ok) throw new Error(`sheet fetch failed: ${res.status}`);
  const { products, errors } = rowsToProducts(parseCsv(await res.text()));
  if (products.length) await store.replaceProducts(products);
  return { count: products.length, errors };
}

export async function syncSettings(env, store) {
  if (!env.SETTINGS_CSV_URL) return { skipped: true };
  const res = await fetch(env.SETTINGS_CSV_URL, { cf: { cacheTtl: 0 } });
  if (!res.ok) throw new Error(`settings fetch failed: ${res.status}`);
  const { values, errors } = parseSettingsCsv(await res.text());
  await store.replaceSettings(values);
  return { count: Object.keys(values).length, errors };
}

export async function syncSeasons(env, store) {
  if (!env.SEASONS_CSV_URL) return { skipped: true };
  const res = await fetch(env.SEASONS_CSV_URL, { cf: { cacheTtl: 0 } });
  if (!res.ok) throw new Error(`seasons fetch failed: ${res.status}`);
  const { seasons, errors } = rowsToSeasons(parseCsv(await res.text()));
  await store.replaceSeasons(seasons);
  return { count: seasons.length, errors };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const store = makeStore(env.DB);
    const route = `${request.method} ${url.pathname}`;

    if (route === 'GET /api/health') return json({ ok: true });

    if (route === 'GET /api/products') {
      const res = json({ products: await store.activeProducts() });
      res.headers.set('cache-control', 'public, max-age=60');
      return res;
    }

    if (route === 'GET /api/settings') {
      const res = json({ settings: publicSettings(await store.settings()) });
      res.headers.set('cache-control', 'public, max-age=60');
      return res;
    }

    if (route === 'GET /api/words') {
      const cookie = (request.headers.get('cookie') || '').match(/(?:^|;\s*)words=([a-z]+)/);
      const r = resolveWordSet({ choice: url.searchParams.get('set') || cookie?.[1], pin: url.searchParams.get('pin'),
        country: request.cf?.country, regionCode: request.cf?.regionCode });
      return json({ ...r, words: WORDS[r.set] });
    }

    if (route === 'POST /api/orders') {
      let body; try { body = await request.json(); } catch { return json({ error: 'bad_json' }, 400); }
      const skus = (Array.isArray(body?.items) ? body.items : []).map(i => String(i.sku || '')).slice(0, 20);
      const v = validateCheckout(body, await store.productsBySku(skus), await store.settings());
      if (!v.ok) return json({ error: 'invalid', fields: v.errors }, 422);
      const o = await store.createOrder(v.order, v.lines);
      const upi = env.UPI_ID ? buildUpiLink({ vpa: env.UPI_ID, payee: env.UPI_PAYEE_NAME, amountPaise: o.total_paise, orderNo: o.order_no }) : null;
      if (env.TELEGRAM_BOT_TOKEN && env.OWNER_CHAT_ID) {
        const items = v.lines.map(l => `- ${l.qty} x ${l.name}${l.personal_text ? ` ("${l.personal_text}")` : ''}`).join('\n');
        const full = await store.getOrder(o.order_no);
        const alert = telegram(env).send(env.OWNER_CHAT_ID, `New order ${o.order_no}: ${v.order.customer_name}, ${formatINR(o.total_paise)}. Waiting for UPI payment.\n${items}`,
          full ? statusButtons(full, env.SITE_URL || new URL(request.url).origin) : undefined).catch(() => {});
        if (ctx?.waitUntil) ctx.waitUntil(alert); else await alert;
      }
      return json({ order_no: o.order_no, total_paise: o.total_paise, upi_link: upi, pay_url: `/pay/${o.order_no}?t=${await orderToken(env, o.order_no)}` }, 201);
    }

    if (route === 'POST /hooks/telegram') {
      if (!same(request.headers.get('x-telegram-bot-api-secret-token'), env.TELEGRAM_WEBHOOK_SECRET)) return json({ error: 'forbidden' }, 403);
      await handleUpdate(await request.json(), { ownerChatId: env.OWNER_CHAT_ID, store, tg: telegram(env), siteUrl: env.SITE_URL || new URL(request.url).origin });
      return json({ ok: true });
    }

    // Bank SMS forwarded by an SMS-forwarder app on the founder's phone.
    if (route === 'POST /hooks/sms') {
      if (!same((request.headers.get('authorization') || '').replace(/^Bearer /, ''), env.SMS_TOKEN)) return json({ error: 'forbidden' }, 403);
      const raw = (await request.text()).slice(0, 2000);
      const p = parseBankSms(raw);
      const m = matchPayment(p, await store.openOrders());
      await store.recordPayment(raw, p, m.order_no);
      const tg = telegram(env);
      if (m.status === 'match' || m.status === 'amount_differs') {
        const note = m.status === 'amount_differs' ? ' (amount differs from the order total!)' : '';
        await tg.send(env.OWNER_CHAT_ID, `${formatINR(p.amount_paise)} received${p.ref ? `, ref ${p.ref}` : ''}. Is this for ${m.order_no}?${note}`, payButtons(m.order_no, p.ref));
      } else if (m.status === 'ambiguous') {
        await tg.send(env.OWNER_CHAT_ID, `${formatINR(p.amount_paise)} received. It could be ${m.candidates.join(' or ')}. Reply "paid ALxxxx" for the right one.`);
      } else if (m.status === 'no_match') {
        await tg.send(env.OWNER_CHAT_ID, `${formatINR(p.amount_paise)} received but no waiting order has that amount.`);
      }
      return json({ ok: true, match: m.status });
    }

    // Signed invoice link sent to the customer: /invoice/AL1042?t=...
    const inv = url.pathname.match(/^\/invoice\/(AL\d{4,})$/);
    if (request.method === 'GET' && inv) {
      if (!env.INVOICE_SECRET || !same(url.searchParams.get('t'), await invoiceToken(env, inv[1]))) return json({ error: 'not_found' }, 404);
      const d = await store.invoiceData(inv[1]);
      if (!d) return json({ error: 'not_found' }, 404);
      const pdf = await makeInvoicePdf({ seller: { legalName: env.SELLER_LEGAL_NAME, address: env.SELLER_ADDRESS, contact: env.SELLER_CONTACT }, ...d });
      return new Response(pdf, { headers: { 'content-type': 'application/pdf', 'content-disposition': `inline; filename="${d.invoiceNo.replace(/\//g, '-')}.pdf"`, 'cache-control': 'private, no-store' } });
    }

    if (url.pathname.startsWith('/api/figurine/')) return figurineApi(request, env, store, ctx);

    const page = await pages(request, env, store);
    if (page) return page;
    return json({ error: 'not_found' }, 404);
  },

  async scheduled(event, env, ctx) {
    const store = makeStore(env.DB);
    if (event.cron === '*/15 * * * *') { ctx.waitUntil(Promise.all([syncProducts(env, store), syncSettings(env, store), syncSeasons(env, store)])); return; }
    // 02:30 UTC = 8:00 AM IST morning digest
    if (event.cron === '30 2 * * *') ctx.waitUntil(cleanPreviews(env, store));
    if (event.cron === '30 2 * * *' && env.TELEGRAM_BOT_TOKEN) {
      ctx.waitUntil(handleUpdate({ message: { chat: { id: env.OWNER_CHAT_ID }, text: '/today' } }, { ownerChatId: env.OWNER_CHAT_ID, store, tg: telegram(env), siteUrl: env.SITE_URL || '' }));
    }
  },
};
