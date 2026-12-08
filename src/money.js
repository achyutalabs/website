// Money helpers. All amounts are integer paise.

export function toPaise(input) {
  if (input === null || input === undefined || input === '') return null;
  const s = String(input).replace(/[₹,\s]|rs\.?|inr/gi, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
  const [r, p = ''] = s.split('.');
  return Number(r) * 100 + Number((p + '00').slice(0, 2));
}

// ₹1,299 or ₹12,499.50 with Indian digit grouping.
export function formatINR(paise, { symbol = '₹' } = {}) {
  const neg = paise < 0;
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const p = abs % 100;
  const s = String(rupees);
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const grouped = rest ? `${rest},${last3}` : last3;
  return `${neg ? '-' : ''}${symbol}${grouped}${p ? '.' + String(p).padStart(2, '0') : ''}`;
}

// "1299.00" as UPI expects.
export function upiAmount(paise) {
  return `${Math.floor(paise / 100)}.${String(paise % 100).padStart(2, '0')}`;
}
