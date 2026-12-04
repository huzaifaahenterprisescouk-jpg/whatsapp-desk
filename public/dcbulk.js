/* Bulk print (Company report -> "Bulk print"): paste any number of DC numbers (straight from Excel), choose Bill / DC / Address slip and print them all in one go.
   The pages are built with the very same functions as the single Print bill / Print DC / Address slip buttons (dcfile.js: dcDocHtml, dcSlipHtml, dcPaginate),
   so a bulk print looks exactly like printing the DCs one by one: every DC starts on a new page, every company uses its own letterhead. */

const DCB_KINDS = [['bill', 'Bill', 'Sales tax invoice (with prices)'], ['dc', 'DC', 'Delivery challan (no prices)'], ['slip', 'Address slip', 'Carton label, A5 landscape']];
const dcbLast = () => { try { return localStorage.getItem('wd_bulkdoc') || 'bill'; } catch { return 'bill'; } };

// the same helpers the single prints use (dcfile.js keeps them inside the DC window; kept in step with them)
const dcbF2 = v => (Number(v) || 0).toFixed(2);
function dcbRow(it) {
  const qty = Number(it.qty) || 0, price = Number(it.price) || 0, amt = Number(it.amt) || (price && qty ? price * qty : 0), total = Number(it.total) || 0;
  let tv = Number(it.taxv) || 0; if (!tv && total && amt && total > amt) tv = total - amt;
  const tp = it.taxp ? String(it.taxp).replace(/%/g, '').trim() : (amt && tv ? String(Math.round(tv / amt * 100)) : '');
  return { price, amt, tp, tv, total: total || (amt && tv ? amt + tv : 0) };
}
const dcbPct = v => { const x = parseFloat(String(v == null ? '' : v).replace(/[%\s]/g, '')); if (!isFinite(x) || x <= 0) return ''; return String(Math.round((x < 1 ? x * 100 : x) * 100) / 100); };
const dcbSums = rs => rs.reduce((a, r) => ({ qty: a.qty + (Number(r.qty) || 0), amt: a.amt + r.amt, tv: a.tv + r.tv, total: a.total + r.total }), { qty: 0, amt: 0, tv: 0, total: 0 });
const dcbDate = v => { v = String(v || '').trim(); const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v); if (!m) return v; return `${m[3]}-${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[2] - 1]}-${m[1].slice(2)}`; };

// the DC's own row (what the DC header of the single print is made from)
function dcbInfo(r, dc) {
  const det = re => { const x = (r.sheet || r.details || []).find(([k]) => re.test(String(k).trim())); return x ? String(x[1] || '') : ''; };
  return { dc: String(dc || ''), po: r.po || '', pr: r.pr || '', cc: det(/br\.?\s*no|cost\s*code|branch.*code/i), company: r.organization || r.company || '', addr: det(/address|location/i), date: det(/dc\s*date|order\s*date|^date$/i) || r.day || '', invoice: det(/invoice/i), bn: det(/branch\s*name|name\s*of\s*branch/i), rg: det(/^(region|zone)\b/i), cy: det(/^(city|station|destination|town)\b/i), bu: det(/branch\s*unit/i), ct: det(/contact\s*person|^person|^attn|^name$/i), ph: det(/^(contact|phone|mobile|cell|tel)/i) };
}
const dcbHead = (h0, D) => { const hd = (D && D.head) || {}; return { ...h0, date: dcbDate(hd.dt || h0.date), inv: hd.iv || h0.invoice || '', po: D && D.found ? hd.po || '' : hd.po || h0.po || '', pr: D && D.found ? hd.pr || '' : hd.pr || h0.pr || '', cc: hd.cc || h0.cc || '', addr: hd.ad || h0.addr || '', contact: hd.ct || '', phone: hd.ph || '' }; };
function dcbSlipFields(h0, D) {
  const hd = (D && D.head) || {}, up = v => String(v || '').toUpperCase(), addr = hd.ad || h0.addr || '', cy = hd.cy || h0.cy || slipCity(addr) || '';
  const dc = h0.dc || '';
  return { co: 'M/S ' + up(h0.company), ad: addr, bn: hd.bn || h0.bn || '', rg: hd.rg || h0.rg || '', d1: dc, cy: up(cy), d2: dc, bu: hd.bu || h0.bu || '', d3: dc, nmv: hd.ct || h0.ct || '', kh: slipCityCode(cy), phv: hd.ph || h0.ph || '', it: dcSlipItems((D && D.items) || []), bc: hd.cc || h0.cc || '', dn: dc, dt: hd.dt || h0.date || '', po: hd.po || h0.po || '', pr: hd.pr || h0.pr || '' };
}

