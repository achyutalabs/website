// Runs the Worker against a real local D1 (Miniflare) with Telegram calls captured.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import worker, { invoiceToken, syncSettings } from '../src/index.js';
import { makeStore } from '../src/store.js';

const { env: proxyEnv, dispose } = await getPlatformProxy({ configPath: './wrangler.jsonc', persist: false });
const env = { ...proxyEnv, UPI_ID: 'achyuta@okaxis', UPI_PAYEE_NAME: 'Achyuta Labs', TELEGRAM_BOT_TOKEN: 'T', OWNER_CHAT_ID: '111',
  TELEGRAM_WEBHOOK_SECRET: 'tg-secret', SMS_TOKEN: 'sms-secret', INVOICE_SECRET: 'inv-secret',
  SELLER_LEGAL_NAME: 'Test Seller', SELLER_ADDRESS: 'Palnadu, AP', SETTINGS_CSV_URL: 'https://sheet.test/settings.csv' };

const sent = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => {
  if (String(url) === 'https://sheet.test/settings.csv') return new Response('setting,value\ndelivery_fee,49\nfree_delivery_over,599\n');
  if (String(url).startsWith('https://api.telegram.org/')) { sent.push(JSON.parse(init.body)); return new Response('{"ok":true}'); }
  return realFetch(url, init);
};
const call = (method, path, { body, headers = {} } = {}) =>
  worker.fetch(new Request(`https://shop.test${path}`, { method, headers, body: typeof body === 'string' ? body : body && JSON.stringify(body) }), env);

test.before(async () => {
  for (const file of ['schema.sql', 'migrations/0002_pages.sql'])
    for (const stmt of readFileSync(file, 'utf8').replace(/--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean)) {
      await env.DB.prepare(stmt).run();
    }
  await makeStore(env.DB).replaceProducts([
    { sku: 'LAMP', name: 'Name lamp, Roshni', kind: 'name', price_paise: 129900, name_max_len: 10, active: 1 },
    { sku: 'PEN', name: 'Pen stand', kind: 'ready', price_paise: 39900, active: 1 },
  ]);
  const r = await syncSettings(env, makeStore(env.DB));
  assert.deepEqual(r, { count: 2, errors: [] });
});

test('settings API shows Sheet values to pages', async () => {
  const { settings } = await (await call('GET', '/api/settings')).json();
  assert.equal(settings.free_delivery_over, 59900);
  assert.equal(settings.delivery_fee, 4900);
  assert.equal(settings.name_addon_price, 9900); // default, not in the Sheet
  assert.ok(!('max_qty_per_item' in settings));
});
test.after(async () => { globalThis.fetch = realFetch; await dispose(); });

const checkout = { name: 'Ravi Kumar', whatsapp: '9876543210', address: { line1: '12 Main Road', city: 'Narasaraopet', pin: '522601' },
  items: [{ sku: 'LAMP', personal_text: 'Amma' }] };

test('order, SMS match, Yes in Telegram, invoice', async () => {
  let r = await call('POST', '/api/orders', { body: checkout });
  assert.equal(r.status, 201);
  const o = await r.json();
  assert.match(o.order_no, /^AL1\d{3}$/);
  assert.equal(o.total_paise, 129900);
  assert.equal(o.upi_link, `upi://pay?pa=achyuta@okaxis&pn=Achyuta%20Labs&am=1299.00&cu=INR&tn=Order%20${o.order_no}`);
  assert.match(sent.at(-1).text, /New order AL1/);

  // Small order pays delivery fee
  r = await call('POST', '/api/orders', { body: { ...checkout, items: [{ sku: 'PEN' }] } });
  assert.equal((await r.json()).total_paise, 39900 + 4900);

  // Bad input rejected
  r = await call('POST', '/api/orders', { body: { ...checkout, whatsapp: '123' } });
  assert.equal(r.status, 422);

  // SMS arrives -> owner asked
  r = await call('POST', '/hooks/sms', { body: `Rs.1,299.00 credited by UPI. UPI Ref No 512345678901. Order ${o.order_no}`, headers: { authorization: 'Bearer sms-secret' } });
  assert.equal((await r.json()).match, 'match');
  const ask = sent.at(-1);
  assert.equal(ask.chat_id, '111');
  const yes = ask.reply_markup.inline_keyboard[0][0].callback_data;

  // Wrong secret / wrong chat are ignored
  assert.equal((await call('POST', '/hooks/sms', { body: 'x', headers: { authorization: 'Bearer nope' } })).status, 403);
  await call('POST', '/hooks/telegram', { headers: { 'x-telegram-bot-api-secret-token': 'tg-secret' }, body: { callback_query: { id: '1', data: yes, message: { chat: { id: 999 } } } } });
  assert.equal((await makeStore(env.DB).getOrder(o.order_no)).status, 'awaiting_payment');

  // Owner taps Yes (twice: must stay idempotent)
  for (let i = 0; i < 2; i++) {
    r = await call('POST', '/hooks/telegram', { headers: { 'x-telegram-bot-api-secret-token': 'tg-secret' }, body: { callback_query: { id: '1', data: yes, message: { chat: { id: 111 } } } } });
    assert.equal(r.status, 200);
  }
  const paid = await makeStore(env.DB).getOrder(o.order_no);
  assert.equal(paid.status, 'paid');
  assert.equal(paid.upi_ref, '512345678901');
  const invs = (await env.DB.prepare('SELECT invoice_no FROM invoices').all()).results;
  assert.equal(invs.length, 1);
  assert.match(invs[0].invoice_no, /^AL\/20\d{2}-\d{2}\/0001$/);

  // Invoice PDF behind a signed link
  assert.equal((await call('GET', `/invoice/${o.order_no}?t=wrong`)).status, 404);
  r = await call('GET', `/invoice/${o.order_no}?t=${await invoiceToken(env, o.order_no)}`);
  assert.equal(r.headers.get('content-type'), 'application/pdf');
  const pdf = new Uint8Array(await r.arrayBuffer());
  assert.equal(new TextDecoder().decode(pdf.slice(0, 5)), '%PDF-');

  // Morning digest lists it under "to make"
  await call('POST', '/hooks/telegram', { headers: { 'x-telegram-bot-api-secret-token': 'tg-secret' }, body: { message: { chat: { id: 111 }, text: '/today' } } });
  assert.match(sent.at(-1).text, new RegExp(`To make: 1\\n${o.order_no}`));
});

test('words endpoint follows PIN over IP', async () => {
  const r = await call('GET', '/api/words?pin=110001');
  assert.equal((await r.json()).words.mother, 'Mummy');
});
