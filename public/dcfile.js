/* DC file & items (Company report -> open a DC): attach the DC file, list the items in it and track each item.
   Also: bulkSplit(), the paste-from-Excel splitter that Quotations -> Bulk add uses too. */

// text copied from Excel / Google Sheets (tabs) or a CSV -> array of rows of cells; handles "quoted, cells" and multi-line cells
function bulkSplit(text) {
  text = String(text || '').replace(/\r\n?/g, '\n'); const tab = text.includes('\t'), sep = tab ? '\t' : ',', rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"' && !cur) q = true;
    else if (c === sep) { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  row.push(cur); rows.push(row);
  return rows.map(r => r.map(c => c.trim())).filter(r => r.some(Boolean));
}

// Runs INSIDE the print window (sent as text): splits the bill / DC into pages itself, so the title, letterhead, numbers, M/S and address, and the column headings
// are on EVERY page, and the totals box + bank details always stay together. It measures the real row heights, so it does not depend on the browser repeating table headings.
function dcPaginate(root) {                                                  // root: one document inside a bulk print (default: the whole page)
  root = root || document; var tb = root.querySelector('table.it'); if (!tb || !tb.tHead || tb.tHead.rows.length < 2 || !tb.tBodies[0]) return;
  var probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;width:1px;height:277mm'; document.body.appendChild(probe);
  var P = probe.getBoundingClientRect().height; document.body.removeChild(probe);
  var hbH = tb.tHead.rows[0].getBoundingClientRect().height, chH = tb.tHead.rows[1].getBoundingClientRect().height, fH = tb.tFoot ? tb.tFoot.getBoundingClientRect().height : 0;
  var rows = [].slice.call(tb.tBodies[0].rows), tail = rows.pop(), avail = P - hbH - chH - fH - 24; if (!tail || avail < 100) return;
  var tailH = tail.getBoundingClientRect().height + 2, hs = rows.map(function (r) { return r.getBoundingClientRect().height + 1.2; });
  var pages = [[]], y = 0;
  rows.forEach(function (r, i) { if (y + hs[i] > avail && pages[pages.length - 1].length) { pages.push([]); y = 0; } pages[pages.length - 1].push(r); y += hs[i]; });
  if (y + tailH > avail) pages.push([]);                                   // the totals do not fit under the last item: they go, whole, on the next page
  pages[pages.length - 1].push(tail);
  var ft = root.querySelector('.ft'), fb = ft ? getComputedStyle(ft).bottom : '0px', out = document.createElement('div');
  if (ft) ft.style.display = 'none';                                       // the footer is drawn inside every page below (a fixed footer is not repeated reliably)
  pages.forEach(function (pg, i) {
    var t = tb.cloneNode(false), body = document.createElement('tbody'), box = document.createElement('div');
    t.appendChild(tb.querySelector('colgroup').cloneNode(true)); t.appendChild(tb.tHead.cloneNode(true));
    pg.forEach(function (r) { body.appendChild(r); }); t.appendChild(body); if (tb.tFoot) t.appendChild(tb.tFoot.cloneNode(true));
    box.appendChild(t);
    if (ft) { box.style.cssText += ';position:relative;height:' + (P - 3) + 'px;overflow:hidden'; var c = ft.cloneNode(true); c.style.cssText = 'display:block;position:absolute;left:0;right:0;bottom:' + fb; box.appendChild(c); }
    if (i < pages.length - 1) { box.style.breakAfter = 'page'; box.style.pageBreakAfter = 'always'; } out.appendChild(box);
  });
  tb.parentNode.replaceChild(out, tb);
}

const DCF_ST = [['pending', 'Pending', 'var(--amber)'], ['delivered', 'Delivered', '#16a34a'], ['short', 'Short / partly', '#2563eb'], ['returned', 'Returned', 'var(--red)']];
const dcfSum = items => { const c = s => items.filter(i => i.status === s).length; return { n: items.length, d: c('delivered'), s: c('short'), r: c('returned'), p: c('pending') }; };
const dcfSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

// Company report -> open a DC: the items of this DC, filled in automatically from the sheets attached in "DC files".
async function dcFileLoad(el) {
  if (!el || el.dataset.loaded) return;
  const key = el.dataset.dcf; if (!key) { el.dataset.loaded = '1'; return; }
  el.innerHTML = `<div class="hint">Loading the items…</div>`;
  let d; try { d = await api('/pofollow/items?key=' + encodeURIComponent(key)); } catch (e) { el.innerHTML = `<div class="hint">${esc(e.message)}</div>`; return; }
  el.dataset.loaded = '1';
  const items = d.items || [];
  if (!items.length) { el.innerHTML = `<div class="hint">No items found for this DC yet. They are read automatically from your items sheet / ERP${typeof isAdmin === 'function' && isAdmin() ? ` — set it up under <a href="#itemsync" data-goisy style="color:var(--brand);font-weight:700">DC items sync</a>` : ' (ask the administrator to connect it)'}. This DC has no row there yet, or its numbers differ.</div>`; const g = $('[data-goisy]', el); if (g) g.onclick = ev => { ev.preventDefault(); if (typeof goItemSync === 'function') goItemSync(); }; return; }
  const f2 = v => (Number(v) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const row = it => { // the figures of the bill; a missing one is worked out from the others
    const qty = Number(it.qty) || 0, price = Number(it.price) || 0;
    const amt = Number(it.amt) || (price && qty ? price * qty : 0), total = Number(it.total) || 0;
    let tv = Number(it.taxv) || 0; if (!tv && total && amt && total > amt) tv = total - amt;
    const tp = it.taxp ? String(it.taxp).replace(/%/g, '').trim() : (amt && tv ? String(Math.round(tv / amt * 100)) : '');
    return { price, amt, tp, tv, total: total || (amt && tv ? amt + tv : 0) };
  };
  const pct = v => { const x = parseFloat(String(v == null ? '' : v).replace(/[%\s]/g, '')); if (!isFinite(x) || x <= 0) return ''; return String(Math.round((x < 1 ? x * 100 : x) * 100) / 100); }; // Excel keeps 18% as 0.18
  const rows = () => items.map(it => { const r = row(it); return { ...it, ...r, tp: pct(r.tp) }; });
  const sums = rs => rs.reduce((a, r) => ({ qty: a.qty + (Number(r.qty) || 0), amt: a.amt + r.amt, tv: a.tv + r.tv, total: a.total + r.total }), { qty: 0, amt: 0, tv: 0, total: 0 });
  const dcInfo = () => { // the DC header (number, PO, req, cost code, company, address, date) from the DC row
    const r = (typeof S !== 'undefined' && S.findRes && S.findRes[+el.dataset.dcfi]) || {}, det = re => { const x = (r.sheet || r.details || []).find(([k]) => re.test(String(k).trim())); return x ? String(x[1] || '') : ''; };
    return { dc: (typeof dcNoOf === 'function' && dcNoOf(r)) || det(/^dc/i) || '', po: r.po || '', pr: r.pr || '', cc: det(/br\.?\s*no|cost\s*code|branch.*code|^br\.?\s*code|^branch$|^br\.?$/i), company: r.organization || r.company || '', addr: det(/address|location/i), date: det(/dc\s*date|order\s*date|^date$/i) || r.day || '', invoice: det(/invoice/i), bn: det(/branch\s*name|name\s*of\s*branch/i), rg: det(/^(region|zone)\b/i), cy: det(/^(city|station|destination|town)\b/i), bu: det(/branch\s*unit/i), ct: det(/contact\s*person|^person|^attn|^name$/i), ph: det(/^(contact|phone|mobile|cell|tel)/i) };
  };
  let showAll = false, hitFn = null;
  const draw = () => {
    const n = v => v ? f2(v) : ''; let rs = rows(), t = sums(rs);
    // Search by item (Company report): the lines that match what was typed are highlighted, so the item is easy to find in the DC
    const iq = typeof odItemQ === 'function' ? odItemQ() : '', nm = v => String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim(), iw = iq ? nm(iq).split(' ').filter(Boolean) : [];
    const isHit = r => { if (!iw.length) return false; const h = nm(r.desc + ' ' + (r.code || '') + ' ' + (r.exp || '')), hc = h.replace(/ /g, ''); return iw.every(w => h.includes(w) || hc.includes(w)); };
    hitFn = isHit;
    // with a Search by item active, only the matching lines are shown (and printed); "Show all items" brings the whole DC back
    const all = rs, nHit = all.filter(isHit).length, only = !!iw.length && nHit > 0 && !showAll;
    if (only) { rs = all.filter(isHit); t = sums(rs); }
    const bar = iw.length ? `<div class="row" style="gap:8px;margin:0 0 8px;font-size:12.5px"><span class="hint">${nHit ? (only ? `Showing <b>${nHit}</b> of <b>${all.length}</b> items matching “${esc(iq)}”` : `Showing all <b>${all.length}</b> items · ${nHit} match “${esc(iq)}”`) : `No item of this DC matches “${esc(iq)}” — showing all <b>${all.length}</b> items`}</span>${nHit && nHit < all.length ? `<button class="btn sm ghost" data-showall="1">${only ? 'Show all items' : 'Only “' + esc(iq) + '”'}</button>` : ''}</div>` : '';
    el.innerHTML = `${bar}<div class="row" style="gap:8px;margin:0 0 8px;flex-wrap:wrap"><button class="btn sm primary" data-print="bill">${ic('print')} Print bill</button><button class="btn sm" data-print="dc">${ic('print')} Print DC</button><button class="btn sm" data-print="slip">${ic('print')} Address slip</button>${S.erpDocs && rs.length ? `<button class="btn sm" data-erpdoc="bill" title="The bill exactly as your ERP prints it (ERP letterhead and design)">ERP bill</button><button class="btn sm" data-erpdoc="dc" title="The DC exactly as your ERP prints it">ERP DC</button>` : ''}</div>
    <div class="tbl-wrap" style="border:1px solid var(--line);max-height:420px;overflow:auto"><table class="tbl dcf-t"><thead><tr><th style="width:60px;text-align:center">DENO</th><th>NAME OF ITEMS</th><th style="width:70px">UNIT</th><th style="width:90px;text-align:right">PRICE</th><th style="width:120px;text-align:right">AMOUNT EXCL S.TAX</th><th style="width:70px;text-align:right">TAX %</th><th style="width:100px;text-align:right">TAX VALUE</th><th style="width:130px;text-align:right">TOTAL AMOUNT INCLS TAX</th><th style="width:44px"></th></tr></thead><tbody>
      ${rs.map((r) => { const ri = all.indexOf(r); return `<tr${isHit(r) ? ' class="dcf-hit" style="background:color-mix(in srgb,var(--amber) 24%,transparent);box-shadow:inset 3px 0 0 var(--amber)" title="Matches your item search"' : ''}><td style="text-align:center;font-weight:700">${esc(r.qty)}</td><td style="white-space:normal">${esc(r.desc)}${r.code ? `<div class="hint">${esc(r.code)}</div>` : ''}</td><td>${esc(r.unit || '')}</td><td style="text-align:right">${n(r.price)}</td><td style="text-align:right">${n(r.amt)}</td><td style="text-align:right">${r.tp ? esc(r.tp) + '%' : ''}</td><td style="text-align:right">${n(r.tv)}</td><td style="text-align:right;font-weight:700">${n(r.total)}</td><td style="text-align:center">${r.edit ? `<button class="btn sm ghost" data-itemedit="${ri}" title="${r.edit.ok ? 'Edit this item' : esc(r.edit.why || '')}" ${r.edit.ok ? '' : 'style="opacity:.45"'}>${ic('edit')}</button>` : ''}</td></tr>`; }).join('')}</tbody>
      <tfoot><tr style="font-weight:800;background:color-mix(in srgb,var(--brand) 8%,transparent)"><td style="text-align:center">${esc(t.qty)}</td><td colspan="3" style="text-align:right">TOTAL</td><td style="text-align:right">${n(t.amt)}</td><td></td><td style="text-align:right">${n(t.tv)}</td><td style="text-align:right">${n(t.total)}</td><td></td></tr></tfoot></table></div>`;
  };
  // printable bill (sales tax invoice, with the rates) or DC (delivery challan, no rates), laid out like the paper ones.
  // The bill is read from the invoice / bill sheet and the DC from the DC sheet (DC items sync), and the page title = "DC <number>" so a saved PDF carries the DC name.
  const fmtDate = v => { v = String(v || '').trim(); const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v); if (!m) return v; return `${m[3]}-${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[2] - 1]}-${m[1].slice(2)}`; };
  const printDoc = async kind => {
    const w = (window.printHost ? printHost().w : window.open('', '_blank')); if (!w) { if (typeof toast === 'function') toast('Could not open the print preview', true); return; } // opened first so the browser does not block it
    const bill = kind === 'bill', h0 = dcInfo(); let L = {}, D = null;
    try { [L, D] = await Promise.all([api('/letterheads/for?company=' + encodeURIComponent(h0.company)).catch(() => ({})), api('/pofollow/doc?key=' + encodeURIComponent(key) + '&doc=' + kind).catch(() => null)]); } catch { /* the items on screen are used */ }
    if (D && D.fallback && typeof toast === 'function') toast(`DC ${h0.dc || ''} was not found in the ${bill ? 'bill' : 'DC'} sheet, so the items of the attached file are printed (no EXP codes from the sheet). Type the DC number in the Check box of DC items sync to see why.`, true);
    const hd = (D && D.head) || {}; let src = D && D.items && D.items.length ? D.items : items;
    if (hitFn && !showAll && typeof odItemQ === 'function' && odItemQ()) { const f = src.filter(hitFn); if (f.length) src = f; }   // Search by item: print only the searched item(s) (Show all items prints the whole DC)
    const rs = src.map(it => { const r = row(it); return { ...it, ...r, tp: pct(r.tp) }; }), t = sums(rs);
    const h = { ...h0, date: fmtDate(hd.dt || h0.date), inv: hd.iv || h0.invoice || '', po: D && D.found ? hd.po || '' : hd.po || h0.po || '', pr: D && D.found ? hd.pr || '' : hd.pr || h0.pr || '', cc: hd.cc || h0.cc || '', addr: hd.ad || h0.addr || '', contact: hd.ct || '', phone: hd.ph || '' };
    const html = dcDocHtml(kind, L, h, rs, t, false), title = `DC ${h.dc || ''}${bill ? ' - Bill' : ' - Delivery Challan'}`.replace(/\s+/g, ' ').trim();
    w.document.open(); w.document.write(html); w.document.close();
  };
  // Address slip (the carton label), laid out exactly like the "WITH BC" sheet. The DC no is typed in by itself; the branch facts come from the DC items sync
  // (DC sheet / WITH BC tab / any tab that lists this DC) and from the DC's own row. Every box can be corrected on screen; "Save changes" keeps the corrections in the APP for
  // this DC (never in the Excel file, which is not touched), "Reset" goes back to the sheet values.
  const printSlip = async () => {
    const w = window.open('', '_blank'); if (!w) { if (typeof toast === 'function') toast('Allow pop-ups to print', true); return; }
    const h0 = dcInfo(); let D = null, qr = '', sv = null;
    let sf = null;
    try { [D, qr, sv, sf] = await Promise.all([api('/pofollow/doc?key=' + encodeURIComponent(key) + '&doc=dc').catch(() => null), api('/qr?text=' + encodeURIComponent(h0.dc || '')).then(r => r.qr).catch(() => ''), api('/pofollow/slip?key=' + encodeURIComponent(key)).catch(() => null), api('/pofollow/slipfmt?key=' + encodeURIComponent(key)).catch(() => null)]); } catch { /* the DC row is used */ }
    const hd = (D && D.head) || {}, src = D && D.items && D.items.length ? D.items : items;
    const addr = hd.ad || h0.addr || '', cy = hd.cy || h0.cy || slipCity(addr) || '', up = v => String(v || '').toUpperCase();
    const dc = h0.dc || '';
    const F = { co: 'M/S ' + up(h0.company), ad: addr, bn: hd.bn || h0.bn || '', rg: hd.rg || h0.rg || '', d1: dc, cy: up(cy), d2: dc, bu: hd.bu || h0.bu || '', d3: dc, nmv: hd.ct || h0.ct || '', kh: slipCityCode(cy), phv: hd.ph || h0.ph || '', it: dcSlipItems(src), bc: hd.cc || h0.cc || '', dn: dc, dt: hd.dt || h0.date || '', po: hd.po || h0.po || '', pr: hd.pr || h0.pr || '' };
    F.why = (D && D.why) || ''; w.document.open(); w.document.write(sf && sf.fmt ? dcSlipFmtHtml(F, sf.fmt, (sv && sv.fields) || null, qr, key) : dcSlipHtml(F, (sv && sv.fields) || null, qr, key)); w.document.close();
  };
  el.onclick = ev => {
    const sa = ev.target.closest && ev.target.closest('[data-showall]'); if (sa) { ev.stopPropagation(); showAll = !showAll; draw(); return; }
    const eb = ev.target.closest && ev.target.closest('[data-erpdoc]'); if (eb) { ev.stopPropagation(); const no = (dcInfo() || {}).dc || ''; window.open(`/api/erpdoc/${encodeURIComponent(no)}/${eb.dataset.erpdoc}.pdf?token=${encodeURIComponent(S.token)}`, '_blank'); return; }
    const b = ev.target.closest && ev.target.closest('[data-print]'); if (b) { ev.stopPropagation(); b.dataset.print === 'slip' ? printSlip() : printDoc(b.dataset.print); return; }
    const e = ev.target.closest && ev.target.closest('[data-itemedit]'); if (!e) return; ev.stopPropagation();
    const it = items[+e.dataset.itemedit]; if (!it) return;
    if (!it.edit || !it.edit.ok) { if (typeof toast === 'function') toast((it.edit && it.edit.why) || 'This item cannot be edited.', true); return; }
    dcfEdit(it, rows()[+e.dataset.itemedit], key, res => { items[+e.dataset.itemedit] = { ...it, ...res.item }; draw(); if (typeof toast === 'function') toast(res.where === 'app' ? 'Saved.' : `Saved, and updated in the sheet (${res.where === 'file' ? 'Excel file' : res.where}).`); });
  };
  draw();
}

// Edit one item of a DC. Qty / price / tax % recalculate the amounts as you type; Save writes the change into the original Excel sheet
// (the same window is used by the administrator and by team members). Only the fields the sheet has a column for can be changed.
function dcfEdit(it, r, key, done) {
  const ed = new Set((it.edit && it.edit.fields) || []), app = !!(it.edit && it.edit.app), f2 = v => (Number(v) || 0).toFixed(2), nv = v => parseFloat(String(v == null ? '' : v).replace(/[,%\s]/g, '')) || 0;
  const orig = { desc: it.desc || '', code: it.code || '', unit: it.unit || '', qty: nv(r.qty), price: nv(r.price), taxp: nv(r.tp), amt: nv(r.amt), taxv: nv(r.tv), total: nv(r.total) };
  const F = (id, label, val, type, can, w) => `<div class="field" style="margin-bottom:10px${w ? ';grid-column:' + w : ''}"><label>${label}</label><input id="ed-${id}" type="${type}" ${type === 'number' ? 'step="any" min="0" inputmode="decimal"' : ''} value="${esc(val)}" ${can ? '' : 'disabled title="This sheet has no column for this"'}></div>`;
  modal(`<h3>Edit item</h3><p class="hint" style="margin:-8px 0 12px">${app ? 'This item was added by hand, so only the app\'s copy changes.' : `Saved straight into the original sheet${it.edit.sheet ? ' <b>' + esc(it.edit.sheet) + '</b>' : ''}${it.edit.tab ? ' (tab ' + esc(it.edit.tab) + ', row ' + esc(it.edit.row) + ')' : ''}. Amounts that are formulas in the sheet are left to Excel.`}</p>
    <div class="grid g2" style="gap:0 14px">
      ${F('desc', 'Name of item', orig.desc, 'text', ed.has('desc'), '1 / -1')}
      ${F('code', 'Item code', orig.code, 'text', ed.has('code'))}${F('unit', 'Unit', orig.unit, 'text', ed.has('unit'))}
      ${F('qty', 'Qty (DENO)', orig.qty, 'number', ed.has('qty'))}${F('price', 'Price', orig.price || '', 'number', ed.has('price'))}
      ${F('taxp', 'Tax %', orig.taxp || '', 'number', ed.has('taxp'))}${F('amt', 'Amount excl. tax', orig.amt ? f2(orig.amt) : '', 'number', ed.has('amt'))}
      ${F('taxv', 'Tax value', orig.taxv ? f2(orig.taxv) : '', 'number', ed.has('taxv'))}${F('total', 'Total incl. tax', orig.total ? f2(orig.total) : '', 'number', ed.has('total'))}
    </div><div class="hint" id="ed-msg" style="min-height:18px;margin:2px 0 6px"></div>
    <div class="acts"><button class="btn" id="ed-x">Cancel</button><button class="btn primary" id="ed-ok">Save</button></div>`, (bg, close) => {
    const g = id => $('#ed-' + id, bg), man = new Set();
    const calc = () => { // amount = qty x price, tax value = amount x tax %, total = amount + tax: unless you typed that amount yourself
      const q = nv(g('qty').value), p = nv(g('price').value), tp = nv(g('taxp').value);
      if (!man.has('amt') && p) g('amt').value = f2(q * p);
      const a = nv(g('amt').value); if (!man.has('taxv') && tp) g('taxv').value = f2(a * tp / 100);
      if (!man.has('total') && (a || nv(g('taxv').value))) g('total').value = f2(a + nv(g('taxv').value));
    };
    for (const id of ['qty', 'price', 'taxp']) g(id).addEventListener('input', calc);
    for (const id of ['amt', 'taxv', 'total']) g(id).addEventListener('input', () => { man.add(id); if (id === 'amt') calc(); if (id === 'taxv') calc(); });
    $('#ed-x', bg).onclick = close; g(ed.has('qty') ? 'qty' : 'desc').focus();
    $('#ed-ok', bg).onclick = async () => {
      const ch = {}, cur = { desc: g('desc').value.trim(), code: g('code').value.trim(), unit: g('unit').value.trim(), qty: nv(g('qty').value), price: nv(g('price').value), taxp: nv(g('taxp').value), amt: nv(g('amt').value), taxv: nv(g('taxv').value), total: nv(g('total').value) };
      for (const k of ed) if (k in cur && (typeof cur[k] === 'string' ? cur[k] !== String(orig[k]).trim() : Math.abs(cur[k] - orig[k]) > 0.004)) ch[k] = cur[k];
      for (const k of ['amt', 'taxv', 'total']) if (!ed.has(k) && !app && Math.abs(cur[k] - orig[k]) > 0.004) ch[k] = cur[k]; // worked-out figures follow the sheet's own columns, when it has them
      if (!Object.keys(ch).length) { $('#ed-msg', bg).textContent = 'Nothing was changed.'; return; }
      const ok = $('#ed-ok', bg); ok.disabled = true; ok.textContent = 'Saving…'; $('#ed-msg', bg).textContent = '';
      try { const res = await api('/pofollow/items/edit', { method: 'PUT', body: { key, recId: it.recId, itemId: it.id, changes: ch, manual: [...man].filter(k => ['amt', 'taxv', 'total'].includes(k)) } }); close(); done(res); }
      catch (e) { ok.disabled = false; ok.textContent = 'Save'; $('#ed-msg', bg).innerHTML = `<span style="color:var(--red)">${esc(e.message)}</span>`; }
    };
  });
}

// the paste window for items: copy the item rows from Excel, paste, check, add
function dcfPaste(done) {
  modal(`<h3>Paste items from Excel</h3><p class="hint" style="margin:-6px 0 10px">Copy the item rows in Excel (with or without the heading row) and paste them here. Columns: <b>Item, Qty, Unit</b>. A heading row such as “Description / Quantity” is recognised.</p>
    <textarea id="dp-t" rows="9" placeholder="Paste here (Ctrl+V)…" style="width:100%;font-family:inherit"></textarea><div class="hint" id="dp-n" style="margin-top:6px"></div>
    <div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="dp-ok" disabled>Add items</button></div>`, (bg, close) => {
    $('#cx', bg).onclick = close; let found = [], tm = 0;
    const read = async () => { try { const r = await api('/pofollow/items/parse', { method: 'POST', body: { text: $('#dp-t', bg).value } }); found = r.items; } catch { found = []; } $('#dp-n', bg).textContent = found.length ? `${found.length} item${found.length === 1 ? '' : 's'} found.` : ($('#dp-t', bg).value.trim() ? 'No items found yet.' : ''); $('#dp-ok', bg).disabled = !found.length; };
    $('#dp-t', bg).oninput = () => { clearTimeout(tm); tm = setTimeout(read, 250); }; $('#dp-t', bg).focus();
    $('#dp-ok', bg).onclick = () => { close(); done(found); };
  });
}

// ---------- Address slip (carton label) ----------
const SLIP_CITIES = { karachi: 'KHI', lahore: 'LHE', islamabad: 'ISB', rawalpindi: 'RWP', peshawar: 'PEW', quetta: 'UET', multan: 'MUX', faisalabad: 'LYP', hyderabad: 'HYD', sialkot: 'SKT', gujranwala: 'GRW', sukkur: 'SKZ', abbottabad: 'ATD', bahawalpur: 'BHW' };
const slipCity = addr => { const a = String(addr || '').toLowerCase(); const k = Object.keys(SLIP_CITIES).find(c => new RegExp('\\b' + c + '\\b').test(a)); return k ? k[0].toUpperCase() + k.slice(1) : ''; };
const slipCityCode = c => { const k = String(c || '').trim().toLowerCase(); return SLIP_CITIES[k] || String(c || '').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(); };
// The slip's item box lists only the carton goods (box files, cash binding rolls, ribbons) and their total quantity; other items are left off the label.
const SLIP_ITEMS = /box\s*files?|cash\s*binding|ribbon/i;
function dcSlipItems(list) {
  const up = v => String(v || '').toUpperCase(), lis = (list || []).filter(i => i.desc && SLIP_ITEMS.test(i.desc)), il = lis.slice(0, 3).map(i => `${i.desc}${Number(i.qty) ? '   ' + Number(i.qty) + ' ' + up(i.unit || 'PCS') : ''}`);
  if (lis.length > 3) il.push(`+ ${lis.length - 3} more`);
  if (lis.length) il.push(`TOTAL QTY: ${Math.round(lis.reduce((a, i) => a + (Number(i.qty) || 0), 0) * 100) / 100}`);
  return il.join('\n');
}
// F = the values from the sheet, SV = this DC's saved corrections (or null). The page is drawn at the sheet's own size (750 x 598) and scaled onto A5 for printing.
// Print settings panel for the address slips (Chrome-style, drawn by the page itself so it also works in an installed / wrapped app window).
// The slips are laid out by the page on the REAL sheet the printer holds (e.g. A4): size of the slip, how many per sheet, rotation, position, margins, copies, cut lines.
// The printer itself is chosen in the next window (browsers cannot list printers). Stringified into the slip windows.
function dcPrintDlg() {
  var d = document, old = d.getElementById('ppd'); if (old) { old.remove(); return; }
  var K = 'dcPrintSet3', S = { printer: '', direct: 1, pre: 'a5top', size: 'A4', ori: 'portrait', per: 1, fit: 'a5', pct: 100, rot: 'no', pos: 'top', mar: '5', copies: 1, cut: 1, dup: 0 };
  try { var j = JSON.parse(localStorage.getItem(K) || 'null'); if (j) for (var k in j) S[k] = j[k]; } catch (x) {}
  var PS = { A3: [297, 420], A4: [210, 297], A5: [148, 210], A6: [105, 148], B5: [176, 250], Letter: [215.9, 279.4], Legal: [215.9, 355.6] };
  var PRE = { a5top: { size: 'A4', ori: 'portrait', per: 1, fit: 'a5', rot: 'no', pos: 'top', mar: '5' }, two: { size: 'A4', ori: 'landscape', per: 2, fit: 'fit', rot: 'auto', pos: 'center', mar: '5' }, full: { size: 'A4', ori: 'portrait', per: 1, fit: 'fit', rot: 'auto', pos: 'center', mar: '5' }, a5paper: { size: 'A5', ori: 'landscape', per: 1, fit: 'fit', rot: 'no', pos: 'center', mar: '5' } };
  var items = [].slice.call(d.querySelectorAll('.sl,.sf')).filter(function (n) { return !n.closest('#ppl'); });
  var P = 96 / 25.4;
  // The installed Windows app (Electron) can list its printers and print straight to one through its print bridge (printbridge-main.js); a normal browser cannot.
  var wid = 0, wcb = {}, BR = null;
  window.__wdpReply = function (id, r) { var f = wcb[id]; if (f) { delete wcb[id]; f(r); } };
  function bridge(cmd, a, cb, ms) { var id = ++wid, to = setTimeout(function () { if (wcb[id]) { delete wcb[id]; cb(null); } }, ms || 2000); wcb[id] = function (r) { clearTimeout(to); cb(r); }; try { console.log('@@WDP@@' + JSON.stringify({ id: id, cmd: cmd, a: a || {} })); } catch (x) { clearTimeout(to); cb(null); } }
  function nat(el) { var t = d.createElement('div'); t.style.cssText = 'position:fixed;left:-100000px;top:0'; var c = el.cloneNode(true); c.style.setProperty('zoom', '1', 'important'); c.style.setProperty('margin', '0', 'important'); t.appendChild(c); d.body.appendChild(t); var r = [c.offsetWidth || 750, c.offsetHeight || 598]; t.remove(); return r; }
  var N0 = items[0] ? nat(items[0]) : [750, 598];
  var css = d.createElement('style'); css.id = 'ppds';
  css.textContent = '#ppd{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);display:flex;justify-content:flex-end;font:14px Arial,sans-serif}#ppd .pp{width:380px;max-width:100%;height:100%;background:#2b2f36;color:#e8eaed;padding:16px 20px;overflow:auto;box-sizing:border-box;display:flex;flex-direction:column;gap:10px}'
    + '#ppd h4{margin:0;font-size:18px}#ppd label{display:block;font-size:12.5px;color:#aab0b8;margin-bottom:3px}#ppd select,#ppd input[type=number]{width:100%;box-sizing:border-box;background:#3a3f47;color:#fff;border:1px solid #555b64;border-radius:6px;padding:7px;font-size:14px}'
    + '#ppd .r{display:flex;gap:8px}#ppd .r>div{flex:1}#ppd .pv{background:#1f2227;border-radius:8px;padding:10px;display:flex;justify-content:center}#ppd .pap{background:#fff;position:relative;box-shadow:0 1px 6px rgba(0,0,0,.6);overflow:hidden}#ppd .con{position:absolute;background:#d6e6ff;border:1px solid #2a7de1;box-sizing:border-box;font-size:9px;color:#245;display:flex;align-items:center;justify-content:center}'
    + '#ppd .hn{font-size:12px;color:#aab0b8;line-height:1.4}#ppd .wn{color:#ffb4b4}#ppd .ck{display:flex;align-items:center;gap:8px;font-size:13px}#ppd .bt{display:flex;gap:10px;margin-top:auto;position:sticky;bottom:0;background:#2b2f36;padding-top:8px}#ppd button{flex:1;border:0;border-radius:18px;padding:10px 14px;font-weight:700;font-size:14px;cursor:pointer;background:#444a53;color:#e8eaed}#ppd button.go{background:#8ab4f8;color:#10243f}@media print{#ppd{display:none!important}}';
  d.head.appendChild(css);
  var el = d.createElement('div'); el.id = 'ppd';
  function opts(a) { return a.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join(''); }
  var so = ''; for (var n in PS) so += '<option value="' + n + '">' + n + ' (' + PS[n][0] + ' × ' + PS[n][1] + ' mm)</option>';
  el.innerHTML = '<div class="pp"><h4>Print</h4><div class="hn" id="ppn"></div><div class="pv"><div class="pap" id="ppp"></div></div>'
    + '<div id="ppbr" style="display:none"><label>Printer</label><select id="ppb"></select><div class="ck" style="margin-top:6px"><input type="checkbox" id="ppdr"><label style="margin:0">Print straight to this printer (no Windows print window)</label></div></div>'
    + '<div><label>Quick layout</label><select id="pp0"><option value="">Custom (my own settings)</option>' + opts([['a5top', '1 slip at A5 size on an A4 sheet'], ['two', '2 slips on one A4 sheet (cut in half)'], ['full', '1 slip big, filling the sheet'], ['a5paper', 'A5 paper loaded in the printer']]) + '</select></div>'
    + '<div class="r"><div><label>Sheet in the printer</label><select id="pp1">' + so + '</select></div><div><label>Sheet direction</label><select id="pp2"><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select></div></div>'
    + '<div class="r"><div><label>Slips per sheet</label><select id="pp3">' + opts([[1, '1'], [2, '2'], [4, '4']]) + '</select></div><div><label>Copies of each slip</label><input id="pp4" type="number" min="1" max="99"></div></div>'
    + '<div class="r"><div><label>Slip size</label><select id="pp5">' + opts([['fit', 'Fit its space'], ['a5', 'A5 (210 × 148 mm)'], ['a6', 'A6 (148 × 105 mm)'], ['actual', 'Actual size (100%)'], ['custom', 'Custom %']]) + '</select></div><div id="pp6w"><label>Size %</label><input id="pp6" type="number" min="20" max="300"></div></div>'
    + '<div class="r"><div><label>Turn the slip</label><select id="pp7">' + opts([['no', 'No'], ['auto', 'Automatic (best fit)'], ['cw', '90° right'], ['ccw', '90° left']]) + '</select></div><div><label>Position (1 per sheet)</label><select id="pp8">' + opts([['top', 'Top'], ['center', 'Middle']]) + '</select></div></div>'
    + '<div class="r"><div><label>Safe margin</label><select id="pp9">' + opts([['0', 'None (can be cut off)'], ['3', '3 mm'], ['5', '5 mm'], ['8', '8 mm'], ['10', '10 mm'], ['15', '15 mm']]) + '</select></div><div class="ck" style="align-self:flex-end;padding-bottom:8px"><input type="checkbox" id="ppa"><label style="margin:0">Cut lines</label></div></div>'
    + '<div class="ck"><input type="checkbox" id="ppdu"><label style="margin:0">Double-sided (print on both sides)</label></div>'
    + '<div class="hn" id="pph"><b>Printer:</b> chosen in the next window (browsers cannot list printers). There also set <b>Two-sided</b> the same as the Double-sided tick above (On / Off), keep <b>Scale = Default / 100%</b> and the paper size the same as the sheet chosen here.</div>'
    + '<div class="bt"><button id="ppx">Cancel</button><button class="go" id="ppg">Print</button></div></div>';
  d.body.appendChild(el);
  var $ = function (i) { return d.getElementById(i); };
  bridge('list', {}, function (r) { if (!r || !r.printers || !r.printers.length || !$('ppb')) return; BR = r.printers; var sel = $('ppb'), def = '';
    r.printers.forEach(function (pr) { var o = d.createElement('option'); o.value = pr.name; o.textContent = (pr.displayName || pr.name) + (pr.isDefault ? ' (default)' : ''); sel.appendChild(o); if (pr.isDefault) def = pr.name; });
    sel.value = r.printers.some(function (pr) { return pr.name === S.printer; }) ? S.printer : def || r.printers[0].name; $('ppdr').checked = S.direct !== 0; $('ppbr').style.display = '';
    $('pph').innerHTML = '<b>Printer:</b> pick it above. Printing straight to it skips the Windows print window, so the sheet size, direction and margins chosen here are used as they are. Untick the box to use the Windows print window instead. Double-sided is sent to the printer.'; });
  function put() { $('pp0').value = S.pre || ''; $('pp1').value = S.size; $('pp2').value = S.ori; $('pp3').value = S.per; $('pp4').value = S.copies; $('pp5').value = S.fit; $('pp6').value = S.pct; $('pp7').value = S.rot; $('pp8').value = S.pos; $('pp9').value = S.mar; $('ppa').checked = !!S.cut; $('ppdu').checked = !!S.dup; } put();
  function read() { S.size = $('pp1').value; S.ori = $('pp2').value; S.per = +$('pp3').value; S.copies = Math.max(1, Math.min(99, parseInt($('pp4').value, 10) || 1)); S.fit = $('pp5').value; S.pct = Math.max(20, Math.min(300, parseInt($('pp6').value, 10) || 100)); S.rot = $('pp7').value; S.pos = $('pp8').value; S.mar = $('pp9').value; S.cut = $('ppa').checked ? 1 : 0; S.dup = $('ppdu').checked ? 1 : 0; if (BR && $('ppb')) { S.printer = $('ppb').value; S.direct = $('ppdr').checked ? 1 : 0; } }
  function geo() { var p = PS[S.size] || PS.A4, W = S.ori === 'landscape' ? Math.max(p[0], p[1]) : Math.min(p[0], p[1]), H = S.ori === 'landscape' ? Math.min(p[0], p[1]) : Math.max(p[0], p[1]), m = +S.mar, uw = W - 2 * m, uh = H - 2 * m, cols = S.per === 1 ? 1 : S.per === 4 ? 2 : (H >= W ? 1 : 2), rows = S.per / cols; return { W: W, H: H, m: m, cols: cols, rows: rows, cw: uw / cols, ch: uh / rows }; }
  function plan(g, nw, nh) { var nwm = nw / P, nhm = nh / P, s0 = Math.min(g.cw / nwm, g.ch / nhm), s1 = Math.min(g.cw / nhm, g.ch / nwm), rot = S.rot === 'cw' || S.rot === 'ccw' ? S.rot : S.rot === 'auto' ? (s1 > s0 * 1.03 ? 'cw' : '') : '', fs = rot ? s1 : s0, sc;
    if (S.fit === 'fit') sc = fs; else if (S.fit === 'a5') sc = Math.min(fs, 210 / nwm, 148 / nhm); else if (S.fit === 'a6') sc = Math.min(fs, 148 / nwm, 105 / nhm); else if (S.fit === 'actual') sc = 1; else sc = S.pct / 100;
    var dw = (rot ? nhm : nwm) * sc, dh = (rot ? nwm : nhm) * sc; return { rot: rot, s: sc, dw: dw, dh: dh, over: sc > fs * 1.005, nwm: nwm, nhm: nhm }; }
  function at(g, i, q) { var c = i % g.cols, r = Math.floor(i / g.cols) % g.rows, x0 = g.m + c * g.cw, y0 = g.m + r * g.ch; return { x: x0 + (g.cw - q.dw) / 2, y: (S.per === 1 && S.pos === 'top') ? y0 : y0 + (g.ch - q.dh) / 2 }; }
  function draw() { read(); var g = geo(), k = Math.min(250 / g.W, 190 / g.H), pap = $('ppp'), q = plan(g, N0[0], N0[1]), cnt = Math.min(S.per, Math.max(1, items.length * S.copies)), h = '';
    pap.style.width = g.W * k + 'px'; pap.style.height = g.H * k + 'px';
    for (var i = 0; i < cnt; i++) { var o = at(g, i, q); h += '<div class="con" style="left:' + o.x * k + 'px;top:' + o.y * k + 'px;width:' + q.dw * k + 'px;height:' + q.dh * k + 'px">' + (q.rot ? 'slip ↻' : 'slip') + '</div>'; }
    pap.innerHTML = h; $('pp6w').style.display = S.fit === 'custom' ? '' : 'none';
    var pages = Math.ceil(items.length * S.copies / S.per);
    $('ppn').innerHTML = items.length + ' slip' + (items.length === 1 ? '' : 's') + ' × ' + S.copies + ' → <b>' + pages + ' sheet' + (pages === 1 ? '' : 's') + '</b> of ' + S.size + ' ' + S.ori + ' · slip at ' + Math.round(q.dw) + ' × ' + Math.round(q.dh) + ' mm (' + Math.round(q.s * 100) + '%)' + (q.over ? '<div class="wn">Bigger than its space: part of it will be cut off.</div>' : ''); }
  ['pp1', 'pp2', 'pp3', 'pp4', 'pp5', 'pp6', 'pp7', 'pp8', 'pp9', 'ppa'].forEach(function (i) { $(i).oninput = function () { S.pre = ''; $('pp0').value = ''; draw(); }; $(i).onchange = $(i).oninput; });
  $('pp0').onchange = function () { var v = $('pp0').value; if (v && PRE[v]) { read(); for (var k in PRE[v]) S[k] = PRE[v][k]; S.pre = v; put(); } else S.pre = ''; draw(); }; draw();
  function close() { el.remove(); css.remove(); }
  $('ppx').onclick = close; el.onclick = function (e) { if (e.target === el) close(); };
  $('ppg').onclick = function () {
    read(); try { localStorage.setItem(K, JSON.stringify(S)); } catch (x) {} var g = geo(); close();
    var ps = d.createElement('style'); ps.id = 'ppps';
    ps.textContent = '@page{size:' + g.W + 'mm ' + g.H + 'mm;margin:0}#ppl{position:fixed;left:-100000px;top:0}.ppsh{position:relative;overflow:hidden;background:#fff;box-sizing:border-box}.ppcut{position:absolute;border:0 dashed #888}'
      + '@media print{body>*:not(#ppl){display:none!important}html,body{margin:0!important;padding:0!important;width:auto!important;min-height:0!important;background:#fff!important;box-shadow:none!important}#ppl{position:static!important;left:auto!important;display:block}}';
    d.head.appendChild(ps);
    var host = d.createElement('div'); host.id = 'ppl'; var seq = []; items.forEach(function (it) { for (var c = 0; c < S.copies; c++) seq.push(it); });
    var sheets = Math.ceil(seq.length / S.per);
    for (var sh = 0; sh < sheets; sh++) {
      var sd = d.createElement('div'); sd.className = 'ppsh'; sd.style.width = g.W + 'mm'; sd.style.height = g.H + 'mm'; if (sh < sheets - 1) { sd.style.breakAfter = 'page'; sd.style.pageBreakAfter = 'always'; } host.appendChild(sd);
      for (var i = 0; i < S.per; i++) { var it = seq[sh * S.per + i]; if (!it) break; var cl = it.cloneNode(true); cl.classList.remove('pb');
        [].slice.call(cl.querySelectorAll('[data-f]')).forEach(function (nn) { nn.removeAttribute('data-f'); nn.removeAttribute('contenteditable'); });
        ['margin', 'zoom'].forEach(function (pn) { cl.style.setProperty(pn, pn === 'zoom' ? '1' : '0', 'important'); }); cl.style.setProperty('position', 'absolute', 'important'); cl.style.left = '0'; cl.style.top = '0'; cl.style.transformOrigin = '0 0'; cl.style.breakAfter = 'auto';
        sd.appendChild(cl); d.body.appendChild(host);
        var q = plan(g, cl.offsetWidth || 750, cl.offsetHeight || 598), o = at(g, i, q), tx;
        if (q.rot === 'cw') tx = 'translate(' + (o.x + q.nhm * q.s) * P + 'px,' + o.y * P + 'px) rotate(90deg) scale(' + q.s + ')'; else if (q.rot === 'ccw') tx = 'translate(' + o.x * P + 'px,' + (o.y + q.nwm * q.s) * P + 'px) rotate(-90deg) scale(' + q.s + ')'; else tx = 'translate(' + o.x * P + 'px,' + o.y * P + 'px) scale(' + q.s + ')';
        cl.style.transform = tx; }
      if (S.cut && S.per > 1) { for (var c = 1; c < g.cols; c++) { var v = d.createElement('div'); v.className = 'ppcut'; v.style.cssText = 'left:' + (g.m + c * g.cw) + 'mm;top:0;height:100%;border-left-width:1px'; sd.appendChild(v); } for (var r = 1; r < g.rows; r++) { var hh = d.createElement('div'); hh.className = 'ppcut'; hh.style.cssText = 'top:' + (g.m + r * g.ch) + 'mm;left:0;width:100%;border-top-width:1px'; sd.appendChild(hh); } }
    }
    d.body.appendChild(host);
    var done = function () { host.remove(); ps.remove(); window.removeEventListener('afterprint', done); };
    if (BR && S.direct && S.printer) { setTimeout(function () { bridge('print', { printer: S.printer, w: g.W, h: g.H, duplex: S.dup ? 'longEdge' : 'simplex' }, function (r) { done(); if (!r || !r.ok) alert('The slip could not be printed' + (r && r.error ? ': ' + r.error : ' (the app did not answer). Untick "Print straight to this printer" and try again.')); }, 180000); }, 150); return; }
    window.addEventListener('afterprint', done); setTimeout(function () { window.print(); }, 120);
  };
}
function dcSlipHtml(F, SV, qr, key, parts) {                    // parts = true: return { title, css, sl } (one slip) for Bulk print
  const e = v => esc(v == null ? '' : v), V = { ...F, ...(SV || {}) }, title = `DC ${F.dn || ''} - Address slip`.replace(/\s+/g, ' ').trim();
  const LAB = { la: 'BRANCH\nADDRESS:', lb: 'BRANCH\nNAME:', lr: 'REGION/CITY:', lu: 'BRANCH Unit:', ln: 'NAME:', lc: 'CONTACT:', lbc: 'Branch Code', ldn: 'DC NO.', lf: 'KINDLY CHECK CARTTON QUANTITY IN THE SIGN SLIP' };
  const ALL = { ...F, ...LAB }, CUR = { ...ALL, ...(SV || {}) };
  // box(id, x, y, w, h, css): an editable box placed on the sheet
  const bx = (id, x, y, w, h, css) => `<div class="t" data-f="${id}" contenteditable="plaintext-only" spellcheck="false" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${css || ''}">${e(CUR[id])}</div>`;
  const H = (y, x1, x2) => `<i class="l" style="left:${x1}px;top:${y}px;width:${x2 - x1}px;height:1.5px"></i>`, Vl = (x, y1, y2) => `<i class="l" style="left:${x}px;top:${y1}px;width:1.5px;height:${y2 - y1}px"></i>`;
  const lab = 'font:bold 21px Calibri,Carlito,Arial,sans-serif;', ser = "font-family:'Times New Roman',Times,Georgia,serif;font-weight:bold;font-style:italic;text-decoration:underline;", cal = 'font-family:Calibri,Carlito,Arial,sans-serif;font-weight:bold;';
  const body = [
    H(170, 0, 750), H(242, 0, 750), H(263, 505, 750), H(283, 0, 505), H(323, 0, 750), H(343, 0, 750), H(413, 505, 750), H(475, 505, 750), H(510, 505, 750), H(566, 0, 750),
    Vl(157, 170, 283), Vl(227, 283, 323), Vl(157, 323, 343), Vl(505, 242, 598),
    `<i class="l" style="left:0;top:507px;width:405px;height:4px;border-top:1.5px solid #000;border-bottom:1.5px solid #000;background:none"></i>`, `<i class="l" style="left:0;top:537px;width:405px;height:4px;border-top:1.5px solid #000;border-bottom:1.5px solid #000;background:none"></i>`,
    bx('co', 0, 8, 750, 52, ser + 'font-size:31px;'),
    bx('la', 0, 55, 157, 115, lab + 'font-size:25px;'), bx('ad', 160, 60, 585, 100, ser + 'font-size:19px;'),
    bx('lb', 0, 170, 157, 72, lab + 'font-size:22px;'), bx('bn', 160, 170, 585, 72, cal + 'font-style:italic;text-decoration:underline;font-size:13px;text-transform:uppercase;'),
    bx('lr', 0, 242, 157, 41, lab + 'font-size:19px;'), bx('rg', 157, 242, 348, 41, ser + 'font-size:28px;'),
    bx('d1', 505, 242, 245, 21, cal + 'font-style:italic;text-decoration:underline;font-size:12px;'), bx('cy', 505, 263, 245, 60, ser.replace("'Times New Roman',Times,Georgia,serif", 'Calibri,Carlito,Arial,sans-serif') + 'font-size:23px;'), bx('d2', 505, 323, 245, 20, cal + 'font-size:12px;'),
    bx('lu', 0, 283, 227, 40, lab + 'font-size:20px;'), bx('bu', 227, 283, 278, 40, cal + 'font-size:15px;'), bx('d3', 0, 323, 157, 20, cal + 'font-size:12px;'),
    bx('ln', 5, 352, 250, 30, cal + 'font-size:19px;text-decoration:underline;justify-content:flex-start;'), bx('nmv', 0, 388, 365, 22, cal + 'font-style:italic;text-decoration:underline;font-size:12px;'), bx('kh', 370, 360, 135, 40, cal + 'font-size:24px;text-decoration:underline;'),
    bx('lc', 28, 414, 200, 26, cal + 'font-size:19px;justify-content:flex-start;'), bx('phv', 0, 446, 434, 22, cal + 'font-style:italic;text-decoration:underline;font-size:12px;'),
    bx('it', 12, 474, 392, 86, cal + 'font-size:16px;text-decoration:underline;justify-content:flex-start;align-items:flex-start;text-align:left;white-space:pre-wrap;line-height:21px;padding-top:12px;'),
    qr ? `<img class="qr" src="${qr}" alt="QR" style="left:417px;top:477px;width:75px;height:75px">` : '',
    bx('lbc', 505, 343, 245, 70, cal + 'font-size:24px;font-weight:600;'), bx('bc', 505, 413, 245, 62, cal + 'font-size:30px;'), bx('ldn', 505, 475, 245, 35, cal + 'font-size:24px;'), bx('dn', 505, 510, 245, 56, cal + 'font-size:30px;'),
    bx('lf', 0, 566, 505, 32, cal + 'font-size:12px;')].join('');
  const script = `(function(){var KEY=${JSON.stringify(String(key || ''))},DEF=${JSON.stringify(ALL).replace(/</g, '\\u003c')},st=document.getElementById('st');
    function all(){return [].slice.call(document.querySelectorAll('[data-f]'))}
    function say(t,bad){st.textContent=t;st.style.color=bad?'#ffb4b4':'#9ee6c4'}
    function put(m){all().forEach(function(el){el.innerText=m[el.dataset.f]==null?'':m[el.dataset.f]})}
    function call(b){try{return window.opener.api('/pofollow/slip',{method:'PUT',body:b})}catch(x){return Promise.reject(new Error('Keep the DC window open to save.'))}}
    document.getElementById('sv').onclick=function(){var f={};all().forEach(function(el){f[el.dataset.f]=el.innerText.replace(/\\n+$/,'')});say('Saving...');call({key:KEY,fields:f}).then(function(){say('Saved in the app for this DC. The Excel file was not changed.')}).catch(function(x){say(x.message,1)})};
    function facts(){var m={ad:'ad',bn:'bn',rg:'rg',bu:'bu',nmv:'ct',phv:'ph'},f={};all().forEach(function(el){var r=el.getAttribute('data-r'),t=el.innerText.replace(/\\n+$/,'').trim();if(r!==null){if(/^(ad|bn|rg|cy|bu|ct|ph)$/.test(r)&&!(r in f))f[r]=t}else if(m[el.dataset.f]&&!(m[el.dataset.f] in f))f[m[el.dataset.f]]=t});return f}
    document.getElementById('xl').onclick=function(){if(!confirm('Write these address details into the original Excel file now?'))return;say('Saving to Excel...');var f={};all().forEach(function(el){f[el.dataset.f]=el.innerText.replace(/\\n+$/,'')});call({key:KEY,fields:f}).then(function(){return window.opener.api('/pofollow/slip/original',{method:'POST',body:{key:KEY,facts:facts()}})}).then(function(r){say(r.unchanged?'Nothing to change: the Excel file already has these details.':'Saved in the Excel file ('+r.source+', tab '+r.tab+', row '+r.row+': '+r.fields.join(', ')+')'+(r.uploaded?'. It is the uploaded copy: use Download file in DC items sync.':'.'))}).catch(function(x){say(x.message,1)})};
    document.getElementById('rs').onclick=function(){say('Resetting...');call({key:KEY,reset:true}).then(function(){put(DEF);say('Back to the sheet values.')}).catch(function(x){say(x.message,1)})};
    window.onload=function(){setTimeout(dcPrintDlg,400)}})();${dcPrintDlg.toString()}`;
  const css = `
    @page{size:A5 landscape;margin:5mm}*{box-sizing:border-box}html,body{margin:0}body{color:#000;font-family:Calibri,Carlito,Arial,sans-serif}
    .sl{box-sizing:content-box;position:relative;width:750px;height:598px;border:2.5px solid #000;margin:0 auto;background:#fff}.sl>*{position:absolute}.l{background:#000;display:block}
    .t{display:flex;align-items:center;justify-content:center;text-align:center;overflow:hidden;outline:none;line-height:1.15;white-space:pre-line}.qr{image-rendering:pixelated}
    @media screen{html{background:#cfd2d6;padding:56px 0 24px}body{width:800px;padding:20px 0;background:#fff;margin:0 auto;box-shadow:0 2px 14px rgba(0,0,0,.35)}.t:hover{background:#fff7cc}.t:focus{background:#fff2b3;box-shadow:inset 0 0 0 2px #2a7de1}
      .bar{position:fixed;top:0;left:0;right:0;height:44px;background:#2b2f36;color:#fff;display:flex;align-items:center;gap:10px;padding:0 16px;z-index:9;font:600 14px Arial,sans-serif}.bar .sp{flex:1}.bar button{border:0;border-radius:6px;padding:7px 14px;font-weight:700;cursor:pointer;background:#e8eaed}.bar .p{background:#1f7a5c;color:#fff}.bar #st{font-weight:500;font-size:12.5px;white-space:nowrap}.bar button,.bar span{white-space:nowrap}}
    @media print{.bar{display:none}html,body{background:#fff}.sl{zoom:.86;margin:0}}`;
  if (parts) return { title, css, sl: `<div class="sl">${body}</div>` };
  return `<!doctype html><html><head><meta charset="utf-8"><title>${e(title)}</title><style>${css}</style></head><body>
    <div class="bar"><span>DC ${e(F.dn)} · Address slip</span><span id="st">${e(F.why || "Click any box to edit. Save changes = in the app only; Save to Excel = into the original file.")}</span><span class="sp"></span><button id="sv">Save changes</button><button id="xl" class="p" style="background:#2a7de1">Save to Excel</button><button id="rs">Reset to sheet</button><button class="p" onclick="dcPrintDlg()">Print</button><button onclick="window.close()">Close</button></div>
    <div class="sl">${body}</div><script>${script}</scr` + `ipt></body></html>`;
}

// ---------- Address slip drawn from the SLIP TAB of the sheet (every sheet / tab has its own format) ----------
// fmt = what the server read from that tab (lib/slipfmt.js): cells with their place, size, look and what they are filled with, the border lines, the QR picture.
const SLIPF_KEY = { co: 'co', ad: 'ad', bn: 'bn', rg: 'rg', cy: 'cy', bu: 'bu', ct: 'nmv', ph: 'phv', kh: 'kh', it: 'it', bc: 'bc', dn: 'dn', dt: 'dt', po: 'po', pr: 'pr' };
function slipFmtText(c, F) {                                       // c = [x, y, w, h, style, sheet text, role, row, col]
  const v = c[5], role = c[6]; if (!role) return v; let t = F[SLIPF_KEY[role]]; if (t == null) t = '';
  if (role === 'co') { const base = String(t).replace(/^M\/S\s+/i, '').trim(); t = !base ? v : /^m\s*\/\s*s\b/i.test(v) ? 'M/S ' + base : base; }
  return t;
}
function slipFmtBody(fmt, F, SV, qr, editable) {
  const e = v => esc(v == null ? '' : v);
  const cells = fmt.cells.map(c => { const key = 'r' + c[7] + 'c' + c[8], txt = SV && SV[key] !== undefined ? SV[key] : slipFmtText(c, F);
    return `<div class="t"${editable ? ' contenteditable="plaintext-only" spellcheck="false"' : ''} data-f="${key}" data-r="${c[6]}" style="left:${c[0]}px;top:${c[1]}px;width:${c[2]}px;height:${c[3]}px;${fmt.styles[c[4]]}">${e(txt)}</div>`; }).join('');
  const lines = fmt.lines.map(l => { const w = l[4], st = l[5] === 'double' ? 'double' : l[5] === 'solid' ? 'solid' : l[5].indexOf('dot') >= 0 ? 'dotted' : l[5].indexOf('dash') >= 0 || l[5] === 'hair' ? 'dashed' : 'solid';
    return l[3] ? `<i class="l" style="left:${l[0] - w / 2}px;top:${l[1]}px;width:0;height:${l[2]}px;border-left:${w}px ${st} ${l[6]}"></i>` : `<i class="l" style="left:${l[0]}px;top:${l[1] - w / 2}px;width:${l[2]}px;height:0;border-top:${w}px ${st} ${l[6]}"></i>`; }).join('');
  const q = qr && fmt.qr ? `<img class="qr" src="${qr}" alt="QR" style="left:${fmt.qr.x}px;top:${fmt.qr.y}px;width:${fmt.qr.w}px;height:${fmt.qr.h}px">` : '';
  return lines + cells + q;
}
// F = this DC's values (same keys as the built-in slip), SV = this DC's saved corrections or null. parts = true: { title, css, sl } for Bulk print.
function dcSlipFmtHtml(F, fmt, SV, qr, key, parts) {
  const e = v => esc(v == null ? '' : v), title = `DC ${F.dn || ''} - Address slip`.replace(/\s+/g, ' ').trim(), W = fmt.W + 6, H = fmt.H + 6;
  const zp = Math.round(Math.min(756 / W, 520 / H, 1.6) * 100) / 100, zs = Math.round(Math.min(1, 780 / W) * 100) / 100;
  const DEF = {}; for (const c of fmt.cells) DEF['r' + c[7] + 'c' + c[8]] = slipFmtText(c, F);
  const sl = `<div class="sf" style="width:${W}px;height:${H}px;--zs:${zs};--zp:${zp}"><div style="position:absolute;left:3px;top:3px;width:${fmt.W}px;height:${fmt.H}px">${slipFmtBody(fmt, F, SV, qr, true)}</div></div>`;
  const css = `
    @page{size:A5 landscape;margin:5mm}*{box-sizing:border-box}html,body{margin:0}body{color:#000;font-family:Calibri,Carlito,Arial,sans-serif}
    .sf{position:relative;margin:0 auto;background:#fff}.sf .t,.sf .l,.sf .qr{position:absolute}.sf .t{overflow:hidden;outline:none;line-height:1.15;padding:0 3px}.sf .l{display:block;background:none}.qr{image-rendering:pixelated}
    @media screen{html{background:#cfd2d6;padding:56px 0 24px}body{width:830px;padding:20px 0;background:#fff;margin:0 auto;box-shadow:0 2px 14px rgba(0,0,0,.35)}.sf{zoom:var(--zs)}.sf .t:hover{background:#fff7cc}.sf .t:focus{background:#fff2b3;box-shadow:inset 0 0 0 2px #2a7de1}
      .bar{position:fixed;top:0;left:0;right:0;height:44px;background:#2b2f36;color:#fff;display:flex;align-items:center;gap:10px;padding:0 16px;z-index:9;font:600 14px Arial,sans-serif}.bar .sp{flex:1}.bar button{border:0;border-radius:6px;padding:7px 14px;font-weight:700;cursor:pointer;background:#e8eaed}.bar .p{background:#1f7a5c;color:#fff}.bar #st{font-weight:500;font-size:12.5px;white-space:nowrap}.bar button,.bar span{white-space:nowrap}}
    @media print{.bar{display:none}html,body{background:#fff}.sf{zoom:var(--zp);margin:0}}`;
  if (parts) return { title, css, sl };
  const script = `(function(){var KEY=${JSON.stringify(String(key || ''))},DEF=${JSON.stringify(DEF).replace(/</g, '\\u003c')},st=document.getElementById('st');
    function all(){return [].slice.call(document.querySelectorAll('[data-f]'))}
    function say(t,bad){st.textContent=t;st.style.color=bad?'#ffb4b4':'#9ee6c4'}
    function put(m){all().forEach(function(el){el.innerText=m[el.dataset.f]==null?'':m[el.dataset.f]})}
    function call(b){try{return window.opener.api('/pofollow/slip',{method:'PUT',body:b})}catch(x){return Promise.reject(new Error('Keep the DC window open to save.'))}}
    document.getElementById('sv').onclick=function(){var f={};all().forEach(function(el){f[el.dataset.f]=el.innerText.replace(/\\n+$/,'')});say('Saving...');call({key:KEY,fields:f}).then(function(){say('Saved in the app for this DC. The Excel file was not changed.')}).catch(function(x){say(x.message,1)})};
    function facts(){var m={ad:'ad',bn:'bn',rg:'rg',bu:'bu',nmv:'ct',phv:'ph'},f={};all().forEach(function(el){var r=el.getAttribute('data-r'),t=el.innerText.replace(/\\n+$/,'').trim();if(r!==null){if(/^(ad|bn|rg|cy|bu|ct|ph)$/.test(r)&&!(r in f))f[r]=t}else if(m[el.dataset.f]&&!(m[el.dataset.f] in f))f[m[el.dataset.f]]=t});return f}
    document.getElementById('xl').onclick=function(){if(!confirm('Write these address details into the original Excel file now?'))return;say('Saving to Excel...');var f={};all().forEach(function(el){f[el.dataset.f]=el.innerText.replace(/\\n+$/,'')});call({key:KEY,fields:f}).then(function(){return window.opener.api('/pofollow/slip/original',{method:'POST',body:{key:KEY,facts:facts()}})}).then(function(r){say(r.unchanged?'Nothing to change: the Excel file already has these details.':'Saved in the Excel file ('+r.source+', tab '+r.tab+', row '+r.row+': '+r.fields.join(', ')+')'+(r.uploaded?'. It is the uploaded copy: use Download file in DC items sync.':'.'))}).catch(function(x){say(x.message,1)})};
    document.getElementById('rs').onclick=function(){say('Resetting...');call({key:KEY,reset:true}).then(function(){put(DEF);say('Back to the sheet values.')}).catch(function(x){say(x.message,1)})};
    window.onload=function(){setTimeout(dcPrintDlg,400)}})();${dcPrintDlg.toString()}`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${e(title)}</title><style>${css}</style></head><body>
    <div class="bar"><span>DC ${e(F.dn)} · Address slip · format of tab “${e(fmt.tab)}”</span><span id="st">${e(F.why || "Click any box to edit. Save changes = in the app only; Save to Excel = into the original file.")}</span><span class="sp"></span><button id="sv">Save changes</button><button id="xl" class="p" style="background:#2a7de1">Save to Excel</button><button id="rs">Reset to sheet</button><button class="p" onclick="dcPrintDlg()">Print</button><button onclick="window.close()">Close</button></div>
    ${sl}<script>${script}</scr` + `ipt></body></html>`;
}

// The paper itself (Print bill / Print DC and the layout editor): kind 'bill' | 'dc', letterhead L (with its layout), header facts h, item rows rs, totals t.
// edit = true builds the layout-editor preview (parts can be dragged, nothing prints).
function dcDocHtml(kind, L, h, rs, t, edit, parts) {          // parts = true: return { title, css, lay, table, bot } instead of a whole page (used by Bulk print)
  const bill = kind === 'bill', f2 = v => (Number(v) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const title = `DC ${h.dc || ''}${bill ? ' - Bill' : ' - Delivery Challan'}`.replace(/\s+/g, ' ').trim();
    const e = v => esc(v == null ? '' : v), lines = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
    const top = (parseFloat(L.topMm) || 0) + 'mm', bot = (parseFloat(L.bottomMm) || 0) + 'mm', sigLab = String(L.sig || 'Collect by, Check by, Pack by').split(',').map(x => x.trim()).filter(Boolean);
    const id = (l, v, always) => v || always ? `<tr><td class="k">${l}</td><td class="v">${e(v)}${v ? '' : '&nbsp;'}</td></tr>` : '';
    const header = L.blankHeader ? '' : L.headerImage ? `<img data-el="hdrimg" src="${L.headerImage}" style="width:100%;max-height:45mm;object-fit:contain">`
      : `<div class="hd"><div class="hl"><h1 data-el="name">${e(L.name || 'A.H. ENTERPRISES')}</h1><div class="adr" data-el="addr">${e(L.address || '')}</div></div>${L.logo ? `<img class="logo" data-el="logo" src="${L.logo}">` : ''}</div><div class="rule${bill ? ' dbl' : ''}"></div>
         <div class="meta"><div data-el="tax">${L.ntn ? `<div>N.T.N # ${e(L.ntn)}</div>` : ''}${L.gst ? `<div>G.S.T # ${e(L.gst)}</div>` : ''}${lines(L.extra).map(x => `<div>${e(x)}</div>`).join('')}</div><div class="mr" data-el="contact">${L.phone ? `<div>PH: ${e(L.phone)}</div>` : ''}${L.mobile ? `<div>MOB : ${e(L.mobile)}</div>` : ''}</div></div>`;
    const cols = bill ? [7, 36, 7, 9, 12, 7, 10, 12] : [8, 8, 70, 14];
    const cg = `<colgroup>${cols.map(c => `<col style="width:${c}%">`).join('')}</colgroup>`;
    const th = (bill ? ['DENO', 'NAME OF ITEMS', 'UNIT', 'PRICE', 'AMOUNT EXCL<br>S.Tax', 'TAX %', 'TAX VALUE', 'TOTAL AMOUNT<br>INCLS TAX'] : ['DENO', 'UNIT', 'NAME OF ITEMS', 'EXP CODE']).map(x => `<th>${x}</th>`).join('');
    const body = rs.map(r => bill
      ? `<tr class="ir"><td class="c b">${e(r.qty)}</td><td class="nm">${e(r.desc)}${r.code ? `<br>${e(r.code)}` : ''}</td><td class="c">${e(r.unit)}</td><td class="c">${r.price ? f2(r.price) : ''}</td><td class="c">${r.amt ? f2(r.amt) : ''}</td><td class="c">${r.tp ? e(r.tp) + '%' : ''}</td><td class="c">${r.tv ? f2(r.tv) : ''}</td><td class="c">${r.total ? f2(r.total) : ''}</td></tr>`
      : `<tr class="ir"><td class="c b">${e(r.qty)}</td><td class="c b">${e(r.unit)}</td><td class="b">${e(r.desc)}</td><td class="c b">${e(r.exp != null ? r.exp : r.code)}</td></tr>`).join('');
    const foot = bill ? bot : `calc(${bot} + ${20 + (L.stamp ? 24 : 0) + (String(L.dcNote || '').length > 100 ? 5 : 0)}mm)`; // the DC's fixed footer (Collect by / Check by / Pack by + note) sits at the bottom of every page: keep that space free so the items never run under it
    const stamp = L.stamp ? `<img class="stamp" data-el="stamp" src="${L.stamp}">` : '';
    const bank = lines(L.bank), note = lines(L.billNote);
    const tail = bill
      ? `<div class="tail"><table class="sm">${cg}<tr><td colspan="4"></td><td class="c">${f2(t.amt)}</td><td></td><td class="c">${f2(t.tv)}</td><td class="c">${f2(t.total)}</td></tr></table>
         <div class="fin"><div class="bk" data-el="bank">${bank.length ? '<div class="bh">BANK ACCOUNT DETAIL</div>' : ''}${bank.map(x => `<div>${e(x)}</div>`).join('')}${note.map(x => `<div style="margin-top:6px">${e(x)}</div>`).join('')}</div>
         <div class="box" data-el="totals">${stamp}<table><tr><td>SUB TOTAL (TAX ITEMS )</td><td class="r">${f2(t.amt)}</td></tr><tr><td>SUB TOTAL (NON TAX ITEMS )</td><td class="r">-</td></tr><tr><td>TOTAL VALUE (EXCLUDING TAX)</td><td class="r">${f2(t.amt)}</td></tr><tr><td>ADD: ( TOTAL TAX AMOUNT )</td><td class="r">${f2(t.tv)}</td></tr><tr class="net"><td>NET AMOUNT (TOTAL INCL. TAX)</td><td class="r"><span>${f2(t.total)}</span></td></tr></table></div></div></div>`
      : `<div class="ft">${stamp ? `<div class="sw">${stamp}</div>` : ''}<div class="sig" data-el="sig">${sigLab.map(x => `<span>${e(x)}</span>`).join('')}</div>${L.dcNote ? `<div class="fn" data-el="note">${e(L.dcNote)}</div>` : ''}</div>`;
    const ids = bill ? id('INVOICE #', h.inv) + id('DC #', h.dc) + id('PO #', h.po, 1) + id('REQ #', h.pr, 1) + id('BRANCH/COST CODE', h.cc) : id('DC #', h.dc) + id('PO NO', h.po, 1) + id('REQ NO', h.pr, 1) + id('BRANCH/COST CODE', h.cc);
    const LY = (L.layout && L.layout[kind]) || {}, ORI = { title: '50% 0', ms: '50% 0', ad: '50% 0', ph: '50% 0', ct: '50% 0', sig: '50% 0', contact: '100% 0', ids: '100% 0', totals: '100% 0' };
    const layCss = Object.entries(LY).filter(([k]) => /^[a-z]+$/.test(k)).map(([k, v]) => { const dx = +v.dx || 0, dy = +v.dy || 0, sc = +v.s || 100; let c = '';
      if (dx || dy) c += `translate:${dx}mm ${dy}mm;`; if (sc !== 100) c += `scale:${sc / 100};transform-origin:${ORI[k] || '0 0'};`; if (v.hide) c += edit ? 'opacity:.2;' : 'display:none!important;'; return c ? `[data-el="${k}"]{${c}}` : ''; }).join('');
    const editCss = edit ? `html{padding:0!important;background:#fff!important}body{margin:0!important;box-shadow:none!important;user-select:none;-webkit-user-select:none}.ft{pointer-events:none}.ft [data-el]{pointer-events:auto}[data-el]{cursor:move}[data-el]:hover{outline:1px dashed #2a7de1;outline-offset:1px}[data-el].sel{outline:2px solid #2a7de1;outline-offset:1px}` : '';
    const css = `
      @page{size:A4;margin:10mm 12mm}*{box-sizing:border-box}html,body{margin:0}body{font-family:Calibri,Carlito,Arial,sans-serif;color:#000;font-size:12px;padding:0;width:186mm;margin:0 auto}
      .top{text-align:center;font:${bill ? 'bold' : 'italic'} 12px ${bill ? 'Georgia,serif' : 'Calibri,Carlito,Arial,sans-serif'};margin-bottom:6px}
      .hd{display:flex;justify-content:space-between;align-items:flex-end;min-height:22mm}.hl h1{margin:0;font-size:34px;font-weight:800;letter-spacing:.3px}.adr{font:bold 10px Georgia,serif;margin:8px 0 6px}.logo{max-height:26mm;max-width:42mm;margin-top:-8px}
      .rule{border-bottom:1.5px solid #000}.rule.dbl{border-bottom:4px double #000}.meta{display:flex;justify-content:space-between;margin-top:8px;font:bold 11px Georgia,serif;line-height:1.9}.mr{text-align:right;font:bold 10px Arial,sans-serif}
      .dt{font:bold italic 13px Calibri,Carlito,Arial,sans-serif;text-decoration:underline;margin-top:10px}.dtr{text-align:right;font:bold 13px Calibri,Carlito,Arial,sans-serif;margin-top:16px}
      .r2{display:flex;justify-content:space-between;align-items:flex-start}.ids{border-collapse:collapse;margin-left:auto;margin-top:6px}.ids .k{text-align:right;font-weight:bold;text-decoration:underline;padding:3px 8px;white-space:nowrap;font-size:12.5px}.ids .v{text-align:center;font-weight:bold;border-bottom:1px solid #000;padding:3px 6px;min-width:46mm;font-size:13px}
      .ms{text-align:center;margin:${bill ? '6px' : '26px'} 0 6px;font:bold italic 17px Calibri,Carlito,Arial,sans-serif;text-decoration:underline}.ad{text-align:center;font:bold ${bill ? 'italic ' : ''}14px Calibri,Carlito,Arial,sans-serif;text-decoration:underline;margin:${bill ? '14px' : '16px'} 0 12px}
      .ph{text-align:center;font:bold 13px Calibri,Carlito,Arial,sans-serif;text-decoration:underline;margin:22px 0 8px}.ct{text-align:center;font:bold 14px Calibri,Carlito,Arial,sans-serif;color:#444;text-decoration:underline;margin-bottom:6px}
      table.it,table.sm{width:100%;border-collapse:collapse;table-layout:fixed}.it{border:0;margin-top:0}.it th{background:#d9d9d9;border:1px solid #000;padding:7px 4px;font:bold italic 12px Calibri,Carlito,Arial,sans-serif}.ir>td{border:1px solid #000;padding:${bill ? '5px 4px' : '4px 5px'};font-size:12px}.it td.nb{border:0;padding:0;font-size:12px}.it>thead>tr>td.nb{vertical-align:top}
      .tail{break-inside:avoid;page-break-inside:avoid}.it tr{break-inside:avoid;page-break-inside:avoid}.c{text-align:center}.b{font-weight:bold}.nm{text-align:left;line-height:1.15}.r{text-align:right}.sm td{padding:14px 4px 0;font-size:12px}
      .fin{display:flex;justify-content:space-between;align-items:flex-start;margin-top:26px}.bk{font:bold 11px Arial,sans-serif;line-height:1.9;padding-top:14px;min-width:60mm}.bh{margin-bottom:12px}
      .box{position:relative;width:52%;border:2px solid #000;padding:2px 0 14px}.box table{width:100%;border-collapse:collapse}.box td{padding:2px 6px;font:bold 11px Arial,sans-serif}.box tr.net td{padding-top:18px}.box tr.net span{border-bottom:3px double #000;padding-bottom:1px}.stamp{position:absolute;left:34%;top:50%;transform:translate(-50%,-50%);max-height:34mm;max-width:52mm;mix-blend-mode:multiply;opacity:.9}
      .ft{position:fixed;left:0;right:0;bottom:${bot}}.sw{text-align:center;margin-bottom:-26px;padding-left:20%}.sw .stamp{position:static;transform:none;max-height:30mm}.sig{display:flex;justify-content:space-around;gap:10mm}.sig span{flex:1;text-align:center;border-top:1px solid #000;padding-top:3px;font-size:14px}.fn{margin-top:8px;font-size:11.5px}
      @media screen{html{background:#cfd2d6;padding:56px 0 24px}body{width:210mm;min-height:297mm;padding:10mm 12mm;background:#fff;box-shadow:0 2px 14px rgba(0,0,0,.35);position:relative}.ft{position:absolute;left:12mm;right:12mm;bottom:${bot}}.bar{position:fixed;top:0;left:0;right:0;height:44px;background:#2b2f36;color:#fff;display:flex;align-items:center;gap:10px;padding:0 16px;z-index:9;font:600 14px Arial,sans-serif}.bar button{font:600 13px Arial,sans-serif;padding:7px 16px;border:0;border-radius:6px;cursor:pointer;background:#fff;color:#111}.bar button.p{background:#25a55f;color:#fff}.bar span{flex:1}}
      @media print{.bar{display:none}}`;
    const bar = edit ? '' : `<div class="bar"><span>${e(title)}</span><button class="p" onclick="window.print()">Print / Save PDF</button><button onclick="window.close()">Close</button></div>`;
    const tableHtml = `<table class="it">${cg}<thead><tr><td class="nb" colspan="${cols.length}"><div style="height:${top}"></div>
      <div class="top" data-el="title">${bill ? 'SALES TAX INVOICE' : 'DELIVERY CHALLAN'}</div>${header}
      ${bill ? `<div class="dtr" data-el="date">${e(h.date)}</div><table class="ids" data-el="ids">${ids}</table>` : `<div class="r2"><div class="dt" data-el="date">${e(h.date)}</div><table class="ids" data-el="ids" style="margin-top:2px">${ids}</table></div>`}
      <div class="ms" data-el="ms">M/S ${e((h.company || '').toUpperCase())}</div>${h.addr ? `<div class="ad" data-el="ad">${e(h.addr)}</div>` : ''}${!bill && h.phone ? `<div class="ph" data-el="ph">${e(h.phone)}</div>` : ''}${!bill && h.contact ? `<div class="ct" data-el="ct">${e(h.contact)}</div>` : ''}
      <div style="height:${bill ? '10px' : '4px'}"></div></td></tr><tr>${th}</tr></thead>
      <tbody>${body}<tr><td class="nb" colspan="${cols.length}">${tail}</td></tr></tbody>
      <tfoot><tr><td class="nb" colspan="${cols.length}"><div style="height:${foot}"></div></td></tr></tfoot></table>`;
    if (parts) return { title, css, lay: layCss, table: tableHtml, bot };
    return `<!doctype html><html><head><meta charset="utf-8"><title>${e(title)}</title><style>${css}
      ${layCss}${editCss}</style></head><body>
      ${bar}
      ${tableHtml}${edit ? '<script>' + dcEditScript(LY) + '</scr' + 'ipt>' : '<script>' + dcPaginate.toString() + ';window.onload=function(){try{dcPaginate()}catch(x){}setTimeout(function(){window.print()},400)}</scr' + 'ipt>'}</body></html>`;
}

// Runs INSIDE the layout-editor preview: drag a part (mouse / finger) or nudge it with the arrow keys; every change is sent to the editor window.
function dcEditRuntime(LAY) {
  var MM = 25.4 / 96, cur = null, d = null, ORI = { title: '50% 0', ms: '50% 0', ad: '50% 0', ph: '50% 0', ct: '50% 0', sig: '50% 0', contact: '100% 0', ids: '100% 0', totals: '100% 0' };
  function paint(k) { var v = LAY[k] || {}; [].forEach.call(document.querySelectorAll('[data-el="' + k + '"]'), function (el) { el.style.translate = (v.dx || 0) + 'mm ' + (v.dy || 0) + 'mm'; el.style.scale = (v.s || 100) / 100; el.style.transformOrigin = ORI[k] || '0 0'; el.style.opacity = v.hide ? '.2' : ''; }); }
  function put(k, v) { LAY[k] = Object.assign(LAY[k] || {}, v); paint(k); }
  function pick(k) { cur = k; [].forEach.call(document.querySelectorAll('[data-el]'), function (el) { el.classList.toggle('sel', el.dataset.el === k); }); parent.postMessage({ dcEdit: 1, t: 'sel', el: k }, '*'); }
  function send(k) { parent.postMessage({ dcEdit: 1, t: 'move', el: k, v: LAY[k] }, '*'); }
  document.addEventListener('pointerdown', function (ev) {
    var el = ev.target.closest && ev.target.closest('[data-el]'); if (!el) return; ev.preventDefault(); var k = el.dataset.el; pick(k);
    var v = LAY[k] || {}; d = { k: k, x: ev.clientX, y: ev.clientY, dx: v.dx || 0, dy: v.dy || 0 };
  });
  document.addEventListener('pointermove', function (ev) { if (!d) return; put(d.k, { dx: Math.round((d.dx + (ev.clientX - d.x) * MM) * 2) / 2, dy: Math.round((d.dy + (ev.clientY - d.y) * MM) * 2) / 2 }); send(d.k); });
  document.addEventListener('pointerup', function () { d = null; });
  document.addEventListener('keydown', function (ev) {
    if (!cur || ev.key.indexOf('Arrow') !== 0) return; ev.preventDefault(); var v = LAY[cur] || {}, st = ev.shiftKey ? 5 : .5, dx = v.dx || 0, dy = v.dy || 0;
    if (ev.key === 'ArrowLeft') dx -= st; if (ev.key === 'ArrowRight') dx += st; if (ev.key === 'ArrowUp') dy -= st; if (ev.key === 'ArrowDown') dy += st; put(cur, { dx: dx, dy: dy }); send(cur);
  });
  window.addEventListener('message', function (ev) { var m = ev.data || {}; if (!m.dcEdit) return; if (m.t === 'set') put(m.el, m.v); if (m.t === 'sel') { cur = m.el; [].forEach.call(document.querySelectorAll('[data-el]'), function (el) { el.classList.toggle('sel', el.dataset.el === m.el); }); } });
  var els = []; [].forEach.call(document.querySelectorAll('[data-el]'), function (el) { if (els.indexOf(el.dataset.el) < 0) els.push(el.dataset.el); });
  Object.keys(LAY).forEach(paint); parent.postMessage({ dcEdit: 1, t: 'ready', els: els }, '*');
}
const dcEditScript = LY => '(' + dcEditRuntime.toString() + ')(' + JSON.stringify(LY || {}).replace(/</g, '\\u003c') + ')';
