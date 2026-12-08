import test from 'node:test';
import assert from 'node:assert/strict';
import { toPaise, formatINR, upiAmount } from '../src/money.js';
import { financialYear, orderNo, invoiceNo, parseOrderNo } from '../src/ids.js';
import { buildUpiLink, isValidVpa } from '../src/upi.js';
import { parseCsv, rowsToProducts } from '../src/sheet.js';
import { parseBankSms, matchPayment } from '../src/sms.js';
import { resolveWordSet, stateFromPin } from '../src/regions.js';
import { parseCommand, parseCallback, payButtons } from '../src/telegram.js';
import { validateCheckout } from '../src/orders.js';

test('money', () => {
  assert.equal(toPaise('₹1,299'), 129900);
  assert.equal(toPaise('1299.5'), 129950);
  assert.equal(toPaise('Rs. 12,499.05'), 1249905);
  assert.ok(Number.isNaN(toPaise('12a')));
  assert.equal(formatINR(129900), '₹1,299');
  assert.equal(formatINR(1249900000), '₹1,24,99,000');
  assert.equal(formatINR(129950), '₹1,299.50');
  assert.equal(upiAmount(129905), '1299.05');
});

test('ids', () => {
  assert.equal(financialYear(new Date('2026-12-05T00:00:00Z')), '2026-27');
  assert.equal(financialYear(new Date('2027-03-31T18:00:00Z')), '2026-27'); // 31 Mar 11:30 PM IST
  assert.equal(financialYear(new Date('2027-03-31T18:31:00Z')), '2027-28'); // 1 Apr 12:01 AM IST
  assert.equal(orderNo(42), 'AL1042');
  assert.equal(invoiceNo('2026-27', 1), 'AL/2026-27/0001');
  assert.equal(invoiceNo('2026-27', 12, 'credit_note'), 'AL/CN/2026-27/0012');
  assert.equal(parseOrderNo('mark al1042 paid'), 'AL1042');
  assert.equal(parseOrderNo('1042 paid'), 'AL1042');
  assert.equal(parseOrderNo('hello'), null);
});

test('upi link', () => {
  assert.ok(isValidVpa('maruthi.r@okicici'));
  assert.ok(!isValidVpa('not a vpa'));
  const l = buildUpiLink({ vpa: 'someone@okaxis', payee: 'Achyuta Labs', amountPaise: 129900, orderNo: 'AL1042' });
  assert.equal(l, 'upi://pay?pa=someone@okaxis&pn=Achyuta%20Labs&am=1299.00&cu=INR&tn=Order%20AL1042');
  assert.ok(!l.includes('tr=') && !l.includes('mc='));
  assert.throws(() => buildUpiLink({ vpa: 'x@y', amountPaise: 0, orderNo: 'AL1042' }));
});

test('sheet', () => {
  const csv = 'SKU,Name,Kind,Price,MRP,Occasions,Active,Name max len\n' +
    'lamp-roshni,"Name lamp, Roshni",Add a name,"₹1,299",1599,"Birthday, Anniversary",yes,10\n' +
    'pen-1,Pen stand,ready,899,799,,yes,\n' +
    'bad,Thing,weird,100,,,yes,\n' +
    'pen-1,Dup,ready,1,,,yes,\n' +
    'fig,Figurine,photo,,,,no,\n';
  const { products, errors } = rowsToProducts(parseCsv(csv));
  assert.equal(products.length, 3); // inactive unpriced photo row is allowed
  assert.deepEqual(products[0], { sku: 'LAMP-ROSHNI', name: 'Name lamp, Roshni', kind: 'name', craft_line: 'printed', category: null,
    occasions: 'birthday,anniversary', recipients: null, price_paise: 129900, mrp_paise: 159900, photos: null, name_max_len: 10, make_days: null, name_addon: 0, active: 1,
    slug: 'name-lamp-roshni', hook: null, details: null, colours: null, season: null, sort_order: 100 });
  assert.equal(products[1].mrp_paise, null, 'MRP below price is dropped');
  assert.equal(errors.length, 2); // bad kind, duplicate SKU
});

