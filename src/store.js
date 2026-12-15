// Database access (Cloudflare D1). Every multi-step write runs in one batch = one transaction.
import { financialYear } from './ids.js';
import { defaultSettings } from './settings.js';

export function makeStore(db) {
  return {
    async productsBySku(skus) {
      if (!skus.length) return {};
      const q = `SELECT * FROM products WHERE sku IN (${skus.map(() => '?').join(',')})`;
      const { results } = await db.prepare(q).bind(...skus.map(s => String(s).toUpperCase())).all();
      return Object.fromEntries(results.map(p => [p.sku, p]));
    },

    async activeProducts() {
      const { results } = await db.prepare('SELECT sku,name,kind,craft_line,category,occasions,recipients,price_paise,mrp_paise,photos,name_max_len,make_days,name_addon,slug,hook,details,colours,season,sort_order FROM products WHERE active=1 ORDER BY sort_order,name').all();
      return results;
    },

    async replaceProducts(products) {
      const cols = ['sku','name','kind','craft_line','category','occasions','recipients','price_paise','mrp_paise','photos','name_max_len','make_days','name_addon','active','slug','hook','details','colours','season','sort_order'];
      const ins = db.prepare(`INSERT INTO products (${cols.join(',')},updated_at) VALUES (${cols.map(() => '?').join(',')},datetime('now'))
        ON CONFLICT(sku) DO UPDATE SET ${cols.slice(1).map(c => `${c}=excluded.${c}`).join(',')},updated_at=datetime('now')`);
      const keep = products.map(p => p.sku);
      const defaults = { craft_line: 'printed', active: 1, name_addon: 0, sort_order: 100 };
      const stmts = products.map(p => ins.bind(...cols.map(c => p[c] ?? defaults[c] ?? null)));
      // Products removed from the sheet are hidden, not deleted (old orders still point at them).
      stmts.push(keep.length
        ? db.prepare(`UPDATE products SET active=0 WHERE sku NOT IN (${keep.map(() => '?').join(',')})`).bind(...keep)
        : db.prepare('UPDATE products SET active=0'));
      await db.batch(stmts);
    },

    async settings() {
      const { results } = await db.prepare('SELECT key,value FROM settings').all();
      return { ...defaultSettings(), ...Object.fromEntries(results.map(r => [r.key, r.value])) };
    },

    // Only keys in the Sheet change; keys removed from the Sheet fall back to the defaults.
    async replaceSettings(values) {
      const ins = db.prepare(`INSERT INTO settings (key,value,updated_at) VALUES (?,?,datetime('now'))
        ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=datetime('now')`);
      const keys = Object.keys(values);
      await db.batch([
        keys.length ? db.prepare(`DELETE FROM settings WHERE key NOT IN (${keys.map(() => '?').join(',')})`).bind(...keys)
                    : db.prepare('DELETE FROM settings'),
        ...keys.map(k => ins.bind(k, values[k])),
      ]);
    },

    async createOrder(order, lines) {
      const ref = crypto.randomUUID();
      const cols = Object.keys(order);
      await db.batch([
        db.prepare(`INSERT INTO orders (order_no,client_ref,${cols.join(',')}) VALUES (?1,?1,${cols.map((_, i) => `?${i + 2}`).join(',')})`).bind(ref, ...cols.map(c => order[c])),
        ...lines.map(l => db.prepare(`INSERT INTO order_items (order_id,sku,name,qty,unit_paise,personal_text,options)
          SELECT id,?,?,?,?,?,? FROM orders WHERE client_ref=?`).bind(l.sku, l.name, l.qty, l.unit_paise, l.personal_text, l.options, ref)),
        db.prepare(`UPDATE orders SET order_no='AL'||(1000+id) WHERE client_ref=?`).bind(ref),
        db.prepare(`INSERT INTO events (order_no,actor,action) SELECT order_no,'customer','order_created' FROM orders WHERE client_ref=?`).bind(ref),
      ]);
      return db.prepare('SELECT order_no,total_paise FROM orders WHERE client_ref=?').bind(ref).first();
    },

    productBySlug(slug) {
      return db.prepare('SELECT * FROM products WHERE slug=? AND active=1').bind(slug).first();
    },

    async seasons() {
      const { results } = await db.prepare("SELECT * FROM seasons s WHERE active=1 AND (opens > date('now', '+330 minutes') OR EXISTS (SELECT 1 FROM products p WHERE p.season = s.key AND p.active = 1)) ORDER BY opens").all();
      return results;
    },

    async replaceSeasons(rows) {
      const cols = ['key','name','headline','opens','order_by','ships','event_date','active'];
      const ins = db.prepare(`INSERT INTO seasons (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})
        ON CONFLICT(key) DO UPDATE SET ${cols.slice(1).map(c => `${c}=excluded.${c}`).join(',')}`);
      const keep = rows.map(r => r.key);
      await db.batch([...rows.map(r => ins.bind(...cols.map(c => r[c] ?? null))),
        keep.length ? db.prepare(`UPDATE seasons SET active=0 WHERE key NOT IN (${keep.map(() => '?').join(',')})`).bind(...keep) : db.prepare('UPDATE seasons SET active=0')]);
    },

    async orderItems(order_id) {
      const { results } = await db.prepare('SELECT sku,name,qty,unit_paise,personal_text,options FROM order_items WHERE order_id=? ORDER BY id').bind(order_id).all();
      return results;
    },

    async setStatus(order_no, status, actor, detail = null) {
      await db.batch([
        db.prepare(`UPDATE orders SET status=?2, tracking_url=COALESCE(?3,tracking_url) WHERE order_no=?1`).bind(order_no, status, status === 'shipped' ? detail : null),
        db.prepare(`INSERT INTO events (order_no,actor,action,detail) VALUES (?,?,?,?)`).bind(order_no, actor, `status_${status}`, detail),
      ]);
      return this.getOrder(order_no);
    },

    getOrder(order_no) {
      return db.prepare('SELECT * FROM orders WHERE order_no=?').bind(order_no).first();
    },

    async openOrders() {
      const { results } = await db.prepare(`SELECT order_no,customer_name,total_paise,status FROM orders WHERE status='awaiting_payment' ORDER BY id`).all();
      return results;
    },

    async digest() {
      const toMake = (await db.prepare(`SELECT order_no,customer_name,total_paise,status FROM orders WHERE status IN ('paid','making') ORDER BY paid_at`).all()).results;
      const unpaid = await this.openOrders();
      const y = await db.prepare(`SELECT COALESCE(SUM(total_paise),0) AS s FROM orders WHERE paid_at >= datetime('now','-1 day') AND status!='cancelled'`).first();
      return { toMake, unpaid, paidYesterdayPaise: y.s };
    },

    // Idempotent: a second call does nothing and returns the same invoice.
    async markPaid(order_no, ref, actor, now = new Date()) {
      const fy = financialYear(now);
      const next = `COALESCE((SELECT MAX(seq) FROM invoices WHERE fy=?1 AND kind='invoice'),0)+1`;
      await db.batch([
        db.prepare(`UPDATE orders SET status='paid', paid_at=datetime('now'), upi_ref=COALESCE(?2,upi_ref) WHERE order_no=?1 AND status='awaiting_payment'`).bind(order_no, ref || null),
        db.prepare(`INSERT INTO invoices (invoice_no,fy,seq,order_id,total_paise)
          SELECT 'AL/'||?1||'/'||printf('%04d', ${next}), ?1, ${next}, o.id, o.total_paise FROM orders o
          WHERE o.order_no=?2 AND o.status='paid' AND NOT EXISTS (SELECT 1 FROM invoices i WHERE i.order_id=o.id AND i.kind='invoice')`).bind(fy, order_no),
        db.prepare(`INSERT INTO events (order_no,actor,action,detail) SELECT ?1,?2,'marked_paid',?3 WHERE EXISTS (SELECT 1 FROM orders WHERE order_no=?1 AND status='paid')`).bind(order_no, actor, ref || null),
      ]);
      const r = await db.prepare(`SELECT o.status, i.invoice_no FROM orders o LEFT JOIN invoices i ON i.order_id=o.id AND i.kind='invoice' WHERE o.order_no=?`).bind(order_no).first();
      if (!r) return { ok: false, reason: 'no such order' };
      if (!r.invoice_no) return { ok: false, reason: `order is ${r.status}` };
      return { ok: true, invoice_no: r.invoice_no };
    },

    recordPayment(raw, parsed, matched) {
      return db.prepare('INSERT INTO payments_seen (raw_text,amount_paise,ref,matched_order) VALUES (?,?,?,?)')
        .bind(String(raw).slice(0, 1000), parsed.amount_paise, parsed.ref, matched || null).run();
    },

    async invoiceData(order_no) {
      const order = await this.getOrder(order_no);
      if (!order) return null;
      const inv = await db.prepare(`SELECT invoice_no, created_at FROM invoices WHERE order_id=? AND kind='invoice'`).bind(order.id).first();
      const { results: items } = await db.prepare('SELECT name,qty,unit_paise,personal_text FROM order_items WHERE order_id=? ORDER BY id').bind(order.id).all();
      return inv ? { order, items, invoiceNo: inv.invoice_no, date: inv.created_at.slice(0, 10) } : null;
    },
  };
}
