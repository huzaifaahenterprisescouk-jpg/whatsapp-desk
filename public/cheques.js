// Cheque details (admin): every cheque / payment-advice mail, read by the app and kept here. Search by anything, see the total, print.
const chFmt = n => Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 });
const chMon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const chDate = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${+m[3]} ${chMon[+m[2] - 1]} ${m[1]}` : (iso || '—'); };
const chRecv = ms => { ms = +ms || 0; if (!ms) return '—'; if (ms < 1e11) ms *= 1000; const d = new Date(ms); return `${d.getDate()} ${chMon[d.getMonth()]} ${d.getFullYear()}, ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`; };
const chRecvIso = ms => { ms = +ms || 0; if (!ms) return ''; if (ms < 1e11) ms *= 1000; const d = new Date(ms), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };
const chDateWords = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${iso} ${m[3]}/${m[2]}/${m[1]} ${m[3]}-${m[2]}-${m[1]} ${+m[3]} ${chMon[+m[2] - 1]} ${chMon[+m[2] - 1]} ${m[1]} ${+m[3]}-${chMon[+m[2] - 1]}-${m[1]}` : ''; };
let CH = { items: [], settings: {}, scan: {}, ai: false, q: '', payer: '', status: '', from: '', to: '', me: {}, access: null, sel: new Set() }, chTimer = null;

// everything a cheque can be found by, as one lowercase text
function chHay(x) {
  if (x._h) return x._h;
  const parts = [x.chequeNo, x.voucherNo, x.chequeDate, chDateWords(x.chequeDate), chRecvIso(x.mailDate), chRecv(x.mailDate), x.payer, x.payerEmail, x.vendor, x.accountTitle, x.accountNo, x.collect, x.subject, (x.labels || []).join(' '), x.note, x.status === 'collected' ? 'collected' : 'to collect new', chFmt(x.total), String(x.total), x.source === 'mail' ? 'pdf not read' : '', ...(x.files || []).map(f => f.name)];
  for (const i of x.items || []) parts.push(i.account, i.invoiceNo, i.invoiceDate, chDateWords(i.invoiceDate), chFmt(i.amount), String(i.amount));
  return (x._h = parts.join(' \u0001 ').toLowerCase());
}
function chMatch(x, q) {
  for (const raw of String(q || '').toLowerCase().split(/\s+/).filter(Boolean)) {
    let m;
    if ((m = /^>=?(\d[\d,.]*)$/.exec(raw))) { if (!(x.total >= parseFloat(m[1].replace(/,/g, '')))) return false; }
    else if ((m = /^<=?(\d[\d,.]*)$/.exec(raw))) { if (!(x.total <= parseFloat(m[1].replace(/,/g, '')))) return false; }
    else if ((m = /^(\d[\d,.]*)\.\.(\d[\d,.]*)$/.exec(raw))) { const a = parseFloat(m[1].replace(/,/g, '')), b = parseFloat(m[2].replace(/,/g, '')); if (!(x.total >= a && x.total <= b)) return false; }
    else if (!chHay(x).includes(raw)) return false;
  }
  return true;
}
const chShown = () => CH.items.filter(x => (!CH.payer || x.payer === CH.payer) && (!CH.status || (CH.status === 'collected') === (x.status === 'collected')) && (!CH.from || (x.chequeDate || '') >= CH.from) && (!CH.to || (x.chequeDate || '') <= CH.to) && chMatch(x, CH.q));