test('bank sms', () => {
  const a = parseBankSms('Rs.1,299.00 credited to A/c XX1234 on 05-12-26 by UPI from someone@okaxis. UPI Ref No 512345678901. Order AL1042 -Bank');
  assert.deepEqual(a, { credit: true, amount_paise: 129900, ref: '512345678901', order_no: 'AL1042' });
  const b = parseBankSms('INR 899.00 debited from A/c XX1234 for UPI txn to shop@ybl');
  assert.equal(b.credit, false);
  const open = [{ order_no: 'AL1042', total_paise: 129900 }, { order_no: 'AL1043', total_paise: 89900 }, { order_no: 'AL1044', total_paise: 89900 }];
  assert.equal(matchPayment(a, open).status, 'match');
  assert.equal(matchPayment({ credit: true, amount_paise: 89900 }, open).status, 'ambiguous');
  assert.equal(matchPayment({ credit: true, amount_paise: 5000 }, open).status, 'no_match');
  assert.equal(matchPayment(b, open).status, 'not_a_payment');
  assert.equal(matchPayment({ credit: true, amount_paise: 100000, order_no: 'AL1042' }, open).status, 'amount_differs');
});

test('regional words', () => {
  assert.equal(stateFromPin('522601'), 'AP'); // Narasaraopet, Palnadu
  assert.equal(stateFromPin('110001'), 'DL');
  assert.deepEqual(resolveWordSet({ country: 'IN', regionCode: 'AP' }), { set: 'te', source: 'ip' });
  assert.deepEqual(resolveWordSet({ country: 'IN', regionCode: 'AP', pin: '110001' }), { set: 'hi', source: 'pin' });
  assert.deepEqual(resolveWordSet({ choice: 'ta', pin: '110001' }), { set: 'ta', source: 'choice' });
  assert.deepEqual(resolveWordSet({ country: 'US', regionCode: 'CA' }), { set: 'default', source: 'default' });
});

test('telegram commands', () => {
  assert.deepEqual(parseCommand('mark 1042 paid'), { cmd: 'confirm_paid', order_no: 'AL1042', ref: null });
  assert.deepEqual(parseCommand('paid AL1042 512345678901'), { cmd: 'confirm_paid', order_no: 'AL1042', ref: '512345678901' });
  assert.equal(parseCommand('what prints today?').cmd, 'today');
  assert.equal(parseCommand('paid').cmd, 'need_order');
  const btn = payButtons('AL1042', '512345678901').inline_keyboard[0][0].callback_data;
  assert.ok(btn.length <= 64);
  assert.deepEqual(parseCallback(btn), { yes: true, order_no: 'AL1042', ref: '512345678901' });
  assert.equal(parseCallback('pay:y:DROP TABLE'), null);
});

test('checkout validation uses database prices', () => {
  const products = { LAMP: { sku: 'LAMP', name: 'Name lamp', kind: 'name', price_paise: 129900, name_max_len: 8, active: 1 },
    PEN: { sku: 'PEN', name: 'Pen stand', kind: 'ready', price_paise: 89900, active: 1 },
    FIG: { sku: 'FIG', name: 'Figurine', kind: 'photo', price_paise: 299900, active: 1 } };
  const good = { name: 'Ravi', whatsapp: '+91 98765 43210', address: { line1: '12 Main Road', city: 'Narasaraopet', pin: '522601' },
    items: [{ sku: 'lamp', personal_text: 'Amma', price_paise: 1 }, { sku: 'PEN', qty: 2 }] };
  const v = validateCheckout(good, products, { delivery_fee: 4900, free_delivery_over: 59900 });
  assert.ok(v.ok, v.errors.join());
  assert.equal(v.order.whatsapp, '9876543210');
  assert.equal(v.order.total_paise, 129900 + 2 * 89900); // client price ignored, free shipping over threshold
  const bad = validateCheckout({ ...good, whatsapp: '12345', items: [{ sku: 'LAMP', personal_text: 'Ammamma123' }, { sku: 'FIG' }] }, products);
  assert.deepEqual(bad.errors.sort(), ['name_text:LAMP', 'not_in_cart:FIG', 'whatsapp'].sort());
});

import { parseSettingsCsv, defaultSettings, publicSettings } from '../src/settings.js';

