// ERP customers <-> desk companies.
// Every customer found in the ERP login source(s) is tied to ONE desk company (an order-tracking sheet):
//   - automatically, when the names match ("Bank Alfalah Ltd" in the ERP = the sheet "Bank Alfalah"), or
//   - by hand, from the table in DC items sync -> "ERP customers <-> desk companies".
// The invoices of a tied customer are that company's DCs (Pending dispatch until the company's order-tracking sheet has the CN, dispatch date, parcels),
// with no per-sheet setup. A customer with no desk company still shows in Company report as a company of its own ("ERP only"), and moves to the
// sheet by itself as soon as a sheet with a matching name (or your choice in the table) exists.
const store = require('./store');
const itemidx = require('./itemidx');

const ORPHAN_SRC = 'erpm_all';
const box = () => { const d = store.db; d.erpMap = d.erpMap || {}; const b = d.erpMap; if (b.auto === undefined) b.auto = true; b.byCustomer = b.byCustomer || {}; return b; };
const nco = v => String(v || '').toLowerCase().replace(/^m\s*\/\s*s\.?\s+/, '').replace(/\b(ltd|limited|pvt|private|co|company|corp|corporation|inc|llc|pakistan|pk)\b\.?/g, '').replace(/[^a-z0-9]/g, '');
const score = (a, b) => { a = nco(a); b = nco(b); if (!a || !b) return 0; if (a === b) return 2; return Math.min(a.length, b.length) >= 4 && (a.includes(b) || b.includes(a)) ? 1 : 0; };
const sheets = () => (require('./sync').list() || []).filter(s => s && s.id).map(s => ({ id: s.id, name: s.name || s.id }));

// ---- the customers of the ERP source(s), with their DC records ----
let memo = null;
function customers() {
  const fp = itemidx.feedFp() + '|' + (store.db.itemSync && store.db.itemSync.sources ? store.db.itemSync.sources.length : 0);
  if (memo && memo.fp === fp) return memo.list;
  const by = new Map();
  for (const id of itemidx.erpwebIds()) for (const r of itemidx.records('', id)) {
    const name = String(r.co || r.person || '').trim(); if (!name) continue;
    const e = by.get(name) || { name, recs: [], lastDate: '' }; e.recs.push(r); by.set(name, e);
  }
  const list = [...by.values()].sort((a, b) => a.name.localeCompare(b.name)); memo = { fp, list }; return list;
}

// ---- who belongs where ----
function assignment() {
  const b = box(), sh = sheets(), out = new Map();
  for (const c of customers()) {
    const man = b.byCustomer[c.name];
    if (man === '-') { out.set(c.name, { how: 'off' }); continue; }
    if (man && sh.some(s => s.id === man)) { out.set(c.name, { how: 'manual', sheetId: man }); continue; }
    if (b.auto) {
      const sc = sh.map(s => [s, score(c.name, s.name)]).filter(x => x[1] > 0), best = Math.max(0, ...sc.map(x => x[1])), top = sc.filter(x => x[1] === best).map(x => x[0]);
      if (top.length === 1) { out.set(c.name, { how: 'auto', sheetId: top[0].id }); continue; }
      if (top.length > 1) { out.set(c.name, { how: 'ambiguous', options: top.map(x => x.name) }); continue; }
    }
    out.set(c.name, { how: 'none' });
  }
  return out;
}

// the desk company names an ERP customer's DCs belong to (its tied sheet: company + name, else the customer's own company)
let DN = null, DNat = 0;
function deskNames(cu) {
  if (!DN || Date.now() - DNat > 60e3) {
    DN = new Map(); DNat = Date.now(); const list = require('./sync').list() || [];
    for (const [n, v] of assignment()) { const s = v.sheetId ? list.find(x => x.id === v.sheetId) : null; DN.set(n, s ? [...new Set([s.company, s.name, s.org].filter(Boolean))] : [n]); }
  }
  return DN.get(cu) || [cu];
}
// the feed a main sheet uses when it has no feed of its own: { on, auto, names }
function feedFor(owner) {
  if (!owner || owner.srcId || !owner.id) return null;
  const a = assignment(), names = [...a].filter(([, v]) => v.sheetId === owner.id).map(([n]) => n);
  return names.length ? { on: true, auto: true, src: '', company: names.join(' | '), names } : null;
}
function recordsFor(owner) { const want = new Set((feedFor(owner) || {}).names || []); const out = []; for (const c of customers()) if (want.has(c.name)) out.push(...c.recs); return out; }
const sig = owner => ((feedFor(owner) || {}).names || []).join('|');

