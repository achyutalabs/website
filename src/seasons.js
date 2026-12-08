// "Seasons" tab of the Sheet: one row per seasonal pre-order catalogue.
// Columns: key, name, headline, opens, order_by, ships, event_date, active. Dates YYYY-MM-DD (IST).
const DATE = /^\d{4}-\d{2}-\d{2}$/;
export function rowsToSeasons(rows) {
  const seasons = [], errors = [];
  if (!rows.length) return { seasons, errors: ['The Seasons tab is empty'] };
  const head = rows[0].map(h => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
  const get = (r, k) => (head.indexOf(k) >= 0 ? String(r[head.indexOf(k)] ?? '').trim() : '');
  rows.slice(1).forEach((r, i) => {
    const key = get(r, 'key').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    if (!key) return;
    const s = { key, name: get(r, 'name') || key, headline: get(r, 'headline') || null, opens: get(r, 'opens'), order_by: get(r, 'order_by'),
      ships: get(r, 'ships'), event_date: get(r, 'event_date') || null, active: /^(no|n|false|0)$/i.test(get(r, 'active')) ? 0 : 1 };
    const bad = ['opens', 'order_by', 'ships'].filter(k => !DATE.test(s[k]));
    if (bad.length) { errors.push(`Row ${i + 2} (${key}): ${bad.join(', ')} must be dates like 2026-12-16`); return; }
    if (!(s.opens <= s.order_by && s.order_by <= s.ships)) { errors.push(`Row ${i + 2} (${key}): dates must go opens ≤ order_by ≤ ships`); return; }
    seasons.push(s);
  });
  return { seasons, errors };
}
