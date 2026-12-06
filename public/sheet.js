/* "Columns" for one company sheet (loaded after app.js).
   One workbook link can feed several tabs: the main tab plus any number of extra tabs, each with its own header row,
   its own "which column is which" (PO / P.R / CN, and also DC no, branch code, address) and its own details to show customers.
   A last page, "DC items file", can also fill the DC no and other details from a file attached in DC items sync. */
async function sheetSetup(sid, fid) {
  // fid = an OLD file of the company (its own link / uploaded file and its own Columns); none = the company's main sheet
  const base = fid ? `/sources/${sid}/files/${fid}` : `/sources/${sid}`;
  const { cfg, synced, linked, name } = await api(`${base}/config`);   // synced = has a link or a file kept on the server; linked = reads a link
  const sha256 = async buf => { try { if (!(window.crypto && crypto.subtle)) return ''; return [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join(''); } catch { return ''; } };
  const clone = t => ({ sheet: t.sheet || '', headerRow: t.headerRow || 0, map: { ...(t.map || {}) }, show: [...(t.show || [])] });
  const dcClone = d => ({ on: !!(d && d.on), fill: !(d && d.fill === false), src: (d && d.src) || '', sheet: (d && d.sheet) || '', headerRow: (d && d.headerRow) || 0, map: { ...((d && d.map) || {}) }, fillMap: { ...((d && d.fillMap) || {}) }, show: [...((d && d.show) || [])] });
  const st = { file: null, hash: '', sent: false, cfg: { ...clone(cfg), tabs: (cfg.tabs || []).map(clone), dcFile: dcClone(cfg.dcFile), feed: { on: !!(cfg.feed && cfg.feed.on), src: (cfg.feed && cfg.feed.src) || '', company: (cfg.feed && cfg.feed.company) || '' } }, info: null, err: '', dcInfo: null, cur: 0, q: {} };
  const inspect = async () => {
    try {
      const { dcFile, ...forFile } = st.cfg;   // the DC items sync settings are not needed to read this file
      // the chosen file is sent once; later clicks send only its fingerprint, the server keeps the file for a few minutes
      const q = `${base}/inspect?cfg=` + encodeURIComponent(JSON.stringify(forFile)) + (st.file && st.hash ? '&h=' + st.hash : '');
      const send = withFile => api(q, { method: 'POST', raw: withFile ? st.file : new ArrayBuffer(0) });
      try { st.info = await send(!!st.file && !(st.hash && st.sent)); if (st.file && st.hash) st.sent = true; }
      catch (e) { if (e.message === 'send-file' && st.file) { st.info = await send(true); st.sent = true; } else throw e; }
      st.err = '';
      // the main tab may have been chosen automatically: remember it, so extra tabs can never repeat it
      if (!st.cfg.sheet) st.cfg.sheet = st.info.sheet;
    } catch (e) { st.info = null; st.err = e.message; }
  };
  // DC items sync file: the files attached there, the tab / columns chosen, and how many of these orders link to a DC
  const dcInspect = async () => {
    const d = st.cfg.dcFile;
    try { st.dcInfo = await api(`${base}/dcfile`, { method: 'POST', body: { on: true, src: d.src, sheet: d.sheet, headerRow: d.headerRow, map: d.map, fillMap: d.fillMap, show: d.show } }); if (st.dcInfo.sheet && !d.sheet) d.sheet = st.dcInfo.sheet; }
    catch (e) { st.dcInfo = { files: [], fields: [], sheets: [], headers: [], guess: {}, preview: [], err: e.message }; }
  };
  if (synced) await inspect();
  st.cfg.feed = { on: false, src: '', company: '', ...(st.cfg.feed || {}) };
  const feedInspect = async () => { try { st.feedInfo = await api(`${base}/itemsfeed`, { method: 'POST', body: st.cfg.feed }); } catch (e) { st.feedInfo = { sources: [], total: 0, inSheet: 0, fresh: 0, preview: [], err: e.message }; } };
  if (st.cfg.feed.on) await feedInspect();
  if (st.cfg.dcFile.on) await dcInspect();

  // how the fields are grouped and named on screen (the keys are the ones the server sends)
  const GROUPS = [
    ['Order numbers', 'The numbers customers send on WhatsApp.', ['pr', 'po', 'cn', 'orderId', 'dc']],
    ['Delivery', 'Courier, status and who received it.', ['courier', 'status', 'receivedBy', 'parcelCount', 'link']],
    ['Customer', '', ['customer', 'phone', 'organization']],
    ['Dates & notes', '', ['orderDate', 'updated', 'notes']],
    ['Branch & address', 'Only for a DC register sheet.', ['branch', 'address']],
  ];
  const LBL = { pr: ['P.R no', 'Requisition'], po: ['PO no', ''], cn: ['CN no', 'Consignment / tracking'], orderId: ['Order ID', 'Any other reference'], dc: ['DC no', 'Delivery challan'], courier: ['Courier', ''], receivedBy: ['Received by', 'Who took delivery'], status: ['Status', ''], parcelCount: ['Parcels dispatched', 'Number of parcels'], link: ['Tracking link', 'Web address'], customer: ['Customer name', ''], phone: ['Customer phone', ''], organization: ['Organization', ''], orderDate: ['Order / DC date', 'Used for “Added today”'], updated: ['Last updated', ''], notes: ['Notes', ''], branch: ['Branch / cost code', ''], address: ['Address', 'Address / description'] };
  const KEYF = new Set(['pr', 'po', 'cn']);

  modal('<div id="shbody" class="shm-wrap"></div>', (bg, close) => {
    const mod = bg.querySelector('.modal'); mod.classList.add('shm');
    const body = $('#shbody', bg); body.style.cssText = 'display:flex;flex-direction:column;min-height:0;flex:1';
    // t = index of the tab: 0 = main tab, 1.. = extra tabs
    const tabCfg = t => t === 0 ? st.cfg : st.cfg.tabs[t - 1];
    const tabInfo = t => t === 0 ? st.info : (st.info.tabs || [])[t - 1];
    const opts = (headers, cur) => `<option value="">Automatic</option><option value="-" ${cur === '-' ? 'selected' : ''}>Not in my sheet</option>${headers.map(h => `<option ${h === cur ? 'selected' : ''}>${esc(h)}</option>`).join('')}`;
    const badge = (cur, guess, key) => cur === '-' ? '<span class="shm-b off">Not used</span>' : cur ? '<span class="shm-b set">✓ Chosen</span>' : guess ? `<span class="shm-b auto" title="Found automatically">✓ Auto · ${esc(guess)}</span>` : `<span class="shm-b ${KEYF.has(key) ? 'miss' : 'off'}">${KEYF.has(key) ? 'Not found · pick it' : 'Not found'}</span>`;
    const field = (key, label, hint, sel, bd) => `<div class="shm-f"><label>${esc(label)}${hint ? ` <span class="hint" style="font-weight:500">· ${esc(hint)}</span>` : ''}</label>${sel}<div class="shm-st">${bd}</div></div>`;

    // ---- one tab of the order workbook ----
    const tabPanel = t => {
      const c = tabCfg(t), i = tabInfo(t), main = t === 0;
      if (!i || i.err) return `<div class="shm-note">${esc((i && i.err) || 'This tab could not be read.')}</div>${main ? '' : `<button class="btn sm danger" data-rm="${t}">Remove this tab</button>`}`;
      const known = new Set(st.info.fields.map(f => f.key)), used = new Set();
      const groups = GROUPS.map(([title, sub, keys]) => [title, sub, keys.filter(k => known.has(k))]).filter(g => g[2].length);
      groups.forEach(g => g[2].forEach(k => used.add(k)));
      const other = st.info.fields.filter(f => !used.has(f.key)).map(f => f.key); if (other.length) groups.push(['Other', '', other]);
      const label = k => (st.info.fields.find(f => f.key === k) || {}).label || k;
      const q = (st.q[t] || '').toLowerCase(), hs = i.headers.filter(h => !q || h.toLowerCase().includes(q));
      return `<div class="shm-card"><h4><span class="shm-num">1</span> Which tab?</h4><p class="shm-sub">The tab of your Excel file that holds the orders, and the row that has the column headings.</p>
          <div class="shm-grid"><div class="shm-f"><label>Sheet tab</label><select data-tab="${t}">${st.info.sheets.map(n => `<option ${n === (main ? i.sheet : c.sheet) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
          <div class="shm-f"><label>Header row <span class="hint" style="font-weight:500">· found: row ${i.headerRow}</span></label><input type="number" data-row="${t}" min="0" max="50" value="${c.headerRow || ''}" placeholder="Automatic"></div></div>
          ${main ? '' : `<div style="margin-top:12px"><button class="btn sm danger" data-rm="${t}" title="Stop reading this tab">Remove this tab</button></div>`}</div>
        <div class="shm-card"><h4><span class="shm-num">2</span> Which column is which?</h4><p class="shm-sub">Leave <b>Automatic</b> when the green badge shows the right column. Pick a column only when it is wrong or missing.</p>
          ${groups.map(([title, sub, keys], gi) => `<div style="${gi ? 'margin-top:16px;padding-top:14px;border-top:1px solid var(--line)' : ''}"><div class="shm-lbl" style="margin-bottom:10px;font-size:11.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--ink-3)">${esc(title)}${sub ? ` <span style="text-transform:none;letter-spacing:0;font-weight:500">— ${esc(sub)}</span>` : ''}</div>
            <div class="shm-grid">${keys.map(k => { const l = LBL[k] || [label(k), '']; return field(k, l[0], l[1], `<select data-f="${k}" data-t="${t}">${opts(i.headers, c.map[k] || '')}</select>`, badge(c.map[k] || '', i.guess[k], k)); }).join('')}</div></div>`).join('')}</div>
        <div class="shm-card"><h4><span class="shm-num">3</span> Details to show customers</h4><p class="shm-sub">Tick the columns customers should see on WhatsApp. Leave all unticked for the usual ones.${c.show.length ? ` <b>${c.show.length} chosen.</b>` : ''}</p>
          ${i.headers.length > 12 ? `<input class="shm-search" type="text" data-q="${t}" placeholder="Search columns…" value="${esc(st.q[t] || '')}">` : ''}
          <div class="shm-chips">${hs.map(h => `<label class="shm-chip"><input type="checkbox" data-s="${esc(h)}" data-t="${t}" ${c.show.includes(h) ? 'checked' : ''}>${esc(h)}</label>`).join('') || '<span class="hint">No column matches.</span>'}</div></div>
        <div class="shm-card"><h4>Preview <span class="pill" style="margin-left:auto">${i.count} rows found</span></h4><p class="shm-sub">What a customer would receive for the first orders.</p>
          <pre class="shm-prev">${esc(i.preview.join('\n\n') || (i.hasId ? 'No rows.' : 'Pick the PO / P.R / CN column above.'))}</pre></div>`;
    };

    // ---- the DC items sync file page ----
    // DC items sync as the master list of DCs (new DC no / PO no / branch / address come from there; this sheet adds CN, courier, status ...)
    const feedCard = () => {
      const fd = st.cfg.feed, fi = st.feedInfo;
      let h = `<div class="shm-card"><label class="shm-sw"><input type="checkbox" id="feedon" ${fd.on ? 'checked' : ''}><i></i><div><b>DC items sync is the master list</b><span>New DC no, PO no, P.R no, branch and address are taken from <b>DC items sync</b>: every DC found there becomes an order, even before this sheet has a row for it. This sheet then adds the CN, courier, status and the rest, matched by DC no.</span></div></label>`;
      if (fd.on) {
        h += fi ? `<div class="shm-grid" style="margin-top:14px"><div class="shm-f"><label>Which DC items source</label><select id="feedsrc"><option value="">All sources</option>${(fi.sources || []).map(x => `<option value="${esc(x.id)}" ${x.id === fd.src ? 'selected' : ''}>${esc(x.name)} · ${x.items} items</option>`).join('')}</select></div>
          <div class="shm-f"><label>Company name written there <span class="hint" style="font-weight:500">· empty = “${esc(fi.company || name)}”, * = every company</span></label><input type="text" id="feedco" value="${esc(fd.company)}" placeholder="${esc(fi.company || name)}"></div></div>
          ${fi.err ? `<div class="shm-note">${esc(fi.err)}</div>` : `<div class="shm-note ${fi.total ? 'ok' : ''}"><b>${fi.total}</b> DC${fi.total === 1 ? '' : 's'} found in DC items sync for “${esc(fi.company)}” · <b>${fi.inSheet}</b> already in this sheet · <b>${fi.fresh}</b> new${fi.preview.length ? '<br>' + fi.preview.map(esc).join('<br>') : ''}${fi.total ? '' : '<br>Nothing matched: check the company name, or choose the source and type * to take every company of it.'}</div>`}` : '<span class="hint">Loading…</span>';
      }
      return h + '</div>';
    };
    const dcPanel = () => {
      const d = st.cfg.dcFile, f = st.dcInfo;
      let h = feedCard() + `<div class="shm-card"><label class="shm-sw"><input type="checkbox" id="dcon" ${d.on ? 'checked' : ''}><i></i><div><b>Copy missing data from another file</b><span>Use this when some columns or data are <b>not in this sheet</b> (for example it has only the DC no, and the PO / P.R no, CN or status are in another file), or when two sheets share the DC no (your <i>working</i> sheet and the <i>MIS</i> sheet). Each order is matched to a row of the other file by its DC no, else PO no, else P.R no. Only <b>empty</b> cells are filled; nothing you typed is overwritten.</span></div></label></div>`;
      if (!d.on) return h;
      if (!f) return h + '<div class="shm-card"><span class="hint">Loading…</span></div>';
      h += `<div class="shm-card"><h4><span class="shm-num">1</span> Copy from which file and tab?</h4><p class="shm-sub">A file attached in DC items sync, or another order sheet / old sheet of Order tracking (with a link or an uploaded file).</p>
        <div class="shm-grid"><div class="shm-f" style="grid-column:1/-1"><label>Other file</label><select id="dcsrc"><option value="">Choose a file…</option>${[['self', 'This same workbook (another tab)'], ['dc', 'DC items sync files'], ['orders', 'Other order sheets']].map(([g, tl]) => { const l = f.files.filter(x => x.group === g); return l.length ? `<optgroup label="${tl}">${l.map(x => `<option value="${esc(x.id)}" ${x.id === d.src ? 'selected' : ''}>${esc(x.name)}${g === 'dc' ? ' — ' + (x.kind === 'upload' ? 'uploaded file' : 'sheet link') : ''}${x.company ? ' · ' + esc(x.company) : ''}${x.doc === 'address' ? ' · address sheet' : ''}</option>`).join('')}</optgroup>` : ''; }).join('')}</select>${f.files.length ? '' : '<div class="shm-st">No other file yet. Attach one in DC items sync (Add source), or add another order sheet with a link.</div>'}</div>
        ${d.src && f.sheet ? `<div class="shm-f"><label>Sheet tab</label><select id="dctab">${f.sheets.map(n => `<option ${n === f.sheet ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
        <div class="shm-f"><label>Header row <span class="hint" style="font-weight:500">· found: row ${f.headerRow}</span></label><input type="number" id="dcrow" min="0" max="200" value="${d.headerRow || ''}" placeholder="Automatic"></div>` : ''}</div></div>`;
      if (f.err) h += `<div class="shm-note">${esc(f.err)}</div>`;
      if (d.src && f.sheet) {
        const pct = f.total ? Math.round(f.matched * 100 / f.total) : 0;
        h += `<div class="shm-card"><h4><span class="shm-num">2</span> Which column is which in that tab?</h4><p class="shm-sub">Automatic usually finds them. Rows are matched by the DC no column first, then PO / P.R.</p>
          <div class="shm-grid">${f.fields.map(x => { const l = LBL[x.key] || [x.label, '']; const nm = { dc: 'DC no', po: 'PO no', pr: 'P.R / Req no', branch: 'Branch / cost code', address: 'Address / deliver to' }[x.key] || l[0]; return field(x.key, nm, '', `<select data-dcf="${x.key}">${opts(f.headers, d.map[x.key] || '')}</select>`, badge(d.map[x.key] || '', f.guess[x.key], x.key === 'dc' || x.key === 'po' ? 'po' : x.key)); }).join('')}</div></div>
        <div class="shm-card"><h4><span class="shm-num">3</span> Fill what this sheet is missing</h4><p class="shm-sub">For each item your sheet does not have, choose the column of <b>that file</b> it is copied from. <b>Automatic</b> finds it by its heading (see the green badge); pick a column when it is wrong or missing. Only empty cells are filled.</p>
          <label class="shm-sw"><input type="checkbox" id="dcfill" ${d.fill ? 'checked' : ''}><i></i><div><b>Fill the missing items</b><span>Turn off to copy only the DC no, branch and address and the details ticked below.</span></div></label>
          ${d.fill ? `<div class="shm-grid" style="margin-top:14px">${(f.fill || []).map(x => { const cur = d.fillMap[x.key] || '', none = x.key === 'updated'; return field(x.key, x.label, none ? 'only if you pick a column' : '', `<select data-dcfill="${x.key}"><option value="">${none ? 'Don’t copy' : 'Automatic'}</option>${none ? '' : `<option value="-" ${cur === '-' ? 'selected' : ''}>Don’t copy</option>`}${f.headers.map(h => `<option ${h === cur ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select>`, cur === '-' ? '<span class="shm-b off">Not copied</span>' : cur ? '<span class="shm-b set">✓ Chosen</span>' : x.auto ? `<span class="shm-b auto" title="Found automatically">✓ Auto · ${esc(x.auto)}</span>` : '<span class="shm-b off">Not found in that tab</span>'); }).join('')}</div>` : ''}</div>
        <div class="shm-card"><h4><span class="shm-num">4</span> Other columns to add as details</h4><p class="shm-sub">Tick the columns of that tab you want on every matching order.${d.show.length ? ` <b>${d.show.length} chosen.</b>` : ''}</p>
          ${f.headers.length > 12 ? `<input class="shm-search" type="text" data-dcq placeholder="Search columns…" value="${esc(st.q.dc || '')}">` : ''}
          <div class="shm-chips">${f.headers.filter(x => !st.q.dc || x.toLowerCase().includes(st.q.dc.toLowerCase())).map(x => `<label class="shm-chip"><input type="checkbox" data-dcs="${esc(x)}" ${d.show.includes(x) ? 'checked' : ''}>${esc(x)}</label>`).join('')}</div></div>
        <div class="shm-card"><h4>Check <span class="pill" style="margin-left:auto">${f.rows} rows in this tab</span></h4>
          <div class="shm-meter"><span><b>${f.matched}</b> of ${f.total} orders found there</span><div class="shm-bar"><i style="width:${pct}%"></i></div><b>${pct}%</b></div>
          <pre class="shm-prev">${esc(f.preview.join('\n') || (f.total ? 'None of the orders was found in this tab yet. Check the PO no / P.R no / DC no columns above.' : 'Save, then read this sheet once to see the matches.'))}</pre></div>`;
      }
      return h;
    };

    const draw = () => {
      const i = st.info, d = st.cfg.dcFile;
      const tabs = i ? [0, ...st.cfg.tabs.map((_, k) => k + 1)] : [];
      if (st.cur !== 'dc' && !tabs.includes(st.cur)) st.cur = 0;
      const used = i ? new Set([st.cfg.sheet, ...st.cfg.tabs.map(t => t.sheet)]) : new Set(), free = i ? i.sheets.filter(n => !used.has(n)) : [];
      const src = linked ? '' : `<label class="shm-drop">${ic('doc')}<div><b>${st.file ? 'Excel file chosen — choose another' : synced ? 'Using the file you uploaded earlier — choose a different one to replace it' : 'Choose your Excel file'}</b><span>${st.file ? 'Ready. Press Save & import.' : synced ? 'Not needed to change columns: Save reads the uploaded file again.' : '.xlsx or .xlsm · its tabs and columns will appear here'}</span></div><input type="file" id="shfile" accept=".xlsx,.xlsm"></label>`;
      const tl = t => (tabCfg(t).sheet || (tabInfo(t) && tabInfo(t).sheet) || '—');
      body.innerHTML = `<div class="shm-h"><div class="shm-ic">${ic('doc')}</div><div style="min-width:0"><h3>Columns — ${esc(name)}</h3><p>${linked ? 'Reading the file from your OneDrive / folder link. ' : synced ? 'Using the Excel file you uploaded. ' : ''}Tell the desk which column holds each number, so customers can send a PO, P.R or CN on WhatsApp and get the details back.</p></div><button class="shm-x" id="shx" title="Close">×</button></div>
        ${i ? `<div class="shm-nav">${tabs.map(t => `<button class="shm-tab ${st.cur === t ? 'on' : ''}" data-nav="${t}" title="${esc(tl(t))}">${t === 0 ? ic('doc') : ''}<span>${t === 0 ? 'Main · ' : ''}${esc(tl(t))}</span></button>`).join('')}<button class="shm-tab ${st.cur === 'dc' ? 'on' : ''}" data-nav="dc">${ic('link')}<span>Copy from another file</span>${d.on ? '<i class="shm-dot" title="On"></i>' : ''}</button></div>` : ''}
        <div class="shm-body">${src}
          ${st.err ? `<div class="shm-note">${esc(st.err)}</div>` : ''}
          ${i ? (st.cur === 'dc' ? dcPanel() : tabPanel(st.cur) + `<div class="shm-add"><b style="color:var(--ink)">Another tab of this workbook?</b>${free.length && st.cfg.tabs.length < 8 ? `<select id="shadd">${free.map(n => `<option>${esc(n)}</option>`).join('')}</select><button class="btn sm primary" id="shaddgo">${ic('plus')} Add tab</button>` : `<span>${st.cfg.tabs.length >= 8 ? 'Up to 8 extra tabs.' : 'Every tab of the workbook is already added.'}</span>`}</div>`) : (synced || st.file ? '' : '<p class="hint" style="text-align:center;padding:10px">Choose your Excel file to see its tabs and columns.</p>')}
        </div>
        <div class="shm-f2"><span class="hint">${i ? `${1 + st.cfg.tabs.length} tab${st.cfg.tabs.length ? 's' : ''}${d.on ? ' · copying from another file' : ''}` : ''}</span><div class="acts"><button class="btn" id="shc">Cancel</button><button class="btn primary" id="shsave" ${i ? '' : 'disabled'}>Save${st.file ? ' & import' : ''}</button></div></div>`;
      $('#shx', body).onclick = close; $('#shc', body).onclick = close;
      const scroller = () => body.querySelector('.shm-body');
      const keep = async fn => { const sc = scroller(), top = sc ? sc.scrollTop : 0; await fn(); draw(); const n = scroller(); if (n) n.scrollTop = top; };
      const redo = () => keep(inspect), redoDc = () => keep(dcInspect);
      if ($('#shfile', body)) $('#shfile', body).onchange = async e => { st.file = e.target.files[0] ? await e.target.files[0].arrayBuffer() : null; st.hash = st.file ? await sha256(st.file) : ''; st.sent = false; st.cfg = { sheet: '', headerRow: 0, map: {}, show: [], tabs: [], dcFile: st.cfg.dcFile }; st.cur = 0; if (st.file) await redo(); else { st.info = null; draw(); } };
      if (!i) return;
      body.querySelectorAll('[data-nav]').forEach(b => b.onclick = async () => { st.cur = b.dataset.nav === 'dc' ? 'dc' : +b.dataset.nav; if (st.cur === 'dc' && d.on && !st.dcInfo) await dcInspect(); draw(); });
      // --- DC items sync file ---
      const dd = st.cfg.dcFile;
      if ($('#feedon', body)) $('#feedon', body).onchange = async e => { st.cfg.feed.on = e.target.checked; st.feedInfo = null; draw(); if (st.cfg.feed.on) { await feedInspect(); draw(); } };
      if ($('#feedsrc', body)) $('#feedsrc', body).onchange = async e => { st.cfg.feed.src = e.target.value; await feedInspect(); draw(); };
      if ($('#feedco', body)) $('#feedco', body).onchange = async e => { st.cfg.feed.company = e.target.value.trim(); await feedInspect(); draw(); };
      if ($('#dcon', body)) $('#dcon', body).onchange = async e => {
        dd.on = e.target.checked;
        if (dd.on && !dd.src) { // pick the file of this company when it is obvious
          st.dcInfo = null; draw(); await dcInspect(); const nm = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, ''), fl = st.dcInfo.files, one = fl.filter(x => { const a = String(x.company || x.name).toLowerCase().replace(/[^a-z0-9]/g, ''); return a && nm && (a.includes(nm) || nm.includes(a)); });
          const pickF = one.length === 1 ? one[0] : fl.length === 1 ? fl[0] : null; if (pickF) { dd.src = pickF.id; await dcInspect(); }
          draw(); return;
        }
        if (dd.on) { st.dcInfo = null; draw(); await dcInspect(); } draw();
      };
      if ($('#dcfill', body)) $('#dcfill', body).onchange = e => { dd.fill = e.target.checked; draw(); };
      body.querySelectorAll('select[data-dcfill]').forEach(x => x.onchange = () => { if (x.value) dd.fillMap[x.dataset.dcfill] = x.value; else delete dd.fillMap[x.dataset.dcfill]; redoDc(); });
      if ($('#dcsrc', body)) $('#dcsrc', body).onchange = e => { dd.src = e.target.value; dd.sheet = ''; dd.headerRow = 0; dd.map = {}; dd.fillMap = {}; dd.show = []; redoDc(); };
      if ($('#dctab', body)) $('#dctab', body).onchange = e => { dd.sheet = e.target.value; dd.headerRow = 0; dd.map = {}; dd.fillMap = {}; dd.show = []; redoDc(); };
      if ($('#dcrow', body)) $('#dcrow', body).onchange = e => { dd.headerRow = +e.target.value || 0; dd.map = {}; redoDc(); };
      body.querySelectorAll('select[data-dcf]').forEach(x => x.onchange = () => { if (x.value) dd.map[x.dataset.dcf] = x.value; else delete dd.map[x.dataset.dcf]; redoDc(); });
      body.querySelectorAll('input[data-dcs]').forEach(x => x.onchange = () => { dd.show = x.checked ? [...new Set([...dd.show, x.dataset.dcs])] : dd.show.filter(h => h !== x.dataset.dcs); });
      if ($('[data-dcq]', body)) $('[data-dcq]', body).oninput = e => { st.q.dc = e.target.value; const pos = e.target.selectionStart; keep(async () => {}).then(() => { const n = $('[data-dcq]', body); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }); };
      // --- order tabs ---
      body.querySelectorAll('select[data-tab]').forEach(s => s.onchange = e => { const c = tabCfg(+s.dataset.tab); c.sheet = e.target.value; c.headerRow = 0; c.map = {}; c.show = []; redo(); });
      body.querySelectorAll('input[data-row]').forEach(r => r.onchange = e => { const c = tabCfg(+r.dataset.row); c.headerRow = +e.target.value || 0; c.map = {}; redo(); });
      body.querySelectorAll('select[data-f]').forEach(s => s.onchange = () => { const c = tabCfg(+s.dataset.t); if (s.value) c.map[s.dataset.f] = s.value; else delete c.map[s.dataset.f]; redo(); });
      body.querySelectorAll('input[data-s]').forEach(x => x.onchange = () => { const c = tabCfg(+x.dataset.t); c.show = x.checked ? [...new Set([...c.show, x.dataset.s])] : c.show.filter(h => h !== x.dataset.s); keep(inspect); });
      body.querySelectorAll('input[data-q]').forEach(x => x.oninput = e => { st.q[+x.dataset.q] = e.target.value; const pos = e.target.selectionStart; draw(); const n = body.querySelector(`input[data-q="${x.dataset.q}"]`); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
      body.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { st.cfg.tabs.splice(+b.dataset.rm - 1, 1); st.cur = 0; redo(); });
      if ($('#shaddgo', body)) $('#shaddgo', body).onclick = () => { st.cfg.tabs.push({ sheet: $('#shadd', body).value, headerRow: 0, map: {}, show: [] }); st.cur = st.cfg.tabs.length; redo(); };
      $('#shsave', body).onclick = async e => {
        e.target.disabled = true; st.cfg.sheet = st.cfg.sheet || i.sheet;
        try {
          await api(`${base}/config`, { method: 'PUT', body: st.cfg });
          const r = st.file ? await api(`${base}/upload?mode=replace`, { method: 'POST', raw: st.file }) : synced ? await api(`${base}/sync`, { method: 'POST' }) : { count: 0 };
          const n = 1 + st.cfg.tabs.length, warn = (r.warnings || []).join(' ');
          close(); toast(synced || st.file ? `Saved — ${r.count} orders read from ${n} tab${n === 1 ? '' : 's'}${warn ? '. ' + warn : ''}` : 'Saved', !!warn); viewOrders();
        } catch (err) { toast(err.message, true); e.target.disabled = false; }
      };
    };
    draw();
  });
}
