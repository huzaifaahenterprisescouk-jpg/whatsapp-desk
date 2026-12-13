// ERP web sync - NOTHING is installed or changed in the ERP. The desk signs in to the ERP's own web pages with a normal ERP user (like you do in the browser) and reads:
//   1. the Invoices list page  -> DC no, invoice no, date, customer, PO no, REQ (P.R) no, branch code, type, address  (whatever columns that list has; found by their headings)
//   2. the ERP's own "Download to Excel" (Excel menu) -> the item lines of every invoice, the customers' phone numbers and PO numbers
// and turns them into ONE table (one row per invoice item) that DC items sync reads like any other sheet. The CN, courier, dispatch date and parcels
// are never taken from here: they come from the company's order-tracking sheet.  Read-only: only GET pages and the Excel download are used.
const xlsx = require('./xlsx');

const clip = (v, n) => String(v == null ? '' : v).slice(0, n);
const norm = s => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const ent = s => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, '&');
const plain = h => ent(String(h).replace(/<(script|style|form|button|select)[\s\S]*?<\/\1>/gi, ' ').replace(/<span[^>]*co-tag[^>]*>[\s\S]*?<\/span>/gi, ' ').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const day = d => d.toISOString().slice(0, 10);

// ---------- a tiny browser session (cookies kept) ----------
function session(base) {
  const jar = new Map();
  const setCookies = r => { const l = typeof r.headers.getSetCookie === 'function' ? r.headers.getSetCookie() : []; for (const c of l) { const [kv] = c.split(';'), i = kv.indexOf('='); if (i > 0) { const k = kv.slice(0, i).trim(), v = kv.slice(i + 1).trim(); if (!v || /max-age=0|expires=thu, 01 jan 1970/i.test(c)) jar.delete(k); else jar.set(k, v); } } };
  async function go(path, o = {}) {
    let url = new URL(path, base).toString(), method = o.method || 'GET', body = o.body;
    for (let hop = 0; hop < 6; hop++) {
      const headers = { 'User-Agent': 'WhatsAppDesk-ERPweb/1.0', Accept: '*/*', Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') };
      if (body) headers['Content-Type'] = 'application/x-www-form-urlencoded';
      let r; try { r = await fetch(url, { method, headers, body, redirect: 'manual', signal: AbortSignal.timeout(90000) }); }
      catch (e) { throw new Error(e.name === 'TimeoutError' ? 'The ERP did not answer in time.' : 'Could not reach the ERP at ' + base + ' (' + (e.cause && e.cause.code ? e.cause.code : e.message) + '). Check the address and that the ERP is running.'); }
      setCookies(r);
      if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { url = new URL(r.headers.get('location'), url).toString(); method = 'GET'; body = undefined; continue; }
      return { status: r.status, url, buf: Buffer.from(await r.arrayBuffer()), type: r.headers.get('content-type') || '' };
    }
    throw new Error('The ERP kept redirecting. Check the address.');
  }
  return { go };
}
const csrfOf = html => { const m = /name=["']_csrf["'][^>]*value=["']([^"']+)["']/.exec(html) || /value=["']([^"']+)["'][^>]*name=["']_csrf["']/.exec(html); return m ? m[1] : ''; };

async function login(b) {
  const s = session(b.base), p = await s.go('/login');
  if (p.status >= 400) throw new Error('The ERP login page did not open (error ' + p.status + '). Check the address.');
  const form = new URLSearchParams({ username: b.user, password: b.pass, _csrf: csrfOf(p.buf.toString('utf8')) });
  const r = await s.go('/login', { method: 'POST', body: form.toString() });
  const html = r.buf.toString('utf8');
  if (/name=["']password["']/.test(html) && /login/i.test(r.url)) throw new Error('The ERP did not accept that user name / password.');
  /* company scope is chosen per company in fetchTable */   // the ERP shows ONE company at a time after sign-in: switch to "All companies" so every company's customers and invoices are read
  return s;
}

// ---------- 1. the Invoices list page ----------
const HEAD = [
  ['inv', t => /^(#|no|num|number|inv|inv no|invoice|invoice no|invoice number|invoice num|bill no)$/.test(t)],
  ['dc', t => /^(dc|dc no|dc number|d c no|challan|challan no|delivery challan|delivery challan no)$/.test(t)],
  ['date', t => /^(date|invoice date|dc date|inv date)$/.test(t)],
  ['customer', t => /^(customer|customer name|client|party|name)$/.test(t)],
  ['po', t => /^(po|po no|po number|p o no|purchase order|purchase order no)$/.test(t)],
  ['pr', t => /^(req|req no|req number|reqno|pr|pr no|pr number|p r no|p r|requisition|requisition no|indent no)$/.test(t)],
  ['branch', t => /^(branch code|branch|branch no|br code|cost code|cost centre|cost center|cc|branch cost code)$/.test(t)],
  ['type', t => /^(type|branch type|customer type|invoice type)$/.test(t)],
  ['bill', t => /^(bill status|billing status|bill)$/.test(t)],
  ['address', t => /^(address|deliver to|delivery address|branch address|ship to|delivery location|location)$/.test(t)],
  ['phone', t => /^(phone|phone no|mobile|mobile no|contact|contact no|cell|whatsapp)$/.test(t)],
];
function parseList(html) {
  const rows = []; let cols = null;
  for (const m of html.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...m[2].matchAll(/<t([hd])\b[^>]*>([\s\S]*?)<\/t\1>/gi)].map(c => ({ th: c[1].toLowerCase() === 'h', html: c[2], text: plain(c[2]) }));
    if (!cells.length) continue;
    if (cells.every(c => c.th)) { const map = {}; cells.forEach((c, i) => { const t = norm(c.text) || c.text.trim(); for (const [k, f] of HEAD) if (map[k] === undefined && f(t)) { map[k] = i; break; } }); if (map.inv !== undefined) cols = map; continue; }
    if (!cols || cells.length < 3) continue;
    const g = k => cols[k] === undefined || !cells[cols[k]] ? '' : cells[cols[k]].text;
    const inv = g('inv').replace(/\s/g, ''); if (!inv || !/\d/.test(inv) || !/^[A-Za-z0-9\-\/]+$/.test(inv) || /\btotal\b/i.test(m[1])) continue;
    const link = cols.inv !== undefined && cells[cols.inv] ? /href=["']\/?invoices\/(\d+)/i.exec(cells[cols.inv].html) : null;
    rows.push({ inv, dc: g('dc').replace(/\s/g, ''), date: g('date'), customer: g('customer'), po: g('po'), pr: g('pr'), branch: g('branch'), type: g('type'), bill: billOf(g('bill')), address: g('address'), phone: g('phone'), void: /void/i.test(m[1]) || cells.some(c => /^void$/i.test(c.text)), id: link ? link[1] : '' });
  }
  return rows;
}
async function listPages(s, from, to, out, depth = 0) {
  const r = await s.go(`/invoices?from=${from}&to=${to}`);
  if (r.status >= 400) throw new Error('The ERP Invoices page did not open (error ' + r.status + '). Does this ERP user have permission to see invoices?');
  const rows = parseList(r.buf.toString('utf8'));
  if (rows.length >= 500 && from < to && depth < 12) {                    // the ERP shows at most 500 per page: ask for the first and second half of the period
    const a = new Date(from + 'T00:00:00Z'), z = new Date(to + 'T00:00:00Z'), mid = new Date((a.getTime() + z.getTime()) / 2);
    await listPages(s, from, day(mid), out, depth + 1); await listPages(s, day(new Date(mid.getTime() + 864e5)), to, out, depth + 1); return;
  }
  out.push(...rows);
}

// ---------- 2. the ERP's Excel download (invoices, invoice lines, customers) ----------
async function download(s, d1, d2, co) {
  const p = await s.go('/excel/'); if (p.status >= 400) throw new Error('The ERP Excel page did not open (error ' + p.status + '). The ERP user needs permission to download to Excel.');
  const f = new URLSearchParams(); f.append('_csrf', csrfOf(p.buf.toString('utf8'))); f.append('company', co || ''); f.append('d1', d1); f.append('d2', d2);
  for (const k of ['invoices', 'invoice_lines', 'customers']) f.append('what', k);
  const r = await s.go('/excel/', { method: 'POST', body: f.toString() });
  if (r.buf.length < 4 || r.buf.toString('latin1', 0, 2) !== 'PK') throw new Error('The ERP did not return an Excel file. Open the ERP once in your browser and check Excel → Download to Excel works for this user.');
  return r.buf;
}
function sheetObjects(buf, title) {
  const names = xlsx.sheetNames(buf), n = names.find(x => norm(x) === norm(title)) || names.find(x => norm(x).includes(norm(title))); if (!n) return [];
  const rows = xlsx.readRows(buf, n); if (!rows.length) return [];
  const hi = rows.findIndex(r => r.filter(c => String(c == null ? '' : c).trim()).length >= 3);   // the sheets start with a title line and the download time
  if (hi < 0) return [];
  const head = rows[hi].map(h => norm(String(h == null ? '' : h).replace(/%/g, ' pct')));
  return rows.slice(hi + 1).filter(r => r.some(c => String(c == null ? '' : c).trim())).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] == null ? '' : String(r[i]).trim()])));
}
const pick = (o, ...keys) => { for (const k of keys) if (o[k] !== undefined && o[k] !== '') return o[k]; return ''; };

// the ERP's item list (Items page): item code -> unit of measure, for invoice lines that come without a unit
async function itemUnits(s) {
  const m = new Map();
  try {
    for (const path of ['/items?per=5000', '/items']) {
      const r = await s.go(path); if (r.status >= 400) continue; let cols = null;
      for (const tr of r.buf.toString('utf8').matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
        const cells = [...tr[1].matchAll(/<t([hd])\b[^>]*>([\s\S]*?)<\/t\1>/gi)].map(c => ({ th: c[1].toLowerCase() === 'h', t: plain(c[2]) }));
        if (cells.length && cells.every(c => c.th || !c.t)) { const h = cells.map(c => norm(c.t)); const c = h.findIndex(x => /^(item code|code|sku)$/.test(x)), u = h.findIndex(x => /^(unit|u m|uom|unit of measure)$/.test(x)); cols = c >= 0 && u >= 0 ? { c, u } : null; continue; }
        if (cols && cells[cols.c] && cells[cols.u] && cells[cols.u].t) m.set(cells[cols.c].t.toLowerCase(), cells[cols.u].t);
      }
      if (m.size) break;
    }
  } catch { /* units are optional */ }
  return m;
}
// the item table of an invoice page: columns found by their headings (Description / Item, Qty, Item code, Price)
const LINES = new Map();   // base|invoice id -> { rows, phone }  (an invoice's items rarely change; kept until the desk restarts)
function parseLines(html) {
  const rows = []; let cols = null;
  for (const m of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...m[1].matchAll(/<t([hd])\b[^>]*>([\s\S]*?)<\/t\1>/gi)].map(c => ({ th: c[1] === 'h' || c[1] === 'H', text: plain(c[2]) }));
    if (cells.length && cells.every(c => c.th)) { const h = cells.map(c => norm(c.text)), f = re => h.findIndex(t => re.test(t)); const d = f(/^(description|item|item name|items|name of items|particulars)$/), qn = f(/^(qty|quantity)$/);
      cols = d >= 0 && qn >= 0 ? { d, q: qn, c: f(/^(item code|code|sku)$/), u: f(/^(u m|um|unit|uom|unit of measure)$/), r: f(/^(price each|price|rate|unit price)$/) } : null; continue; }
    if (!cols || cells.length <= Math.max(cols.d, cols.q)) continue;
    const g = i => i >= 0 && cells[i] ? cells[i].text : '', desc = g(cols.d); if (!desc || /^total/i.test(desc)) continue;
    rows.push({ item: desc, code: g(cols.c), unit: g(cols.u), qty: g(cols.q).replace(/,/g, '') || '1', rate: g(cols.r).replace(/,/g, '') });
  }
  const ph = /(?:phone|mobile|whatsapp|tel)\b[^0-9+]{0,20}(\+?\d[\d\s\-]{8,16}\d)/i.exec(plain(html));
  const tx = /(?:sales\s*tax|gst|tax)\s*\(?\s*([\d.]+)\s*%/i.exec(plain(html));
  // branch code and "deliver to" address: read-only pages show them as label/value pairs, edit-style pages as form fields
  let branch = '', address = '';
  const attr = (tag, n) => { const m = new RegExp(n + '=["\']([^"\']*)["\']', 'i').exec(tag); return m ? ent(m[1]) : ''; };
  for (const m of html.matchAll(/<input\b[^>]*>/gi)) { const nm = attr(m[0], 'name') + ' ' + attr(m[0], 'id'), v = attr(m[0], 'value').trim(); if (!v) continue; if (!branch && /branch|cost[_ ]?code|br_code/i.test(nm) && !/address|name|type/i.test(nm)) branch = v; }
  for (const m of html.matchAll(/<textarea\b([^>]*)>([\s\S]*?)<\/textarea>/gi)) { const nm = attr(m[1], 'name') + ' ' + attr(m[1], 'id'), v = ent(m[2]).replace(/\s*\n\s*/g, ', ').trim(); if (!address && v && /deliver|ship|address/i.test(nm) && !/bill/i.test(nm)) address = v; }
  for (const m of html.matchAll(/<(?:dt|th|label|b|strong|span)[^>]*>\s*([^<]{3,40}?)\s*:?\s*<\/(?:dt|th|label|b|strong|span)>\s*(?:<[^>]+>\s*)*?<(?:dd|td|div|span|p)[^>]*>([\s\S]*?)<\/(?:dd|td|div|span|p)>/gi)) {
    const lb = norm(m[1]), v = plain(m[2]); if (!v) continue;
    if (!branch && /^(branch code|branch no|branch|cost code|br no)$/.test(lb)) branch = v;
    if (!address && /^(deliver to|delivery address|deliver to address|ship to|delivery location|branch address)$/.test(lb)) address = v;
  }
  return { rows, phone: ph ? ph[1].trim() : '', taxRate: tx ? parseFloat(tx[1]) : null, branch: branch.slice(0, 40), address: address.slice(0, 300) };
}
// customer phone numbers from the ERP's Customers page (used when the Excel download is not allowed)
async function customerPhones(s) {
  const out = new Map();
  try {
    const r = await s.go('/customers'); if (r.status >= 400) return out; let cols = null;
    for (const m of r.buf.toString('utf8').matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...m[1].matchAll(/<t([hd])\b[^>]*>([\s\S]*?)<\/t\1>/gi)].map(c => ({ th: c[1].toLowerCase() === 'h', t: plain(c[2]) })); if (!cells.length) continue;
      if (cells.every(c => c.th)) { const h = cells.map(c => norm(c.t)), n = h.findIndex(t => /^(name|customer|customer name)$/.test(t)), p = h.findIndex(t => /^(whatsapp|mobile|mobile no|phone|phone no|contact|cell)$/.test(t)); cols = n >= 0 && p >= 0 ? { n, p } : null; continue; }
      if (cols && cells[cols.n] && cells[cols.p] && cells[cols.p].t) out.set(norm(cells[cols.n].t), cells[cols.p].t);
    }
  } catch { /* phones stay empty */ }
  return out;
}
const q = v => { v = String(v == null ? '' : v); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
// the ERP's Bill status cell (e.g. "Bill done 10-Dec  Undo"): done / submitted = billed in the ERP
const billOf = s => { s = String(s || ''); return /bill\s*done|submitted|\bbilled\b/i.test(s) && !/not\s+billed|un-?billed/i.test(s) ? 'Billed' : ''; };
const COLS = ['DC No', 'PO No', 'REQ No', 'Branch Code', 'Date', 'Customer Name', 'Contact Person', 'Phone', 'Address', 'Type', 'Bill Status', 'Invoice No', 'Item', 'Item Code', 'Qty', 'Rate', 'Tax %', 'Tax Value', 'Total incl Tax', 'Unit'];

// the whole thing: returns { csv: Buffer, invoices, items }
async function fetchTable(cfg) {
  let base = String(cfg.url || '').trim(); try { base = new URL(/^https?:\/\//i.test(base) ? base : 'http://' + base).origin; } catch { base = ''; }   // any page of the ERP can be pasted (e.g. http://host:8000/login?next=/): only the site address is used
  if (!/^https?:\/\//i.test(base)) throw new Error('Enter the ERP address, for example http://mrenterprises.synology.me:8000');
  if (!cfg.user || !cfg.pass) throw new Error('Enter the ERP user name and password.');
  const s = await login({ base, user: cfg.user, pass: cfg.pass });
  // the ERP shows ONE company at a time: read every company the user can switch to, then join them
  const ids = await companyIds(s), all = []; let errs = [];
  for (const id of (ids.length ? ids : [null])) {
    try { if (id) await s.go('/company/' + id); { const r = await readScope(s, cfg, base, id); r.coId = id || ''; all.push(r); } } catch (e) { errs.push(e); }
  }
  if (!all.length) throw errs[0] || new Error('The ERP gave no invoices.');
  INV = new Map(all.flatMap(r => r.ids || []));
  SCOPES = all.map(r => ({ id: r.coId, customers: r.custs }));   // which ERP company each customer belongs to (its letterhead is used for that customer's DC / bill / address slip)
  const head = COLS.map(q).join(',');
  return { csv: Buffer.from([head, ...all.flatMap(r => r.rows)].join('\n'), 'utf8'), invoices: all.reduce((n, r) => n + r.invoices, 0), items: all.reduce((n, r) => n + r.items, 0), listRows: all.reduce((n, r) => n + r.listRows, 0),
    listErr: all.map(r => r.listErr).filter(Boolean)[0] || '', warn: [...new Set(all.map(r => r.warn).filter(Boolean))][0] || '', from: all[0].from, to: all[0].to, companies: all.length };
}
// the company ids in the ERP's company switcher (empty when the ERP has just one company)
let SCOPES = [], INV = new Map();   // INV: DC no -> { id, co } of the ERP invoice (for the ERP's own bill / DC PDF)
const invIds = () => INV;
const scopes = () => SCOPES;
async function companyIds(s) {
  try { const r = await s.go('/'), ids = new Set(); for (const m of r.buf.toString('utf8').matchAll(/href=["'][^"']*\/company\/(\d+)/g)) if (m[1] !== '0') ids.add(m[1]); return [...ids]; } catch { return []; }
}
async function readScope(s, cfg, base, co) {
  const days = Math.min(Math.max(+cfg.sinceDays || 180, 7), 1500), to = day(new Date(Date.now() + 864e5)), from = day(new Date(Date.now() - days * 864e5));
  const list = []; let listErr = '';
  try { await listPages(s, from, to, list); } catch (e) { if (/did not open|permission/.test(e.message)) throw e; listErr = e.message; }
  let inv = [], lines = [], custs = [], warn = '';   // the Excel download is optional: a user without that permission still gets every invoice (items are then read from each invoice's own page)
  try { const book = await download(s, from, to, co); inv = sheetObjects(book, 'Invoices'); lines = sheetObjects(book, 'Invoice lines'); custs = sheetObjects(book, 'Customers'); }
  catch (e) { if (!list.length) throw e; warn = e.message.replace(/\.? ?The ERP user needs permission.*$/, '') + ' Items are read from each invoice page instead; the customer phone is only read when the invoice page shows it.'; }
  const phoneOf = new Map(), addrOf = new Map(); for (const c of custs) { const k = norm(pick(c, 'name')); if (k) { phoneOf.set(k, pick(c, 'whatsapp', 'phone')); addrOf.set(k, [pick(c, 'address'), pick(c, 'city')].filter(Boolean).join(', ')); } }
  // one record per invoice: the list page (most columns) wins, the Excel export fills the rest
  const by = new Map(), key = v => String(v).replace(/\.0+$/, '').replace(/\s/g, '');
  for (const r of inv) { if (/void/i.test(pick(r, 'void'))) continue; const k = key(pick(r, 'invoice no')); if (k) by.set(k, { inv: k, taxp: /^[\d.]+$/.test(String(pick(r, 'tax pct')).trim()) ? parseFloat(pick(r, 'tax pct')) : null, date: pick(r, 'date'), customer: pick(r, 'customer'), po: pick(r, 'po no'), dc: '', pr: '', branch: '', type: '', address: '', phone: '' }); }
  for (const r of list) { if (r.void) continue; const k = key(r.inv), o = by.get(k) || (by.set(k, { inv: k }), by.get(k)); for (const f of ['dc', 'date', 'customer', 'po', 'pr', 'branch', 'type', 'bill', 'address', 'phone']) if (r[f]) o[f] = r[f]; }
  if (!custs.length) for (const [k, v] of await customerPhones(s)) phoneOf.set(k, v);
  const items = new Map(); for (const l of lines) { if (/void/i.test(pick(l, 'void'))) continue; const k = key(pick(l, 'invoice no')); if (!items.has(k)) items.set(k, []); items.get(k).push(l); }
  // invoices the Excel download gave no items for: read the invoice's own page (?summary=1 = the read-only view with the item table)
  const idOf = new Map(list.map(r => [key(r.inv), r.id])), need = [...new Set(list.map(r => key(r.inv)))].filter(k => by.has(k) && (!(items.get(k) || []).length || !by.get(k).branch || !by.get(k).address) && idOf.get(k) && !LINES.has(base + '|v2|' + idOf.get(k)));
  let cursor = 0; const worker = async () => { while (cursor < need.length && cursor < 2500) { const k = need[cursor++], id = idOf.get(k); try { const r = await s.go(`/invoices/${id}?summary=1`); if (r.status < 400) LINES.set(base + '|v2|' + id, parseLines(r.buf.toString('utf8'))); } catch { /* next time */ } } };
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
  if (need.length > 2500) warn = (warn ? warn + ' ' : '') + `Items of ${need.length - 2500} older invoices are read on the next syncs.`;
  for (const [k, id] of idOf) { const pg = LINES.get(base + '|v2|' + id); if (pg && by.get(k)) { const b = by.get(k); if (b.taxp == null && pg.taxRate != null) b.taxp = pg.taxRate; if (!b.branch && pg.branch) b.branch = pg.branch; if (!b.address && pg.address) b.address = pg.address; } if (pg && !(items.get(k) || []).length) { if (pg.phone && by.get(k) && !by.get(k).phone) by.get(k).phone = pg.phone; items.set(k, pg.rows); } }
  const unitOf = await itemUnits(s);
  const out = [COLS.map(q).join(',')]; let nItems = 0;
  for (const o of [...by.values()].sort((a, b) => String(b.date).localeCompare(String(a.date)))) {
    const ck = norm(o.customer), head = [o.dc || o.inv, o.po, o.pr, o.branch, o.date, o.customer, o.customer, o.phone || phoneOf.get(ck) || '', o.address || addrOf.get(ck) || '', o.type, o.bill || '', o.inv];
    const ls = items.get(o.inv) || [];
    if (!ls.length) { out.push([...head, '(items not listed)', '', 1, '', '', '', '', ''].map(q).join(',')); continue; }
    for (const l of ls) { const desc = pick(l, 'item', 'description'); if (!desc) continue; { const qn = parseFloat(String(pick(l, 'qty') || 1).replace(/,/g, '')) || 0, rt = parseFloat(String(pick(l, 'rate')).replace(/,/g, '')) || 0, am = Math.round(qn * rt * 100) / 100, tp = o.taxp, tv = tp == null ? '' : Math.round(am * tp) / 100, tt = tp == null ? '' : Math.round((am + am * tp / 100) * 100) / 100; out.push([...head, desc, pick(l, 'code'), pick(l, 'qty') || 1, pick(l, 'rate'), tp == null ? '' : tp, tv, tt, pick(l, 'u m', 'unit', 'uom') || unitOf.get(String(pick(l, 'code')).toLowerCase()) || ''].map(q).join(',')); } nItems++; }
  }
  return { ids: list.filter(r => !r.void && r.id).map(r => [String(r.dc || r.inv), { id: r.id, co: co || '' }]), custs: [...new Set([...by.values()].map(o => o.customer).filter(Boolean))], rows: out.slice(1), csv: null, invoices: by.size, items: nItems, listRows: list.length, listErr, warn, from, to };
}

// ---------- 3. connect (for the Integrations page), companies + letterhead data, quotations ----------
const baseOf = u => { let b = String(u || '').trim(); try { return new URL(/^https?:\/\//i.test(b) ? b : 'http://' + b).origin; } catch { return ''; } };
async function connect(cfg, all = true) {
  const base = baseOf(cfg.url); if (!base) throw new Error('Enter the ERP address, for example http://mrenterprises.synology.me:8000');
  if (!cfg.user || !cfg.pass) throw new Error('Enter the ERP user name and password.');
  const s = await login({ base, user: cfg.user, pass: cfg.pass }); s.base = base; return s;
}
const mimeOf = (b, t) => /^image\//.test(t || '') ? t.split(';')[0] : (b[0] === 0x89 ? 'image/png' : b[0] === 0xff ? 'image/jpeg' : b.toString('latin1', 0, 4) === 'RIFF' ? 'image/webp' : b.toString('latin1', 0, 3) === 'GIF' ? 'image/gif' : '');
// the companies the ERP user can switch between (name, code, GST, NTN) + - when the user is allowed - the full company form (address, phone, e-mail, notes) and the logo
async function companies(s) {
  const r = await s.go('/'), html = r.buf.toString('utf8'), out = [], seen = new Set();
  for (const m of html.matchAll(/<a\b[^>]*href=["'][^"']*\/company\/(\d+)[^"']*["'][^>]*class=["'][^"']*\bopt\b[^"']*["'][^>]*>([\s\S]*?)<\/a>|<a\b[^>]*class=["'][^"']*\bopt\b[^"']*["'][^>]*href=["'][^"']*\/company\/(\d+)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const id = m[1] || m[3], inner = m[2] || m[4]; if (!id || id === '0' || seen.has(id)) continue; seen.add(id);
    const name = (/<b>([\s\S]*?)<\/b>/i.exec(inner) || [])[1], sm = (/<small>([\s\S]*?)<\/small>/i.exec(inner) || [])[1] || '';
    const small = plain(sm), ntn = (/NTN\s*([^\s·]+)/i.exec(small) || [])[1] || '';
    out.push({ id, name: plain(name || ''), code: (small.split('·')[0] || '').trim(), gstRegistered: /\bGST\b/.test(small) && !/non-GST/i.test(small), ntn });
  }
  for (const c of out) {
    try {
      const f = await s.go('/settings/companies?edit=' + c.id);
      if (f.status < 400) { const h = f.buf.toString('utf8'); const val = n => { const m = new RegExp('<(?:input|textarea)\\b[^>]*name=["\']' + n + '["\'][^>]*>', 'i').exec(h); if (!m) { const t = new RegExp('<textarea\\b[^>]*name=["\']' + n + '["\'][^>]*>([\\s\\S]*?)</textarea>', 'i').exec(h); return t ? ent(t[1]).trim() : ''; } const v = /value=["']([^"']*)["']/i.exec(m[0]); return v ? ent(v[1]).trim() : ''; };
        const ta = n => { const t = new RegExp('<textarea\\b[^>]*name=["\']' + n + '["\'][^>]*>([\\s\\S]*?)</textarea>', 'i').exec(h); return t ? ent(t[1]).trim() : val(n); };
        Object.assign(c, { fullName: val('name') || c.name, ntn: val('ntn') || c.ntn, gst: val('gst_no'), address: ta('address'), phone: val('phone'), email: val('email'), website: val('website'), note: ta('invoice_note'), bank: ta('hbl_lines'), taxRate: val('default_tax_rate'), detailed: true }); }
    } catch { /* the company form is for administrators only */ }
    try { const l = await s.go('/settings/companies/' + c.id + '/logo'); const mt = l.status < 400 && l.buf.length > 100 && l.buf.length < 700000 ? mimeOf(l.buf, l.type) : ''; if (mt) c.logo = `data:${mt};base64,${l.buf.toString('base64')}`; } catch { /* no logo */ }
  }
  return out;
}
// quotations: the list (all companies), one quotation with its lines, and the ERP's own PDF (its letterhead and layout)
const num = v => parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')) || 0;
async function quotesList(s) {
  let r; for (const pre of ['/quotations', '/quotes']) { r = await s.go(pre + '/'); if (r.status < 400) { s.qp = pre; break; } }   // the ERP's quotation pages are at /quotations (older: /quotes)
  if (r.status >= 400) throw new Error('The ERP Quotations page did not open (error ' + r.status + '). Does this ERP user have permission to see quotations?');
  const out = [];
  for (const m of r.buf.toString('utf8').matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...m[2].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(c => ({ html: c[1], text: plain(c[1]) })); if (cells.length < 6) continue;
    const id = (/href=["'][^"']*?\/(?:quotations|quotes)\/(\d+)/i.exec(cells[0].html) || [])[1]; if (!id) continue;
    out.push({ id, number: cells[0].text, date: cells[1].text, party: cells[2].text, subject: cells[3].text, valid: cells[4].text, total: num(cells[5].text), status: (cells[6] ? cells[6].text : ''), void: /voided/.test(m[1]) || /^void$/i.test(cells[6] ? cells[6].text : '') });
  }
  return out;
}
async function quoteDetail(s, id) {
  const r = await s.go((s.qp || '/quotations') + '/' + id); if (r.status >= 400) throw new Error('Quotation ' + id + ' did not open (error ' + r.status + ').');
  const h = r.buf.toString('utf8'), kv = {};
  for (const m of h.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/gi)) kv[norm(plain(m[1]))] = plain(m[2]);
  const lines = []; let cols = false;
  for (const m of h.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...m[1].matchAll(/<t([hd])\b[^>]*>([\s\S]*?)<\/t\1>/gi)].map(c => ({ th: c[1].toLowerCase() === 'h', t: plain(c[2]) })); if (!cells.length) continue;
    if (cells.every(c => c.th)) { cols = cells.map(c => norm(c.t)).join('|') === 'qty|u m|code|description|rate|amount' || /qty/.test(cells[0] && norm(cells[0].t)); continue; }
    if (!cols || cells.length < 6) continue; lines.push({ qty: num(cells[0].t), unit: cells[1].t, code: cells[2].t, description: cells[3].t, rate: num(cells[4].t), amount: num(cells[5].t) });
  }
  const tax = /<td[^>]*colspan=["']5["'][^>]*>\s*Tax\s*([\d.]+)%<\/td>\s*<td[^>]*>([^<]*)<\/td>/i.exec(h);
  const terms = (/<b>Terms<\/b><br>([\s\S]*?)<\/p>/i.exec(h) || [])[1];
  const phone = (/name=["']phone["'][^>]*value=["']([^"']*)["']/i.exec(h) || [])[1] || '', email = (/name=["']to["'][^>]*value=["']([^"']*)["']/i.exec(h) || [])[1] || '';
  return { id, party: (kv.for || '').replace(/\s*VOID\s*$/, ''), date: kv.date || '', valid: kv['valid until'] || '', subject: kv.subject || '', status: kv.status || '', total: num(kv.total), lines,
    taxRate: tax ? num(tax[1]) : 0, tax: tax ? num(tax[2]) : 0, terms: terms ? plain(terms.replace(/<br\s*\/?>/gi, '\n')).trim() : '', phone: ent(phone), email: ent(email) };
}
async function quotePdf(s, id) {
  const r = await s.go((s.qp || '/quotations') + '/' + id + '.pdf'); if (r.buf.toString('latin1', 0, 4) !== '%PDF') throw new Error('The ERP did not give a PDF for this quotation (error ' + r.status + ').');
  return r.buf;
}
module.exports = { invIds, companyIds, scopes, fetchTable, parseList, COLS, connect, companies, quotesList, quoteDetail, quotePdf, baseOf };
