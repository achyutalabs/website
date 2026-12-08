// Reads bank "money received" SMS forwarded from the founder's phone and
// suggests which order it pays for. Never marks anything paid by itself:
// the owner confirms every match with a Yes in Telegram.

const AMOUNT = /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i;
const CREDIT = /\b(credited|received|deposited|cr\b)/i;
const DEBIT = /\b(debited|spent|paid to|sent to|withdrawn)\b/i;
const REF = /(?:upi\s*ref(?:erence)?(?:\s*no)?|utr(?:\s*no)?|ref(?:erence)?\s*(?:no|id)?)\.?\s*[:#-]?\s*(\d{10,16})/i;

export function parseBankSms(text) {
  const t = String(text || '');
  const credit = CREDIT.test(t) && !(DEBIT.test(t) && !/credited/i.test(t));
  const m = t.match(AMOUNT);
  const amount = m ? Math.round(Number(m[1].replace(/,/g, '')) * 100) : null;
  const ref = (t.match(REF) || [])[1] || null;
  const order = (t.toUpperCase().match(/\bAL\s?(\d{4,})\b/) || [])[1];
  return { credit, amount_paise: amount, ref, order_no: order ? `AL${order}` : null };
}

// openOrders: [{ order_no, total_paise }] still awaiting payment.
export function matchPayment(p, openOrders) {
  if (!p.credit || !p.amount_paise) return { status: 'not_a_payment' };
  if (p.order_no) {
    const o = openOrders.find(x => x.order_no === p.order_no);
    if (o) return { status: o.total_paise === p.amount_paise ? 'match' : 'amount_differs', order_no: o.order_no };
  }
  const same = openOrders.filter(x => x.total_paise === p.amount_paise);
  if (same.length === 1) return { status: 'match', order_no: same[0].order_no };
  if (same.length > 1) return { status: 'ambiguous', candidates: same.map(x => x.order_no) };
  return { status: 'no_match' };
}
