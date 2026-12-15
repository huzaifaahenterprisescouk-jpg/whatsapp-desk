// DC items, tracked AUTOMATICALLY  (left menu: "DC items sync").
//
// Nobody adds items by hand any more. The desk reads the sheet / ERP that holds the items of ALL your DCs, on a schedule:
//   * "sheet"   an Excel / CSV / Google Sheets link (OneDrive, SharePoint ...) or a folder path; EVERY tab of the workbook is read
//   * "upload"  an Excel / CSV file uploaded once (use it when the link needs a Microsoft sign-in you have not set up)
//   * "erp"     a REST / JSON / CSV address of your ERP that returns the item lines of all DCs
//   * "lookup"  an ERP address with {dc} {po} {pr} in it, called for one DC at a time (when it is opened, or for all DCs in one go)
// Every item row is indexed by the DC no, PO no and P.R / requisition no written on it (columns, or the "DC # / PO # / REQ #" block
// above an invoice-style table). Company report -> open a DC -> its items are found by itself.
//
// Item status (Pending / Delivered / Short / Returned) is kept separately (db.itemSync.state), so a re-read never loses it.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const cfg = require('./config'), store = require('./store');
const slipfmt = require('./slipfmt'), xlsx = require('./xlsx'), erp = require('./erp'), sync = require('./sync'), ms = require('./msgraph'), dcitems = require('./dcitems');

const dir = path.join(path.dirname(cfg.dataFile), 'itemsync'), fileIdx = path.join(dir, 'index.json');
const KINDS = ['dc', 'po', 'pr'], KIND_LABEL = { dc: 'DC no', po: 'PO no', pr: 'P.R no', erp: 'ERP lookup' };
const box = () => {
  const b = (store.db.itemSync = store.db.itemSync || {});
  b.sources = b.sources || []; b.match = b.match || { dc: true, po: true, pr: true }; b.state = b.state || {};
  if (b.fillDown === undefined) b.fillDown = true; if (b.checkCompany === undefined) b.checkCompany = true; if (!b.lookupHours) b.lookupHours = 12;
  return b;
};
const clip = (v, n) => String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, n);
const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, ' ').trim();
const tick = () => new Promise(r => setImmediate(r));

