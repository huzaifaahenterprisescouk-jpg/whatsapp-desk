// Order tracking  <-  DC items sync file.
// An order sheet often has the PO / P.R no but not the DC no. The DC items sync file (the one you attached there) has them together,
// so each order sheet can be told: "read the DC no and these other columns from THAT file, THIS tab".
//   cfg.dcFile = { on, src (DC items sync source id), sheet (tab), headerRow (0 = automatic),
//                  map { dc, po, pr, branch, address } (column heading, '' = automatic, '-' = not in the file), show [headings to add to each order] }
// The other file can be a file attached in DC items sync OR another order sheet (e.g. a "MIS" sheet next to a "working" sheet) that shares the DC no.
// An order is linked to a row of that tab by its DC no, else its PO no, else its P.R no. Nothing in the order sheet is overwritten:
// the DC no, branch code and address are filled only when the order has none; with `fill` every other empty field of the order
// (PO, P.R, CN, courier, status, received by, customer, phone, dates ...) is copied from the same-meaning column of that tab;
// the ticked columns are added as extra details.
const crypto = require('crypto');
const xlsx = require('./xlsx'), erp = require('./erp'), itemidx = require('./itemidx'), sync = require('./sync');

const FIELDS = [['dc', 'DC no (delivery challan)'], ['po', 'PO no'], ['pr', 'P.R / Req no'], ['branch', 'Branch / cost code'], ['address', 'Address / deliver to']];
const ROLE = { dc: 'dc', po: 'po', pr: 'pr', branch: 'cc', address: 'ad' };
const KEYS = FIELDS.map(f => f[0]);
const isZip = b => b.length > 3 && b.readUInt32LE(0) === 0x04034b50;
const md5 = x => crypto.createHash('md5').update(x).digest('hex');
const colName = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };

function clean(x) {
  x = x || {}; const map = {}; for (const k of KEYS) if (x.map && typeof x.map[k] === 'string' && x.map[k]) map[k] = x.map[k].slice(0, 80);
  const fillMap = {}; if (x.fillMap && typeof x.fillMap === 'object') for (const k of FILL_PICK) if (typeof x.fillMap[k] === 'string' && x.fillMap[k]) fillMap[k] = x.fillMap[k].slice(0, 80);   // which column of the other file fills which missing field ('-' = do not copy it)
  return { on: !!x.on, fill: x.fill !== false, src: String(x.src || '').slice(0, 40), sheet: String(x.sheet || '').slice(0, 80), headerRow: Math.max(0, Math.min(200, +x.headerRow || 0)), map, fillMap,
    show: (Array.isArray(x.show) ? x.show : []).map(h => String(h).slice(0, 80)).slice(0, 40) };
}