// ---- customers with no desk company: their own company in Company report ----
function refresh() {
  const orders = require('./orders'), erp = require('./erp'), a = assignment(), list = [];
  for (const c of customers()) {
    if ((a.get(c.name) || {}).how !== 'none') continue;
    for (const r of c.recs) {
      const o = {}; for (const [k] of orders.FIELDS) o[k] = '';
      o.dc = r.dc; o.po = r.po || ''; o.pr = r.pr || ''; o.branch = /^\d{1,3}$/.test(r.branch || '') ? r.branch.padStart(4, '0') : r.branch || ''; o.address = (r.address || '').slice(0, 300);
      o.orderDate = r.date || ''; o.orderDay = orders.parseDay(r.date); o.orderId = o.po || o.pr || ('DC ' + r.dc); o.customer = c.name; o.phone = r.phone || '';
      o.status = orders.statusFromCn(''); o.organization = c.name; o.company = c.name; o.tab = ''; o.fromItems = true; o.feedFrom = 'erp'; o.erpOnly = true;
      o.extra = [['DC NO', r.dc, 1], ['ADDRESS', r.address, 1], ['BRANCH', [r.branch, r.branchName].filter(Boolean).join(' · '), 1], ['TYPE', r.type, 1], ['BILL STATUS', r.bill, 1], ['ITEMS', String(r.items), 0]].filter(x => x[1]);
      list.push(o);
    }
  }
  const key = orders.keyOf, old = new Map((store.db.orders || []).filter(o => o.src === ORPHAN_SRC).map(o => [key(o), o]));
  for (const o of list) { const p = old.get(key(o)); if (p) for (const k of ['cn', 'courier', 'parcelCount', 'receivedBy', 'notes']) if (p[k] && !o[k]) o[k] = p[k]; if (p && p.status && p.status !== o.status && p.cn) o.status = p.status; }
  if (!list.length && !old.size) return { orphans: 0 };
  erp.commit(list, ORPHAN_SRC, 'replace'); return { orphans: list.length };
}

// ---- for the screen ----
function view() {
  const b = box(), sh = sheets(), a = assignment(), cs = customers(), shName = id => (sh.find(s => s.id === id) || {}).name || '';
  const rows = cs.map(c => { const x = a.get(c.name) || { how: 'none' }; return { name: c.name, dcs: new Set(c.recs.map(r => r.dc)).size, how: x.how, sheetId: x.sheetId || '', sheetName: x.sheetId ? shName(x.sheetId) : '', choice: b.byCustomer[c.name] || '', options: x.options || [] }; });
  const companies = sh.map(s => ({ id: s.id, name: s.name, customers: rows.filter(r => r.sheetId === s.id).map(r => r.name) }));
  const src = itemidx.erpwebIds().map(id => { const s = itemidx.source(id) || {}; return { id, name: s.name || id, lastSync: s.lastSync || 0, lastError: s.lastError || '' }; });
  return { auto: b.auto, sources: src, customers: rows, companies, erpOnly: rows.filter(r => r.how === 'none').length };
}
function save(body) {
  const b = box(), sh = sheets();
  if (body.auto !== undefined) b.auto = !!body.auto;
  if (body.byCustomer && typeof body.byCustomer === 'object') for (const [name, v] of Object.entries(body.byCustomer)) {
    const n = String(name).slice(0, 200); if (!v) delete b.byCustomer[n]; else if (v === '-' || sh.some(s => s.id === v)) b.byCustomer[n] = v;
  }
  store.save(); memo = null; DN = null;
  const r = refresh(); resync();
  return { ...view(), ...r };
}
// the sheets whose companies changed read themselves again (their fingerprint now includes the ERP companies)
function resync() { const sync = require('./sync'); for (const s of sheets()) if (feedFor({ id: s.id })) sync.syncNow(s.id).catch(() => {}); }
const forget = () => { memo = null; DN = null; };
module.exports = { deskNames, feedFor, recordsFor, sig, refresh, view, save, forget, ORPHAN_SRC };
