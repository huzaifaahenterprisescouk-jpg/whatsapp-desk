/* E-mail → "Bulk mail": an Excel-like sheet of people (name, phone, Gmail) for the team, bulk mail / bulk forward (every person gets their OWN mail),
   and a Responses tab: replies and returned mails of those people appear here; click one to open it and answer. */
const BK_F = ['name', 'contact', 'phone', 'ptcl', 'email', 'f1', 'f2', 'f3', 'note'];   // the columns of a sheet, in order (same as the company follow-up sheet)
const BK = { sheets: [], sheet: null, tab: 'sheet', sel: new Set(), q: '', timer: 0, k: 0, mode: 'mail', fwd: null, files: [], camp: null, poll: 0, resp: { items: [], unseen: 0 } };
const bkNew = r => ({ _k: 'k' + (++BK.k), id: '', name: '', contact: '', phone: '', ptcl: '', email: '', f1: '', f2: '', f3: '', note: '', ...(r || {}) });
const bkOkMail = e => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(String(e || '').trim());
const bkAgo = s => { const t = Date.parse(s); if (!t) return ''; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : new Date(t).toLocaleDateString(); };
async function bkBadge() { try { const r = await api('/bulk/responses'); BK.resp = r; S.bulkUnseen = r.unseen; const b = $('#gbulk .bkn'); if (b) { b.textContent = r.unseen || ''; b.hidden = !r.unseen; } } catch { } }
window.bulkOpen = async function (pre) {
  BK.mode = pre && pre.fwd ? 'fwd' : 'mail'; BK.fwd = pre && pre.fwd ? { ...pre.fwd, title: pre.title || '' } : null; BK.fwdLoad = null; BK.tab = pre && pre.fwd ? 'send' : 'sheet'; BK.files = []; BK.camp = null;
  const bg = modal(`<div id="bkroot"><div class="hint" style="padding:30px;text-align:center">Loading…</div></div>`, (bg, close) => { bg._close = close; });   // the window opens at once, the data follows
  const md = bg.querySelector('.modal'); md.style.cssText = 'width:min(1180px,96vw);max-width:none;height:90vh;display:flex;flex-direction:column;padding:16px 18px';
  const done = () => { clearInterval(BK.poll); clearTimeout(BK.timer); bkFlush(); bkBadge(); };
  new MutationObserver((_, ob) => { if (!document.body.contains(bg)) { done(); ob.disconnect(); } }).observe(document.body, { childList: true });
  try {
    BK.sheets = (await api('/bulk/sheets')).sheets; if (!BK.sheets.length) BK.sheets = [(await api('/bulk/sheets', { method: 'POST', body: { name: 'My contacts' } }))];
    await bkLoad(BK.sheet && BK.sheets.find(s => s.id === BK.sheet.id) ? BK.sheet.id : BK.sheets[0].id);
  } catch (e) { toast(e.message, true); bg.remove(); return; }
  bkDraw(bg);
  BK.poll = setInterval(async () => { if (!document.body.contains(bg)) return; if (BK.tab === 'resp') bkResp(bg); else { await bkBadge(); const rb = $('#bkrb', bg); if (rb) rb.textContent = BK.resp.unseen || ''; } if (BK.camp) bkCamp(bg); }, 8000);
};
async function bkLoad(id) { const s = await api('/bulk/sheets/' + id); BK.sheet = { ...s, rows: s.rows.map(r => bkNew(r)) }; if (!BK.sheet.rows.length) BK.sheet.rows = [bkNew(), bkNew(), bkNew()]; BK.sel = new Set(); BK.dirty = false; }
function bkDraw(bg) {
  const s = BK.sheet, root = $('#bkroot', bg);
  root.innerHTML = `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px"><h3 style="margin:0;flex:1;min-width:150px">${ic('mail')} Bulk mail</h3>
    <div class="seg" id="bktabs">${[['sheet', 'Sheet'], ['send', 'Send mail'], ['resp', 'Responses']].map(([k, l]) => `<button data-t="${k}" class="${BK.tab === k ? 'on' : ''}">${l}${k === 'resp' ? ` <span class="pill" id="bkrb" style="background:#f59e0b;color:#2b1700;margin-left:4px">${BK.resp.unseen || ''}</span>` : ''}</button>`).join('')}</div>
    <button class="btn sm" id="bkx">Close</button></div>
   <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px"><select id="bksh">${BK.sheets.map(x => `<option value="${x.id}" ${x.id === s.id ? 'selected' : ''}>${esc(x.name)} (${x.count})${x.shared ? ' · shared' : ''}${x.mine ? '' : ' · ' + esc(x.ownerName || '')}</option>`).join('')}</select>
    <button class="btn sm" id="bksn">+ New sheet</button><button class="btn sm" id="bksr">Rename</button>
    <label class="hint" style="display:flex;align-items:center;gap:5px"><input type="checkbox" id="bksg" ${s.shared ? 'checked' : ''} ${s.mine ? '' : 'disabled'}> Whole team can see and edit this sheet</label>
    <button class="btn sm danger" id="bksd" ${s.mine ? '' : 'disabled'}>Delete sheet</button><span class="hint" id="bksave" style="margin-left:auto"></span></div>
   <div id="bkbody" style="flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden"></div>`;
  $('#bkx', bg).onclick = () => bg._close();
  $('#bktabs', bg).onclick = e => { const b = e.target.closest('button'); if (!b) return; BK.tab = b.dataset.t; $$('#bktabs button', bg).forEach(x => x.classList.toggle('on', x === b)); bkTab(bg); };
  $('#bksh', bg).onchange = async e => { await bkFlush(); await bkLoad(e.target.value); bkDraw(bg); };
  $('#bksn', bg).onclick = async () => { const n = prompt('Name of the new sheet', 'New sheet'); if (!n) return; await bkFlush(); try { const s2 = await api('/bulk/sheets', { method: 'POST', body: { name: n } }); BK.sheets = (await api('/bulk/sheets')).sheets; await bkLoad(s2.id); bkDraw(bg); } catch (er) { toast(er.message, true); } };
  $('#bksr', bg).onclick = async () => { const n = prompt('Sheet name', s.name); if (!n) return; try { await api('/bulk/sheets', { method: 'POST', body: { id: s.id, name: n } }); BK.sheets = (await api('/bulk/sheets')).sheets; s.name = n; bkDraw(bg); } catch (er) { toast(er.message, true); } };
  $('#bksg', bg).onchange = async e => { try { await api('/bulk/sheets', { method: 'POST', body: { id: s.id, shared: e.target.checked } }); BK.sheets = (await api('/bulk/sheets')).sheets; s.shared = e.target.checked; toast(e.target.checked ? 'The team can now use this sheet' : 'Only you can use this sheet'); bkDraw(bg); } catch (er) { toast(er.message, true); } };
  $('#bksd', bg).onclick = async () => { if (!confirm('Delete the sheet "' + s.name + '" and all its people?')) return; try { await api('/bulk/sheets/' + s.id, { method: 'DELETE' }); BK.sheets = (await api('/bulk/sheets')).sheets; if (!BK.sheets.length) BK.sheets = [await api('/bulk/sheets', { method: 'POST', body: { name: 'My contacts' } })]; await bkLoad(BK.sheets[0].id); bkDraw(bg); } catch (er) { toast(er.message, true); } };
  bkTab(bg);
}
function bkTab(bg) { const b = $('#bkbody', bg); if (BK.tab === 'sheet') bkSheet(bg); else if (BK.tab === 'send') bkSend(bg); else bkResp(bg); }
// ---- saving ----
function bkDirty(bg) { BK.dirty = true; clearTimeout(BK.timer); const el = $('#bksave', bg); if (el) el.textContent = 'Saving…'; BK.timer = setTimeout(() => bkFlush(bg), 900); }
async function bkFlush(bg) {
  clearTimeout(BK.timer); BK.timer = 0; const s = BK.sheet; if (!s || !BK.dirty) return; BK.dirty = false; const rows = s.rows.filter(r => BK_F.some(k => r[k])); const el = bg ? $('#bksave', bg) : $('#bksave');
  try { const r = await api('/bulk/sheets', { method: 'POST', body: { id: s.id, rows: rows.map(x => { const o = { id: x.id }; BK_F.forEach(k => { o[k] = x[k]; }); return o; }) } }); rows.forEach((x, i) => { if (r.rows[i]) { x.id = r.rows[i].id; } }); if (el) el.textContent = 'Saved'; return r; } catch (e) { BK.dirty = true; if (el) el.textContent = 'Not saved: ' + e.message; }
}
// ---- sheet tab ----
function bkSheet(bg) {
  const s = BK.sheet, body = $('#bkbody', bg), COLS = BK_F, HEAD = ['Company / Name', 'Contact person', 'Mobile', 'Ptcl', 'Email', '1st follow up', '2nd follow up', '3rd follow up', 'Note'], WID = [190, 150, 130, 120, 220, 140, 140, 140, 150];
  body.innerHTML = `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px"><button class="btn sm primary" id="bkadd">+ Add row</button><button class="btn sm" id="bkimp">Import Excel / CSV</button><input type="file" id="bkfile" accept=".xlsx,.csv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden>
    <button class="btn sm danger" id="bkdel">Delete ticked</button><input type="search" id="bkq" placeholder="Search" value="${esc(BK.q)}" style="width:200px"><span class="hint" id="bkcnt"></span>
    <span class="hint" style="flex:1;text-align:right">Tip: copy cells in Excel (Company, Contact person, Mobile, Ptcl, Email, follow-ups) and paste into the first cell, or use Import. Tab / Enter / arrows move like Excel.</span></div>
   <div style="flex:1;min-height:0;overflow:auto;border:1px solid var(--line);border-radius:10px"><table class="tbl" id="bkt" style="width:100%;min-width:1400px;border-collapse:separate;border-spacing:0"><thead style="position:sticky;top:0;z-index:2;background:var(--surface)"><tr><th style="width:34px"><input type="checkbox" id="bkall"></th><th style="width:40px">#</th>${HEAD.map((h, i) => `<th style="min-width:${WID[i]}px;text-align:left">${h}</th>`).join('')}<th style="width:210px">Last mail · response</th></tr></thead><tbody></tbody></table></div>`;
  const tb = $('tbody', body), match = r => !BK.q || BK_F.map(k => r[k]).join(' ').toLowerCase().includes(BK.q.toLowerCase());
  const stat = r => { if (!r.status) return '<span class="hint">—</span>'; const P = { sent: ['Sent', ''], failed: ['Failed', 'color:var(--red)'], queued: ['Waiting', ''], sending: ['Sending…', ''], replied: [r.reply && r.reply.auto ? 'Auto-reply' : 'Replied ✓', 'background:#d1fae5;color:#065f46'], bounced: ['Returned ✗', 'background:#fee2e2;color:#991b1b'] }[r.status] || [r.status, '']; return `<button class="pill bkst" data-k="${r._k}" style="${P[1]};cursor:${r.reply || r.bounce ? 'pointer' : 'default'}" title="${esc(r.error || (r.reply ? r.reply.snippet : r.bounce ? r.bounce.snippet : r.subject) || '')}">${P[0]}</button>${r.reply || r.bounce ? '' : `<span class="hint" title="${esc(r.subject)}"> ${esc(String(r.subject || '').slice(0, 18))}</span>`}`; };
  const cell = (r, c) => `<td style="padding:0"><input class="bkc" data-c="${c}" value="${esc(r[c])}" style="width:100%;border:0;border-radius:0;background:transparent;padding:8px 8px;${c === 'email' && r.email && !bkOkMail(r.email) ? 'color:var(--red);' : ''}" ${c === 'email' ? 'inputmode="email"' : ''}></td>`;
  const draw = () => { const rows = s.rows.filter(match); tb.innerHTML = rows.map(r => `<tr data-k="${r._k}"><td><input type="checkbox" class="bkck" ${BK.sel.has(r._k) ? 'checked' : ''}></td><td class="hint">${s.rows.indexOf(r) + 1}</td>${COLS.map(c => cell(r, c)).join('')}<td>${stat(r)}</td></tr>`).join('') || '<tr><td colspan="13" class="hint" style="padding:14px">No rows.</td></tr>'; $('#bkcnt', body).textContent = `${s.rows.filter(r => r.email).length} with e-mail · ${BK.sel.size} ticked`; $('#bkall', body).checked = rows.length > 0 && rows.every(r => BK.sel.has(r._k)); };
  draw();
  const rowOf = el => s.rows.find(r => r._k === el.closest('tr').dataset.k);
  tb.oninput = e => { const i = e.target.closest('.bkc'); if (!i) return; const r = rowOf(i); r[i.dataset.c] = i.value; if (i.dataset.c === 'email') i.style.color = i.value && !bkOkMail(i.value) ? 'var(--red)' : ''; bkDirty(bg); $('#bkcnt', body).textContent = `${s.rows.filter(x => x.email).length} with e-mail · ${BK.sel.size} ticked`; };
  tb.onchange = e => { const c = e.target.closest('.bkck'); if (!c) return; const r = rowOf(c); c.checked ? BK.sel.add(r._k) : BK.sel.delete(r._k); draw(); };
  $('#bkall', body).onchange = e => { s.rows.filter(match).forEach(r => e.target.checked ? BK.sel.add(r._k) : BK.sel.delete(r._k)); draw(); };
  tb.onclick = async e => { const b = e.target.closest('.bkst'); if (!b) return; const r = s.rows.find(x => x._k === b.dataset.k), x = r.reply || r.bounce; if (x) bkOpenThread(bg, x.threadId, '', r); };
  const focusCell = (tr, c) => { const el = tr && tr.querySelector(`.bkc[data-c="${c}"]`); if (el) { el.focus(); el.select(); } };
  tb.onkeydown = e => { const i = e.target.closest('.bkc'); if (!i) return; const tr = i.closest('tr'), ci = COLS.indexOf(i.dataset.c);
    if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); let nx = tr.nextElementSibling; if (!nx && e.key === 'Enter') { s.rows.push(bkNew()); draw(); nx = tb.lastElementChild; } focusCell(nx, i.dataset.c); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focusCell(tr.previousElementSibling, i.dataset.c); }
    else if (e.key === 'Tab') { e.preventDefault(); const n = ci + (e.shiftKey ? -1 : 1); if (n >= 0 && n < COLS.length) focusCell(tr, COLS[n]); else focusCell(e.shiftKey ? tr.previousElementSibling : tr.nextElementSibling, COLS[e.shiftKey ? COLS.length - 1 : 0]); } };
  tb.onpaste = e => { const i = e.target.closest('.bkc'); if (!i) return; const txt = (e.clipboardData || window.clipboardData).getData('text'); if (!/[\t\n]/.test(txt.replace(/\n$/, ''))) return; e.preventDefault();
    const lines = txt.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(l => l.split('\t')), r0 = s.rows.indexOf(rowOf(i)), c0 = COLS.indexOf(i.dataset.c);
    // pasted a header row (Name / Phone / Gmail)? skip it
    if (lines[0].some(x => /^(company|name|contact|phone|mobile|ptcl|e-?mail|gmail)/i.test(x.trim())) && !lines[0].some(x => bkOkMail(x.trim()))) lines.shift();
    lines.forEach((cells, li) => { while (s.rows.length <= r0 + li) s.rows.push(bkNew()); const r = s.rows[r0 + li]; cells.forEach((v, ci) => { const c = COLS[c0 + ci]; if (c) r[c] = v.trim(); }); });
    draw(); bkDirty(bg); toast(lines.length + ' row(s) pasted'); };
  $('#bkadd', body).onclick = () => { s.rows.push(bkNew()); draw(); const l = tb.lastElementChild; l && l.querySelector('.bkc').focus(); l && l.scrollIntoView({ block: 'nearest' }); };
  $('#bkdel', body).onclick = () => { if (!BK.sel.size) return toast('Tick the rows to delete first', true); if (!confirm('Delete ' + BK.sel.size + ' row(s)?')) return; s.rows = s.rows.filter(r => !BK.sel.has(r._k)); BK.sel.clear(); if (!s.rows.length) s.rows.push(bkNew()); draw(); bkDirty(bg); };
  $('#bkq', body).oninput = e => { BK.q = e.target.value; draw(); };
  $('#bkimp', body).onclick = () => $('#bkfile', body).click();
  $('#bkfile', body).onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; let rows;
    try {
      if (/\.xlsx?$/i.test(f.name) || /spreadsheetml|ms-excel/.test(f.type)) {   // a real Excel file: read it on the server
        if (/\.xls$/i.test(f.name)) return toast('Old .xls files cannot be read: in Excel use Save As → .xlsx or CSV, then import again.', true);
        const b64 = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(f); });
        toast('Reading the Excel file…'); rows = (await api('/bulk/parse', { method: 'POST', body: { b64 } })).rows;
      } else {
        const txt = await f.text(); if (/\u0000|\ufffd{3,}/.test(txt.slice(0, 2000))) return toast('This file is not plain text. For Excel files choose the .xlsx file itself, or save it as CSV first.', true);
        const first = txt.split('\n')[0], sep = first.includes('\t') ? '\t' : first.includes(';') && !first.includes(',') ? ';' : ',';
        const out = []; let row = [], cur = '', q = false; for (let k = 0; k < txt.length; k++) { const ch = txt[k]; if (q) { if (ch === '"' && txt[k + 1] === '"') { cur += '"'; k++; } else if (ch === '"') q = false; else cur += ch; } else if (ch === '"') q = true; else if (ch === sep) { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur); out.push(row); row = []; cur = ''; } else if (ch !== '\r') cur += ch; } row.push(cur); out.push(row); rows = out;
      }
    } catch (er) { return toast(er.message, true); }
    rows = (rows || []).map(r => r.map(x => String(x == null ? '' : x).replace(/^\uFEFF/, '').trim())).filter(r => r.some(x => x));
    if (!rows.length) return toast('The file has no rows.', true);
    let idx = { name: 0, contact: -1, phone: 1, ptcl: -1, email: 2, f1: -1, f2: -1, f3: -1, note: 3 }; const h = rows[0].map(x => x.toLowerCase());
    if (h.some(x => /company|name|phone|mobile|mail|contact|cell|ptcl|follow/.test(x)) && !h.some(x => bkOkMail(x))) {
      rows.shift(); const used = new Set(), f2 = (...res) => { for (const re of res) { const i = h.findIndex((x, j) => !used.has(j) && re.test(x)); if (i >= 0) { used.add(i); return i; } } return -1; };
      idx = { f1: f2(/1st|first.*follow|follow.*1/), f2: f2(/2nd|second.*follow|follow.*2/), f3: f2(/3rd|third.*follow|follow.*3/), email: f2(/e-?mail|gmail/), ptcl: f2(/ptcl|landline|telephone|tel\b|office/), phone: f2(/mobile|cell|whatsapp|phone|number/), contact: f2(/contact|person|attn|attention/), name: f2(/company|organi[sz]ation|firm|hospital|shop|^name/, /name/), note: f2(/note|remark|city|comment/) };
      if (idx.name < 0 && idx.contact >= 0) { idx.name = idx.contact; idx.contact = -1; }
    }
    else if (rows[0].some(bkOkMail)) { const ei = rows[0].findIndex(bkOkMail); idx = { name: ei === 0 ? 1 : 0, contact: -1, phone: -1, ptcl: -1, email: ei, f1: -1, f2: -1, f3: -1, note: -1 }; }   // no header: find the column that holds the addresses
    if (s.rows.length <= 3 && s.rows.every(r => !BK_F.some(k => r[k]))) s.rows = []; let add = 0, multi = 0;
    for (const c of rows) {
      const r = bkNew(); for (const k of COLS) if (idx[k] >= 0 && c[idx[k]] !== undefined) r[k] = c[idx[k]];
      const em = String(r.email || '').match(/[^\s@,;<>()\/]+@[^\s@,;<>()\/]+\.[^\s@,;<>()\/]{2,}/g);   // a cell with several addresses: the first one is used, the others go to Note
      if (em) { r.email = em[0].toLowerCase(); if (em.length > 1) { multi++; r.note = (r.note ? r.note + ' · ' : '') + 'Other: ' + em.slice(1).join(', '); } }
      if (r.name || r.email || r.phone || r.contact || r.ptcl) { s.rows.push(r); add++; }
    }
    draw(); bkDirty(bg); toast(add + ' rows imported' + (rows.length - add > 0 ? ' · ' + (rows.length - add) + ' empty skipped' : '') + (multi ? ' · ' + multi + ' with several e-mails (first one used, others in Note)' : ''));
  };
}
// open a response in the Mail section, ready to answer
async function bkOpenThread(bg, threadId, mode, row) {
  try { if (row && row.campaignId) api('/bulk/seen', { method: 'POST', body: { campaignId: row.campaignId, rowId: row.id } }).catch(() => { }); await bkFlush(bg); bg._close();
    if (S.view !== 'mail') { const b = document.querySelector('.nav button[data-v="mail"]'); if (b) b.click(); else { S.view = 'mail'; location.hash = 'mail'; } await new Promise(r => setTimeout(r, 700)); }
    S.mail.folder = 'inbox'; S.mail.q = ''; await openMail(threadId); bkBadge();
  } catch (e) { toast(e.message, true); }
}
// ---- send tab ----
async function bkSend(bg) {
  if (BK.mode === 'fwd' && BK.fwd && (!BK.fwdLoad || BK.fwdLoad.threadId !== BK.fwd.threadId)) {
    $('#bkbody', bg).innerHTML = '<div class="hint" style="padding:20px">Loading the mail…</div>';
    try { const rr = await api('/mailbox/' + BK.fwd.threadId); const ms = rr.mails || []; const m = ms.find(x => x.id === BK.fwd.mid) || ms[ms.length - 1]; if (!m) throw new Error('That mail has no messages.'); BK.fwd.mid = m.id; BK.fwdLoad = { threadId: BK.fwd.threadId, mails: ms, subject: BK.fwd.title }; BK.fwdHtml = null; BK.fwdKeep = null; }
    catch (e) { toast(e.message, true); BK.fwd = null; BK.fwdLoad = null; }
  }
  const s = BK.sheet, body = $('#bkbody', bg), picked = s.rows.filter(r => BK.sel.has(r._k)), ok = picked.filter(r => bkOkMail(r.email)), accs = S.mail.accounts || [];
  const fw = BK.fwd, canF = typeof canFwd === 'function' ? canFwd() : true, FL = BK.mode === 'fwd' && fw && BK.fwdLoad ? BK.fwdLoad : null, fm = FL ? FL.mails.find(x => x.id === fw.mid) || FL.mails[FL.mails.length - 1] : null, ffiles = fm ? (fm.files || []).filter(f => !f.inline) : [];
  if (fm && BK.fwdHtml == null) BK.fwdHtml = `<br><br><div class="fwdwrap"><div class="fwdh">---------- Forwarded message ---------<br>From: ${esc(nameOf(fm.from))} &lt;${esc(fm.from.email)}&gt;<br>Date: ${new Date(fm.date).toLocaleString()}<br>Subject: ${esc(fm.subject || FL.subject || '')}<br>To: ${addrList(fm.to)}</div><br><blockquote>${esc((fm.text || '').slice(0, 20000)).replace(/\n/g, '<br>')}</blockquote></div>`;
  if (fm && !BK.fwdKeep) BK.fwdKeep = new Set(ffiles.map(f => f.i));
  body.style.overflow = 'auto';
  body.innerHTML = `<div class="notice" style="margin-bottom:10px">${picked.length ? `<b>${ok.length}</b> people ticked in the sheet${picked.length - ok.length ? ` · <b>${picked.length - ok.length}</b> skipped (no valid e-mail)` : ''}. Every person gets their <b>own separate mail</b>: nobody sees the other addresses.` : 'Go to the <b>Sheet</b> tab and tick the people first.'}</div>
   <div class="seg" id="bkmode" style="margin-bottom:10px"><button data-m="mail" class="${BK.mode === 'mail' ? 'on' : ''}">Write a new mail</button>${canF ? `<button data-m="fwd" class="${BK.mode === 'fwd' ? 'on' : ''}">Forward an existing mail</button>` : ''}</div>
   <div class="grid" style="display:grid;grid-template-columns:${accs.length > 1 ? '1fr 1fr' : '1fr'};gap:10px">
    ${accs.length > 1 ? `<div class="field"><label>Send from</label><select id="bkfrom">${accs.map(a => `<option value="${a.id}" ${a.id === S.mail.defAcc ? 'selected' : ''}>${esc(a.label || a.user)}</option>`).join('')}</select></div>` : ''}
    <div class="field"><label>Subject ${BK.mode === 'fwd' ? '<small class="hint">(empty = same as the mail)</small>' : ''}</label><input id="bksub" placeholder="${BK.mode === 'fwd' ? 'Fwd: …' : 'Subject'}"></div></div>
   ${BK.mode === 'fwd' ? `<div class="field"><label>Mail to forward</label>${fw ? `<div style="display:flex;gap:8px;align-items:center"><b style="flex:1;min-width:0">${esc(fw.title || fw.threadId)}</b>${FL && FL.mails.length > 1 ? `<select id="bkfm" style="width:auto;max-width:300px">${FL.mails.map((x, i) => `<option value="${x.id}" ${fm && x.id === fm.id ? 'selected' : ''}>${i + 1}. ${esc(nameOf(x.from))} · ${esc(new Date(x.date).toLocaleDateString())}</option>`).join('')}</select>` : ''}<button class="btn sm" id="bkfwc">Change</button></div>` : `<input type="search" id="bkfq" placeholder="Search your mails by subject or sender"><div id="bkfl" style="max-height:170px;overflow:auto;border:1px solid var(--line);border-radius:8px;margin-top:6px"></div>`}</div>` : ''}
   ${FL ? `<div class="field"><label>The mail that will be forwarded — write above it, change or delete anything <small class="hint">· {name} {first} {contact} {phone} are filled in for each person</small></label>
     <div id="bkfwd" class="rte-ed" contenteditable="true" spellcheck="true" style="min-height:300px;max-height:46vh;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:14px 16px;background:var(--surface)" data-ph="Dear {name},">${BK.fwdHtml}</div></div>
     <div class="field"><label>Attachments of this mail <small class="hint">(untick to leave one out)</small></label>${ffiles.length ? ffiles.map(f => `<label class="fchk" style="display:flex;gap:8px;align-items:center;padding:4px 0"><input type="checkbox" data-fk="${f.i}" ${BK.fwdKeep.has(f.i) ? 'checked' : ''}> ${ic('clip')} <span>${esc(f.name || f.filename || 'file')}</span> <span class="hint">${f.size ? Math.round(f.size / 1024) + ' KB' : ''}</span></label>`).join('') : '<div class="hint">This mail has no attachments.</div>'}</div>` : BK.mode === 'fwd' ? '' : `<div class="field"><label>Message <small class="hint">— {name} {first} {phone} are filled in for each person</small></label><textarea id="bktxt" rows="9" placeholder="Dear {name},"></textarea></div>`}
   <div class="field"><label>${FL ? 'More attachments' : 'Attachments'}</label><div id="bkfiles" class="hint"></div><input type="file" id="bkfi" multiple hidden><button class="btn sm" id="bkatt" style="width:auto;display:inline-flex">Attach files</button></div>
   <label class="hint" style="display:flex;gap:6px;align-items:center;margin:2px 0 8px"><input type="checkbox" id="bkmark" ${BK.mark === false ? '' : 'checked'}> After sending, write "Mail sent &lt;date&gt;" in the next empty follow-up column (1st / 2nd / 3rd) of each person in the sheet</label>
   <div style="display:flex;gap:10px;align-items:center;margin-top:6px;flex-wrap:wrap"><button class="btn primary" id="bkgo" style="width:auto;flex:none" ${ok.length ? '' : 'disabled'}>Send to ${ok.length} ${ok.length === 1 ? 'person' : 'people'}</button><span class="hint">Mails go out one by one (about one per second) so the mail server does not block you.</span></div>
   <div id="bkcamp" style="margin-top:14px"></div>`;
  const drawF = () => { $('#bkfiles', body).innerHTML = BK.files.map((f, i) => `<span class="pill">${esc(f.filename)} <a data-i="${i}" style="cursor:pointer">✕</a></span>`).join(' ') || 'None'; }; drawF();
  $('#bkfiles', body).onclick = e => { const a = e.target.closest('[data-i]'); if (a) { BK.files.splice(+a.dataset.i, 1); drawF(); } };
  $('#bkatt', body).onclick = () => $('#bkfi', body).click(); $('#bkfi', body).onchange = async e => { BK.files.push(...await mailTakeFiles(e.target.files)); e.target.value = ''; drawF(); };
  $('#bkmode', body).onclick = e => { const b = e.target.closest('button'); if (!b) return; BK.mode = b.dataset.m; bkSend(bg); };
  if ($('#bkfwc', body)) $('#bkfwc', body).onclick = () => { BK.fwd = null; BK.fwdLoad = null; BK.fwdHtml = null; bkSend(bg); };
  if ($('#bkfm', body)) $('#bkfm', body).onchange = e => { BK.fwd.mid = e.target.value; BK.fwdHtml = null; BK.fwdKeep = null; bkSend(bg); };
  if ($('#bkfwd', body)) $('#bkfwd', body).oninput = e => { BK.fwdHtml = e.target.innerHTML; };
  body.querySelectorAll('[data-fk]').forEach(c => c.onchange = () => { c.checked ? BK.fwdKeep.add(+c.dataset.fk) : BK.fwdKeep.delete(+c.dataset.fk); });
  if ($('#bkfl', body)) { const dr = () => { const k = ($('#bkfq', body).value || '').toLowerCase(), l = (S.mail.threads || []).filter(t => !t.trashed && !t.spam && (!k || (t.subject + ' ' + t.who + ' ' + t.whoEmail).toLowerCase().includes(k))).slice(0, 40); $('#bkfl', body).innerHTML = l.map(t => `<div class="bkfi" data-id="${t.id}" style="padding:7px 10px;border-bottom:1px solid var(--line);cursor:pointer"><b>${esc(t.subject || '(no subject)')}</b> <span class="hint">· ${esc(t.who || '')}</span></div>`).join('') || '<div class="hint" style="padding:8px">No mail found.</div>'; }; dr(); $('#bkfq', body).oninput = dr;
    $('#bkfl', body).onclick = e => { const d = e.target.closest('.bkfi'); if (!d) return; const t = S.mail.threads.find(x => x.id === d.dataset.id); BK.fwd = { threadId: t.id, mid: '', title: t.subject || t.who }; BK.fwdLoad = null; bkSend(bg); }; }
  $('#bkgo', body).onclick = async e => {
    if (BK.mode === 'fwd' && !BK.fwd) return toast('Choose the mail to forward', true);
    const sub = $('#bksub', body).value.trim(), ed = $('#bkfwd', body), txt = ed ? ed.innerText : $('#bktxt', body).value; if (BK.mode === 'mail' && (!sub || !txt.trim())) return toast('Write the subject and the message', true);
    if (!confirm(`Send ${BK.mode === 'fwd' ? 'the forwarded mail' : 'this mail'} to ${ok.length} ${ok.length === 1 ? 'person' : 'people'}, each as a separate mail?`)) return;
    e.target.disabled = true; await bkFlush(bg); const ids = ok.map(r => r.id).filter(Boolean); if (ids.length < ok.length) { e.target.disabled = false; return toast('Saving the sheet failed, try again', true); }
    try { BK.camp = await api('/bulk/send', { method: 'POST', body: { sheetId: s.id, rowIds: ids, mode: BK.mode, subject: sub, text: txt, accountId: $('#bkfrom', body) ? $('#bkfrom', body).value : '', fwd: BK.mode === 'fwd' ? { threadId: BK.fwd.threadId, mid: BK.fwd.mid } : undefined, html: ed ? ed.innerHTML : undefined, keep: ed ? [...BK.fwdKeep] : undefined, attachments: BK.files, markFollow: $('#bkmark', body) ? $('#bkmark', body).checked : true } }); BK.mark = $('#bkmark', body) ? $('#bkmark', body).checked : true; BK.files = []; bkCamp(bg); } catch (er) { toast(er.message, true); e.target.disabled = false; }
  };
  if (BK.camp) bkCamp(bg);
}
async function bkCamp(bg) {
  const el = $('#bkcamp', bg); if (!el || !BK.camp) return;
  try { const c = await api('/bulk/campaigns/' + BK.camp.id), was = BK.camp.state; BK.camp = c; if (BK.markDone !== c.id && !(c.state === 'running' || c.state === 'stopping') && c.sent) { BK.markDone = c.id; if (BK.mark !== false && BK.sheet) { const keep = BK.sheet.id; bkLoad(keep).catch(() => {}); } } const pc = Math.round((c.sent + c.failed) / Math.max(1, c.total) * 100), live = c.state === 'running' || c.state === 'stopping';
    el.innerHTML = `<div class="card pad" style="padding:12px"><div class="row" style="gap:10px;align-items:center;flex-wrap:wrap"><b>${live ? 'Sending…' : c.state === 'done' ? 'Finished' : 'Stopped'}</b><span class="hint">${c.sent} sent · ${c.failed} failed · ${c.replied} replied · ${c.bounced} returned · ${c.total} total</span>${live ? '<button class="btn sm danger" id="bkstop">Stop</button>' : ''}</div>
      <div style="height:8px;border-radius:6px;background:var(--line);margin:8px 0;overflow:hidden"><div style="height:100%;width:${pc}%;background:var(--brand);transition:width .4s"></div></div>${c.error ? `<div class="notice">${esc(c.error)}</div>` : ''}
      <div style="max-height:200px;overflow:auto">${c.items.map(i => `<div class="row" style="gap:8px;padding:3px 0;border-bottom:1px solid var(--line)"><span style="flex:1"><b>${esc(i.name || '')}</b> <span class="hint">${esc(i.email)}</span></span><span class="hint">${esc({ queued: 'waiting', sending: 'sending…', sent: 'sent', failed: 'failed: ' + i.error, replied: 'replied ✓', bounced: 'returned ✗' }[i.state] || i.state)}</span></div>`).join('')}</div></div>`;
    if ($('#bkstop', el)) $('#bkstop', el).onclick = async () => { try { await api('/bulk/campaigns/' + c.id + '/stop', { method: 'POST' }); } catch (er) { toast(er.message, true); } };
  } catch (e) { el.innerHTML = `<div class="notice">${esc(e.message)}</div>`; BK.camp = null; }
}
// ---- responses tab ----
async function bkResp(bg) {
  const body = $('#bkbody', bg); if (!body) return; body.style.overflow = 'auto';
  try { BK.resp = await api('/bulk/responses'); } catch (e) { body.innerHTML = `<div class="notice">${esc(e.message)}</div>`; return; }
  S.bulkUnseen = BK.resp.unseen; const rb = $('#bkrb', bg); if (rb) rb.textContent = BK.resp.unseen || ''; const b2 = $('#gbulk .bkn'); if (b2) { b2.textContent = BK.resp.unseen || ''; b2.hidden = !BK.resp.unseen; }
  const it = BK.resp.items;
  body.innerHTML = `<div class="hint" style="margin-bottom:8px">Replies and returned (undelivered) mails of the people you wrote to. Click one: it opens in Mail so you can answer at once.</div>${it.length ? it.map((x, i) => `<div class="bkrs" data-i="${i}" style="display:flex;gap:10px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px;cursor:pointer;${x.seen ? '' : 'background:color-mix(in srgb,var(--brand) 8%,var(--surface));'}">
    <span class="pill" style="${x.kind === 'bounce' ? 'background:#fee2e2;color:#991b1b' : x.auto ? '' : 'background:#d1fae5;color:#065f46'}">${x.kind === 'bounce' ? 'Returned ✗' : x.auto ? 'Auto-reply' : 'Reply ✓'}</span>
    <div style="flex:1;min-width:0"><div><b>${esc(x.name || x.email)}</b> <span class="hint">${esc(x.email)} · ${esc(x.subject)}</span></div><div class="hint" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.snippet)}</div></div>
    <span class="hint">${esc(bkAgo(x.at))}</span>${x.seen ? '' : '<span class="pill" style="background:#f59e0b;color:#2b1700">new</span>'}</div>`).join('') : '<div class="hint" style="padding:16px">No replies yet. When someone you sent a bulk mail to answers (or the mail comes back), it appears here.</div>'}`;
  body.onclick = e => { const d = e.target.closest('.bkrs'); if (!d) return; const x = it[+d.dataset.i]; if (!x.canOpen) return toast('That mail is not in your mailbox. Ask the admin to share it.', true); api('/bulk/seen', { method: 'POST', body: { campaignId: x.campaignId, rowId: x.rowId, kind: x.kind } }).catch(() => { }); bkOpenThread(bg, x.threadId, ''); };
}