// ---------- the file (kept a few minutes in memory, so every order sync does not download it again) ----------
const bufs = new Map(), TTL = 4 * 60000;
async function getFile(id, force) {
  const c = bufs.get(id); if (c && !force && Date.now() - c.at < TTL) return c;
  const os = sync.find(id);   // another order sheet / an old file of a company (linked or uploaded), else a file of DC items sync
  const buf = os ? await sync.currentBuffer(id, force) : await itemidx.rawFile(id), e = { buf, at: Date.now(), hash: md5(buf) };
  bufs.set(id, e); while (bufs.size > 6) bufs.delete(bufs.keys().next().value);
  return e;
}
function tabNames(buf) { return isZip(buf) ? xlsx.sheetNames(buf) : ['CSV']; }
function tabRows(buf, tab) {
  if (isZip(buf)) return xlsx.readRowsCached(buf, tab);
  const recs = erp.csvRows(buf.toString('utf8')), head = recs.length ? Object.keys(recs[0]) : [];
  return [head, ...recs.map(x => head.map(h => x[h]))];
}
// one tab -> headers (unique), the guessed column of each field, and the rows below the header
function readTab(buf, tab, headerRow) {
  const names = tabNames(buf), sheet = names.includes(tab) ? tab : '';
  if (!sheet) throw new Error(tab ? `The tab "${tab}" is not in that file any more. Pick a tab.` : 'Pick the tab of that file.');
  const rows = tabRows(buf, sheet);
  if (rows.filter(r => r.some(Boolean)).length < 2) throw new Error(`The tab "${sheet}" is empty. Pick another tab.`);
  let hi = headerRow > 0 ? Math.min(headerRow - 1, rows.length - 1) : -1;
  if (hi < 0) { let top = 0; rows.slice(0, 40).forEach((r, i) => { const sc = r.filter(c => itemidx.colRole(c)).length; if (sc > top) { top = sc; hi = i; } }); if (hi < 0) hi = Math.max(0, rows.findIndex(r => r.filter(Boolean).length >= 3)); }
  const width = Math.max(...rows.slice(hi, hi + 60).map(r => r.length), 1), seen = {};
  const headers = Array.from({ length: width }, (_, i) => { let h = String(rows[hi][i] == null ? '' : rows[hi][i]).replace(/\s+/g, ' ').trim() || `Column ${colName(i)}`; if (seen[h]) h += ` (${++seen[h]})`; else seen[h] = 1; return h; });
  return { sheet, names, hi, headers, body: rows.slice(hi + 1), headerRow: hi + 1 };
}
// standard order fields that can be copied when the order has none (the headings are recognised like in the order sheet itself).
// `map` = the columns the admin picked by hand: { po: 'PO NUMBER', cn: '-' (do not copy) ... }. "Last updated" is copied only when a column is picked for it.
const FILL = ['pr', 'po', 'cn', 'courier', 'receivedBy', 'status', 'customer', 'phone', 'link', 'orderDate', 'parcelCount', 'notes'];
const FILL_PICK = [...FILL, 'updated'];
function fillCols(t, map) {
  const Or = require('./orders'), norm = Or.norm, out = {};
  for (const [k, , aliases] of Or.FIELDS) {
    if (!FILL_PICK.includes(k)) continue;
    const want = map && map[k]; if (want === '-') continue;
    let i = want ? t.headers.indexOf(want) : -1;
    if (i < 0 && k !== 'updated') i = t.headers.findIndex(h => aliases.includes(norm(h)) && !/image|photo|picture/i.test(h));
    if (i >= 0) out[k] = i;
  }
  return out;
}
function columnsOf(t, map) {
  const idx = {}, guess = {};
  for (const k of KEYS) {
    const want = map && map[k]; if (want === '-') continue;
    let i = want ? t.headers.indexOf(want) : -1;
    if (i < 0) i = t.headers.findIndex(h => itemidx.colRole(h) === ROLE[k]);
    if (i >= 0) { idx[k] = i; guess[k] = t.headers[i]; }
  }
  return { idx, guess };
}

// ---------- the index: DC / PO / P.R number -> the rows that carry it ----------
const ready = new Map();   // order source id -> { fp, ix, headers }
function build(t, idx, show, fillMap) {
  const ix = { dc: new Map(), po: new Map(), pr: new Map() }, sIdx = show.map(h => t.headers.indexOf(h)).filter(i => i >= 0);
  t.body.forEach((r, n) => {
    for (const k of ['dc', 'po', 'pr']) if (idx[k] !== undefined) for (const key of itemidx.keysOf(r[idx[k]])) { let a = ix[k].get(key); if (!a) ix[k].set(key, a = []); a.push(n); }
  });
  return { ix, body: t.body, idx, sIdx, headers: t.headers, fidx: fillCols(t, fillMap) };
}
const O = () => require('./orders');
const ERR = /^#(N\/A|REF!?|VALUE!?|DIV\/0!?|NAME\??|NULL!?|NUM!?|SPILL!?|CALC!?)$/i;      // a formula error in the other file is "nothing there", never copied into an order
const cell = (r, i) => { if (i === undefined || i < 0) return ''; const v = String(r[i] == null ? '' : r[i]).replace(/\r/g, '').trim(); return ERR.test(v) ? '' : v; };
function hitsOf(X, o) {
  for (const k of ['dc', 'po', 'pr']) {
    if (!X.ix[k].size) continue;
    for (const key of itemidx.variants(o[k])) { const a = X.ix[k].get(key); if (a && a.length) return { via: k, rows: a }; }
  }
  return null;
}