// the print window's top bar (screen only)
const dcbBar = (title, note, dlg) => `<div class="bar"><span style="flex:0 0 auto">${esc(title)}</span><span style="flex:1;font-weight:500;font-size:12.5px">${esc(note || '')}</span><button class="p" onclick="${dlg ? 'dcPrintDlg()' : 'window.print()'}">Print / Save PDF</button><button onclick="window.close()">Close</button></div>`;

// bill / DC pages: one <section> per DC, each starting on a new page and paginated by dcPaginate (title, headings and footer on every page of every DC)
async function dcbDocsHtml(kind, data) {
  const docs = data.docs || [], infos = docs.map(d => dcbInfo(d.r || {}, d.dc)), LC = {};
  await Promise.all([...new Set(infos.map(i => i.company))].map(async c => { LC[c] = await api('/letterheads/for?company=' + encodeURIComponent(c)).catch(() => ({})); }));
  let css = '', lay = '', title = '';
  const secs = docs.map((d, i) => {
    const D = d.doc || { items: [], head: {} }, h0 = infos[i], h = dcbHead(h0, D);
    const rs = (D.items || []).map(it => { const r = dcbRow(it); return { ...it, ...r, tp: dcbPct(r.tp) }; }), t = dcbSums(rs);
    const P = dcDocHtml(kind, LC[h0.company] || {}, h, rs, t, false, true);
    if (!css) { css = P.css; title = P.title; }
    lay += String(P.lay || '').replace(/\[data-el=/g, `#d${i} [data-el=`);                          // each DC keeps its own letterhead layout
    return `<section class="dcx" id="d${i}" data-bot="${esc(P.bot)}"${i < docs.length - 1 ? ' style="break-after:page;page-break-after:always"' : ''}>${P.table}</section>`;
  });
  const noItems = docs.filter(d => !(d.doc && d.doc.found)).length;
  const note = `${docs.length} DC${docs.length === 1 ? '' : 's'}, one per page${noItems ? ` · ${noItems} without items in the ${kind === 'bill' ? 'bill' : 'DC'} sheet (items of the attached file are used, if any)` : ''}`;
  const script = `${dcPaginate.toString()};window.onload=function(){[].forEach.call(document.querySelectorAll('.dcx'),function(s){var f=s.querySelector('.ft');if(f&&s.dataset.bot)f.style.bottom=s.dataset.bot;try{dcPaginate(s)}catch(x){}});setTimeout(function(){window.print()},600)}`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(`${docs.length} DCs - ${kind === 'bill' ? 'Bills' : 'Delivery Challans'}`)}</title><style>${css}\n${lay}\n@media screen{.dcx+.dcx{border-top:2px dashed #8a9199;margin-top:18px;padding-top:18px}}</style></head><body>${dcbBar(`${docs.length} ${kind === 'bill' ? 'bills' : 'DCs'}`, note)}${secs.join('')}<script>${script}</scr` + `ipt></body></html>`;
}

// address slips: one A5 label per DC, one per page
function dcbSlipsHtml(data) {
  const docs = data.docs || [];
  const fm = data.fmts || {};
  const ps = docs.map(d => { const D = d.doc || { items: [], head: {} }, h0 = dcbInfo(d.r || {}, d.dc), F = dcbSlipFields(h0, D); return d.fid && fm[d.fid] ? dcSlipFmtHtml(F, fm[d.fid], d.slip || null, d.qr || '', d.key, true) : dcSlipHtml(F, d.slip || null, d.qr || '', d.key, true); });
  const sl = ps.map((p, i) => i < ps.length - 1 ? p.sl.replace(/^<div class="(sl|sf)"/, '<div class="$1 pb"') : p.sl).join('');
  const css = [...new Set(ps.map(p => p.css))].join('\n');
  const noAddr = docs.filter((d, i) => !(dcbSlipFields(dcbInfo(d.r || {}, d.dc), d.doc || {}).bn)).length;
  const note = `${docs.length} slip${docs.length === 1 ? '' : 's'}, one per page${noAddr ? ` · ${noAddr} without a branch name (check the branch list in DC items sync)` : ''} · click any box to edit it for this printout`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(docs.length + ' DCs - Address slips')}</title><style>${css}\n@media print{.sl.pb,.sf.pb{break-after:page;page-break-after:always}}@media screen{.sl,.sf{margin:0 auto 26px!important}}</style></head><body>${dcbBar(`${docs.length} address slips`, note, true)}${sl}<script>${dcPrintDlg.toString()};window.onload=function(){setTimeout(dcPrintDlg,500)}</scr` + `ipt></body></html>`;
}

// ---------- the window ----------
function dcBulkModal(preset) {
  let kind = dcbLast(), info = null, tm = 0, seq = 0;
  const noun = k => ({ bill: 'bill', dc: 'DC', slip: 'address slip' })[k];
  modal(`<h3>Bulk print</h3><p class="hint" style="margin:-8px 0 12px">Paste the DC numbers (one per line, or separated by spaces / commas: copy a column straight from Excel). Every DC is printed on its own page.</p>
    <div class="field"><label>DC numbers</label><textarea id="bp-t" rows="7" placeholder="63831&#10;63832&#10;63833" style="width:100%;font-family:inherit;font-size:14px"></textarea></div>
    <div class="field" style="margin-top:4px"><label>Print</label><div class="row" id="bp-k" style="gap:8px;flex-wrap:wrap">${DCB_KINDS.map(([k, l, d]) => `<button type="button" class="btn" data-k="${k}" title="${esc(d)}" style="flex:1;min-width:110px">${esc(l)}</button>`).join('')}</div><div class="hint" id="bp-kd" style="margin-top:4px"></div></div>
    <div id="bp-r" class="hint" style="min-height:44px;margin:8px 0 4px"></div>
    <div class="acts"><button class="btn" id="bp-x">Cancel</button><button class="btn primary" id="bp-ok" disabled>Print</button></div>`, (bg, close) => {
    const T = $('#bp-t', bg), OK = $('#bp-ok', bg), RS = $('#bp-r', bg);
    const paint = () => { $('#bp-k', bg).querySelectorAll('button').forEach(b => { const on = b.dataset.k === kind; b.classList.toggle('primary', on); }); $('#bp-kd', bg).textContent = (DCB_KINDS.find(x => x[0] === kind) || [])[2] || ''; const n = info ? info.found.length : 0; OK.textContent = n ? `Print ${n} ${noun(kind)}${n === 1 ? '' : 's'}` : 'Print'; OK.disabled = !n; };
    const check = async () => {
      const txt = T.value.trim(), my = ++seq; if (!txt) { info = null; RS.innerHTML = ''; return paint(); }
      RS.textContent = 'Checking…';
      try { const r = await api('/pofollow/bulk', { method: 'POST', body: { dcs: txt, doc: kind, check: true } }); if (my !== seq) return; info = r;
        const cos = {}; for (const f of r.found) cos[f.company || '—'] = (cos[f.company || '—'] || 0) + 1;
        RS.innerHTML = `<div><b style="color:var(--brand)">${r.found.length}</b> DC${r.found.length === 1 ? '' : 's'} found${r.found.length ? ' · ' + Object.entries(cos).map(([c, n]) => `${esc(c)} ${n}`).join(' · ') : ''}</div>${r.missing.length ? `<div style="color:var(--amber)">Not found (${r.missing.length}): ${esc(r.missing.slice(0, 30).join(', '))}${r.missing.length > 30 ? ' …' : ''}</div>` : ''}${r.denied.length ? `<div style="color:var(--red)">Not yours (${r.denied.length}): ${esc(r.denied.slice(0, 20).join(', '))}</div>` : ''}`;
      } catch (e) { if (my !== seq) return; info = null; RS.innerHTML = `<span style="color:var(--red)">${esc(e.message)}</span>`; }
      paint();
    };
    $('#bp-k', bg).onclick = ev => { const b = ev.target.closest('[data-k]'); if (!b) return; kind = b.dataset.k; try { localStorage.setItem('wd_bulkdoc', kind); } catch { /* not kept */ } paint(); };
    T.oninput = () => { clearTimeout(tm); tm = setTimeout(check, 350); };
    $('#bp-x', bg).onclick = close;
    OK.onclick = async () => {
      if (!info || !info.found.length) return;
      const w = (window.printHost ? printHost().w : window.open('', '_blank')); if (!w) return toast('Could not open the print preview', true);
      w.document.write('<p style="font:14px Arial;padding:24px">Preparing ' + info.found.length + ' ' + noun(kind) + (info.found.length === 1 ? '' : 's') + '…</p>');
      OK.disabled = true; OK.textContent = 'Preparing…';
      try {
        const data = await api('/pofollow/bulk', { method: 'POST', body: { dcs: T.value, doc: kind } });
        if (!(data.docs || []).length) throw new Error('No DC to print.');
        const html = kind === 'slip' ? dcbSlipsHtml(data) : await dcbDocsHtml(kind, data);
        w.document.open(); w.document.write(html); w.document.close(); close();
      } catch (e) { try { w.close(); } catch { /* already closed */ } toast(e.message, true); paint(); }
    };
    if (preset) { T.value = preset; check(); } paint(); T.focus();
  });
}
