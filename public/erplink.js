// ERP link: connect card (Integrations), ERP quotations (Quotations page), letterhead import. Nothing is installed or changed in the ERP.
let EL = null;
const elWhen = t => t ? new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'never';
const elBtn = async (b, label, fn) => { const o = b.innerHTML; b.disabled = true; b.textContent = label; try { await fn(); } catch (e) { toast(e.message, true); } finally { b.disabled = false; b.innerHTML = o; } };

async function elLoad() { const b = $('#el-body'); if (!b) return; try { EL = await api('/erplink'); } catch (e) { b.innerHTML = `<div class="card pad">${esc(e.message)}</div>`; return; } elDraw(); }
function elDraw() {
  const b = $('#el-body'); if (!b || !EL) return;
  b.innerHTML = `<div class="card pad" style="margin-bottom:16px">
    <div class="row" style="gap:10px;align-items:center;flex-wrap:wrap"><b style="font-size:15px">Connect your ERP (web login)</b>${EL.tested ? '<span class="pill ok">Connected ' + esc(elWhen(EL.tested)) + '</span>' : (EL.testErr ? '<span class="pill bad">Not connected</span>' : '<span class="pill">Not connected yet</span>')}</div>
    <p class="hint" style="margin:6px 0 14px">Type the ERP address and a normal ERP user. The desk signs in like you do in the browser and only reads. Nothing is installed or changed in the ERP. One login gives you: invoices as DCs, the ERP quotations (to view and e-mail from here) and the company letterheads / logos.</p>
    <div class="grid g3" style="gap:0 14px"><div class="field"><label>ERP address</label><input type="text" id="el-url" value="${esc(EL.url)}" placeholder="http://mrenterprises.synology.me:8000"></div>
      <div class="field"><label>User name</label><input type="text" id="el-user" value="${esc(EL.user)}" autocomplete="off"></div>
      <div class="field"><label>Password ${EL.hasPass ? '<span class="hint">(saved - leave empty to keep)</span>' : ''}</label><input type="password" id="el-pass" autocomplete="new-password"></div></div>
    ${EL.testErr ? `<div class="hint" style="color:var(--bad,#c0392b);margin-bottom:10px">${esc(EL.testErr)}</div>` : ''}
    ${(EL.companies || []).length ? `<div class="hint" style="margin-bottom:10px">Companies in the ERP: ${EL.companies.map(c => `<b>${esc(c.name)}</b>${c.code ? ' (' + esc(c.code) + ')' : ''}${c.hasLogo ? ' · logo' : ''}${c.detailed ? '' : ' · name only'}`).join(' &nbsp;|&nbsp; ')}</div>` : ''}
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn primary" id="el-save">Save &amp; test connection</button>
      <button class="btn" id="el-track" ${EL.hasPass ? '' : 'disabled'} title="Makes the DC items source that reads the ERP invoices (DC no, PO, REQ, branch, address, customer, phone, items)">${EL.track ? 'Update invoice tracking' : 'Track invoices as DCs'}</button>
      <button class="btn" id="el-q" ${EL.hasPass ? '' : 'disabled'}>Read quotations${EL.quoteCount ? ' (' + EL.quoteCount + ')' : ''}</button>
      <button class="btn" id="el-lh" ${EL.hasPass ? '' : 'disabled'} title="Takes each ERP company's name, address, NTN, GST, phone, bank lines and logo and makes a desk letterhead and quotation company">Import letterheads &amp; logos</button></div>
    <div class="hint" style="margin-top:10px">Quotations last read: ${esc(elWhen(EL.quotesAt))}${EL.quotesErr ? ' - <span style="color:var(--bad,#c0392b)">' + esc(EL.quotesErr) + '</span>' : ''}${EL.lhAt ? ' · Letterheads imported: ' + esc(elWhen(EL.lhAt)) : ''} · the quotations are re-read every ${EL.minutes} minutes.</div></div>`;
  const body = () => ({ url: $('#el-url').value, user: $('#el-user').value, pass: $('#el-pass').value || undefined });
  $('#el-save').onclick = e => elBtn(e.target, 'Connecting…', async () => { EL = await api('/erplink', { method: 'PUT', body: body() }); try { EL = await api('/erplink/test', { method: 'POST', body: {} }); toast('Connected to the ERP'); } catch (er) { EL = await api('/erplink'); elDraw(); throw er; } elDraw(); });
  $('#el-track').onclick = e => elBtn(e.target, 'Working…', async () => { const r = await api('/erplink/track', { method: 'POST', body: {} }); toast(r.created ? 'Invoice tracking added: see DC items sync' : 'Invoice tracking updated'); EL = await api('/erplink'); elDraw(); });
  $('#el-q').onclick = e => elBtn(e.target, 'Reading…', async () => { const r = await api('/erpquotes/refresh', { method: 'POST', body: {} }); toast(r.count + ' quotation(s) read'); EL = await api('/erplink'); elDraw(); });
  $('#el-lh').onclick = e => elBtn(e.target, 'Importing…', async () => { const r = await api('/erplink/letterheads', { method: 'POST', body: {} }); toast('Imported ' + r.imported.length + ' company letterhead(s)'); modal(`<h3>Letterheads imported from the ERP</h3><table class="tbl"><tr><th>Company</th><th>Logo</th><th>Details</th></tr>${r.imported.map(x => `<tr><td><b>${esc(x.name)}</b></td><td>${esc(x.logo)}</td><td>${x.detailed ? 'full company details' : 'name only (the ERP user is not an administrator)'}</td></tr>`).join('')}</table><p class="hint">Find them in Quotations → Letterhead, and in DC items sync → Letterheads (named "ERP: ..."). Edit anything there; importing again refreshes the same entries.</p><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn primary" id="x-ok">OK</button></div>`, (bg, close) => { bg.querySelector('#x-ok').onclick = close; }); EL = await api('/erplink'); elDraw(); });
}