// Called before an order sheet is imported: reads the DC items sync file and builds the index. Returns a fingerprint that
// changes whenever the DC file or these settings change (so the orders are read again), or '' when this is not switched on.
async function prepare(src, force) {
  const c = clean(src && src.cfg && src.cfg.dcFile);
  if (!c.on || !c.src) { ready.delete(src.id); src.dcStat = undefined; return ''; }
  try {
    const f = await getFile(c.src, force), fp = md5(f.hash + JSON.stringify(c));
    const cur = ready.get(src.id); if (cur && cur.fp === fp) return fp;
    const t = readTab(f.buf, c.sheet, c.headerRow), { idx } = columnsOf(t, c.map);
    if (idx.dc === undefined && idx.po === undefined && idx.pr === undefined) throw new Error(`No DC no, PO no or P.R no column was found in the tab "${t.sheet}", so orders cannot be linked to its rows. Pick one in Columns → Copy from another file.`);
    ready.set(src.id, { fp, ...build(t, idx, c.show, c.fillMap) });
    return fp;
  } catch (e) { ready.delete(src.id); src.dcStat = { at: Date.now(), error: e.message }; throw e; }
}

// Fills the freshly read orders (sync, uses the index prepared above). Returns { matched, total, warn }.
function apply(orders, src) {
  const X = ready.get(src.id), c = clean(src.cfg && src.cfg.dcFile);
  if (!c.on || !X) return { matched: 0, total: 0, warn: [] };
  let matched = 0;
  for (const o of orders) {
    const h = hitsOf(X, o); if (!h) continue; matched++;
    const rows = h.rows.slice(0, 400).map(n => X.body[n]);
    const uniq = i => { const out = []; for (const r of rows) { const v = cell(r, i); if (v && !out.includes(v)) out.push(v); } return out; };
    const dcs = uniq(X.idx.dc), brs = uniq(X.idx.branch), ads = uniq(X.idx.address);
    if (!o.dc && dcs[0]) o.dc = dcs[0];
    if (!o.branch && brs[0]) o.branch = /^\d{1,3}$/.test(brs[0]) ? brs[0].padStart(4, '0') : brs[0];
    if (!o.address && ads[0]) o.address = ads[0].slice(0, 300);
    if (c.fill) {                                      // every other empty field of the order, copied from the same-meaning column
      const had = { rb: !!o.receivedBy }, got = [];
      for (const [k, i] of Object.entries(X.fidx)) { if (k === 'status' || o[k]) continue; const v = uniq(i)[0]; if (v) { o[k] = k === 'link' || k === 'notes' ? v.slice(0, 2000) : v.slice(0, 300); got.push(k); } }
      const stc = X.fidx.status !== undefined ? uniq(X.fidx.status)[0] : '';
      const auto = !o.status || o.status === 'Pending dispatch' || o.status === 'Dispatched' || o.status === 'Delivered';   // a status that was only worked out, never typed in the sheet
      if (stc && auto) { o.status = stc; got.push('status'); }
      else if (auto && got.includes('cn')) o.status = O().statusFromCn(o.cn);
      if (auto && !stc && got.includes('receivedBy') && !had.rb) o.status = 'Delivered';
      if (got.includes('orderDate')) o.orderDay = O().parseDay(o.orderDate);
      if (got.some(k => ['po', 'pr', 'cn'].includes(k)) && /^(DC |Row )/.test(o.orderId || '')) o.orderId = o.po || o.pr || o.cn;
      if (got.length) o.dcFilled = got;
    }
    o.dcFrom = h.via;                                   // which number linked it (dc / po / pr)
    const extra = o.extra = o.extra || [], have = new Set(extra.map(([l, v]) => l + '\u0001' + v));
    if (dcs.length > 1) extra.push(['DC nos', dcs.slice(0, 12).join(', '), 1]);   // one PO delivered by several DCs
    c.show.forEach((hd, k) => {
      const i = X.headers.indexOf(hd); if (i < 0) return;
      const vals = uniq(i).slice(0, 6); if (!vals.length) return;
      const v = vals.join(' · ').slice(0, 300), label = extra.some(([l]) => l === hd) ? `${hd} (DC file)` : hd;
      if (!have.has(label + '\u0001' + v)) extra.push([label, v, 1]);
    });
  }
  src.dcStat = { at: Date.now(), matched, total: orders.length, error: '' };
  return { matched, total: orders.length, warn: [] };
}

