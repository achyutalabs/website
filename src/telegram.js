// Telegram control room. Only the owner's chat can use it.
// Plain commands for now; an AI layer that understands free text can sit in front later.
import { parseOrderNo } from './ids.js';
import { formatINR } from './money.js';

export function parseCommand(text) {
  const t = String(text || '').trim();
  const low = t.toLowerCase();
  if (!t) return { cmd: 'none' };
  if (/^\/?(start|help)\b/.test(low)) return { cmd: 'help' };
  if (/^\/?today\b/.test(low) || /what.*(make|print).*today/.test(low)) return { cmd: 'today' };
  if (/^\/?(unpaid|pending|waiting)\b/.test(low)) return { cmd: 'unpaid' };
  if (/^\/?shipped\b/.test(low)) {
    const order_no = parseOrderNo(t);
    const rest = t.replace(/^\/?shipped\s*/i, '').replace(/\bAL\d{4,}\b/i, '').trim();
    return order_no ? { cmd: 'shipped', order_no, tracking: rest.slice(0, 300) || null } : { cmd: 'need_order' };
  }
  if (/\bpaid\b/.test(low)) {
    const order_no = parseOrderNo(t);
    const ref = (t.match(/\b(\d{10,16})\b/) || [])[1] || null;
    return order_no ? { cmd: 'confirm_paid', order_no, ref } : { cmd: 'need_order' };
  }
  if (/^\/?(status|order)\b/.test(low)) {
    const order_no = parseOrderNo(t);
    return order_no ? { cmd: 'status', order_no } : { cmd: 'need_order' };
  }
  return { cmd: 'unknown' };
}

// callback_data is limited to 64 bytes: "pay:y:AL1042:<ref>" / "pay:n:AL1042".
export function payButtons(order_no, ref) {
  return { inline_keyboard: [[
    { text: 'Yes, mark paid', callback_data: `pay:y:${order_no}:${ref || ''}`.slice(0, 64) },
    { text: 'No', callback_data: `pay:n:${order_no}` },
  ]] };
}

export function parseCallback(data) {
  const d = String(data || '');
  const s = d.match(/^st:(making|packed|delivered):(AL\d{4,})$/);
  if (s) return { status: s[1], order_no: s[2] };
  const m = d.match(/^pay:([yn]):(AL\d{4,})(?::(\d*))?$/);
  return m ? { yes: m[1] === 'y', order_no: m[2], ref: m[3] || null } : null;
}

// What comes next for an order, as buttons. "Shipped" needs a tracking link, so it is a typed command.
const NEXT = { paid: ['making', 'Start making'], making: ['packed', 'Packed'], shipped: ['delivered', 'Delivered'] };
export function statusButtons(o, siteUrl) {
  const row = [];
  const n = NEXT[o.status];
  if (n) row.push({ text: n[1], callback_data: `st:${n[0]}:${o.order_no}` });
  const wa = customerMessageLink(o, siteUrl);
  if (wa) row.push({ text: 'WhatsApp customer', url: wa });
  return row.length ? { inline_keyboard: [row] } : undefined;
}

// One-tap prefilled WhatsApp message to the customer, matching the order's status.
export function customerMessage(o, siteUrl = '') {
  const first = String(o.customer_name || '').split(' ')[0] || 'there';
  const track = siteUrl ? ` Track it here: ${siteUrl}/track` : '';
  switch (o.status) {
    case 'awaiting_payment': return `Hi ${first}, this is Ravali from Achyuta Labs. Your order ${o.order_no} (${formatINR(o.total_paise)}) is waiting for UPI payment. Reply here if anything is unclear.`;
    case 'paid': return `Hi ${first}, payment received for ${o.order_no}. Thank you! We make every gift to order, and we will tell you when yours is on its way.${track}`;
    case 'making': return `Hi ${first}, we have started making your order ${o.order_no}.${track}`;
    case 'packed': return `Hi ${first}, your order ${o.order_no} is made, checked and packed. It ships next.${track}`;
    case 'shipped': return `Hi ${first}, your order ${o.order_no} is on its way!${o.tracking_url ? ` Courier tracking: ${o.tracking_url}` : ''}`;
    case 'delivered': return `Hi ${first}, we hope ${o.order_no} reached you safely and made someone smile. Thank you for choosing Achyuta Labs.`;
    default: return null;
  }
}
export function customerMessageLink(o, siteUrl) {
  const t = customerMessage(o, siteUrl);
  const n = String(o.whatsapp || '').replace(/\D/g, '').slice(-10);
  return t && /^[6-9]\d{9}$/.test(n) ? `https://wa.me/91${n}?text=${encodeURIComponent(t)}` : null;
}