// ---- ERP quotations (list, ERP's own PDF, e-mail) ----
async function erlQuotes() {
  let d; try { d = await api('/erpquotes'); } catch (e) { return toast(e.message, true); }
  if (!d.hasPass) return toast('Connect the ERP first: Settings → Integrations (administrator).', true);
  modal(`<h3>ERP quotations</h3><div class="row" style="gap:8px;margin:-4px 0 10px;align-items:center"><input type="search" id="eq-q" placeholder="Search number, customer, subject…" style="max-width:300px"><button class="btn sm" id="eq-r">Read from ERP now</button><span class="hint" id="eq-st"></span></div><div id="eq-list" style="max-height:60vh;overflow:auto"></div><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" id="eq-x">Close</button></div>`, (bg, close) => {
    const g = s => bg.querySelector(s); bg.querySelector('.modal').style.maxWidth = '960px'; bg.querySelector('.modal').style.width = '96vw'; g('#eq-x').onclick = close;
    const draw = () => { const t = g('#eq-q').value.toLowerCase().trim(), rows = d.quotes.filter(q => !t || [q.number, q.party, q.subject, q.status].join(' ').toLowerCase().includes(t));
      g('#eq-st').textContent = d.quotes.length + ' quotation(s) · read ' + elWhen(d.quotesAt) + (d.quotesErr ? ' · ' + d.quotesErr : '');
      g('#eq-list').innerHTML = rows.length ? `<table class="tbl"><tr><th>#</th><th>Date</th><th>For</th><th>Subject</th><th style="text-align:right">Total</th><th>Status</th><th></th></tr>${rows.map(q => `<tr${q.void ? ' style="opacity:.5"' : ''}><td><b>${esc(q.number)}</b></td><td>${esc(q.date)}</td><td>${esc(q.party)}</td><td>${esc(q.subject)}</td><td style="text-align:right">${esc(Number(q.total || 0).toLocaleString())}</td><td>${esc(q.void ? 'VOID' : q.status)}${(q.sent || []).length ? ' · mailed ' + q.sent.length + '×' : ''}</td><td style="white-space:nowrap"><button class="btn sm" data-pdf="${q.id}">PDF</button> <button class="btn sm primary" data-mail="${q.id}">Mail</button></td></tr>`).join('')}</table>` : '<div class="hint">No quotations. Press "Read from ERP now".</div>'; };
    g('#eq-q').oninput = draw; draw();
    g('#eq-r').onclick = e => elBtn(e.target, 'Reading…', async () => { await api('/erpquotes/refresh', { method: 'POST', body: {} }); d = await api('/erpquotes'); draw(); });
    g('#eq-list').onclick = async e => {
      const pb = e.target.closest('[data-pdf]'), mb = e.target.closest('[data-mail]');
      if (pb) elBtn(pb, '…', async () => { const r = await fetch('/api/erpquotes/' + pb.dataset.pdf + '.pdf', { headers: { Authorization: 'Bearer ' + S.token } }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Could not get the PDF'); window.open(URL.createObjectURL(await r.blob()), '_blank'); });
      if (mb) { const q = d.quotes.find(x => x.id === mb.dataset.mail); erlMail(q, () => api('/erpquotes').then(x => { d = x; draw(); })); }
    };
  });
}
function erlMail(q, done) {
  modal(`<h3>E-mail quotation ${esc(q.number)}</h3><p class="hint" style="margin:-8px 0 12px">The ERP's own PDF (its letterhead and layout) is attached.</p>
    <div class="field"><label>To</label><input type="text" id="em-to" value="${esc(q.email || '')}" placeholder="name@company.com, other@company.com"></div>
    <div class="field"><label>Cc</label><input type="text" id="em-cc"></div>
    <div class="field"><label>Subject</label><input type="text" id="em-sub" value="${esc('Quotation ' + q.number + (q.subject ? ' - ' + q.subject : ''))}"></div>
    <div class="field"><label>Message</label><textarea id="em-tx" rows="6">${esc('Dear ' + (q.party || 'Sir / Madam') + ',\n\nPlease find our quotation ' + q.number + ' attached.\n\nRegards')}</textarea></div>
    <div class="row" style="justify-content:flex-end;gap:8px"><button class="btn" id="em-c">Cancel</button><button class="btn primary" id="em-s">Send</button></div>`, (bg, close) => {
    const g = s => bg.querySelector(s); g('#em-c').onclick = close;
    g('#em-s').onclick = e => elBtn(e.target, 'Sending…', async () => { await api('/erpquotes/' + q.id + '/mail', { method: 'POST', body: { to: g('#em-to').value, cc: g('#em-cc').value, subject: g('#em-sub').value, text: g('#em-tx').value } }); toast('Quotation e-mailed'); close(); done && done(); });
  });
}