// ---- DC items sync as the MASTER list: its DC no / PO no / branch / address make the orders, the sheet adds CN, courier, status ... ----
const cleanFeed = x => { x = x || {}; return { on: !!x.on, src: String(x.src || '').slice(0, 40), company: String(x.company || '').trim().slice(0, 120) }; };
const feedCompany = (owner, f) => f.company === '*' ? '' : f.company || (owner.srcId ? ((require('./store').db.sources || []).find(z => z.id === owner.srcId) || {}).name : owner.name) || '';
function feedIndex(recs) { const ix = { dc: new Map(), po: new Map(), pr: new Map() }; for (const r of recs) for (const k of ['dc', 'po', 'pr']) for (const v of r.keys[k]) if (!ix[k].has(v)) ix[k].set(v, r); return ix; }
function feedHit(ix, o) { for (const k of ['dc', 'po', 'pr']) for (const v of itemidx.variants(o[k])) { const r = ix[k].get(v); if (r) return r; } return null; }
// orders = what the sheet gave. Each order that DC items sync knows gets its empty DC / PO / P.R / branch / address / date; every DC of DC items sync that the sheet
// does not have yet is added as a new order (nothing dispatched yet), and takes its CN / courier / status from the sheet as soon as the sheet has a row for it.
// the feed of a sheet: its own (Columns -> master list) or, when it has none, the ERP customers tied to this company (DC items sync -> ERP customers <-> desk companies)
const effFeed = owner => { const f = cleanFeed(owner.cfg && owner.cfg.feed); if (f.on) return f; try { return require('./erpmap').feedFor(owner) || f; } catch { return f; } };
const feedRecs = (owner, f) => f.auto ? require('./erpmap').recordsFor(owner) : itemidx.records(feedCompany(owner, f), f.src);
function fromItems(orders, owner) {
  const f = effFeed(owner); if (!f.on) return { added: 0, matched: 0, total: 0 };
  const Or = O(), recs = feedRecs(owner, f), ix = feedIndex(recs), used = new Set(); let matched = 0;
  const put = (o, r) => {
    // DC items sync is the master: its PO, P.R, branch code and address replace what the order sheet has (the order sheet's value stays only when DC items sync has none)
    if (!o.dc && r.dc) o.dc = r.dc;
    if (r.erp && r.dc && String(o.dc || '').replace(/\s/g, '') === String(r.dc).replace(/\s/g, '')) { o.po = r.po || ''; o.pr = r.pr || ''; }   // read from the ERP by this very DC no: the ERP's PO / P.R, and blank when the ERP has none (never another invoice's)
    else { if (r.po) o.po = r.po; if (r.pr) o.pr = r.pr; }
    if (r.branch) o.branch = /^\d{1,3}$/.test(r.branch) ? r.branch.padStart(4, '0') : r.branch;
    if (r.address) o.address = r.address.slice(0, 300);
    if (!o.orderDate && r.date) { o.orderDate = r.date; o.orderDay = Or.parseDay(r.date); }
    if (/^(DC |Row )/.test(o.orderId || '') && (o.po || o.pr)) o.orderId = o.po || o.pr;
    { const keep = (o.extra || []).filter(x => String(x[0]).toUpperCase() !== 'BILL STATUS'); if (r.bill) keep.push(['BILL STATUS', r.bill, 1]); if (keep.length || o.extra) o.extra = keep; }   // billed in the ERP (Bill status = done); follows the ERP when it is undone
    if (r.type) { o.extra = o.extra || []; if (!o.extra.some(x => String(x[0]).toUpperCase() === 'TYPE')) o.extra.push(['TYPE', r.type, 1]); }   // Type (e.g. Islamic) when the source has it
    o.feedFrom = 'items';
  };
  for (const o of orders) { const r = feedHit(ix, o); if (r) { used.add(r); matched++; put(o, r); } }
  let added = 0;
  for (const r of recs) {
    if (used.has(r)) continue;
    const o = {}; for (const [k] of Or.FIELDS) o[k] = ''; o.tab = ''; put(o, r);
    o.orderId = o.po || o.pr || ('DC ' + r.dc); o.status = Or.statusFromCn(''); o.customer = r.person || ''; o.phone = r.phone || '';
    o.extra = [['DC NO', r.dc, 1], ['ADDRESS', r.address, 1], ['BRANCH', [r.branch, r.branchName].filter(Boolean).join(' · '), 1], ['REGION / CITY', r.region, 1], ['TYPE', r.type, 1], ['BILL STATUS', r.bill, 1], ['ITEMS', String(r.items), 0]].filter(x => x[1]);
    o.fromItems = true; orders.push(o); added++;
  }
  owner.feedStat = { at: Date.now(), added, matched, total: recs.length };
  return { added, matched, total: recs.length };
}
// numbers for the setup screen: how many DCs DC items sync has for this company, how many the sheet already has, how many are new
function feedInspect(owner, body) {
  const f = cleanFeed(body), store = require('./store'), sid = owner.srcId || owner.id, mine = (store.db.orders || []).filter(o => o.src === sid && (owner.srcId ? o.part === owner.id : !o.part && !o.fromItems));
  const sources = itemidx.itemSources(), recs = itemidx.records(feedCompany(owner, f), f.src), ix = feedIndex(recs), hit = new Set();
  for (const o of mine) { const r = feedHit(ix, o); if (r) hit.add(r); }
  const fresh = recs.filter(r => !hit.has(r));
  return { sources, company: feedCompany(owner, f), total: recs.length, inSheet: hit.size, fresh: fresh.length, sheetOrders: mine.length,
    preview: fresh.slice(0, 5).map(r => `DC ${r.dc || '—'}  ·  PO ${r.po || '—'}${r.pr ? '  ·  PR ' + r.pr : ''}${r.branch ? '  ·  branch ' + r.branch : ''}${r.address ? '  ·  ' + r.address.slice(0, 60) : ''}`) };
}
const fingerprint = async (src, force) => { const fp = await prepare(src, force), f = effFeed(src); return (fp || '') + (f.on ? '|feed:' + itemidx.feedFp() + (f.auto ? '|erpmap:' + require('./erpmap').sig(src) : '') : ''); };