export const HELP = [
  'Achyuta Labs control room',
  '/today - what to make today and payments waiting',
  '/unpaid - orders waiting for payment',
  'paid AL1042 - mark an order paid (asks Yes/No first)',
  'status AL1042 - one order, with buttons for the next step',
  'shipped AL1042 <tracking link or AWB> - mark shipped',
  'Buttons: Start making, Packed, Delivered, and WhatsApp customer (a ready message to send)',
].join('\n');

export function describeOrder(o) {
  return `${o.order_no} · ${o.customer_name} · ${formatINR(o.total_paise)} · ${o.status.replace('_', ' ')}`;
}

// Main entry. `store` hides the database; `tg.send(chatId, text, markup)` talks to Telegram.
export async function handleUpdate(update, { ownerChatId, store, tg, siteUrl = '' }) {
  const msg = update.message;
  const cb = update.callback_query;
  const chatId = String(msg?.chat?.id ?? cb?.message?.chat?.id ?? '');
  if (!chatId || chatId !== String(ownerChatId)) return { ignored: true }; // owner only

  if (cb) {
    const c = parseCallback(cb.data);
    if (tg.answer) await tg.answer(cb.id);
    if (!c) return { ignored: true };
    if (c.status) {
      const o0 = await store.getOrder(c.order_no);
      const from = { making: 'paid', packed: 'making', delivered: 'shipped' }[c.status];
      if (!o0 || o0.status !== from) { await tg.send(chatId, o0 ? `${o0.order_no} is ${o0.status.replace('_', ' ')} now, so I left it.` : `No order ${c.order_no}.`); return { done: 'stale' }; }
      const o = await store.setStatus(c.order_no, c.status, 'owner:telegram');
      await tg.send(chatId, `${describeOrder(o)}${c.status === 'packed' ? `\nWhen it ships, send: shipped ${o.order_no} <tracking link>` : ''}`, statusButtons(o, siteUrl));
      return { done: c.status };
    }
    if (!c.yes) { await tg.send(chatId, `Left ${c.order_no} as it was.`); return { done: 'declined' }; }
    const r = await store.markPaid(c.order_no, c.ref, 'owner:telegram');
    const o = r.ok ? await store.getOrder(c.order_no) : null;
    await tg.send(chatId, r.ok ? `${c.order_no} marked paid. Invoice ${r.invoice_no} created.` : `Could not mark ${c.order_no} paid: ${r.reason}`, o ? statusButtons(o, siteUrl) : undefined);
    return { done: r.ok ? 'paid' : 'failed' };
  }

  const p = parseCommand(msg?.text);
  switch (p.cmd) {
    case 'help': case 'unknown': case 'none':
      await tg.send(chatId, HELP); break;
    case 'need_order':
      await tg.send(chatId, 'Which order? For example: paid AL1042'); break;
    case 'unpaid': {
      const list = await store.openOrders();
      await tg.send(chatId, list.length ? list.map(describeOrder).join('\n') : 'No orders waiting for payment.'); break;
    }
    case 'today': {
      const d = await store.digest();
      await tg.send(chatId, [`To make: ${d.toMake.length}`, ...d.toMake.map(describeOrder),
        `Waiting for payment: ${d.unpaid.length}`, `Paid yesterday: ${formatINR(d.paidYesterdayPaise)}`].join('\n'));
      break;
    }
    case 'status': {
      const o = await store.getOrder(p.order_no);
      await tg.send(chatId, o ? describeOrder(o) : `No order ${p.order_no}.`, o ? statusButtons(o, siteUrl) : undefined); break;
    }
    case 'shipped': {
      const o0 = await store.getOrder(p.order_no);
      if (!o0) { await tg.send(chatId, `No order ${p.order_no}.`); break; }
      if (!['paid', 'making', 'packed'].includes(o0.status)) { await tg.send(chatId, `${o0.order_no} is ${o0.status.replace('_', ' ')}, so I left it.`); break; }
      if (!p.tracking) { await tg.send(chatId, `Add the tracking link or AWB number: shipped ${o0.order_no} <link>`); break; }
      const o = await store.setStatus(p.order_no, 'shipped', 'owner:telegram', p.tracking);
      await tg.send(chatId, `${describeOrder(o)}\nTap below to tell the customer.`, statusButtons(o, siteUrl));
      break;
    }
    case 'confirm_paid': {
      const o = await store.getOrder(p.order_no);
      if (!o) { await tg.send(chatId, `No order ${p.order_no}.`); break; }
      if (o.status !== 'awaiting_payment') { await tg.send(chatId, `${o.order_no} is already ${o.status.replace('_', ' ')}.`); break; }
      await tg.send(chatId, `Mark ${describeOrder(o)} as paid?`, payButtons(o.order_no, p.ref));
      break;
    }
  }
  return { done: p.cmd };
}