test('settings come from the Sheet, bad values fall back to defaults', () => {
  const csv = 'setting,value,note\nFree delivery over,"₹1,499",\ndelivery_fee,79\nname_addon_price,abc\nmystery,5\nmax_qty_per_item,4\n';
  const { values, errors } = parseSettingsCsv(csv);
  assert.deepEqual(values, { free_delivery_over: 149900, delivery_fee: 7900, max_qty_per_item: 4 });
  assert.equal(errors.length, 2);
  assert.equal(defaultSettings().free_delivery_over, 59900);
  assert.equal(defaultSettings().name_addon_price, 9900);
  assert.ok(!('max_qty_per_item' in publicSettings(defaultSettings())));
});

test('checkout uses configurable delivery, name add-on and qty limit', () => {
  const products = { PEN: { sku: 'PEN', name: 'Pen stand', kind: 'ready', price_paise: 49900, name_addon: 1, name_max_len: 10, active: 1 },
    CUP: { sku: 'CUP', name: 'Cup', kind: 'ready', price_paise: 30000, name_addon: 0, active: 1 } };
  const base = { name: 'Ravi', whatsapp: '9876543210', address: { line1: '12 Main Road', city: 'Narasaraopet', pin: '522601' } };
  const cfg = { ...defaultSettings(), delivery_fee: 7900, free_delivery_over: 59900, name_addon_price: 9900, max_qty_per_item: 3 };
  // 499 + 99 name = 598 < 599 -> delivery charged
  let v = validateCheckout({ ...base, items: [{ sku: 'PEN', personal_text: 'Ravali' }] }, products, cfg);
  assert.ok(v.ok, v.errors.join());
  assert.deepEqual(v.lines.map(l => [l.sku, l.unit_paise]), [['PEN', 49900], ['NAME-ADDON', 9900], ['SHIPPING', 7900]]);
  assert.equal(v.order.total_paise, 49900 + 9900 + 7900);
  // threshold changed in the Sheet -> free
  v = validateCheckout({ ...base, items: [{ sku: 'PEN', personal_text: 'Ravali' }] }, products, { ...cfg, free_delivery_over: 50000 });
  assert.equal(v.order.total_paise, 49900 + 9900);
  // name on a product without the add-on, and too many
  v = validateCheckout({ ...base, items: [{ sku: 'CUP', personal_text: 'Ravi' }, { sku: 'PEN', qty: 4 }] }, products, cfg);
  assert.deepEqual(v.errors.sort(), ['name_text:CUP', 'qty:PEN']);
});

import { handleUpdate as tgHandle, customerMessageLink, parseCommand as tgParse } from '../src/telegram.js';
test('telegram status buttons and shipped command', async () => {
  const orders = { AL1001: { order_no: 'AL1001', customer_name: 'Asha Rao', total_paise: 91700, status: 'paid', whatsapp: '9876543210' } };
  const sent = [];
  const store = { getOrder: async n => orders[n] || null, setStatus: async (n, st, a, d) => Object.assign(orders[n], { status: st, ...(d ? { tracking_url: d } : {}) }) };
  const tg = { send: async (c, t, m) => sent.push({ t, m }), answer: async () => {} };
  const ctx = { ownerChatId: '1', store, tg, siteUrl: 'https://x.test' };
  assert.deepEqual(tgParse('shipped AL1001 https://t.co/abc'), { cmd: 'shipped', order_no: 'AL1001', tracking: 'https://t.co/abc' });
  await tgHandle({ callback_query: { id: 'a', data: 'st:making:AL1001', message: { chat: { id: 1 } } } }, ctx);
  assert.equal(orders.AL1001.status, 'making');
  await tgHandle({ callback_query: { id: 'b', data: 'st:delivered:AL1001', message: { chat: { id: 1 } } } }, ctx);
  assert.equal(orders.AL1001.status, 'making', 'out-of-order tap is ignored');
  await tgHandle({ message: { chat: { id: 1 }, text: 'shipped AL1001 AWB123456' } }, ctx);
  assert.equal(orders.AL1001.status, 'shipped');
  const link = customerMessageLink(orders.AL1001, 'https://x.test');
  assert.ok(link.startsWith('https://wa.me/919876543210?text=') && decodeURIComponent(link).includes('AWB123456'));
  assert.ok(sent.at(-1).m.inline_keyboard[0].some(b => b.url === link));
});
