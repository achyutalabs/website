// Tiny HTML helper: html`...` escapes every value unless it is already safe (raw / html`` result).
const SAFE = Symbol('safe');
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);
export const raw = s => ({ [SAFE]: true, s: String(s) });
const out = v => v == null || v === false ? '' : Array.isArray(v) ? v.map(out).join('') : v[SAFE] ? v.s : esc(v);
export function html(strings, ...vals) {
  let s = strings[0];
  vals.forEach((v, i) => { s += out(v) + strings[i + 1]; });
  return raw(s);
}
export const str = v => out(v);