async function viewCheques() {
  if (!$('#main .page')) $('#main').innerHTML = `<div class="page">${pageHead('Cheque details', 'Loading…')}<div class="card pad"><div class="hint">Loading…</div></div></div>`;
  try { const d = await api('/cheques'); CH = { ...CH, ...d }; } catch (e) { if (S.view === 'cheques') $('#main').innerHTML = `<div class="page"><div class="notice">${esc(e.message)}</div></div>`; return; }
  if (S.view === 'cheques') chRender(true);
  clearInterval(chTimer); chTimer = null; if (CH.scan && CH.scan.running) chTimer = setInterval(chPoll, 2000);
}
async function chPoll() {
  if (S.view !== 'cheques') { clearInterval(chTimer); chTimer = null; return; }
  try { const d = await api('/cheques'); const was = CH.items.length; CH = { ...CH, ...d }; if (!d.scan.running) { clearInterval(chTimer); chTimer = null; } if (d.items.length !== was || !d.scan.running) chRender(false); else chScanLine(); } catch {}
}
function chScanLine() {
  const el = $('#ch-scan'); if (!el) return; const s = CH.scan || {};
  const er = (s.errors || []).length ? `<br><span style="color:#b3261e">Could not read ${s.errors.length}: ${esc(s.errors[s.errors.length - 1])}</span>` : '', nw = s.mode === 'new' ? 'new' : 'previous';
  el.innerHTML = (s.running ? `<span class="spin"></span> Reading the ${nw} mail… ${s.done || 0} of ${s.total || 0} checked · ${s.found || 0} cheque${s.found === 1 ? '' : 's'} found` : s.finishedAt ? `<span class="hint">Last read of the ${nw} mail: ${s.total || 0} checked, ${s.found || 0} found${s.added ? `, ${s.added} new cheque${s.added === 1 ? '' : 's'} added` : ''}.</span>` : '') + er;
}
function chRender(full) {
  const payers = [...new Set(CH.items.map(x => x.payer).filter(Boolean))].sort((a, b) => a.localeCompare(b)), rows = chShown(), total = rows.reduce((a, x) => a + (x.total || 0), 0), invs = rows.reduce((a, x) => a + (x.items || []).length, 0), toCollect = rows.filter(x => x.status !== 'collected').length;
  if (full || !$('#ch-body')) {
    $('#main').innerHTML = `<div class="page">${pageHead('Cheque details', 'Every cheque / payment-advice mail is read automatically (new mail as it arrives, and all the previous mail). Search by anything, see the total, print.',
      `${CH.me.admin ? `<button class="btn" id="ch-newb" title="Read only the mail that has no cheque yet, or whose cheque is incomplete">${ic('bolt')} Read all new mail</button><button class="btn" id="ch-scanb">${ic('bolt')} Read all previous mail</button><button class="btn" id="ch-acc">${ic('team')} Who sees what</button>` : ''}<button class="btn" id="ch-csv">${ic('down')} Excel (CSV)</button><button class="btn primary" id="ch-print">${ic('down')} Print list</button>${CH.me.admin ? `<button class="btn ghost" id="ch-set" title="Settings">${ic('cog')}</button>` : ''}`)}
      <div id="ch-scan" class="hint" style="margin:-6px 0 12px"></div>
      <div class="grid g3" style="margin-bottom:16px" id="ch-kpi"></div>
      <div class="row" style="gap:10px;flex-wrap:wrap;margin:0 0 14px">
        <div style="flex:1;min-width:260px;position:relative"><input id="ch-q" placeholder="Search anything: cheque no, invoice no, amount, date, company, voucher…   (also &gt;20000  &lt;5000  1000..9000)" value="${esc(CH.q)}" style="width:100%;padding:10px 14px;border:1px solid var(--line,#d9dfdc);border-radius:12px;background:var(--surface,#fff);font:inherit"></div>
        <select id="ch-payer" style="width:auto;min-width:170px"><option value="">All companies</option>${payers.map(p => `<option ${CH.payer === p ? 'selected' : ''} value="${esc(p)}">${esc(p)}</option>`).join('')}</select>
        <select id="ch-status" style="width:auto"><option value="">All</option><option value="new" ${CH.status === 'new' ? 'selected' : ''}>To collect</option><option value="collected" ${CH.status === 'collected' ? 'selected' : ''}>Collected</option></select>
        <label class="hint" style="display:flex;align-items:center;gap:6px">Cheque date <input type="date" id="ch-from" value="${esc(CH.from)}" style="width:auto;padding:8px 10px;border:1px solid var(--line,#d9dfdc);border-radius:10px;background:var(--surface,#fff);font:inherit"> to <input type="date" id="ch-to" value="${esc(CH.to)}" style="width:auto;padding:8px 10px;border:1px solid var(--line,#d9dfdc);border-radius:10px;background:var(--surface,#fff);font:inherit"></label>
        <button class="btn sm ghost" id="ch-clear">${ic('check')} Clear</button></div>
      <div id="ch-bulk"></div><div class="card"><div class="tbl-wrap"><table class="tbl" id="ch-tbl"><thead><tr><th style="width:34px"><input type="checkbox" id="ch-all" title="Tick all the cheques shown"></th><th>Cheque date</th><th>Mail received</th><th>Cheque no</th><th>Company</th><th>Vendor / A/c</th><th>Voucher</th><th>Invoices</th><th style="text-align:right">Amount</th><th>Collect</th><th>Status</th></tr></thead><tbody id="ch-body"></tbody></table></div></div></div>`;
    const t = $('#ch-q'); let tm; t.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { CH.q = t.value; chRender(false); }, 160); };
    $('#ch-payer').onchange = e => { CH.payer = e.target.value; chRender(false); }; $('#ch-status').onchange = e => { CH.status = e.target.value; chRender(false); };
    $('#ch-from').onchange = e => { CH.from = e.target.value; chRender(false); }; $('#ch-to').onchange = e => { CH.to = e.target.value; chRender(false); };
    $('#ch-clear').onclick = () => { CH.q = CH.payer = CH.status = CH.from = CH.to = ''; chRender(true); };
    $('#ch-print').onclick = () => chPrintList(chPicked()); $('#ch-csv').onclick = () => chCsv(chPicked()); if ($('#ch-set')) $('#ch-set').onclick = chSettings; if ($('#ch-acc')) $('#ch-acc').onclick = chAccessModal;
    $('#ch-all').onchange = e => { for (const x of chShown()) e.target.checked ? CH.sel.add(x.id) : CH.sel.delete(x.id); chRender(false); };
    if ($('#ch-newb')) $('#ch-newb').onclick = async () => { try { CH.scan = await api('/cheques/scan', { method: 'POST', body: { mode: 'new' } }); toast('Reading the new mail…'); chScanLine(); clearInterval(chTimer); chTimer = setInterval(chPoll, 2000); } catch (e) { toast(e.message, true); } };
    if ($('#ch-scanb')) $('#ch-scanb').onclick = async () => { try { CH.scan = await api('/cheques/scan', { method: 'POST', body: {} }); toast('Reading the previous mail…'); chScanLine(); clearInterval(chTimer); chTimer = setInterval(chPoll, 2000); } catch (e) { toast(e.message, true); } };
    $('#ch-body').onclick = e => { const r = e.target.closest('tr[data-id]'); if (!r) return; if (e.target.closest('.ch-tick')) { const on = e.target.closest('.ch-tick').checked !== undefined ? e.target.closest('.ch-tick').checked : !CH.sel.has(r.dataset.id); on ? CH.sel.add(r.dataset.id) : CH.sel.delete(r.dataset.id); r.classList.toggle('ch-on', on); chBulkBar(); return; } chOpen(r.dataset.id); };
  }
  $('#ch-kpi').innerHTML = `<div class="card kpi"><div class="l">${ic('doc')} Cheques shown</div><div class="v">${rows.length}</div><div class="s">${invs} invoice${invs === 1 ? '' : 's'} · ${toCollect} still to collect${rows.length !== CH.items.length ? ` · of ${CH.items.length} in total` : ''}</div></div>
    <div class="card kpi"><div class="l">${ic('check')} Total amount</div><div class="v" style="color:var(--accent-ink,#0f766e)">Rs ${chFmt(total)}</div><div class="s">of the cheques shown below</div></div>
    <div class="card kpi"><div class="l">${ic('mail')} Latest cheque</div><div class="v" style="font-size:22px">${esc(rows[0] ? chDate(rows[0].chequeDate) : '—')}</div><div class="s">${esc(rows[0] ? (rows[0].payer || '') + ' · ' + rows[0].chequeNo : 'nothing found yet')}</div></div>`;
  $('#ch-body').innerHTML = rows.length ? rows.map(x => `<tr data-id="${esc(x.id)}" class="${CH.sel.has(x.id) ? 'ch-on' : ''}" style="cursor:pointer"><td><input type="checkbox" class="ch-tick" ${CH.sel.has(x.id) ? 'checked' : ''}></td><td style="white-space:nowrap">${esc(chDate(x.chequeDate))}</td><td style="white-space:nowrap">${esc(chRecv(x.mailDate))}</td><td><b>${esc(x.chequeNo)}</b></td><td>${esc(x.payer || '—')}</td><td>${esc(x.vendor || '—')}${x.accountNo ? `<div class="hint">${esc(x.accountNo)}</div>` : ''}</td><td>${esc(x.voucherNo || '—')}</td>
      <td>${x.items && x.items.length ? esc(x.items.slice(0, 3).map(i => i.invoiceNo).join(', ')) + (x.items.length > 3 ? ` <span class="hint">+${x.items.length - 3}</span>` : '') : '<span class="hint">PDF not read</span>'}</td>
      <td style="text-align:right;font-weight:800;white-space:nowrap">${x.total ? chFmt(x.total) : '—'}${x.mismatch ? ` <span title="The invoices do not add up to the total on the advice" style="color:#b91c1c">⚠</span>` : ''}</td><td style="white-space:nowrap">${esc(x.collect || '—')}</td>
      <td><span class="pill ${x.status === 'collected' ? 'ok' : ''}" style="${x.status === 'collected' ? '' : 'background:#fff3d6;color:#9a5b00'}">${x.status === 'collected' ? 'Collected' : 'To collect'}</span></td></tr>`).join('') : `<tr><td colspan="10" class="hint" style="padding:30px;text-align:center">${CH.items.length ? 'No cheque matches this search.' : (CH.scan && CH.scan.running ? 'Reading the mail…' : 'No cheque found yet. Press <b>Read all previous mail</b> to collect the cheques from the mail you already have; new ones are added by themselves.')}</td></tr>`;
  chScanLine(); chBulkBar();
}

