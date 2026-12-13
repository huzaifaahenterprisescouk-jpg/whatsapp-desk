// ERP invoice / DC link: reads, from your own ERP (its /api/desk/docs address + token), which invoice and DC numbers
// belong to each PO / P.R number, and shows them next to the orders (Company report, Order tracking, search, reports).
// Read-only: nothing is ever written to the ERP.
const store = require('./store');

const box = () => (store.db.erpdocs = store.db.erpdocs || { enabled: false, url: '', token: '', everyMin: 5, sinceDays: 540, last: 0, lastCount: 0, lastError: '', docs: [] });
const normId = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const digits = s => String(s || '').replace(/\D/g, '');
const clip = (v, n) => String(v == null ? '' : v).slice(0, n);

let byPo = new Map(), byPr = new Map(), byDigits = new Map(), built = -1;
function build() {
  const b = box(); byPo = new Map(); byPr = new Map(); byDigits = new Map();
  const add = (m, k, d) => { if (!k) return; (m.get(k) || m.set(k, []).get(k)).push(d); };
  for (const d of b.docs || []) { add(byPo, normId(d.po), d); add(byPr, normId(d.pr), d); const g = digits(d.po); if (g.length >= 5) add(byDigits, g, d); }
  built = b.last;
}
// the ERP documents of one order of the desk (matched by PO no, else by P.R no)
function forOrder(o) {
  const b = box(); if (!b.enabled || !(b.docs || []).length) return null;
  if (built !== b.last) build();
  const po = normId(o.po), pr = normId(o.pr);
  let hit = (po && byPo.get(po)) || (pr && byPr.get(pr)) || null;
  if (!hit && po) { const g = digits(o.po); if (g.length >= 5) hit = byDigits.get(g) || null; }
  if (!hit) return null;
  // one P.R of a PO: keep the documents of that P.R when the order has one and the PO has several
  if (pr && hit.length > 1) { const f = hit.filter(d => normId(d.pr) === pr); if (f.length) hit = f; }
  const uniq = a => [...new Set(a.filter(v => v != null && String(v) !== '').map(String))];
  return {
    invoices: uniq(hit.map(d => d.invoice)), dcs: uniq(hit.map(d => d.dc)),
    delivered: uniq(hit.map(d => d.delivered)), courier: uniq(hit.map(d => d.courier)), tracking: uniq(hit.map(d => d.tracking)),
    billing: uniq(hit.flatMap(d => (d.billing || []).map(x => x.invoice))), customer: uniq(hit.map(d => d.customer)).join(', '), docs: hit,
  };
}
// the extra [label, value] pairs shown / searched / chosen as columns
function pairs(o) {
  const r = forOrder(o); if (!r) return [];
  const out = [];
  if (r.invoices.length) out.push(['ERP invoice no', r.invoices.join(', ')]);
  if (r.dcs.length) out.push(['ERP DC no', r.dcs.join(', ')]);
  if (r.billing.length) out.push(['ERP bill no', r.billing.join(', ')]);
  if (r.delivered.length) out.push(['ERP delivered on', r.delivered.join(', ')]);
  if (r.tracking.length) out.push(['ERP tracking', r.tracking.join(', ')]);
  return out;
}

const view = () => { const b = box(); return { enabled: !!b.enabled, url: b.url, hasToken: !!b.token, tokenHint: b.token ? '••••' + b.token.slice(-4) : '', everyMin: b.everyMin, sinceDays: b.sinceDays, last: b.last, lastCount: b.lastCount, lastError: b.lastError, matched: matchedCount() }; };
function matchedCount() { try { const orders = require('./orders'); let n = 0; for (const o of store.db.orders || []) if (forOrder(o)) n++; return n; } catch { return 0; } }
function save(body) {
  const b = box();
  if (body.url !== undefined) { const u = String(body.url || '').trim(); if (u && !/^https?:\/\/\S+$/i.test(u)) throw new Error('The ERP address must start with http:// or https://'); b.url = u.slice(0, 500); }
  if (body.token) b.token = clip(body.token, 300).trim();
  if (body.enabled !== undefined) b.enabled = !!body.enabled;
  if (body.everyMin !== undefined) b.everyMin = Math.min(Math.max(+body.everyMin || 5, 1), 1440);
  if (body.sinceDays !== undefined) b.sinceDays = Math.min(Math.max(+body.sinceDays || 540, 7), 3650);
  store.save(); return view();
}
async function call(url, token, path, ms = 45000) {
  const base = String(url || '').replace(/\/api\/desk\/.*$/i, '').replace(/\/+$/, '');
  if (!base) throw new Error('Enter the ERP address first.');
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(base + path, { headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' }, signal: ctl.signal });
    if (r.status === 401) throw new Error('The ERP did not accept the token. Copy it again from the ERP page (…/api/desk/setup).');
    if (r.status === 404) throw new Error('This ERP has no desk link yet. Update the ERP with the new ERP-latest.zip first.');
    if (!r.ok) throw new Error('The ERP answered with error ' + r.status);
    return await r.json();
  } catch (e) { throw new Error(e.name === 'AbortError' ? 'The ERP did not answer in time.' : /fetch failed|ECONN|ENOTFOUND|EAI_AGAIN|ETIMEDOUT/i.test(e.message + (e.cause ? e.cause.code || '' : '')) ? 'Could not reach the ERP at that address. Check the address and that the ERP is running.' : e.message); }
  finally { clearTimeout(t); }
}
async function test(body) { const b = box(); const j = await call(body.url !== undefined ? body.url : b.url, body.token || b.token, '/api/desk/ping', 15000); return { ok: true, name: j.name || 'ERP' }; }
let running = false;
async function sync() {
  const b = box(); if (running) return view(); running = true;
  try {
    const since = new Date(Date.now() - b.sinceDays * 864e5).toISOString().slice(0, 10);
    const j = await call(b.url, b.token, '/api/desk/docs?since=' + since);
    b.docs = (j.docs || []).map(d => ({ id: d.id, invoice: d.invoice, dc: d.dc, date: clip(d.date, 10), po: clip(d.po, 60), pr: clip(d.pr, 60), customer: clip(d.customer, 80), company: clip(d.company, 60),
      courier: clip(d.courier, 60), tracking: clip(d.tracking, 80), delivered: clip(d.delivered, 10), shipped: clip(d.shipped, 10), total: d.total, billing: (d.billing || []).slice(0, 6) }));
    b.last = Date.now(); b.lastCount = b.docs.length; b.lastError = ''; built = -1; store.save();
  } catch (e) { b.lastError = e.message; store.save(); throw e; }
  finally { running = false; }
  return view();
}
let ticker = null;
function tick() { const b = box(); if (!b.enabled || !b.url || !b.token || running) return; if (Date.now() - (b.last || 0) < (b.everyMin || 5) * 60000) return; sync().catch(() => {}); }
function start() { clearInterval(ticker); ticker = setInterval(tick, 30000); setTimeout(tick, 6000); }
module.exports = { view, save, test, sync, start, forOrder, pairs, normId };
