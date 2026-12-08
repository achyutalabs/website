// UPI payment links ("upi://pay?...") for a personal UPI ID.
// Kept to the basic parameters (pa, pn, am, cu, tn). Merchant-only fields such as
// mc (merchant code) and tr (transaction ref) are left out on purpose: on a personal
// ID some apps reject links that carry them.
import { upiAmount } from './money.js';

const VPA = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/;

export function isValidVpa(vpa) {
  return VPA.test(String(vpa || ''));
}

export function buildUpiLink({ vpa, payee, amountPaise, orderNo }) {
  if (!isValidVpa(vpa)) throw new Error('invalid UPI ID');
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) throw new Error('invalid amount');
  if (!/^AL\d{4,}$/.test(orderNo)) throw new Error('invalid order number');
  const q = [
    ['pa', vpa],
    ['pn', payee || 'Achyuta Labs'],
    ['am', upiAmount(amountPaise)],
    ['cu', 'INR'],
    ['tn', `Order ${orderNo}`],
  ].map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%40/g, "@")}`).join('&');
  return `upi://pay?${q}`;
}