// ---------- tick boxes: edit many cheques at once ----------
const chPicked = () => { const r = chShown(), t = r.filter(x => CH.sel.has(x.id)); return t.length ? t : r; };      // print / Excel: the ticked cheques, or all the shown ones when nothing is ticked
function chBulkBar() {
  const el = $('#ch-bulk'); if (!el) return; const shown = chShown(), n = shown.filter(x => CH.sel.has(x.id)).length, all = $('#ch-all');
  if (all) { all.checked = !!shown.length && n === shown.length; all.indeterminate = n > 0 && n < shown.length; }
  if (!n) { el.innerHTML = ''; return; }
  const ed = CH.me.edit, ad = CH.me.admin, dis = ed ? '' : 'disabled title="The administrator has not allowed you to edit"';
  el.innerHTML = `<div class="card pad" style="margin:0 0 12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;background:var(--accent-soft,#e8f1ee)"><b>${n} ticked</b>
    <button class="btn sm" id="chb-col" ${dis}>${ic('check')} Mark collected</button><button class="btn sm" id="chb-new" ${dis}>Mark to collect</button><button class="btn sm" id="chb-note" ${dis}>${ic('edit')} Add / change note</button>
    ${ad ? `<button class="btn sm" id="chb-show">${ic('team')} Show to team member…</button><button class="btn sm danger" id="chb-del">Delete</button>` : ''}
    <span style="flex:1"></span><button class="btn sm ghost" id="chb-x">Untick all</button></div>`;
  const ids = () => shown.filter(x => CH.sel.has(x.id)).map(x => x.id);
  $('#chb-x').onclick = () => { CH.sel.clear(); chRender(false); };
  $('#chb-col').onclick = () => chBulkDo({ status: 'collected' }); $('#chb-new').onclick = () => chBulkDo({ status: 'new' });
  $('#chb-note').onclick = () => { const t = prompt(`Note for the ${ids().length} ticked cheque${ids().length === 1 ? '' : 's'} (replaces their note; leave empty to clear):`, ''); if (t !== null) chBulkDo({ note: t }); };
  if (ad) { $('#chb-show').onclick = () => chShowModal(ids()); $('#chb-del').onclick = async () => { if (!confirm(`Delete the ${ids().length} ticked cheque(s) from the list? The mail stays untouched.`)) return; try { await api('/cheques/bulk', { method: 'POST', body: { ids: ids(), del: true } }); CH.items = CH.items.filter(x => !CH.sel.has(x.id)); CH.sel.clear(); chRender(false); toast('Deleted'); } catch (e) { toast(e.message, true); } }; }
}
async function chBulkDo(patch) {
  const ids = chShown().filter(x => CH.sel.has(x.id)).map(x => x.id);
  try { const r = await api('/cheques/bulk', { method: 'POST', body: { ids, patch } }); for (const x of CH.items) if (ids.includes(x.id)) { if (patch.status) x.status = patch.status; if (patch.note !== undefined) x.note = patch.note; x._h = ''; } CH.sel.clear(); chRender(false); toast(`${r.changed} cheque${r.changed === 1 ? '' : 's'} updated`); } catch (e) { toast(e.message, true); }
}
// admin: show the ticked cheques to a team member (or take them away again)
function chShowModal(ids) {
  const ms = (CH.access && CH.access.members) || [];
  modal(`<h3>Show ${ids.length} cheque${ids.length === 1 ? '' : 's'} to…</h3><div class="hint">Tick the team members. They also need Cheque details switched on under <b>Who sees what</b>.</div>
    <div style="margin:10px 0">${ms.map(m => `<label class="chk"><input type="checkbox" data-m="${esc(m.id)}"><span><b>${esc(m.name)}</b>${m.on ? '' : ' <small class="hint">(Cheque details is off for this person)</small>'}</span></label>`).join('') || '<div class="hint">No team members yet.</div>'}</div>
    <div class="acts"><button class="btn" id="sh-x">Cancel</button><button class="btn" id="sh-rm">Hide from ticked</button><button class="btn primary" id="sh-ok">Show to ticked</button></div>`, (bg, close) => {
    const pick = () => [...bg.querySelectorAll('[data-m]:checked')].map(i => i.dataset.m);
    $('#sh-x', bg).onclick = close;
    const go = async k => { const m = pick(); if (!m.length) return toast('Tick a team member', true); try { await api('/cheques/bulk', { method: 'POST', body: { ids, patch: { show: { [k]: m } } } }); close(); CH.sel.clear(); await viewCheques(); toast('Saved'); } catch (e) { toast(e.message, true); } };
    $('#sh-ok', bg).onclick = () => go('add'); $('#sh-rm', bg).onclick = () => go('remove');
  });
}
// admin: for every team member switch Cheque details on / off, may edit, and tick the companies he / she may see
async function chAccessModal(only) {
  if (typeof only !== 'string') only = '';
  try { CH.access = (await api('/cheques')).access || CH.access; } catch (e) { return toast(e.message, true); }
  const A0 = CH.access || { payers: [], members: [] }, A = only ? { ...A0, members: A0.members.filter(m => m.id === only) } : A0;
  modal(`<h3>Cheque details: who sees what</h3><div class="hint">For each team member: switch it on, choose the companies whose cheques he / she may see, and whether he / she may edit them (mark collected, notes, also by ticking many). A single cheque can also be shown to one person from the cheque itself or with the tick boxes.</div>
    <div id="ac-list" style="margin-top:10px;display:flex;flex-direction:column;gap:10px">${A.members.map(m => `<div class="card pad" data-a="${esc(m.id)}"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><b>${esc(m.name)}</b><span class="hint">${m.shown} cheque${m.shown === 1 ? '' : 's'} visible now</span></div>
      <div class="row" style="gap:14px;flex-wrap:wrap;margin:6px 0"><label class="chk"><input type="checkbox" data-f="on" ${m.on ? 'checked' : ''}><span>Can open Cheque details</span></label><label class="chk"><input type="checkbox" data-f="edit" ${m.edit ? 'checked' : ''}><span>Can edit (incl. bulk)</span></label><label class="chk"><input type="checkbox" data-f="all" ${m.all ? 'checked' : ''}><span>All companies</span></label></div>
      <div data-co style="display:${m.all ? 'none' : 'flex'};flex-wrap:wrap;gap:6px 14px">${A.payers.map(p => `<label class="chk" style="min-width:200px"><input type="checkbox" data-c="${esc(p)}" ${m.companies.some(c => c.toLowerCase().replace(/[^a-z0-9]/g, '') === p.toLowerCase().replace(/[^a-z0-9]/g, '')) ? 'checked' : ''}><span>${esc(p)}</span></label>`).join('') || '<span class="hint">No company found in the cheques yet.</span>'}</div></div>`).join('') || '<div class="hint">No team members yet.</div>'}</div>
    <div class="acts"><button class="btn" id="ac-x">Close</button><button class="btn primary" id="ac-ok">Save</button></div>`, (bg, close) => {
    bg.querySelector('.modal').style.maxWidth = '760px';
    bg.querySelectorAll('[data-f="all"]').forEach(i => i.onchange = () => { i.closest('[data-a]').querySelector('[data-co]').style.display = i.checked ? 'none' : 'flex'; });
    $('#ac-x', bg).onclick = close;
    $('#ac-ok', bg).onclick = async () => { try { let last; for (const c of bg.querySelectorAll('[data-a]')) { const f = k => c.querySelector(`[data-f="${k}"]`).checked; last = await api('/cheques/access', { method: 'PUT', body: { agentId: c.dataset.a, on: f('on'), edit: f('edit'), all: f('all'), companies: [...c.querySelectorAll('[data-c]:checked')].map(i => i.dataset.c) } }); } if (last) CH.access = last; toast('Saved'); close(); if (typeof reload === 'function') await reload(); if (S.view === 'cheques') await viewCheques(); else if (S.view === 'team' && typeof viewTeam === 'function') viewTeam(); } catch (e) { toast(e.message, true); } };
  });
}