// The files an order sheet can copy from: files attached in DC items sync, and the other order sheets / old files that have a link or an uploaded file.
function fileSources(selfId) {
  const a = itemidx.fileSources().map(x => ({ ...x, group: 'dc' })), out = [];
  // the SAME workbook: its other tab (e.g. "STATUS SHEET" next to "BANK AL FALAH MIS") can be the place the CN, courier, date and parcels are copied from
  for (const s of (require('./store').db.sources || [])) for (const t of [s, ...(s.files || [])]) if (t.id === selfId && (t.url || sync.hasStored(t.id))) out.push({ id: t.id, name: `This same workbook · pick its other tab (e.g. STATUS SHEET)`, kind: t.url ? 'link' : 'upload', company: s.name, doc: 'both', group: 'self' });
  for (const s of (require('./store').db.sources || [])) for (const t of [s, ...(s.files || [])]) {
    if (t.id === selfId || !(t.url || sync.hasStored(t.id))) continue;
    out.push({ id: t.id, name: t === s ? t.name : `${s.name} · ${t.name}`, kind: t.url ? 'link' : 'upload', company: s.name, doc: 'both', group: 'orders' });
  }
  return [...a, ...out];
}

// For the setup screen: the files, the tabs and columns of the chosen one, and how well the orders already read link up.
async function inspect(src, cIn) {
  const c = clean(cIn), files = fileSources(src.id), out = { files, fields: FIELDS.map(([key, label]) => ({ key, label })), src: c.src, sheets: [], sheet: '', headerRow: 0, headers: [], guess: {}, rows: 0, matched: 0, total: 0, preview: [], err: '' };
  if (!c.src) return out;
  try {
    const f = await getFile(c.src), names = tabNames(f.buf); out.sheets = names;
    if (!c.sheet || !names.includes(c.sheet)) { // no tab chosen yet: the one that looks most like a DC list
      let top = -1, pick = names[0]; for (const n of names) { let sc = 0; try { const r = tabRows(f.buf, n).slice(0, 40); sc = Math.max(0, ...r.map(row => row.filter(x => itemidx.colRole(x)).length)) + (/(^| )(dc|dcs|challan|bills?)( |$)/i.test(n) ? 0.5 : 0); } catch { /* unreadable tab */ } if (sc > top) { top = sc; pick = n; } }
      c.sheet = pick;
    }
    const t = readTab(f.buf, c.sheet, c.headerRow), { idx, guess } = columnsOf(t, c.map);
    const fc = fillCols(t, c.fillMap), auto = fillCols(t, {}), LB = Object.fromEntries(require('./orders').FIELDS.map(f => [f[0], f[1]]));
    // one line per field that can be copied: the column found by itself (auto), and the one that will really be used (use)
    Object.assign(out, { sheet: t.sheet, headerRow: t.headerRow, headers: t.headers, guess, rows: t.body.filter(r => r.some(Boolean)).length,
      fill: FILL_PICK.map(k => ({ key: k, label: (LB[k] || k).replace(/ \(.*$/, ''), auto: auto[k] !== undefined ? t.headers[auto[k]] : '', header: fc[k] !== undefined ? t.headers[fc[k]] : '' })) });
    const X = build(t, idx, [], c.fillMap), sid = src.srcId || src.id, mine = (require('./store').db.orders || []).filter(o => o.src === sid && (src.srcId ? o.part === src.id : !o.part)); out.total = mine.length;
    for (const o of mine) { const h = hitsOf(X, o); if (!h) continue; out.matched++; if (out.preview.length < 4) { const r = X.body[h.rows[0]]; out.preview.push(`${[o.po && 'PO ' + o.po, o.pr && 'P.R ' + o.pr, o.dc && 'DC ' + o.dc].filter(Boolean).join(' · ')}  →  DC ${cell(r, idx.dc) || '—'}${cell(r, idx.branch) ? ' · branch ' + cell(r, idx.branch) : ''}${cell(r, idx.address) ? ' · ' + cell(r, idx.address).slice(0, 80) : ''}${['cn', 'courier', 'status'].map(k => X.fidx[k] !== undefined && cell(r, X.fidx[k]) ? ' · ' + cell(r, X.fidx[k]) : '').join('')}   (linked by ${h.via.toUpperCase()})`); } }
  } catch (e) { out.err = e.message; }
  return out;
}

module.exports = { cleanFeed, fromItems, feedInspect, fingerprint, FIELDS, clean, prepare, apply, inspect, fileSources };
