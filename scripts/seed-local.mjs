// Local preview: creates the local D1 tables and loads the Sheet templates.
// npm run seed && npm run dev   (then open http://localhost:8787)
import { readFileSync } from 'node:fs';
import { getPlatformProxy } from 'wrangler';
import { makeStore } from '../src/store.js';
import { parseCsv, rowsToProducts } from '../src/sheet.js';
import { rowsToSeasons } from '../src/seasons.js';

const { env, dispose } = await getPlatformProxy({ configPath: './wrangler.jsonc', persist: true });
for (const file of ['schema.sql', 'migrations/0002_pages.sql'])
  for (const stmt of readFileSync(file, 'utf8').replace(/--.*$/gm, '').split(';').map(s => s.trim()).filter(Boolean))
    await env.DB.prepare(stmt).run().catch(e => { if (!/duplicate column|already exists/.test(e.message)) throw e; });
const store = makeStore(env.DB);
const demo = process.argv.includes('--demo-prices'); // turns on the Christmas rows with sample prices, local only
const rows = parseCsv(readFileSync('sheet-templates/products-tab.csv', 'utf8'));
const { products, errors } = rowsToProducts(rows);
if (demo) products.forEach(p => { if (p.season && !p.price_paise) { p.price_paise = 34900; p.active = 1; } if (!p.active && p.category === 'desk') { p.price_paise = 49900; p.active = 1; } });
await store.replaceProducts(products);
const s = rowsToSeasons(parseCsv(readFileSync('sheet-templates/seasons-tab.csv', 'utf8')));
await store.replaceSeasons(s.seasons);
console.log(`products ${products.length} (${products.filter(p => p.active).length} on sale), seasons ${s.seasons.length}`, errors, s.errors);
await dispose();