// ---------- one cheque ----------
async function chOpen(id) {
  let x; try { x = await api('/cheques/' + id); } catch (e) { return toast(e.message, true); }
  const row = (a, b) => `<div style="display:flex;gap:10px;padding:4px 0"><span class="hint" style="width:120px;flex:0 0 120px">${a}</span><span style="font-weight:600;min-width:0;overflow-wrap:anywhere">${b || '—'}</span></div>`;
  modal(`<div class="row" style="justify-content:space-between;align-items:flex-start"><h3 style="margin:0">Cheque ${esc(x.chequeNo)}</h3><span class="pill" style="${x.status === 'collected' ? '' : 'background:#fff3d6;color:#9a5b00'}">${x.status === 'collected' ? 'Collected' : 'To collect'}</span></div>
    <div style="margin:12px 0">${row('Cheque date', esc(chDate(x.chequeDate)))}${row('Mail received', esc(chRecv(x.mailDate)))}${row('Company (payer)', esc(x.payer))}${row('Vendor', esc(x.vendor))}${row('A/c title', esc(x.accountTitle))}${row('Voucher no', esc(x.voucherNo))}${row('Collect between', esc(x.collect))}${row('Mail', esc(x.subject))}${row('Read from', x.source === 'pdf' ? 'the attached PDF' : x.source === 'ai' ? 'the attached PDF (read by the AI)' : '<span style="color:#b91c1c">the mail only: the PDF could not be read</span>')}</div>
    ${x.items && x.items.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Account description</th><th>Invoice no</th><th>Invoice date</th><th style="text-align:right">Amount</th></tr></thead><tbody>${x.items.map(i => `<tr><td>${i.no}</td><td>${esc(i.account)}</td><td><b>${esc(i.invoiceNo)}</b></td><td>${esc(chDate(i.invoiceDate))}</td><td style="text-align:right">${chFmt(i.amount)}</td></tr>`).join('')}<tr><td colspan="4" style="text-align:right;font-weight:800">TOTAL</td><td style="text-align:right;font-weight:800">${chFmt(x.total)}</td></tr></tbody></table></div>${x.mismatch ? `<div class="notice" style="margin-top:8px">The invoices add up to ${chFmt(x.calcTotal)} but the advice says ${chFmt(x.total)}. Check the PDF.</div>` : ''}` : `<div class="notice">The details of the invoices could not be read from the PDF${CH.ai ? '' : ' (connect the AI in Settings to read other layouts)'}. Open the PDF below.</div>`}
    ${CH.me.admin ? `<div class="field" style="margin-top:12px"><label>Also show this cheque to <small class="hint">(besides the team members who see its company)</small></label><div style="display:flex;flex-wrap:wrap;gap:4px 14px">${((CH.access && CH.access.members) || []).map(m => `<label class="chk"><input type="checkbox" data-sh="${esc(m.id)}" ${(x.showTo || []).includes(m.id) ? 'checked' : ''}><span>${esc(m.name)}</span></label>`).join('') || '<span class="hint">No team members</span>'}</div></div>` : ''}
    <div class="field" style="margin-top:12px"><label>Note</label><textarea id="chn" ${CH.me.edit ? '' : 'readonly'} rows="2" placeholder="e.g. cheque received on 3 Dec, deposited at Meezan">${esc(x.note || '')}</textarea></div>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">${(CH.me.admin ? x.files || [] : []).map(f => `<a class="btn sm" target="_blank" href="${mailFileUrl(f.mailId, f.i, encodeURIComponent(S.token))}">${ic('doc')} ${esc(f.name || 'PDF')}</a>`).join('')}<button class="btn sm" id="cho" ${CH.me.admin ? '' : 'hidden'}>${ic('mail')} Open the mail</button><button class="btn sm" id="chr" ${CH.me.admin ? '' : 'hidden'} title="Read the mail and its PDF again">${ic('bolt')} Read again</button></div>
    <div class="acts" style="justify-content:space-between;margin-top:16px"><button class="btn danger sm" id="chd" ${CH.me.admin ? '' : 'hidden'}>Delete</button><span class="row" style="gap:8px"><button class="btn" id="chp">${ic('down')} Print</button><button class="btn" id="chc" ${CH.me.edit ? '' : 'disabled'}>${x.status === 'collected' ? 'Mark as to collect' : 'Mark as collected'}</button><button class="btn primary" id="chs" ${CH.me.edit ? '' : 'disabled'}>Save${CH.me.admin ? '' : ' note'}</button></span></div>`, (bg, close) => {
    bg.querySelector('.modal').style.maxWidth = '720px';
    const save = async patch => { try { const r = await api('/cheques/' + id, { method: 'PUT', body: patch }); const i = CH.items.findIndex(q => q.id === id); if (i >= 0) CH.items[i] = { ...CH.items[i], ...r, _h: '' }; chRender(false); return r; } catch (e) { toast(e.message, true); } };
    $('#chs', bg).onclick = async () => { if (await save({ note: $('#chn', bg).value, ...(CH.me.admin ? { showTo: [...bg.querySelectorAll('[data-sh]:checked')].map(i => i.dataset.sh) } : {}) })) { toast('Saved'); close(); } };
    $('#chc', bg).onclick = async () => { if (await save({ status: x.status === 'collected' ? 'new' : 'collected', note: $('#chn', bg).value })) close(); };
    $('#chp', bg).onclick = () => chPrintOne(x);
    $('#cho', bg).onclick = () => { close(); const m = (x.mails || [])[0]; if (!m) return; S.view = 'mail'; location.hash = 'mail'; $$('.nav button').forEach(b => b.classList.toggle('on', b.dataset.v === 'mail')); renderView(); setTimeout(() => { if (typeof openMail === 'function') openMail(m.threadId); }, 700); };
    $('#chr', bg).onclick = async () => { try { toast('Reading…'); await api('/cheques/' + id + '/retry', { method: 'POST', body: {} }); close(); await viewCheques(); toast('Read again'); } catch (e) { toast(e.message, true); } };
    $('#chd', bg).onclick = async () => { if (!confirm('Delete this cheque from the list? The mail stays untouched.')) return; try { await api('/cheques/' + id, { method: 'DELETE' }); CH.items = CH.items.filter(q => q.id !== id); close(); chRender(false); } catch (e) { toast(e.message, true); } };
  });
}

// ---------- settings ----------
function chSettings() {
  const s = CH.settings || {};
  modal(`<h3>Cheque details — settings</h3>
    <label class="chk"><input type="checkbox" id="cs-on" ${s.enabled !== false ? 'checked' : ''}><span><b>Read new cheque mails automatically</b><br><small class="hint">Every new mail that looks like a cheque / payment advice is read as it arrives.</small></span></label>
    <label class="chk" style="margin-top:8px"><input type="checkbox" id="cs-ai" ${s.aiExtract !== false ? 'checked' : ''}><span><b>Let the AI read advices that have another layout</b><br><small class="hint">${CH.ai ? 'The normal reader handles layouts like Artistic Milliners; the AI is only asked when that fails.' : 'Needs the AI key (Settings → AI).'}</small></span></label>
    <div class="field" style="margin-top:12px"><label>Words that mark a cheque mail <small class="hint">(subject, label, attachment name — comma separated)</small></label><textarea id="cs-kw" rows="2">${esc(s.keywords || '')}</textarea></div>
    <div class="hint">A mail is kept only when a cheque number is found in it (in the PDF, or in the subject as “Cheque : 900170853”).</div>
    <div class="acts"><button class="btn" id="cs-rescan" title="Read every previous mail again, also the ones already read">Read ALL mail again</button><button class="btn" id="cs-x">Close</button><button class="btn primary" id="cs-ok">Save</button></div>`, (bg, close) => {
    $('#cs-x', bg).onclick = close;
    $('#cs-ok', bg).onclick = async () => { try { const r = await api('/cheques/settings', { method: 'PUT', body: { enabled: $('#cs-on', bg).checked, aiExtract: $('#cs-ai', bg).checked, keywords: $('#cs-kw', bg).value } }); CH.settings = r; toast('Saved'); close(); } catch (e) { toast(e.message, true); } };
    $('#cs-rescan', bg).onclick = async () => { try { CH.scan = await api('/cheques/scan', { method: 'POST', body: { force: true } }); close(); toast('Reading all the mail again…'); chScanLine(); clearInterval(chTimer); chTimer = setInterval(chPoll, 2000); } catch (e) { toast(e.message, true); } };
  });
}

// ---------- print / Excel ----------
const chCss = `html{color-scheme:light;background:#fff}body{font:12.5px Arial,Helvetica,sans-serif;color:#111;background:#fff;margin:0;padding:22px}h1{font-size:20px;margin:0 0 2px;color:#111}.sub{color:#555;margin:0 0 14px}table{border-collapse:collapse;width:100%;margin-bottom:14px;background:#fff;color:#111}th,td{border:1px solid #999;padding:5px 8px;text-align:left;vertical-align:top;color:#111;word-break:break-word}th{background:#eee}td.r,th.r{text-align:right;white-space:nowrap}tr.h td{background:#f4f4f4;font-weight:bold}.tot td,.tot{font-weight:bold;background:#e8f1ee}.bar{position:sticky;top:0;z-index:5;background:#222;color:#fff;padding:9px 16px;margin:-22px -22px 16px;display:flex;gap:10px;align-items:center}.bar span{flex:1}.bar button{padding:6px 14px;font-size:13px;cursor:pointer;border:0;border-radius:6px;background:#fff;color:#111}.bar button.p{background:#25a55f;color:#fff}@media print{.bar{display:none}body{padding:0}tr{page-break-inside:avoid}}`;
function chOutput(title, body) {
  const w = (window.printHost ? printHost().w : window.open('', '_blank')); if (!w) return toast('Could not open the print preview', true);
  w.document.open(); w.document.write(`<!doctype html><html><head><meta charset="utf-8"><meta name="color-scheme" content="light"><title>${esc(title)}</title><style>${chCss}</style></head><body><div class="bar"><button onclick="window.close()" title="Back (Esc)">← Back</button><span>${esc(title)}</span><button class="p" onclick="window.print()">Print / Save as PDF</button></div>${body}<script>addEventListener('keydown',function(e){if(e.key==='Escape'||(e.altKey&&e.key==='ArrowLeft'))window.close()})</script></body></html>`); w.document.close();
}
function chPrintList(rows) {
  if (!rows.length) return toast('Nothing to print', true);
  const total = rows.reduce((a, x) => a + (x.total || 0), 0), filt = [CH.q && `search “${CH.q}”`, CH.payer, CH.status === 'new' ? 'to collect' : CH.status === 'collected' ? 'collected' : '', (CH.from || CH.to) && `cheque date ${CH.from || '…'} to ${CH.to || '…'}`].filter(Boolean).join(' · ');
  chOutput('Cheque details', `<h1>Cheque details</h1><p class="sub">${rows.length} cheque${rows.length === 1 ? '' : 's'}${filt ? ' · ' + esc(filt) : ''} · printed ${new Date().toLocaleString()}</p>
    <table><thead><tr><th>Cheque date</th><th>Mail received</th><th>Cheque no</th><th>Company</th><th>Voucher</th><th>Collect</th><th>Status</th><th class="r">Amount</th></tr></thead><tbody>${rows.map(x => `<tr class="h"><td>${esc(chDate(x.chequeDate))}</td><td>${esc(chRecv(x.mailDate))}</td><td>${esc(x.chequeNo)}</td><td>${esc(x.payer)}</td><td>${esc(x.voucherNo)}</td><td>${esc(x.collect)}</td><td>${x.status === 'collected' ? 'Collected' : 'To collect'}</td><td class="r">${chFmt(x.total)}</td></tr>${(x.items || []).map(i => `<tr><td></td><td colspan="2">Invoice ${esc(i.invoiceNo)} · ${esc(chDate(i.invoiceDate))}</td><td colspan="3">${esc(i.account)}</td><td class="r">${chFmt(i.amount)}</td></tr>`).join('')}`).join('')}
    <tr class="tot"><td colspan="7" class="r">TOTAL of ${rows.length} cheque${rows.length === 1 ? '' : 's'}</td><td class="r">Rs ${chFmt(total)}</td></tr></tbody></table>`);
}
function chPrintOne(x) {
  chOutput('Cheque ' + x.chequeNo, `<h1>Payment advice — cheque ${esc(x.chequeNo)}</h1><p class="sub">${esc(x.payer || '')}${x.collect ? ' · collect between ' + esc(x.collect) : ''}</p>
    <table style="width:auto;min-width:420px"><tr><th>Vendor</th><td>${esc(x.vendor)}</td></tr><tr><th>A/c title</th><td>${esc(x.accountTitle)}</td></tr><tr><th>Cheque no</th><td>${esc(x.chequeNo)}</td></tr><tr><th>Voucher no</th><td>${esc(x.voucherNo)}</td></tr><tr><th>Cheque date</th><td>${esc(chDate(x.chequeDate))}</td></tr></table>
    <table><thead><tr><th>#</th><th>Account description</th><th>Invoice no</th><th>Invoice date</th><th class="r">Amount</th></tr></thead><tbody>${(x.items || []).map(i => `<tr><td>${i.no}</td><td>${esc(i.account)}</td><td>${esc(i.invoiceNo)}</td><td>${esc(chDate(i.invoiceDate))}</td><td class="r">${chFmt(i.amount)}</td></tr>`).join('')}<tr class="tot"><td colspan="4" class="r">TOTAL</td><td class="r">${chFmt(x.total)}</td></tr></tbody></table>${x.note ? `<p><b>Note:</b> ${esc(x.note)}</p>` : ''}`);
}
function chCsv(rows) {
  if (!rows.length) return toast('Nothing to export', true);
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"', out = [['Cheque date', 'Mail received', 'Cheque no', 'Company', 'Vendor', 'A/c title', 'Voucher no', 'Collect between', 'Status', 'Invoice no', 'Invoice date', 'Account description', 'Invoice amount', 'Cheque total', 'Note'].map(q).join(',')];
  for (const x of rows) for (const i of (x.items && x.items.length ? x.items : [{}])) out.push([x.chequeDate, chRecvIso(x.mailDate), x.chequeNo, x.payer, x.vendor, x.accountTitle, x.voucherNo, x.collect, x.status === 'collected' ? 'Collected' : 'To collect', i.invoiceNo, i.invoiceDate, i.account, i.amount, x.total, x.note].map(q).join(','));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + out.join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'cheque-details.csv'; a.style.display = 'none'; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(a.href); }, 3000);
}
