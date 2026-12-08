// Order and invoice numbers.

const IST_OFFSET_MIN = 330;

export function istDate(d = new Date()) {
  return new Date(d.getTime() + IST_OFFSET_MIN * 60000);
}

// Indian financial year (1 Apr to 31 Mar), in IST: "2026-27".
export function financialYear(d = new Date()) {
  const t = istDate(d);
  const y = t.getUTCFullYear();
  const start = t.getUTCMonth() >= 3 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

// Short, speakable order number: AL1001, AL1002, ... from the database row id.
export function orderNo(rowId) {
  if (!Number.isInteger(rowId) || rowId < 1) throw new Error('bad row id');
  return `AL${1000 + rowId}`;
}

export function parseOrderNo(text) {
  const m = String(text).toUpperCase().match(/\bAL\s?-?(\d{4,})\b/) || String(text).match(/(?:^|\s|#)(\d{4,})(?:\s|$)/);
  return m ? `AL${m[1]}` : null;
}

// AL/2026-27/0001 (invoices) or AL/CN/2026-27/0001 (credit notes).
export function invoiceNo(fy, seq, kind = 'invoice') {
  if (!/^\d{4}-\d{2}$/.test(fy) || !Number.isInteger(seq) || seq < 1) throw new Error('bad invoice parts');
  return `AL/${kind === 'credit_note' ? 'CN/' : ''}${fy}/${String(seq).padStart(4, '0')}`;
}