// ---------- numbers: "0998" = "998", "63423.0" = "63423", "DC-63423" also answers to "63423" ----------
const nkey = v => String(v == null ? '' : v).trim().replace(/\.0+$/, '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^0+(?=\d)/, '');
const okKey = k => k.length >= 3 && /\d/.test(k) && !/^0+$/.test(k);
function variants(v) { const k = nkey(v); if (!okKey(k)) return []; const out = [k], m = /^[A-Z]{1,5}(\d{3,})$/.exec(k); if (m) out.push(m[1].replace(/^0+(?=\d)/, '')); return out; }
function keysOf(cell) { const out = []; for (const part of String(cell || '').split(/[\s,;&\n]+/)) for (const k of variants(part)) if (!out.includes(k)) out.push(k); return out; }
const nco = v => String(v || '').toLowerCase().replace(/^m\s*\/\s*s\.?\s+/, '').replace(/\b(ltd|limited|pvt|private|co|company|inc|llc)\b\.?/g, '').replace(/[^a-z0-9]/g, '');
const sameCo = (a, b) => { a = nco(a); b = nco(b); return !a || !b || a === b || (Math.min(a.length, b.length) >= 3 && (a.includes(b) || b.includes(a))); };

// ---------- what a column / label means ----------
const R = {
  dc: t => /^(dc|d c|dc (no|num|number|nos)|d c (no|number)|delivery challan( (no|number))?|challan( (no|number))?|delivery note( no)?|dc ref)$/.test(t),
  po: t => (/(^| )(po|p o|pono|purchase order)( |$)/.test(t) && !/(date|amount|value|qty|quantity|item|line|status|by|name)/.test(t)) || /^(po|p o|pono|po (no|num|number)|p o (no|number)|purchase order( (no|number))?|customer po|client po)$/.test(t),
  pr: t => (/(^| )(pr|p r|req|reqno|requisition|indent)( |$)/.test(t) && !/(date|amount|value|qty|quantity|item|line|status|by|name|person|dept|department)/.test(t)) || /^(pr|p r|pr (no|num|number)|p r (no|number)|req|req (no|num|number)|reqno|requisition( (no|number))?|purchase requisition( (no|number))?)$/.test(t),
  cc: t => /^(br|br no|br code|branch|branch (code|no)|cost (code|centre|center)|branch cost code)$/.test(t) || (/(^| )(branch|cost|br)( |$)/.test(t) && /(^| )(code|centre|center)( |$)/.test(t)),
  desc: t => /^(name of items?|items?( name| description| details?)?|description( of goods)?|goods description|product( name)?|particulars|material( description)?|article)$/.test(t),
  code: t => /^(items? code|iem code|exp code|exp|item no|item number|code|sku|material code|product code|part (no|number))$/.test(t),
  qty: t => /(^| )(qty|quantity|qnty|deno|pcs|pieces)( |$)/.test(t) && !/amount|price|rate|value/.test(t),
  unit: t => /^(unit|uom|units|unit of measure|unit of measurement)$/.test(t),
  price: t => /^(unit price|price|rate|unit rate|sale price|selling price)$/.test(t),
  total: t => /^(total|total amount|line total|gross amount)$/.test(t) || (/(total|amount)/.test(t) && /incl/.test(t)),
  amt: t => /(amount|value)/.test(t) && /(excl|ex |before)/.test(t) && !/incl/.test(t),
  taxp: t => /^(tax|gst|s ?tax|sales tax|tax (percent|rate|percentage)|gst (percent|rate)|tax pct)$/.test(t),
  taxv: t => /^(tax|gst|s ?tax|sales tax) (value|amount|amt)$/.test(t),
  inv: t => /^(invoice|invoice (no|num|number)|inv (no|num|number)|bill (no|num|number)|bill)$/.test(t),
  company: t => /^(company|company name|organi[sz]ation|party( name)?|bill to|client( name)?|buyer|customer name)$/.test(t),
};
// printed-paper facts that sit in columns of the DC sheet: Deliver-To (address), PERSON, CONTACT (phone), DATE
const X = {
  ad: t => /^(deliver to|delivery to|deliver address|delivery address|delivered to|ship to|shipping address|address|branch address|deliver to address|delivery location|branch location address|branch location and address|branch address location)$/.test(t),
  ct: t => /^(person|person name|contact person|contact person name|contact name|attention|attn|receiver|receiver name|received by|name of person|name of receiver|customer person|concern person|concerned person|contact name person)$/.test(t) || (/(^| )(person|attn|attention|receiver)( |$)/.test(t) && !/(^| )(no|number|phone|mobile|cell|tel|cnic|email)( |$)/.test(t)),
  ph: t => /^(contact|contact no|contact number|contact nos|contact num|phone|phone no|phone number|mobile|mobile no|mobile number|cell|cell no|cell number|tel|tel no|telephone|telephone no|person contact|person contact no|person phone|person mobile|contact person no|contact person number|contact person phone|contact person mobile|contact person cell)$/.test(t) || (/(^| )(phone|mobile|cell|tel|telephone)( |$)/.test(t) && !/(^| )(email|mail)( |$)/.test(t)),
  dt: t => /^(date|dc date|challan date|delivery date|order date|dated)$/.test(t),
  // address slip (Company report -> open a DC -> Address slip): the branch's own columns
  bn: t => /^(branch name|name of branch|branch title|branch location|branch name address)$/.test(t),
  rg: t => /^(region|zone|area|region city|region zone|region name)$/.test(t),
  cy: t => /^(city|station|town|destination|city name|delivery city|ship to city)$/.test(t),
  bu: t => /^(branch unit|unit name|branch unit name|bu|department|dept)$/.test(t),
  ty: t => /^(type|branch type|customer type|invoice type|dc type)$/.test(t),
  bs: t => /^(bill status|billing status)$/.test(t),
}, XROLES = Object.keys(X);
const ORDER = ['dc', 'po', 'pr', 'cc', 'desc', 'code', 'qty', 'unit', 'price', 'amt', 'taxp', 'taxv', 'total', 'inv', 'company'], MULTI = new Set(['dc', 'po', 'pr', 'cc']);
const XLABEL = { bs: 'Bill status', ty: 'Type', ad: 'Address', ct: 'Person', ph: 'Contact', dt: 'Date', bn: 'Branch name', rg: 'Region', cy: 'City', bu: 'Branch unit' }, HK = ['iv', 'bs', 'dt', 'ad', 'ct', 'ph', 'po', 'pr', 'cc', 'bn', 'rg', 'cy', 'bu'], SLIPK = ['ad', 'ct', 'ph', 'cc', 'bn', 'rg', 'cy', 'bu'];
const ROLE_LABEL = { dc: 'DC no', po: 'PO no', pr: 'P.R / Req no', cc: 'Branch / cost code', desc: 'Item', code: 'Item code', qty: 'Qty', unit: 'Unit', price: 'Price', amt: 'Amount excl. tax', taxp: 'Tax %', taxv: 'Tax value', total: 'Total', inv: 'Invoice no', company: 'Company' };


// ---------- a column that is RENAMED (or moved) in the original sheet is followed ----------
// After every read the desk remembers, per tab, which column (position + heading) served which role. When the heading row is read again and a role's
// heading is no longer recognised, the same column (renamed in place) or the same heading (moved to another column) is still used for that role,
// and the new heading is shown on the DC items sync page. The row must still look like the same heading row: at least two (or all, if fewer)
// remembered columns still carry a recognised heading in their old place.
const knownHead = t => ORDER.some(r => R[r](t)) || XROLES.some(r => X[r](t));
function followLearned(row, have, learn, known) {
  const ren = []; if (!learn) return { have, ren };
  const roles = Object.keys(learn).filter(r => Array.isArray(learn[r]) && learn[r].length); if (!roles.length) return { have, ren };
  let anchors = 0; for (const r of roles) if (learn[r].some(e => (have[r] || []).includes(e.i))) anchors++;
  if (anchors < Math.min(2, roles.length)) return { have, ren };
  const out = {}; for (const r of Object.keys(have)) out[r] = have[r].slice();
  const used = new Set(Object.values(out).flat()), cellT = k => norm((row || [])[k]);
  for (const r of roles) for (const e of learn[r]) {
    if ((out[r] || []).includes(e.i)) continue;
    let j = (row || []).findIndex((c, k) => !used.has(k) && cellT(k) && cellT(k) === norm(e.n));                       // the heading moved to another column
    if (j < 0 && !used.has(e.i) && cellT(e.i) && cellT(e.i).length <= 40 && !known(cellT(e.i))) j = e.i;              // renamed where it was
    if (j < 0) continue;
    (out[r] = out[r] || []).push(j); used.add(j);
    if (cellT(j) !== norm(e.n)) ren.push({ role: r, from: e.n, to: clip(row[j], 40) });
  }
  return { have: out, ren };
}
const mapOf = (row, have) => Object.fromEntries(Object.entries(have).map(([r, a]) => [r, a.map(i => ({ i, n: clip(row[i], 40) }))]));

// a header row = names an item column and at least one more thing we know. Returns { role: [column numbers] } or null.
function headerRoles(row, ov, learn) {
  let cols = {};
  (row || []).forEach((c, j) => {
    const t = norm(c); if (!t || t.length > 40) return; let role = '';
    if (ov) for (const [r, h] of Object.entries(ov)) if (h && norm(h) === t) { role = r; break; }
    if (!role) for (const r of ORDER) if (R[r](t)) { role = r; break; }
    if (!role) for (const r of XROLES) if (X[r](t)) { role = r; break; }
    if (!role) return;
    if (MULTI.has(role)) (cols[role] = cols[role] || []).push(j); else if (!cols[role]) cols[role] = [j];
  });
  let ren = [];
  if (learn) { const f = followLearned(row, cols, learn, t => knownHead(t) || Object.values(ov || {}).some(h => h && norm(h) === t)); cols = f.have; ren = f.ren; }
  if (!cols.desc) { const j = (row || []).findIndex(c => /^(name|label|product id)$/.test(norm(c))); if (j >= 0 && (cols.qty || cols.dc || cols.po || cols.pr)) cols.desc = [j]; }
  if (!(cols.desc && (cols.qty || cols.unit || cols.price || cols.dc || cols.po || cols.pr))) return null;
  Object.defineProperty(cols, '_ren', { value: ren, enumerable: false }); Object.defineProperty(cols, '_row', { value: row, enumerable: false });
  return cols;
}

// "DC # 63617", "PO # 409092", "REQ # 339683", "BRANCH/COST CODE 0998", "M/S BANK AL-FALAH LTD" written above an invoice-style table
function scanBlock(rows, from, to, base) {
  const out = { dc: [...(base && base.dc || [])], po: [...(base && base.po || [])], pr: [...(base && base.pr || [])], cc: [...(base && base.cc || [])], company: (base && base.company) || '', inv: (base && base.inv) || '', dt: (base && base.dt) || '', ad: (base && base.ad) || '', ct: (base && base.ct) || '', ph: (base && base.ph) || '', rpo: (base && base.rpo) || '', rpr: (base && base.rpr) || '', rcc: (base && base.rcc) || '' };
  for (let a = Math.max(0, from); a < to; a++) {
    const r = rows[a] || [];
    for (let c = 0; c < r.length; c++) {
      const t = clip(r[c], 120); if (!t) continue;
      const ms_ = /^m\s*\/\s*s\.?\s+(.+)$/i.exec(t); if (ms_) { if (!out.company) out.company = ms_[1].trim().slice(0, 120); continue; }
      // facts printed on the paper itself: the date, the customer's address, the contact person and phone (used by Print bill / Print DC)
      if (!out.dt && /^(\d{1,2}[-\/ ][A-Za-z]{3,9}[-\/ ]\d{2,4}|\d{4}-\d{2}-\d{2})$/.test(t)) { out.dt = t; continue; }
      if (!out.ct && /^(mr|mrs|ms|miss|dr|sir)\.?\s+\S/i.test(t) && t.length < 50) { out.ct = t; continue; }
      if (!out.ph && /^\+?\d[\d\s.\-\/()]{8,}$/.test(t) && t.replace(/\D/g, '').length >= 9 && /[\s.\-\/()]|^0|^\+/.test(t)) { out.ph = t; continue; }
      if (out.ph && out.ad && !out.ct && /^[A-Za-z][A-Za-z .'\-]{4,48}$/.test(t) && !ORDER.some(k => R[k](norm(t))) && !/^(sales tax invoice|delivery challan|bank account)/i.test(t)) { out.ct = t; continue; }   // the name written under the phone: "ADNAN AHMED KHAN CCO"
      if (!out.ad && out.company && t.length >= 25 && !/[:#]/.test(t) && !/^(sales tax invoice|delivery challan|bank account)/i.test(t) && !ORDER.some(k => R[k](norm(t)))) { out.ad = t; continue; }
      let label = t, val = ''; const m = /^([^:#]{1,30})\s*[:#]+\s*(\S.{0,60})$/.exec(t);
      if (m) { label = m[1]; val = m[2]; } else for (let d = c + 1; d < r.length; d++) if (clip(r[d], 80)) { val = clip(r[d], 80); break; }
      const lt = norm(label); let role = ''; for (const k of ['dc', 'po', 'pr', 'cc']) if (R[k](lt)) { role = k; break; }
      if (!role && /^invoice( (no|num|number))?$/.test(lt) && val && !out.inv) { out.inv = clip(val, 40); continue; }
      if (!role || !val) continue;
      if (ORDER.some(k => R[k](norm(val)))) continue;                       // the "value" is another label
      { const rk = 'r' + role; if (rk !== 'rdc' && !out[rk]) out[rk] = clip(val, 40); }                  // as written ("0998"), for the printed PO / REQ / branch lines
      if (role === 'cc') { const k = nkey(val); if (k && !out.cc.includes(k)) out.cc.push(k); } else for (const k of keysOf(val)) if (!out[role].includes(k)) out[role].push(k);
    }
  }
  return out;
}

const EDIT_ROLES = ['desc', 'code', 'qty', 'unit', 'price', 'amt', 'taxp', 'taxv', 'total'];

// ---------- one tab (or one ERP answer) -> item rows ----------
function extractTab(rows, tab, s, base) {
  const lastRaw = {}, ov = s.cols || {}, lrn = (s.learn || {})[tab], st = box(), items = [], info = { name: tab, rows: rows.length, items: 0, blocks: 0, note: '', cols: '', doc: tabDoc(tab) };
  let i = 0, prevEnd = 0, unkeyed = 0; const cell = (r, j) => j === undefined ? '' : clip(r[j], 600);
  while (i < rows.length) {
    const hr = headerRoles(rows[i], ov, lrn); if (!hr) { i++; continue; }
    info.blocks++; if (!info.map) { info.map = mapOf(rows[i], hr); info.ren = hr._ren || []; info.head = norm(rows[i][hr.desc[0]]); } if (!info.cols) info.cols = [...ORDER, ...XROLES].filter(k => hr[k]).map(k => `${ROLE_LABEL[k] || XLABEL[k]}: ${hr[k].map(j => clip(rows[i][j], 30)).join(' + ')}`).join(' · ');
    const blk = scanBlock(rows, Math.max(prevEnd, i - 30), i, base), last = {}; let j = i + 1, lastItem = i;
    for (; j < rows.length; j++) {
      const r = rows[j] || []; if (!r.length) continue;
      if ((R.desc(norm(r[hr.desc[0]])) || (info.head && norm(r[hr.desc[0]]) === info.head)) && headerRoles(r, ov, lrn)) break;          // the same table starts again (next invoice / next page)
      let desc = cell(r, hr.desc[0]), code = hr.code ? cell(r, hr.code[0]) : ''; if (!desc) continue;
      const lines = desc.split('\n').map(x => x.trim()).filter(Boolean);       // "STAPLER 24/6\n10000401": the item code sits on the second line
      if (lines.length > 1 && /^[A-Za-z]{0,4}\d{4,}[A-Za-z0-9-]*$/.test(lines[lines.length - 1])) { const tail = lines.pop(); if (!/\d/.test(code)) code = tail; }
      desc = lines.join(' ');
      if (/^(grand\s*|sub\s*|net\s*)?total\b|^amount in words|^rupees\b|^note\b/i.test(desc) || !/[A-Za-z؀-ۿ]/.test(desc)) continue;
      const qraw = hr.qty ? cell(r, hr.qty[0]) : ''; if (hr.qty && qraw === '') continue;
      // the DC no written on this row's own DC column (not copied down)
      let rowDc = []; for (const c of hr.dc || []) for (const k of keysOf(cell(r, c))) rowDc.push(k);
      // the DC / PO / REQ lines written ABOVE the table belong only to rows of that DC. A row that carries a different DC no of its own is another DC's row:
      // before, such a block was added to every row of a long table, so one DC showed thousands of other DCs' items.
      const blkOk = !blk.dc.length || !rowDc.length || blk.dc.some(k => rowDc.includes(k));
      const keys = {};
      for (const role of KINDS) {
        let got = []; for (const c of hr[role] || []) for (const k of keysOf(cell(r, c))) if (!got.includes(k)) got.push(k);
        if (got.length) last[role] = got; else if (st.fillDown && s.kind !== 'erpweb' && s.kind !== 'erp' && hr[role] && last[role]) got = last[role];   // never for the ERP: an invoice without a PO / Req no has none, it must not take the previous invoice's
        if (blkOk && (!got.length || rowDc.length) && !(s.kind === 'erpweb' && role !== 'dc')) for (const k of blk[role]) if (!got.includes(k)) got = got.concat(k);   // only for a row without a number of its own, or a row of this very DC
        keys[role] = got;
      }
      if (!keys.dc.length && !keys.po.length && !keys.pr.length) { unkeyed++; continue; }
      const real = v => { v = clip(v, 40).replace(/\.0+$/, ''); return /^[0\s.\-]*$/.test(v) || /^(n\/?a|nil|null|none|-+)$/i.test(v) ? '' : v; };      // "0", "0.0", "-", "N/A" = nothing written
      const raw = {}; for (const role of ['po', 'pr', 'cc']) { let v = ''; for (const c of hr[role] || []) { v = real(cell(r, c)); if (v) break; } raw[role] = v; }          // this row's own value only (first column that really has one): copying down from the row above would give a DC the PO / REQ of the DC before it
      const rv = (role, n) => { for (const c of hr[role] || []) { const v = cell(r, c); if (v) return clip(v, n || 300); } return ''; };
      const xdate = v => { const n = +v; if (/^\d{5}(\.\d+)?$/.test(String(v).trim()) && n > 20000 && n < 80000) { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 864e5); return `${String(d.getUTCDate()).padStart(2, '0')}-${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]}-${String(d.getUTCFullYear()).slice(2)}`; } return v; };
      // a column of this DC sheet (Deliver-To / PERSON / CONTACT / DATE) is that DC's own value; the block above the table is only used when the sheet has no such column
      // the invoice header above the table (date, customer address, person, phone) belongs to the DC written in that header only: a row of ANOTHER DC in a long table
      // used to take the first invoice's address, so thousands of DCs showed the same address. Such a DC gets its address from its own column or from the branch list.
      const own = blkOk && (blk.dc.length || !rowDc.length), bk = (v) => own ? v : '';
      const hh = { iv: bk(blk.inv), dt: hr.dt ? xdate(rv('dt', 30)) : bk(blk.dt), ad: hr.ad ? rv('ad') : bk(blk.ad), ct: hr.ct ? rv('ct', 60) : bk(blk.ct), ph: hr.ph ? rv('ph', 40) : bk(blk.ph), bn: hr.bn ? rv('bn', 120) : '', rg: hr.rg ? rv('rg', 60) : '', cy: hr.cy ? rv('cy', 60) : '', bu: hr.bu ? rv('bu', 80) : '', ty: hr.ty ? rv('ty', 40) : '', bs: hr.bs ? rv('bs', 40) : '', po: raw.po || (s.kind !== 'erpweb' && blkOk && blk.rpo) || '', pr: raw.pr || (s.kind !== 'erpweb' && blkOk && blk.rpr) || '', cc: raw.cc || (blkOk && blk.rcc) || '' };
      const cc = [...new Set([...(hr.cc || []).map(c => nkey(cell(r, c))), ...(own ? blk.cc : [])].filter(Boolean))], company = (hr.company && cell(r, hr.company[0])) || s.company || blk.company || '';
      const cx = {}; for (const role of EDIT_ROLES) if (hr[role]) cx[role] = hr[role][0];                  // where each value sits in the sheet (for writing an edit back)
      const kc = [[hr.desc[0], cell(r, hr.desc[0])]]; { const dcol = (hr.dc || []).find(c => cell(r, c)); if (dcol !== undefined) kc.push([dcol, cell(r, dcol)]); }  // cells that must still hold this text before anything is written
      items.push({ x: { c: cx, k: kc }, d: desc.slice(0, 300), c: clip(code, 40), q: num(qraw) || (qraw === '' ? 1 : 0), u: hr.unit ? cell(r, hr.unit[0]).slice(0, 20) : '', p: hr.price ? num(cell(r, hr.price[0])) : 0, t: hr.total ? num(cell(r, hr.total[0])) : 0, a: hr.amt ? num(cell(r, hr.amt[0])) : 0, tp: hr.taxp ? clip(cell(r, hr.taxp[0]), 12) : '', tv: hr.taxv ? num(cell(r, hr.taxv[0])) : 0,
        dc: keys.dc, po: keys.po, pr: keys.pr, cc, co: company.slice(0, 120), tab, r: j + 1, iv: hr.inv ? clip(cell(r, hr.inv[0]), 40) : '', h: Object.values(hh).some(Boolean) ? hh : undefined, ...(s.kind === 'erpweb' && hh.ct ? { cu: clip(hh.ct, 120) } : {}) });
      lastItem = j;
    }
    prevEnd = lastItem + 1; i = Math.max(j, i + 1);
  }
  info.items = items.length;
  info.note = !info.blocks ? 'No heading row with an item column was found.' : !items.length ? (unkeyed ? `${unkeyed} item rows were found but none has a DC / PO / P.R number.` : 'A heading was found but no item rows under it.') : unkeyed ? `${unkeyed} rows skipped (no DC / PO / P.R number).` : '';
  return { items, info };
}

// ERP records (objects) -> a table the same reader understands
function tableFrom(recs, s) {
  let list = recs;
  if (s.itemsPath) {                                                         // order lines nested inside each DC / order record
    list = []; for (const rec of recs) { const lines = erp.dig(rec, s.itemsPath), parent = erp.flat(rec);
      for (const k of Object.keys(parent)) if (Array.isArray(parent[k])) delete parent[k];
      const par = { ...parent, ...Object.fromEntries(Object.entries(parent).map(([k, v]) => ['parent.' + k, v])) };
      if (Array.isArray(lines)) for (const ch of lines) list.push({ ...par, ...erp.flat(ch && typeof ch === 'object' ? ch : { name: ch }) }); }
  } else list = recs.map(r => erp.flat(r));
  const head = [...new Set(list.slice(0, 2000).flatMap(r => Object.keys(r)))].slice(0, 200);
  return [head, ...list.map(r => head.map(k => { const v = r[k]; return v == null || typeof v === 'object' ? '' : erp.text(v); }))];
}


// ---------- branch lists and slip tabs (the tabs an Excel VLOOKUP pulls the branch facts from) ----------
// The Address slip of the sheet ("WITH BC") is filled by VLOOKUP from another tab: one row per branch code with the branch name, region, city, unit, address.
// Such a tab has no item column, so the item reader skips it. Here every tab WITHOUT item headings is also looked at as a branch list (a "branch code" column
// plus at least one of branch name / region / city / unit / address), and as a slip layout (labels BRANCH NAME: / REGION/CITY: ... with a DC NO. and Branch Code).
const BRK = ['bn', 'rg', 'cy', 'bu', 'ad', 'ct', 'ph'], BRX = { bn: 'Branch name', rg: 'Region', cy: 'City', bu: 'Branch unit', ad: 'Address', ct: 'Person', ph: 'Contact' };
const DIRX = {                                                           // headings that only make sense in a branch list
  code: t => R.cc(t) || /^(code|bc|b c|br code|brcode|branch id|branch number|branch no|br no|br|cost code|cost centre|cost center|sol id|sol|branch)$/.test(t),
  bn: t => X.bn(t) || /^(branch|branch name|name|name of branch|branch title|location|branch location|branch full name)$/.test(t),
  ad: t => X.ad(t) || /^(branch address|full address|complete address|address 1|address1|location address|branch location address)$/.test(t) || (/(^| )address( |$)/.test(t) && !/(email|mail|ip|web|url|line 2|2)( |$)/.test(t)),   // "Branch complete Address", "Branch Full Address" ...
  bu: t => X.bu(t) || /^(unit|unit name|branch unit|bu|business unit)$/.test(t),
};
function dirRoles(row, ov, learn) {
  const cols = {}, ts = (row || []).map(c => { const t = norm(c); return t && t.length <= 40 ? t : ''; });
  const OVR = { code: 'cc', bn: 'bn', rg: 'rg', cy: 'cy', bu: 'bu', ad: 'ad', ct: 'ct', ph: 'ph' };
  ts.forEach((t, j) => {
    if (!t) return; let role = '';
    if (ov) for (const [r0, r] of Object.entries(OVR)) if (ov[r] && norm(ov[r]) === t) { role = r0; break; }
    if (!role) { if (R.cc(t)) role = 'code'; else if (X.bn(t)) role = 'bn'; else if (X.rg(t)) role = 'rg'; else if (X.cy(t)) role = 'cy'; else if (DIRX.bu(t)) role = 'bu'; else if (DIRX.ad(t)) role = 'ad'; else if (X.ph(t)) role = 'ph'; else if (X.ct(t)) role = 'ct'; }
    if (role && !cols[role]) cols[role] = j;
  });
  // loose headings ("Branch", "Code", "Name", "Unit") are only used when the strict ones did not find the column
  if (cols.code === undefined) { const j = ts.findIndex(t => t && DIRX.code(t)); if (j >= 0 && !Object.values(cols).includes(j)) cols.code = j; }
  if (cols.bn === undefined) { const j = ts.findIndex((t, k) => t && DIRX.bn(t) && k !== cols.code); if (j >= 0 && !Object.values(cols).includes(j)) cols.bn = j; }
  let ren = [];
  if (learn) { const have = Object.fromEntries(Object.entries(cols).map(([r, j]) => [r, [j]])), f = followLearned(row, have, learn, t => ts.includes(t) && (DIRX.code(t) || DIRX.bn(t) || X.rg(t) || X.cy(t) || DIRX.bu(t) || DIRX.ad(t) || X.ph(t) || X.ct(t)));
    for (const [r, a] of Object.entries(f.have)) if (cols[r] === undefined && a.length) cols[r] = a[0]; ren = f.ren; }
  if (cols.code === undefined || !['bn', 'rg', 'cy', 'bu', 'ad'].some(k => cols[k] !== undefined)) return null;
  Object.defineProperty(cols, '_ren', { value: ren, enumerable: false }); Object.defineProperty(cols, '_row', { value: row, enumerable: false });
  return cols;
}
const emptyVal = v => /^[0\s.\-]*$/.test(v) || /^(n\/?a|nil|null|none|-+|#n\/a)$/i.test(v);
function extractBranches(rows, tab, s) {
  const ov = s.cols || {}, by = new Map(); let hr = null, hi = -1;
  for (let i = 0; i < Math.min(rows.length, 120) && !hr; i++) { hr = dirRoles(rows[i], ov, (s.learn || {})[tab + '#b']); if (hr) hi = i; }
  if (!hr) return [];
  for (let j = hi + 1; j < Math.min(rows.length, hi + 200000); j++) {
    const r = rows[j] || [], raw = clip(r[hr.code], 40).replace(/\.0+$/, ''), k = nkey(raw); if (!k || emptyVal(raw) || !/\d/.test(k) || k.length > 12) continue;
    let rec = by.get(k); if (!rec) by.set(k, rec = { k, c: raw, co: s.company || '', tab, row: j + 1, cols: hr, ...(s.doc === 'address' ? { addr: 1 } : {}) });
    for (const f of BRK) if (hr[f] !== undefined && !rec[f]) { const v = clip(r[hr[f]], f === 'ad' ? 300 : 120); if (v && !emptyVal(v)) rec[f] = v; }
  }
  const outB = [...by.values()].filter(x => BRK.some(f => x[f]));
  outB.map = mapOf(rows[hi], Object.fromEntries(Object.entries(hr).map(([r, j]) => [r, [j]]))); outB.ren = hr._ren || [];
  return outB;
}
const SLIPL = { bn: /^branch name$/, ad: /^branch address$/, rg: /^(region city|region|region zone)$/, bu: /^branch unit$/, ct: /^name$/, ph: /^contact$/, bc: /^branch code$/, dc: /^(dc no|dc number|dc)$/ };
// a tab laid out like the paper slip: label cells with the value to their right (or under them for Branch Code / DC NO.)
function extractSlip(rows, tab, s) {
  const grid = rows.slice(0, 90), at = (r, c) => clip((grid[r] || [])[c], 300), lab = {}, hit = [];
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < Math.min((grid[r] || []).length, 40); c++) {
    const t = norm(at(r, c)); if (!t || t.length > 30) continue;
    for (const [k, re] of Object.entries(SLIPL)) if (re.test(t) && !lab[k]) { lab[k] = [r, c]; hit.push(k); }
  }
  if (!lab.bn && !lab.ad && !lab.rg) return null; if (!lab.dc && !lab.bc) return null;
  const isLab = v => { const t = norm(v); return Object.values(SLIPL).some(re => re.test(t)) || /^(kindly check|branch)/.test(t); };
  const right = (r, c) => { for (let d = c + 1; d < Math.min(c + 12, (grid[r] || []).length); d++) { const v = at(r, d); if (v && !isLab(v)) return v; } return ''; };
  const below = (r, c) => { for (let d = r + 1; d <= r + 3; d++) { const v = at(d, c); if (v && !isLab(v)) return v; } for (let d = r + 1; d <= r + 3; d++) { const v = right(d, c - 1); if (v) return v; } return ''; };
  const rec = { co: s.company || '', tab, slip: 1 }, val = {};
  for (const k of hit) { const [r, c] = lab[k]; val[k] = (k === 'bc' || k === 'dc' || k === 'ct' || k === 'ph') ? (below(r, c) || right(r, c)) : (right(r, c) || below(r, c)); }
  { const same = v => nkey(v) && (nkey(v) === nkey(val.bc) || nkey(v) === nkey(val.dc));
    if (val.ct && (same(val.ct) || !/[A-Za-z؀-ۿ]/.test(val.ct))) val.ct = '';                  // the box under NAME: holds a name, never a number
    if (val.ph && (same(val.ph) || val.ph.replace(/\D/g, '').length < 7)) val.ph = ''; }
  const dcs = keysOf(val.dc), bcode = clip(val.bc, 40).replace(/\.0+$/, '');
  if (!dcs.length && !bcode) return null;
  rec.k = nkey(bcode); rec.c = bcode; rec.dc = dcs; for (const f of BRK) if (val[f] && !emptyVal(val[f])) rec[f] = val[f];
  return BRK.some(f => rec[f]) ? rec : null;
}

// ---------- the index ----------
let IDX = { dc: new Map(), po: new Map(), pr: new Map() }, INV = new Set(), DATA = {}, BYID = new Map(), COV = null, LOOK = new Map(), BR = {}, BRIDX = new Map(), BRDC = new Map(), SLIPF = {};
const getSrc = id => box().sources.find(s => s.id === id);
function finalize(items, sid) {
  const occ = new Map();
  for (const it of items) { it.s = sid; const base = `${sid}|${it.tab}|${it.dc[0] || it.po[0] || it.pr[0]}|${nkey(it.d)}|${it.c}`, n = (occ.get(base) || 0) + 1; occ.set(base, n);
    it.i = crypto.createHash('sha1').update(base + '|' + n).digest('hex').slice(0, 12); }
  return items;
}
function rebuild() {
  IDX = { dc: new Map(), po: new Map(), pr: new Map() }; BYID = new Map(); INV = new Set();
  for (const [sid, arr] of Object.entries(DATA)) {
    const src = getSrc(sid); if (!src || src.enabled === false) continue;
    for (const it of arr) { BYID.set(it.i, it); if (it.iv) { const k = nkey(it.iv); if (okKey(k)) INV.add(k); } for (const kind of KINDS) for (const k of it[kind]) { let a = IDX[kind].get(k); if (!a) IDX[kind].set(k, a = []); a.push(it); } }
  }
  BRIDX = new Map(); BRDC = new Map();
  for (const [sid, arr] of Object.entries(BR)) {
    const src = getSrc(sid); if (!src || src.enabled === false) continue;
    for (const b of arr) { if (b.k) { let a = BRIDX.get(b.k); if (!a) BRIDX.set(b.k, a = []); a.push(b); } for (const d of b.dc || []) { let a = BRDC.get(d); if (!a) BRDC.set(d, a = []); a.push(b); } }
  }
  COV = null;
}
let saveT = null;
function persist() {
  clearTimeout(saveT); saveT = setTimeout(() => {
    try { fs.mkdirSync(dir, { recursive: true }); const tmp = fileIdx + '.tmp';
      fs.writeFile(tmp, JSON.stringify({ v: 2, items: DATA, br: BR, sf: SLIPF, lookup: Object.fromEntries(LOOK) }), e => { if (e) return console.error('itemsync save failed:', e.message); fs.rename(tmp, fileIdx, () => {}); }); }
    catch (e) { console.error('itemsync save failed:', e.message); }
  }, 600);
}
function load() {
  try { const j = JSON.parse(fs.readFileSync(fileIdx, 'utf8')); DATA = j.v === 2 ? (j.items || {}) : {}; BR = j.v === 2 ? (j.br || {}) : {}; SLIPF = j.v === 2 ? (j.sf || {}) : {}; LOOK = new Map(Object.entries(j.lookup || {})); } catch { DATA = {}; BR = {}; SLIPF = {}; LOOK = new Map(); }
  for (const sid of Object.keys(DATA)) if (!getSrc(sid)) delete DATA[sid];
  for (const sid of Object.keys(BR)) if (!getSrc(sid)) delete BR[sid];
  for (const sid of Object.keys(SLIPF)) if (!getSrc(sid)) delete SLIPF[sid];
  rebuild();
}

// ---------- finding the items of one DC ----------
const branchOk = (it, o) => !it.cc.length || !o.branch || it.cc.includes(nkey(o.branch));
function pickGroup(list) {                                                  // the same items often sit on several tabs (BILLS, WITH BC, OVERALL ...): show one copy
  const g = new Map(); for (const it of list) { const k = it.s + '|' + it.tab; if (!g.has(k)) g.set(k, []); g.get(k).push(it); }
  let best = null; for (const a of g.values()) if (!best || a.length > best.length) best = a;
  return best.slice().sort((a, b) => a.r - b.r).slice(0, 500);   // a DC never has thousands of lines: more means the sheet was misread, and drawing them would freeze the page
}
const lookKey = (src, o) => `${src.id}|${nkey(o.dc) || nkey(o.po) || nkey(o.pr)}`;
const lookups = () => box().sources.filter(s => s.kind === 'lookup' && s.enabled !== false && s.url);
// one workbook can hold both sheets ("FROM DC" and "BILLS"): a tab named after the DC is read only for Print DC, a tab named after the bill / invoice only for Print bill
const tabDoc = t => { const x = norm(t), d = /(^| )(dc|dcs|challan|challans|delivery|deliveries)( |$)/.test(x), b = /bill|invoice|(^| )inv( |$)|sales tax/.test(x); return d && !b ? 'dc' : b && !d ? 'bill' : ''; };
const docOk = (it, doc) => { if (!doc) return true; const d = (getSrc(it.s) || {}).doc || 'both'; if (d !== 'both') return d === doc; const td = tabDoc(it.tab); return !td || td === doc; };
function find(o, doc, loose) {                                              // loose: a DC number is ours alone, so it may match even when the company name on the sheet is written differently
  if (!doc) { const r = find(o, 'bill'); return r.items.length ? r : find(o, 'dc'); }   // the screen shows the bill sheet (it has the prices), else the DC sheet
  const st = box(), co = o.organization || o.company || '';
  for (const kind of KINDS) {
    if (st.match[kind] === false) continue;
    let list = []; for (const k of variants(o[kind])) { const a = IDX[kind].get(k); if (a) { list = a; break; } }
    if (!list.length) continue;
    list = list.filter(it => docOk(it, doc) && (kind === 'dc' || branchOk(it, o)) && (it.cu ? coOk(it, co) : (!st.checkCompany || (loose && kind === 'dc') || sameCo(it.co, co))));
    const own = doc ? list.filter(it => tabDoc(it.tab) === doc) : []; if (own.length) list = own;      // a tab named after this document wins over neutral tabs
    if (list.length) return { via: kind, items: pickGroup(list) };
  }
  for (const src of lookups()) { const c = LOOK.get(lookKey(src, o)); if (c && c.items.length) return { via: 'erp', items: c.items }; }
  return { via: '', items: [] };
}
// can this item be changed in its sheet, and which fields?
const isPath = l => /^(file:|\/|[A-Za-z]:[\\/])/.test(String(l || '').trim());
const codeInDesc = it => { const raw = (it.x && it.x.k && it.x.k[0] && it.x.k[0][1]) || '', ls = String(raw).split('\n').map(x => x.trim()).filter(Boolean); return ls.length > 1 && !!it.c && ls[ls.length - 1] === it.c; };
function editInfo(it) {
  const src = getSrc(it.s);
  if (!src || !(src.kind === 'sheet' || src.kind === 'upload')) return { ok: false, why: 'This item comes from your ERP, so it can only be changed there.' };
  if (!it.x || !it.x.c) return { ok: false, why: 'Open DC items sync and press "Sync now" once, so the app learns where this item sits in the sheet.' };
  if (src.kind === 'sheet' && /docs\.google\.com/i.test(src.url || '')) return { ok: false, why: 'This sheet is a Google Sheet; the app can only change Excel files (OneDrive / SharePoint or a file on the server).' };
  if (src.kind === 'sheet' && !isPath(src.url) && !ms.signedIn()) return { ok: false, why: 'Sign in with Microsoft (Order tracking) so the app can change the Excel file.' };
  const fields = EDIT_ROLES.filter(k => it.x.c[k] !== undefined || (k === 'code' && codeInDesc(it)));
  return { ok: true, fields, sheet: src.name, tab: it.tab, row: it.r };
}
function view(it, via) {
  const sv = box().state[it.i] || {}, src = getSrc(it.s);
  return { edit: editInfo(it), id: it.i, recId: 'auto', desc: it.d, code: /\d/.test(it.c || '') ? it.c : '', exp: /^0+$/.test(it.c || '') ? '' : (it.c || ''), qty: it.q, unit: it.u, price: it.p, total: it.t, amt: it.a || 0, taxp: it.tp || '', taxv: it.tv || 0, status: sv.s || 'pending', got: sv.g || 0, note: sv.n || '', auto: true, via, viaLabel: KIND_LABEL[via] || '', tab: it.tab, src: src ? src.name : '' };
}
const itemsFor = o => { const f = find(o); return f.items.map(it => view(it, f.via)); };
const count = o => find(o).items.length;

// ---------- Company report: search by item ----------
// "stapler 24/6" -> every word must be found in the item name or item code (part of a word works: "stap" finds STAPLER).
// Returns { hit(name, code), test(order) } or null when nothing usable was typed.
//   test(order)  does one of the items of this DC match?
function itemMatcher(q) {
  const ws = norm(q).split(' ').filter(Boolean); if (!ws.length || norm(q).length < 2) return null;
  const hit = (d, c) => { const h = norm(String(d || '') + ' ' + String(c || '')), hc = h.replace(/ /g, ''); return ws.every(w => h.includes(w) || hc.includes(w.replace(/ /g, ''))); };
  // which DC / PO / P.R numbers have a matching item anywhere in the index (so a DC without one is skipped without reading its items)
  const cand = { dc: new Set(), po: new Set(), pr: new Set() };
  for (const [sid, arr] of Object.entries(DATA)) {
    const src = getSrc(sid); if (!src || src.enabled === false) continue;
    for (const it of arr) if (hit(it.d, it.c)) for (const kind of KINDS) for (const k of it[kind]) cand[kind].add(k);
  }
  const look = lookups().length > 0;                                          // items fetched per DC from an ERP are not in the index: those DCs are always checked
  const test = o => {
    if (!look && !KINDS.some(kind => variants(o[kind]).some(v => cand[kind].has(v)))) return false;
    return find(o).items.some(it => hit(it.d, it.c));
  };
  return { hit, test };
}
// the branch-list row of this DC: by the DC's own slip tab, else by branch code (the code on the DC row, the order's branch, the items' cost code)
function branchFor(o, head, items) {
  const st = box(), co = o.organization || o.company || '', okCo = b => !st.checkCompany || !b.co || !co || sameCo(b.co, co);
  let one = null, slip = null;
  const codes = []; for (const c of [head && head.cc, o.branch, ...(items || []).flatMap(it => it.cc || [])]) { const k = nkey(c); if (k && !codes.includes(k)) codes.push(k); }
  for (const k of codes) { const a = (BRIDX.get(k) || []).filter(okCo); if (a.length) { one = a.find(b => b.addr) || a.find(b => !b.slip) || null; slip = slip || a.find(b => b.slip) || null; if (one) break; } }
  if (!slip) for (const v of variants(o.dc)) { const a = (BRDC.get(v) || []).filter(okCo); if (a.length) { slip = a[0]; break; } }
  if (!one && !slip) return null;
  const m = { ...(one || slip) }; if (one && slip) for (const k of BRK) if (!m[k] && slip[k]) m[k] = slip[k];        // the branch list first, the sheet's own slip tab fills what it lacks
  return m;
}

// ---------- address slip format of a DC: the slip tab of the sheet the DC comes from ----------
// 1. the slip tab chosen for the DC's item tab (Edit -> "Slip format of each tab"), 2. a slip tab that lists this very DC, 3. the sheet's default slip tab,
// 4. the sheet's own slip tab (named SLIP / LABEL ...), else the first one. "-" = always the built-in layout.
const sameTab = (a, b) => norm(a) === norm(b);
function pickFormat(s, list, tab, dcv) {
  if (!list || !list.length || s.slipTab === '-') return null;
  const fo = s.slipFor && s.slipFor[tab]; if (fo === '-') return null;
  if (fo) { const f = list.find(x => sameTab(x.tab, fo)); if (f) return f; }
  const own = list.find(f => (f.dcs || []).some(k => dcv.includes(k))); if (own) return own;
  if (s.slipTab) { const f = list.find(x => sameTab(x.tab, s.slipTab)); if (f) return f; }
  return list.find(f => /slip|label/i.test(f.tab)) || list[0];
}
function slipFormatFor(o) {
  const st = box(), co = o.organization || o.company || '', dcv = variants(o.dc), seen = [];
  for (const kind of KINDS) for (const v of variants(o[kind])) for (const it of IDX[kind].get(v) || []) if (!seen.some(x => x.s === it.s && x.tab === it.tab)) seen.push({ s: it.s, tab: it.tab });
  const give = (src, f) => ({ id: src.id + '|' + f.tab, src: src.name, tab: f.tab, fmt: f });
  for (const x of seen) { const src = getSrc(x.s); if (!src || src.enabled === false) continue; const f = pickFormat(src, SLIPF[src.id], x.tab, dcv); if (f) return give(src, f); if (src.slipTab === '-') return null; }
  // the DC is not in a sheet that has a slip tab: a slip tab that lists it, or the slip tab of the sheet of this company
  for (const src of st.sources) { if (src.enabled === false) continue; const f = (SLIPF[src.id] || []).find(x => (x.dcs || []).some(k => dcv.includes(k))); if (f) return give(src, f); }
  for (const src of st.sources) { if (src.enabled === false || !src.company || !co || !sameCo(src.company, co)) continue; const f = pickFormat(src, SLIPF[src.id], '', dcv); if (f) return give(src, f); }
  return null;
}
// the items AND the printed facts (invoice no, date, address, contact) of one DC, from the DC sheet (doc 'dc') or the invoice / bill sheet (doc 'bill')
function docFor(o, doc) {
  const dk = doc === 'dc' ? 'dc' : 'bill'; let f = find(o, dk); if (!f.items.length) f = find(o, dk, true);
  const headOf = list => { const hd = {}; for (const it of list) { const h = it.h || {}; for (const k of HK) if (!hd[k] && (h[k] || (k === 'iv' && it.iv))) hd[k] = (k === 'iv' && it.iv) || h[k]; } return hd; };
  const head = headOf(f.items);
  { const other = find(o, dk === 'dc' ? 'bill' : 'dc'), oh = headOf(other.items); for (const k of HK.filter(k => !['iv', 'dt'].includes(k))) if (!head[k] && oh[k]) head[k] = oh[k]; }
  // still blank: look at every tab of every source that lists this DC no (WITH BC, OVERALL DATA ...), whatever the company is called there
  if (HK.filter(k => !['iv', 'dt'].includes(k)).some(k => !head[k])) { const all = []; for (const v of variants(o.dc)) for (const it of IDX.dc.get(v) || []) all.push(it); const ah = headOf(all); for (const k of HK.filter(k => !['iv', 'dt'].includes(k))) if (!head[k] && ah[k]) head[k] = ah[k]; }
  // still blank: the branch list (the tab the sheet's VLOOKUP reads) and the sheet's own slip tab, found by branch code / DC no
  const own0 = { ad: head.ad, cc: head.cc, po: head.po, pr: head.pr };          // what DC items sync itself read for this DC (BILLS / DC tab): it always wins for address, branch code, PO and P.R
  { const br = branchFor(o, head, f.items); if (br) { if (br.addr) for (const k of ['ad', 'bn', 'rg', 'cy', 'bu']) if (br[k] && !(k === 'ad' && own0.ad)) head[k] = br[k];     // the attached Address sheet fills what the DC sheet lacks (name, region, city, unit); its address only when the DC sheet has none
      for (const k of BRK) if (!head[k] && br[k] && !['ct', 'ph'].includes(k)) head[k] = br[k]; for (const k of ['ct', 'ph']) if (!head[k] && br[k]) head[k] = br[k];
      if (br.c && nkey(head.cc) === nkey(br.c) && /^0/.test(br.c) && !/^0/.test(String(head.cc))) head.cc = br.c; if (!head.cc && br.c) head.cc = br.c; head.bsrc = br.tab + (br.slip ? ' (slip tab)' : ' (branch list)'); } }
  // the DC file's own row (the company's DC sheet the desk tracks): its branch code is the key, its address the fallback when the branch code is not in the Address sheet
  if (!head.cc && o.branch) head.cc = String(o.branch);
  if (!head.ad && o.address) head.ad = String(o.address);
  // a "REQ" cell that really holds an invoice number (or this DC's own number) is not a requisition: leave it blank
  if (head.pr) { const k = nkey(head.pr); if (INV.has(k) || k === nkey(o.dc) || (head.iv && k === nkey(head.iv))) head.pr = ''; }
  // say what happened to the address, so a blank slip can be understood
  let why = '';
  { const code = head.cc || o.branch || '', k = nkey(code), rows = k ? (BRIDX.get(k) || []).filter(b => !b.slip) : [], a = rows.find(b => b.addr), anyAddr = box().sources.some(x => x.doc === 'address');
    if (!f.items.length && !head.ad && !head.bn && !o.branch) why = 'This DC no. was not found in any DC items source, so there is no branch code or address for it. Check that the DC sheet / BILLS tab holding this DC is added in DC items sync and read.';
    else if (!k) why = 'No branch code was found for this DC' + (anyAddr ? ', so the Address sheet could not be searched.' : '.') + ' The DC / BILLS sheet needs a Branch Code column for it.';
    else if (own0.ad) why = `Address taken from the DC items sync sheet (the Address sheet is only used when the DC sheet has no address).`;
    else if (a) why = `Address taken from the Address sheet (branch code ${code}).`;
    else if (rows.length) why = `Address taken from the branch list tab "${rows[0].tab}" (branch code ${code}).`;
    else why = `Branch code ${code} is not in ${anyAddr ? 'the Address sheet' : 'any Address sheet (none is attached)'}; ${head.ad ? 'the address of the DC file is used.' : 'the DC file has no address for it either.'}`; }
  return { items: f.items.map(it => view(it, f.via)), head, via: f.via, found: f.items.length > 0, why };
}
// ---------- editing an item: the change is written into the original Excel sheet, then the app's copy follows ----------
const sheetChain = new Map();                                               // one write at a time per source
const serial = (id, fn) => { const run = (sheetChain.get(id) || Promise.resolve()).catch(() => {}).then(fn); sheetChain.set(id, run.catch(() => {})); return run; };
const nz = v => String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9؀-ۿ]/g, '');
const r2 = n => Math.round((+n + Number.EPSILON) * 100) / 100;
function reid(sid) {                                                        // a changed name / code changes the item's id: its status, received qty and note move with it
  const arr = DATA[sid] || [], before = arr.map(x => x.i), st = box().state, moved = [];
  finalize(arr, sid); arr.forEach((x, n) => { if (before[n] !== x.i && st[before[n]]) moved.push([before[n], x.i, st[before[n]]]); });
  for (const [o] of moved) delete st[o]; for (const [, n, v] of moved) st[n] = v; rebuild();
}
async function editItem(id, ch, by, manual) {
  const it = BYID.get(id); if (!it) throw new Error('Item not found. Press "Sync now" on the DC items sync page.');
  const info = editInfo(it); if (!info.ok) throw new Error(info.why);
  const src = getSrc(it.s), cols = it.x.c, inDesc = codeInDesc(it) && cols.code === undefined, man = new Set(manual || []);
  const want = {}; // field -> new value (only what really changed)
  if (ch.desc !== undefined) { const v = clip(ch.desc, 300); if (!v) throw new Error('The item name cannot be empty.'); if (v !== it.d) want.desc = v; }
  if (ch.code !== undefined) { const v = clip(ch.code, 40); if (v !== (it.c || '')) want.code = v; }
  if (ch.unit !== undefined) { const v = clip(ch.unit, 20); if (v !== (it.u || '')) want.unit = v; }
  if (ch.qty !== undefined) { const v = num(ch.qty); if (v < 0) throw new Error('The quantity cannot be negative.'); if (v !== it.q) want.qty = v; }
  if (ch.price !== undefined) { const v = num(ch.price); if (v < 0) throw new Error('The price cannot be negative.'); if (v !== it.p) want.price = v; }
  if (ch.taxp !== undefined) { const v = num(String(ch.taxp).replace(/%/g, '')); if (v < 0 || v > 100) throw new Error('Tax % must be between 0 and 100.'); if (v !== num(String(it.tp).replace(/%/g, '')) * (/^0?\.\d+$/.test(String(it.tp).trim()) ? 100 : 1)) want.taxp = v; }
  for (const [k, f] of [['amt', 'a'], ['taxv', 'tv'], ['total', 't']]) if (ch[k] !== undefined) { const v = num(ch[k]); if (v < 0) throw new Error('Amounts cannot be negative.'); if (r2(v) !== r2(it[f] || 0)) want[k] = r2(v); }
  if (!Object.keys(want).length) throw new Error('Nothing was changed.');
  for (const k of Object.keys(want)) if (!['amt', 'taxv', 'total'].includes(k) && !info.fields.includes(k)) throw new Error(`This sheet has no ${ROLE_LABEL[k] || k} column, so it cannot be changed here.`);
  // the cells to write
  const cells = []; let descCell = null;
  if (want.desc !== undefined || (inDesc && want.code !== undefined)) { const d = want.desc !== undefined ? want.desc : it.d, c = inDesc ? (want.code !== undefined ? want.code : it.c) : ''; descCell = { col: cols.desc, value: d + (c ? '\n' + c : '') }; cells.push(descCell); }
  if (want.code !== undefined && !inDesc && cols.code !== undefined) cells.push({ col: cols.code, value: want.code });
  if (want.unit !== undefined && cols.unit !== undefined) cells.push({ col: cols.unit, value: want.unit });
  if (want.qty !== undefined) cells.push({ col: cols.qty, value: want.qty, num: true });
  if (want.price !== undefined) cells.push({ col: cols.price, value: want.price, num: true });
  if (want.taxp !== undefined) { const was = String(it.tp || '').trim(), v = want.taxp; cells.push({ col: cols.taxp, value: /%/.test(was) ? v + '%' : /^0?\.\d+$/.test(was) ? v / 100 : v, num: !/%/.test(was) }); }
  for (const [k, f] of [['amt', 'a'], ['taxv', 'tv'], ['total', 't']]) if (want[k] !== undefined && cols[k] !== undefined) cells.push({ col: cols[k], value: want[k], num: true, soft: !man.has(k) });
  const check = it.x.k.filter(([, t]) => String(t || '').trim()).map(([c, t]) => [c, t]);
  const verify = vals => { for (const [c, w] of check) if (nz(clip((vals || [])[c], 600)) !== nz(w)) throw new Error('This row of the sheet has changed since it was read (someone edited or sorted the Excel file). Press Sync now on DC items sync, then try again.'); };
  const patch = buf => { if (!isZip(buf)) throw new Error('This sheet is a CSV file; only Excel (.xlsx) files can be changed.'); verify(xlsx.rowValues(buf, it.tab, it.r)); return xlsx.patchCells(buf, it.tab, it.r, cells, { recalc: true }); };
  const where = await serial(it.s, async () => {
    if (src.kind === 'upload' || isPath(src.url)) {
      const f = src.kind === 'upload' ? upPath(src.id) : src.url.trim().replace(/^file:\/\//, ''); let buf;
      try { buf = fs.readFileSync(f); } catch (e) { throw new Error(`Cannot read the sheet: ${e.message}`); }
      const out = patch(buf), tmp = f + '.tmp-' + process.pid;
      try { fs.writeFileSync(tmp, out); fs.renameSync(tmp, f); } catch (e) { try { fs.unlinkSync(tmp); } catch { /* none */ } throw new Error(`Cannot write to the sheet: ${e.code === 'EACCES' || e.code === 'EROFS' ? 'the folder is read-only for the app (share it with write access, see README)' : e.message}`); }
      return 'file';
    }
    if (!ms.signedIn()) throw new Error('Sign in with Microsoft first (Order tracking → Microsoft sign-in) so the app can change the Excel file.');
    return (await ms.editRow(src.url, { sheet: it.tab, row: it.r, cells, check, patch })).via;
  });
  // the sheet took it: the app's copy follows (worked-out cells follow the new qty / price)
  if (want.desc !== undefined) it.d = want.desc; if (want.code !== undefined) it.c = want.code; if (want.unit !== undefined) it.u = want.unit;
  if (want.qty !== undefined) it.q = want.qty; if (want.price !== undefined) it.p = want.price;
  if (want.taxp !== undefined) { const was = String(it.tp || '').trim(); it.tp = /%/.test(was) ? want.taxp + '%' : /^0?\.\d+$/.test(was) ? String(want.taxp / 100) : String(want.taxp); }
  if (want.amt !== undefined) it.a = want.amt; if (want.taxv !== undefined) it.tv = want.taxv; if (want.total !== undefined) it.t = want.total;
  it.eb = by || ''; it.ea = Date.now();
  if (want.desc !== undefined || want.code !== undefined) { it.x.k[0] = [it.x.k[0][0], descCell ? descCell.value : (want.desc !== undefined ? want.desc : it.x.k[0][1])]; }
  if (want.desc !== undefined || want.code !== undefined) reid(it.s); else COV = null;
  src.lastHash = ''; src.lastError = ''; store.save(); persist();
  return { item: view(BYID.get(it.i) || it, ''), where, written: cells.length };
}

function setState(id, ch) {
  const it = BYID.get(id) || [...LOOK.values()].flatMap(c => c.items).find(x => x.i === id); if (!it) throw new Error('Item not found. Press "Sync now" on the DC items sync page.');
  const cur = box().state[id] || {}, one = dcitems.clean([{ id, desc: it.d, qty: it.q, unit: it.u, status: ch.status !== undefined ? ch.status : cur.s, got: ch.got !== undefined ? ch.got : cur.g, note: ch.note !== undefined ? ch.note : cur.n }])[0];
  if (one.status === 'pending' && !one.note) delete box().state[id]; else box().state[id] = { s: one.status, g: one.got, n: one.note };
  store.save(); return view(it, '');
}

// ---------- reading a source ----------
const md5 = b => crypto.createHash('md5').update(b).digest('hex');
const isZip = b => b.length > 3 && b.readUInt32LE(0) === 0x04034b50;
const upPath = id => path.join(dir, 'upload-' + id);
function googleExport(u) { const m = /^https?:\/\/docs\.google\.com\/spreadsheets\/d\/([\w-]+)/i.exec(String(u || '')); return m ? `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=xlsx` : u; }
function connOf(s, url) { return { ...s, kind: s.format === 'csv' ? 'csv' : 'rest', url: url || s.url, headers: {}, method: s.method || 'GET', next: s.next || '' }; }
const running = new Set(), lastTry = new Map();

const isSlipTab = (s, name) => (s.slipTabs || []).map(norm).includes(norm(name));
function addBranches(r, name, s, info, branches, fx) {                          // a tab with no item heading: a branch list and / or a slip layout?
  let n = 0, sl = null;
  try { const d = extractBranches(r, name, s); branches.push(...d); n = d.length; if (d.map) info.bmap = d.map; if (d.ren && d.ren.length) info.ren = (info.ren || []).concat(d.ren.map(x => ({ ...x, role: x.role === 'code' ? 'cc' : x.role }))); sl = s.doc === 'address' ? null : extractSlip(r, name, s); if (sl) branches.push(sl); } catch { /* not a branch tab */ }
  if (fx && (sl || isSlipTab(s, name))) { try { const f = slipfmt.build(fx.buf, name, r, s, sl, (s.slipMap || {})[name], (s.slipArea || {})[name]); if (f) { fx.slips.push(f); info.slipFmt = f.cells.filter(c => c[6]).length; if (!n && !sl) { info.use = 'slip'; info.note = ''; info.cols = `Slip format: ${f.cells.length} cells, ${info.slipFmt} filled from the DC`; } } } catch { /* the built-in slip is used */ } }
  if (n || sl) { info.branches = n + (sl ? 1 : 0); info.use = n ? 'branch' : 'slip'; info.note = '';
    info.cols = [n ? `Branch list: ${n.toLocaleString()} branches (branch code → ${BRK.filter(f => f !== 'ct' && f !== 'ph').map(f => BRX[f].toLowerCase()).join(', ')})` : '', sl ? `Slip layout: DC ${(sl.dc || []).join(', ') || '—'}, branch ${sl.c || '—'}` : ''].filter(Boolean).join(' · ');
    if (info.slipFmt) info.cols += ` · format copied (${info.slipFmt} cells filled from the DC)`; }
}
async function readSource(s, buf) {
  const only = (s.tabs || []).map(norm).filter(Boolean), out = [], infos = [], branches = [], slips = []; let rows;
  const fx = { buf, slips };
  if (s.doc === 'address') {                                                      // an attached Address sheet: every tab is a branch list (branch code -> name, region, city, unit, address), no items
    const tabs = isZip(buf) ? xlsx.sheetNames(buf).map(n => [n, () => xlsx.readRows(buf, n)]) : [['CSV', () => { const recs = erp.csvRows(buf.toString('utf8')), head = recs.length ? Object.keys(recs[0]) : []; return [head, ...recs.map(x => head.map(h => x[h]))]; }]];
    for (const [name, get] of tabs) {
      if (only.length && !only.includes(norm(name))) continue;
      const inf = { name, rows: 0, items: 0, note: '', cols: '', doc: '' };
      try { const r = get(); inf.rows = r.length; addBranches(r, name, s, inf, branches, null); if (!inf.branches) inf.note = 'No Branch Code column with name / region / city / address columns was found.'; } catch { inf.note = 'Could not read this tab.'; }
      infos.push(inf); await tick();
    }
    return { items: [], tabs: infos, branches, slips: [] };
  }
  if (isZip(buf)) {
    for (const name of xlsx.sheetNames(buf)) {
      // a tab named after the DC or the bill ("FROM DC", "BILLS") is always read, so one sheet feeds both Print DC and Print bill; the list only limits the other tabs
      let r;
      if (only.length && !only.includes(norm(name)) && !tabDoc(name)) {        // not an item tab of the list: it may still be the branch list / slip tab the sheet's VLOOKUP reads
        const inf = { name, rows: 0, items: 0, note: 'Not in the list of tabs to read.', skipped: true, doc: '' };
        try { r = xlsx.readRows(buf, name); inf.rows = r.length; if (!r.slice(0, 120).some(row => headerRoles(row, s.cols || {}, (s.learn || {})[name]))) addBranches(r, name, s, inf, branches, fx); } catch { /* skipped */ }
        infos.push(inf); await tick(); continue;
      }
      try { r = xlsx.readRows(buf, name); } catch (e) { infos.push({ name, rows: 0, items: 0, note: 'Could not read this tab.' }); continue; }
      const x = extractTab(r, name, s); out.push(...x.items); infos.push(x.info);
      if (!x.info.blocks) { addBranches(r, name, s, x.info, branches, fx); }
      else if (isSlipTab(s, name)) { addBranches(r, name, s, x.info, [], fx); }
      await tick();
    }
  } else {
    rows = erp.csvRows(buf.toString('utf8')); const x = extractTab(tableFrom(rows, {}), 'CSV', s); out.push(...x.items); infos.push(x.info);
  }
  return { items: out, tabs: infos, branches, slips };
}

async function syncSource(id, force) {
  const s = getSrc(id); if (!s) throw new Error('Source not found.');
  if (s.kind === 'lookup') return lookupAll();
  if (running.has(id)) throw new Error('A sync is already running for this source.'); running.add(id); lastTry.set(id, Date.now());
  try {
    let res, hash;
    if (s.kind === 'erp') {
      if (!s.url) throw new Error('Paste the ERP address first.');
      const recs = await erp.fetchAll(connOf(s), 200); hash = md5(JSON.stringify(recs).slice(0, 5e7) + JSON.stringify(s.cols || {}));
      if (!force && s.lastHash === hash && DATA[id]) { Object.assign(s, { lastSync: Date.now(), lastError: '' }); store.save(); return { unchanged: true, items: DATA[id].length }; }
      const x = extractTab(tableFrom(recs, s), 'ERP', s); res = { items: x.items, tabs: [x.info] };
    } else {
      let buf;
      if (s.kind === 'upload') { try { buf = fs.readFileSync(upPath(id)); } catch { throw new Error('Upload the Excel / CSV file first.'); } }
      else if (s.kind === 'erpweb') { const r = await require('./erpweb').fetchTable(s); buf = r.csv; s.note = r.warn || ''; }       // signs in to the ERP's web pages (nothing installed in the ERP) and builds one table of invoice items
      else { if (!s.url) throw new Error('Paste the link (or folder path) of the sheet first.'); buf = await sync.fetchSheet(googleExport(s.url), { csv: true }); }
      hash = md5(buf) + md5(JSON.stringify(['v120', s.doc || '', s.cols || {}, s.tabs || [], s.company || '', box().fillDown, s.slipTabs || [], s.slipMap || {}, s.slipArea || {}]));
      if (!force && s.lastHash === hash && DATA[id]) { Object.assign(s, { lastSync: Date.now(), lastError: '' }); store.save(); return { unchanged: true, items: DATA[id].length }; }
      res = await readSource(s, buf);
    }
    if (!res.items.length && !(res.branches || []).length) {
      // nothing recognised: keep the old items, report why per tab
      Object.assign(s, { lastError: 'No items were recognised in this source. ' + (res.tabs.map(t => `${t.name}: ${t.note || 'nothing'}`).join(' | ')).slice(0, 500), lastFailed: Date.now(), tabsInfo: res.tabs }); store.save();
      throw new Error(s.lastError);
    }
    s.learn = s.learn || {};                                                    // remember which column served which role (so a renamed heading is followed next time)
    for (const t of res.tabs) { if (t.map && Object.keys(t.map).length) s.learn[t.name] = t.map; if (t.bmap && Object.keys(t.bmap).length) s.learn[t.name + '#b'] = t.bmap;
      for (const x of t.ren || []) if (s.cols && s.cols[x.role] && norm(s.cols[x.role]) === norm(x.from)) s.cols[x.role] = x.to; }          // a heading typed in "column names" follows the rename too
    for (const k of Object.keys(s.learn)) if (!res.tabs.some(t => k === t.name || k === t.name + '#b')) delete s.learn[k];
    DATA[id] = finalize(res.items, id); BR[id] = res.branches || []; SLIPF[id] = res.slips || []; rebuild(); persist();
    const keys = new Set(res.items.map(it => it.dc[0] || it.po[0] || it.pr[0])); Object.assign(s, { lastSync: Date.now(), lastError: '', lastHash: hash, lastCount: res.items.length, dcCount: keys.size, branchCount: (res.branches || []).length, tabsInfo: res.tabs.map(({ map, bmap, head, ...t }) => t) }); store.save();
    if (s.kind === 'erpweb') { try { const em = require('./erpmap'); em.forget(); em.refresh(); try { require('./erplink').relink(); } catch { /* optional */ } } catch (e) { console.error('ERP companies:', e.message); } }   // customers with no desk company become companies of their own; sheets pick up theirs on their next read
    return { items: res.items.length, dcs: keys.size, branches: (res.branches || []).length, tabs: res.tabs };
  } catch (e) { s.lastError = e.message; s.lastFailed = Date.now(); store.save(); throw e; }
  finally { running.delete(id); }
}

// ---------- ERP: one DC at a time ----------
const inflight = new Map();
const fillTpl = (tpl, o, enc) => String(tpl || '').replace(/\{(dc|po|pr|branch|company)\}/gi, (_, k) => { const v = String({ dc: o.dc, po: o.po, pr: o.pr, branch: o.branch, company: o.organization || o.company }[k.toLowerCase()] || ''); return enc ? encodeURIComponent(v) : JSON.stringify(v).slice(1, -1); });
async function fetchLookup(src, o) {
  const key = lookKey(src, o); if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    const conn = connOf(src, fillTpl(src.url, o, true)); if (src.body) conn.body = fillTpl(src.body, o, false);
    const recs = await erp.fetchAll(conn, 1), base = { dc: variants(o.dc), po: variants(o.po), pr: variants(o.pr), cc: [], company: o.organization || o.company || '' };
    const x = extractTab(tableFrom(recs, src), 'ERP', { ...src, company: src.company || '' }, base);
    LOOK.set(key, { at: Date.now(), items: finalize(x.items, src.id) }); persist(); COV = null;
    Object.assign(src, { lastSync: Date.now(), lastError: '' }); return x.items.length;
  })().finally(() => inflight.delete(key));
  inflight.set(key, p); return p;
}
async function ensureLookup(o) {
  let f = find(o); if (f.items.length || !(o.dc || o.po || o.pr)) return f;
  for (const src of lookups()) {
    const c = LOOK.get(lookKey(src, o)); if (c && Date.now() - c.at < (c.items.length ? box().lookupHours : 1) * 3600e3) continue;
    try { await fetchLookup(src, o); } catch (e) { src.lastError = e.message; src.lastFailed = Date.now(); store.save(); }
    f = find(o); if (f.items.length) break;
  }
  return f;
}
let JOB = { running: false, done: 0, total: 0, found: 0, errors: 0, stop: false, started: 0, finished: 0 };
async function lookupAll() {
  if (JOB.running) throw new Error('Already running.'); if (!lookups().length) throw new Error('Add an "ERP lookup" source first.');
  const seen = new Set(), todo = (store.db.orders || []).filter(o => { const k = nkey(o.dc || o.po || o.pr); if (!k || seen.has(k)) return false; seen.add(k); return !find(o).items.length; });
  JOB = { running: true, done: 0, total: todo.length, found: 0, errors: 0, stop: false, started: Date.now(), finished: 0 };
  (async () => {
    const work = async () => { for (let o; !JOB.stop && (o = todo.shift());) { try { const f = await ensureLookup(o); if (f.items.length) JOB.found++; } catch { JOB.errors++; } JOB.done++; } };
    await Promise.all([work(), work(), work(), work()]); JOB.running = false; JOB.finished = Date.now(); persist(); store.save();
  })();
  return { started: true, total: JOB.total };
}
const stopJob = () => { JOB.stop = true; };

// ---------- sources (add / edit) ----------
// ---------- "Save to Excel" on the Address slip: write the corrected facts into the branch's row of the original file ----------
// The row is found by branch code in the attached Address sheet (or the branch-list tab of the DC workbook). Nothing is written unless this is called.
const isPathUrl = l => /^(file:|\/|[A-Za-z]:[\\/])/.test(String(l || '').trim());
const FACT_LABEL = { ad: 'Address', bn: 'Branch name', rg: 'Region', cy: 'City', bu: 'Branch unit', ct: 'Name', ph: 'Contact' };
async function saveBranchToFile(code, facts) {
  const k = nkey(code); if (!k) throw new Error('This DC has no branch code, so the row in the Excel file cannot be found.');
  const list = (BRIDX.get(k) || []).filter(b => b.row && b.cols && !b.slip), t = list.find(b => b.addr) || list[0];
  if (!t) throw new Error(`Branch code ${code} is not in an attached Address sheet (or branch-list tab). Press "Attach address sheet", upload your branch file, press Read all now, then try again.`);
  const sid = Object.keys(BR).find(id => (BR[id] || []).includes(t)), s = sid && getSrc(sid); if (!s) throw new Error('The source of this branch row was not found. Press Read all now and try again.');
  const cells = [], changed = [];
  for (const f of BRK) { if (facts[f] === undefined || t.cols[f] === undefined) continue; const v = clip(facts[f], f === 'ad' ? 300 : 120); if (v === (t[f] || '')) continue; cells.push({ col: t.cols[f], value: v }); changed.push(f); }
  if (!cells.length) return { unchanged: true, source: s.name, tab: t.tab, row: t.row };
  const want = nkey(t.c), verify = buf => { const v = xlsx.rowValues(buf, t.tab, t.row); if (nkey(String(v[t.cols.code] == null ? '' : v[t.cols.code]).replace(/\.0+$/, '')) !== want) throw new Error('This row of the Excel file has changed since it was read (someone edited or sorted it). Press Read all now, then try again.'); };
  const patch = buf => { verify(buf); return xlsx.patchCells(buf, t.tab, t.row, cells); };
  let where;
  if (s.kind === 'upload') { const f = upPath(s.id); let buf; try { buf = fs.readFileSync(f); } catch { throw new Error('The uploaded file is missing. Upload it again.'); } const out = patch(buf), tmp = f + '.tmp'; fs.writeFileSync(tmp, out); fs.renameSync(tmp, f); where = 'upload'; }
  else if (s.kind === 'sheet' && isPathUrl(s.url)) { const f = s.url.trim().replace(/^file:\/\//, ''); let buf; try { buf = fs.readFileSync(f); } catch (e) { throw new Error(`Cannot read ${f}: ${e.message}`); } const out = patch(buf), tmp = f + '.tmp-' + process.pid;
    try { fs.writeFileSync(tmp, out); fs.renameSync(tmp, f); } catch (e) { try { fs.unlinkSync(tmp); } catch { /* none */ } throw new Error(`Cannot write to ${f}: ${e.code === 'EACCES' || e.code === 'EROFS' ? 'the folder is read-only for the app' : e.message}`); } where = 'file'; }
  else if (s.kind === 'sheet') { if (!ms.signedIn()) throw new Error('Sign in with Microsoft first (Order tracking → Microsoft sign-in) so the app can change the Excel file.'); const r = await ms.editRow(s.url, { sheet: t.tab, row: t.row, cells, check: [[t.cols.code, t.c]], patch }); where = r.via || 'onedrive'; }
  else throw new Error('This source is not an Excel file, so there is nothing to write to.');
  for (const f of changed) t[f] = clip(facts[f], f === 'ad' ? 300 : 120);           // the desk shows the new value at once
  persist(); if (where !== 'onedrive') { try { await syncSource(s.id, true); } catch { /* the next scheduled read will do it */ } }
  return { saved: true, where, source: s.name, tab: t.tab, row: t.row, fields: changed.map(f => FACT_LABEL[f]), uploaded: s.kind === 'upload', id: s.id };
}
function uploadFile(id) { const s = getSrc(id); if (!s || s.kind !== 'upload' || !fs.existsSync(upPath(id))) throw new Error('No uploaded file.'); return { buf: fs.readFileSync(upPath(id)), name: s.uploadedName || (s.name + '.xlsx') }; }

const SECRETS = ['token', 'pass', 'authValue'];
const view_ = s => ({ id: s.id, name: s.name, kind: s.kind, url: s.url || '', minutes: s.minutes || 15, enabled: s.enabled !== false, company: s.company || '', doc: s.doc || 'both', tabs: (s.tabs || []).join(', '), cols: s.cols || {},
  format: s.format || 'json', method: s.method || 'GET', body: s.body || '', listPath: s.listPath || '', itemsPath: s.itemsPath || '', next: s.next || '', pageParam: s.pageParam || '', sizeParam: s.sizeParam || '', pageSize: s.pageSize || '',
  auth: s.auth || 'none', user: s.user || '', sinceDays: s.sinceDays || '', note: s.note || '', authName: s.authName || '', has: Object.fromEntries(SECRETS.map(k => [k, !!s[k]])),
  lastSync: s.lastSync || 0, lastError: s.lastError || '', items: s.kind === 'lookup' ? [...LOOK.entries()].filter(([k, c]) => k.startsWith(s.id + '|') && c.items.length).length : (DATA[s.id] || []).length, dcs: s.dcCount || 0, branches: s.branchCount || 0, tabsInfo: s.tabsInfo || [], slipTabs: (s.slipTabs || []).join(', '), slipTab: s.slipTab || '', slipFor: s.slipFor || {}, slipMap: s.slipMap || {}, slipArea: s.slipArea || {}, slips: (SLIPF[s.id] || []).map(f => ({ tab: f.tab, W: f.W, H: f.H, cells: f.cells, lines: f.lines, styles: f.styles, qr: f.qr, dcs: f.dcs, bc: f.bc, co: f.co })), syncing: running.has(s.id), hasFile: s.kind === 'upload' && fs.existsSync(upPath(s.id)), uploadedName: s.uploadedName || '' });
function saveSource(id, b) {
  const list = box().sources; let s = id ? list.find(x => x.id === id) : null; if (id && !s) throw new Error('Source not found.');
  const name = clip(b.name, 60); if (!name && !s) throw new Error('Give the source a name, e.g. "Bills sheet" or "Odoo items".');
  if (!s) { const kind = ['sheet', 'upload', 'erp', 'erpweb', 'lookup'].includes(b.kind) ? b.kind : 'sheet'; s = { id: store.nextId('is'), kind, enabled: true, minutes: kind === 'lookup' ? 0 : 15 }; list.push(s); }
  if (name) { if (list.some(x => x !== s && x.name.toLowerCase() === name.toLowerCase())) throw new Error(`There is already a source called "${name}".`); s.name = name; }
  for (const k of ['url', 'company', 'method', 'body', 'listPath', 'itemsPath', 'next', 'pageParam', 'sizeParam', 'user', 'authName', 'auth', 'format', 'sinceDays']) if (b[k] !== undefined) s[k] = clip(b[k], 4000);
  if (s.kind === 'sheet' && s.url) s.url = sync.cleanLink(s.url);
  if (s.url && s.kind !== 'upload' && !/^https?:\/\//i.test(s.url) && !(s.kind === 'sheet' && /^(file:|\/|[A-Za-z]:[\\/])/.test(s.url))) { if (s.kind !== 'sheet') throw new Error('The address must start with http:// or https://'); throw new Error('That does not look like a web link or a file path.'); }
  if (s.kind === 'lookup' && s.url && !/\{(dc|po|pr)\}/i.test(s.url + (s.body || ''))) throw new Error('A lookup address must contain {dc}, {po} or {pr} - it is replaced by the number of the DC being opened. Example: https://erp.example.com/api/dc/{dc}/items');
  if (!['none', 'bearer', 'basic', 'header', 'query'].includes(s.auth || 'none')) s.auth = 'none'; s.auth = s.auth || 'none';
  s.format = s.format === 'csv' ? 'csv' : 'json'; s.method = String(s.method || 'GET').toUpperCase() === 'POST' ? 'POST' : 'GET';
  for (const k of SECRETS) if (b[k] !== undefined && b[k] !== '') s[k] = clip(b[k], 2000); else if (b['clear_' + k]) s[k] = '';
  if (b.doc !== undefined) s.doc = ['dc', 'bill', 'address'].includes(b.doc) ? b.doc : 'both';
  if (b.minutes !== undefined) s.minutes = Math.max(1, Math.min(1440, +b.minutes || 15));
  if (b.enabled !== undefined) s.enabled = !!b.enabled;
  if (b.tabs !== undefined) s.tabs = (Array.isArray(b.tabs) ? b.tabs : String(b.tabs).split(/[,\n]/)).map(x => clip(x, 60)).filter(Boolean).slice(0, 30);
  if (b.slipTabs !== undefined) s.slipTabs = (Array.isArray(b.slipTabs) ? b.slipTabs : String(b.slipTabs).split(/[,\n]/)).map(x => clip(x, 60)).filter(Boolean).slice(0, 20);
  if (b.slipTab !== undefined) s.slipTab = clip(b.slipTab, 60);
  if (b.slipFor && typeof b.slipFor === 'object') s.slipFor = Object.fromEntries(Object.entries(b.slipFor).filter(([k, v]) => k && typeof v === 'string' && v.trim()).map(([k, v]) => [clip(k, 60), clip(v, 60)]));
  if (b.slipArea && typeof b.slipArea === 'object') s.slipArea = Object.fromEntries(Object.entries(b.slipArea).map(([t, v]) => [clip(t, 60), clip(v, 20)]).filter(([t, v]) => t && slipfmt.parseArea(v)));
  if (b.slipMap && typeof b.slipMap === 'object') s.slipMap = Object.fromEntries(Object.entries(b.slipMap).map(([t, m]) => [clip(t, 60), Object.fromEntries(Object.entries(m && typeof m === 'object' ? m : {}).filter(([k, v]) => /^\d+,\d+$/.test(k) && typeof v === 'string' && (v === '' || slipfmt.ROLES[v])))]).filter(([, m]) => Object.keys(m).length));
  if (b.cols && typeof b.cols === 'object') s.cols = Object.fromEntries(Object.entries(b.cols).filter(([k, v]) => (ORDER.includes(k) || XROLES.includes(k)) && typeof v === 'string' && v.trim()).map(([k, v]) => [k, clip(v, 60)]));
  store.save(); rebuild(); return s;
}
function removeSource(id) {
  const s = getSrc(id); if (!s) throw new Error('Source not found.');
  box().sources = box().sources.filter(x => x !== s); delete DATA[id]; delete BR[id]; delete SLIPF[id]; for (const k of [...LOOK.keys()]) if (k.startsWith(id + '|')) LOOK.delete(k);
  try { fs.unlinkSync(upPath(id)); } catch { /* none */ } store.save(); rebuild(); persist();
}
async function saveUpload(id, name, buf) {
  const s = getSrc(id); if (!s || s.kind !== 'upload') throw new Error('Source not found.');
  if (!buf || !buf.length) throw new Error('The file is empty.'); if (!isZip(buf) && !/[,;\t]/.test(buf.subarray(0, 2000).toString('utf8'))) throw new Error('Upload an Excel (.xlsx) or CSV file.');
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(upPath(id), buf); s.uploadedName = clip(name, 120); s.lastHash = ''; store.save();
  return syncSource(id, true);
}

function setSettings(b) {
  const st = box();
  if (b.match && typeof b.match === 'object') for (const k of KINDS) if (b.match[k] !== undefined) st.match[k] = !!b.match[k];
  if (b.fillDown !== undefined) st.fillDown = !!b.fillDown; if (b.checkCompany !== undefined) st.checkCompany = !!b.checkCompany;
  if (b.lookupHours !== undefined) st.lookupHours = Math.max(1, Math.min(720, +b.lookupHours || 12));
  store.save(); COV = null; return overview();
}

// ---------- how well are the desk's DCs covered? ----------
function coverage() {
  if (COV && Date.now() - COV.at < 15000) return COV;
  const seen = new Set(), via = { dc: 0, po: 0, pr: 0, erp: 0 }, avail = { dc: 0, po: 0, pr: 0 }, missing = []; let total = 0, matched = 0;
  for (const o of store.db.orders || []) {
    if (!o.dc) continue; const k = (o.src || '') + '|' + nkey(o.dc); if (seen.has(k)) continue; seen.add(k); total++;
    const f = find(o); if (f.items.length) { matched++; via[f.via]++; } else if (missing.length < 12) missing.push({ dc: o.dc, po: o.po || '', pr: o.pr || '', company: o.organization || o.company || '' });
    for (const kind of KINDS) if (variants(o[kind]).some(x => IDX[kind].has(x))) avail[kind]++;
  }
  return (COV = { at: Date.now(), total, matched, via, avail, missing });
}
// "why does DC x show no items?": the orders that match the number, and what the index holds for it
function check(q) {
  const ks = variants(q); if (!ks.length) throw new Error('Type a DC, PO or P.R number.');
  const ords = (store.db.orders || []).filter(o => KINDS.some(kind => variants(o[kind]).some(v => ks.includes(v)))).slice(0, 5);
  const hits = {}; for (const kind of KINDS) { const g = new Map(); for (const k of ks) for (const it of IDX[kind].get(k) || []) { const gk = it.s + '|' + it.tab; const e = g.get(gk) || { src: (getSrc(it.s) || {}).name || '', tab: it.tab, n: 0, company: it.co, sample: it.d }; e.n++; g.set(gk, e); } hits[kind] = [...g.values()]; }
  return { key: ks[0], hits, orders: ords.map(o => { const f = find(o); return { dc: o.dc || '', po: o.po || '', pr: o.pr || '', branch: o.branch || '', company: o.organization || o.company || '', found: f.items.length, via: f.via, viaLabel: KIND_LABEL[f.via] || '' }; }) };
}
function overview() {
  const st = box(), c = coverage(), items = Object.values(DATA).reduce((a, x) => a + x.length, 0);
  return { settings: { match: st.match, fillDown: st.fillDown, checkCompany: st.checkCompany, lookupHours: st.lookupHours }, sources: st.sources.map(view_), coverage: c, items, indexed: { dc: IDX.dc.size, po: IDX.po.size, pr: IDX.pr.size, branches: BRIDX.size }, job: { ...JOB }, msSignedIn: ms.signedIn(), hasLookup: lookups().length > 0 };
}

// ---------- schedule ----------
let ticker = null;
function tickAll() {
  for (const s of box().sources) {
    if (s.enabled === false || s.kind === 'lookup' || running.has(s.id)) continue;
    if (s.kind === 'upload' ? !fs.existsSync(upPath(s.id)) : !s.url) continue;
    const missing = !DATA[s.id] && s.lastCount > 0;                           // the saved index is gone (new server): read it again at once
    const due = s.kind === 'upload' ? missing : Date.now() - Math.max(lastTry.get(s.id) || 0, s.lastFailed && s.lastFailed > (s.lastSync || 0) ? s.lastFailed : s.lastSync || 0) >= Math.max(1, +s.minutes || 15) * 60000;
    if (due || missing) syncSource(s.id).catch(e => console.error(`DC items sync failed (${s.name}):`, e.message));
  }
}
function start() { load(); clearInterval(ticker); ticker = setInterval(tickAll, 30000); setTimeout(tickAll, 5000); }


// The sheet attached to a company in "DC items sync": a source whose company / name matches the company, else the one DC sheet that has no company set.
// Returns { id, name, link } (link = web address only; local paths and uploaded files are never sent) or null.
function sheetFor(...names) {
  const web = x => /^https?:\/\//i.test(x.url || '') && x.kind === 'sheet' && x.enabled !== false && x.doc !== 'bill';
  const list = box().sources.filter(web), ns = names.filter(Boolean);
  const eq = (a, b) => { a = nco(a); b = nco(b); return !!a && !!b && (a === b || (Math.min(a.length, b.length) >= 3 && (a.includes(b) || b.includes(a)))); };
  let best = null, top = 0;
  for (const x of list) {
    let sc = 0;
    for (const n of ns) { if (x.company && eq(x.company, n)) sc = Math.max(sc, 3); if (eq(x.name, n)) sc = Math.max(sc, 2); }
    if (sc > top) { top = sc; best = x; }
  }
  if (!best) best = list.filter(x => !x.company).sort((a, b) => (b.doc === 'dc') - (a.doc === 'dc'))[0] || null;
  return best ? { id: best.id, name: best.name, link: best.url } : null;
}
// ---------- used by Order tracking ("DC details from DC items sync") ----------
// What a column heading means (dc, po, pr, cc = branch code, ad = address ...), '' when it is nothing we know.
function colRole(text) { const t = norm(text); if (!t || t.length > 40) return ''; for (const r of ORDER) if (R[r](t)) return r; for (const r of XROLES) if (X[r](t)) return r; return ''; }
// The files attached in DC items sync (sheet links and uploads; ERP sources have no file).
function fileSources() { return box().sources.filter(s => (s.kind === 'sheet' || s.kind === 'upload') && s.enabled !== false).map(s => ({ id: s.id, name: s.name, kind: s.kind, company: s.company || '', doc: s.doc || 'both', tabs: (s.tabsInfo || []).map(t => t.name) })); }
// The raw Excel / CSV bytes of one of those files, exactly the file DC items sync reads.
async function rawFile(id) {
  const s = getSrc(id); if (!s) throw new Error('That DC items sync file was removed. Pick another one.');
  if (s.kind === 'upload') { try { return fs.readFileSync(upPath(id)); } catch { throw new Error(`Upload the file for \"${s.name}\" in DC items sync first.`); } }
  if (s.kind === 'sheet') { if (!s.url) throw new Error(`\"${s.name}\" has no link in DC items sync.`); return sync.fetchSheet(googleExport(s.url), { csv: true }); }
  throw new Error(`\"${s.name}\" is an ERP source, it has no file to read.`);
}
// One record per DC (or PO / P.R when a line has no DC no) of the items read in DC items sync: its numbers, branch, address and date.
// company: only items of that company (the company name written on the sheet; a name must match). srcId: only one DC items source; a source chosen by name
// is taken as that company's own, so its items without a company name count too.
// ERP items belong to an ERP CUSTOMER (two customers - or the ERP's two companies - can both have an invoice no. 200023): the desk company that customer is tied to decides who may use them
const coOk = (x, co) => { if (!x.cu) return sameCo(x.co, co); try { return require('./erpmap').deskNames(x.cu).some(n => sameCo(n, co)); } catch { return true; } };
function records(company, srcId) {
  const by = new Map();
  for (const [sid, arr] of Object.entries(DATA)) {
    const src = getSrc(sid); if (!src || src.enabled === false || (srcId && sid !== srcId)) continue;
    for (const it of arr) {
      if (company && !(it.cu ? coOk(it, company) : it.co ? sameCo(it.co, company) : !!srcId)) continue;
      const key0 = it.dc[0] ? 'd' + it.dc[0] : it.po[0] ? 'p' + it.po[0] : it.pr[0] ? 'r' + it.pr[0] : ''; if (!key0) continue; const key = key0 + (it.cu ? '|' + it.cu.toLowerCase() : '');
      let r = by.get(key); if (!r) by.set(key, r = { dc: it.dc[0] || '', cu: it.cu || '', keys: { dc: [], po: [], pr: [] }, po: '', pr: '', branch: '', branchName: '', address: '', date: '', person: '', phone: '', region: '', type: '', bill: '', items: 0, co: it.co || '' });
      r.items++; if (src.kind === 'erpweb') r.erp = true; const h = it.h || {};
      for (const k of KINDS) for (const v of it[k]) if (!r.keys[k].includes(v)) r.keys[k].push(v);
      if (src.kind === 'erpweb') { r.po = r.po || h.po || ''; r.pr = r.pr || h.pr || ''; } else { r.po = r.po || h.po || it.po[0] || ''; r.pr = r.pr || h.pr || it.pr[0] || ''; }   // the ERP: only this invoice's own PO / P.R cell, never a number picked up from elsewhere r.branch = r.branch || h.cc || (it.cc && it.cc[0]) || '';
      r.branchName = r.branchName || h.bn || ''; r.address = r.address || h.ad || ''; r.date = r.date || h.dt || ''; r.person = r.person || h.ct || ''; r.phone = r.phone || h.ph || ''; r.region = r.region || [h.rg, h.cy].filter(Boolean).join(' '); r.type = r.type || h.ty || ''; r.bill = r.bill || h.bs || '';
    }
  }
  const out = [...by.values()];
  // what the DC's own rows do not say (address, branch name, region / city, contact person) comes from the branch list by branch code
  for (const r of out) {
    if (!r.branch) continue;
    const b = branchFor({ branch: r.branch, organization: r.co || company || '', dc: r.dc }, null, null); if (!b) continue;
    r.address = r.address || b.ad || ''; r.branchName = r.branchName || b.bn || ''; r.region = r.region || [b.rg, b.cy].filter(Boolean).join(' ');
    r.person = r.person || b.ct || ''; r.phone = r.phone || b.ph || '';
  }
  return out;
}
// Branch code + address of ONE order, read from DC items sync when the order sheet row has none (shown in the Company report, the DC table and the WhatsApp report).
// Found by DC no, then P.R / Req no, then PO no (a PO is used only when every DC of that PO has the same branch, because one PO often covers many DCs).
// Nothing is stored: the order sheet is never changed. The index is rebuilt only when DC items sync has read something new.
let FB = { fp: null, ix: null };
function fbIndex() {
  const fp = feedFp(); if (FB.ix && FB.fp === fp) return FB.ix;
  const ix = { dc: new Map(), pr: new Map(), po: new Map() };
  for (const r of records('', '')) { if (!r.branch && !r.address) continue; for (const k of ['dc', 'pr', 'po']) for (const v of r.keys[k]) { const a = ix[k].get(v); if (a) a.push(r); else ix[k].set(v, [r]); } }
  FB = { fp, ix }; return ix;
}
function dcFallback(o) {
  if (!o || (o.branch && o.address)) return null;
  const ix = fbIndex(), co = o.organization || o.company || '';
  const pick = (k, val, strict) => {
    for (const v of variants(val)) {
      let a = ix[k].get(v); if (!a || !a.length) continue;
      a = a.filter(r => r.cu ? (!co || coOk(r, co)) : (!r.co || !co || sameCo(r.co, co))); if (!a.length) continue;                 // another company's DC with the same number is never used
      if (strict) { const b = new Set(a.map(r => nkey(r.branch))); if (b.size > 1) continue; }
      return a.find(r => r.branch && r.address) || a[0];
    }
    return null;
  };
  const r = (o.dc && pick('dc', o.dc)) || (o.pr && pick('pr', o.pr)) || (o.po && pick('po', o.po, true)); if (!r) return null;
  const br = r.branch ? (/^\d{1,3}$/.test(r.branch) ? r.branch.padStart(4, '0') : r.branch) : '';
  return { branch: br, address: r.address ? String(r.address).slice(0, 300) : '' };
}
// changes whenever DC items sync read something new (so a company that feeds from it is read again)
const feedFp = () => Object.entries(DATA).map(([sid, arr]) => { const s = getSrc(sid); return s && s.enabled !== false ? `${sid}:${arr.length}:${s.lastHash || s.lastSync || ''}` : ''; }).join('|');
function itemSources() { return box().sources.filter(s => s.kind !== 'lookup' && s.enabled !== false).map(s => ({ id: s.id, name: s.name || s.id, company: s.company || '', items: (DATA[s.id] || []).length })); }
const erpwebIds = () => box().sources.filter(s => s.kind === 'erpweb' && s.enabled !== false).map(s => s.id);
const source = id => box().sources.find(s => s.id === id) || null;
module.exports = { source, erpwebIds, records, dcFallback, feedFp, itemSources, colRole, fileSources, rawFile, saveBranchToFile, uploadFile, sheetFor, slipFormatFor, docFor, start, load, overview, setSettings, saveSource, removeSource, saveUpload, syncSource, lookupAll, stopJob, check, itemsFor, count, itemMatcher, find, setState, ensureLookup, editItem, editInfo,
  // exposed for tests
  extractTab, extractBranches, extractSlip, dirRoles, branchFor, headerRoles, scanBlock, keysOf, variants, nkey, tableFrom, readSource, finalize, _index: () => ({ IDX, DATA, BR, BRIDX, BRDC }) };
