/* Chat extras (loaded after media.js):
   1. photos sent together are shown as ONE album bubble ("+3" on the last tile), like WhatsApp
   2. tapping a photo opens a full-screen viewer: left / right arrows (or keys, or swipe) go to the previous / next photo of the chat
   3. select messages (right-click a message, or press and hold on a phone, then choose Select) -> Forward, Copy, Download, Delete */
Object.assign(ICONS, {
  dl: '<path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
});
for (const [k, v] of Object.entries({star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'})) if (!ICONS[k]) ICONS[k] = v;
const GAL = { on: false, sel: new Set(), phone: '', q: '', hit: -1, star: false, reply: null };
const isImg = m => m && m.media && m.media.kind === 'image';
const ALBUM_GAP = 5 * 60 * 1000;

// ---------- picture thumbnails + albums inside a bubble ----------
{
  const _mh = mediaHtml;
  mediaHtml = function (m) {
    const x = m.media;
    if (x && x.kind === 'album') {
      const it = x.items, n = it.length, shown = it.slice(0, 4);
      return `<div class="mm album a${Math.min(n, 4)}">${shown.map((p, i) => `<a data-gal="${p.id}" href="${mUrl(p.media.id)}" target="_blank" rel="noopener"><img loading="lazy" alt="${esc(p.media.name)}" src="${mUrl(p.media.id)}">${i === 3 && n > 4 ? `<span class="more">+${n - 4}</span>` : ''}</a>`).join('')}</div><div class="albc">${ic('file').replace(/<svg[\s\S]*<\/svg>/, '')}${n} photos</div>`;
    }
    if (x && x.kind === 'image') return `<a class="mm img" data-gal="${m.id}" href="${mUrl(x.id)}" target="_blank" rel="noopener"><img loading="lazy" alt="${esc(x.name)}" src="${mUrl(x.id)}"></a>`;
    return _mh(m);
  };
}
function groupMsgs(list) {
  const out = [];
  for (const m of list) {
    const g = out[out.length - 1], p = g && g[g.length - 1];
    if (isImg(m) && !m.error && p && isImg(p) && !p.error && p.dir === m.dir && (p.from || '') === (m.from || '') && (p.agentId || '') === (m.agentId || '') && m.ts - p.ts <= ALBUM_GAP) g.push(m);
    else out.push([m]);
  }
  return out;
}
function groupBubble(g) {
  if (g.length === 1) return bubble(g[0]);
  const f = g[0], l = g[g.length - 1], caps = g.map(x => (x.text || '').trim()).filter(Boolean).join('\n');
  return bubble({ ...f, id: f.id, ts: l.ts, text: caps, media: { kind: 'album', items: g } });
}

// ---------- the message list, with selection ----------
renderMsgs = function () {
  const el = $('#msgs'); if (!el) return;
  if (GAL.phone !== S.sel) { GAL.phone = S.sel; GAL.on = false; GAL.sel.clear(); GAL.q = ''; GAL.star = false; GAL.reply = null; document.querySelectorAll('#gsb').forEach(x => x.remove()); }
  const alive = new Set(S.msgs.map(m => m.id)); for (const id of [...GAL.sel]) if (!alive.has(id)) GAL.sel.delete(id);
  const stick = el.scrollHeight - el.scrollTop - el.clientHeight < 120 || !el.dataset.init, keep = el.scrollTop;
  let last = '', html = '';
  const qs = GAL.q;
  for (const g of groupMsgs(GAL.star ? S.msgs.filter(m => m.starred) : S.msgs)) {
    const m = g[0], d = dayLabel(m.ts); if (d !== last) { html += `<div class="day">${d}</div>`; last = d; }
    if (m.dir === 'sys') { html += bubble(m); continue; }
    const ids = g.map(x => x.id), on = ids.every(i => GAL.sel.has(i));
    let bh = groupBubble(g); if (g.some(x => x.starred)) bh = bh.replace('<div class="ts">', '<div class="ts"><span class="mstar" title="Starred">★</span> ');
    bh = bh.replace(/^(<div class="m [^"]*">)/, '$1<button type="button" class="mchev" title="Message options" aria-label="Message options">' + ic('chevD') + '</button>');
    const hit = qs && g.some(x => (x.text || '').toLowerCase().includes(qs));
    html += `<div class="mrow ${m.dir === 'out' ? 'out' : 'in'} ${on ? 'picked' : ''} ${qs ? (hit ? 'hit' : 'dim') : ''}" data-ids="${ids.join(',')}"><button type="button" class="selc" title="Select" aria-label="Select message">${ic('check')}</button>${bh}</div>`;
  }
  if (GAL.star && !html) html = '<div class="sys">No starred messages in this chat yet. Right-click a message and choose Star.</div>';
  el.classList.toggle('selmode', GAL.on);
  el.innerHTML = html; el.dataset.init = 1; el.scrollTop = stick ? el.scrollHeight : keep;
  if (!el.dataset.gal) { el.dataset.gal = 1; el.addEventListener('click', galClick, true); el.addEventListener('contextmenu', galCtx); el.addEventListener('touchstart', galPress, { passive: true }); el.addEventListener('touchend', galPressEnd); el.addEventListener('touchmove', galPressEnd, { passive: true }); }
  if ($('#th') && $('#th').dataset.sel !== String(GAL.on) + GAL.sel.size) galHead();
};
function galClick(e) {
  const row = e.target.closest('.mrow'); if (!row) return;
  const ids = row.dataset.ids.split(',');
  const toggle = () => { const on = ids.every(i => GAL.sel.has(i)); ids.forEach(i => on ? GAL.sel.delete(i) : GAL.sel.add(i)); if (!GAL.sel.size) GAL.on = false; renderMsgs(); };
  const chv = e.target.closest('.mchev'); if (chv) { e.preventDefault(); e.stopPropagation(); const r = chv.getBoundingClientRect(); galMenuFor(ids, r.left, r.bottom + 4); return; }
  if (e.target.closest('.selc')) { e.preventDefault(); e.stopPropagation(); GAL.on = true; toggle(); return; }
  if (GAL.on) { if (e.target.closest('audio,video')) return; e.preventDefault(); e.stopPropagation(); toggle(); return; }
  const a = e.target.closest('[data-gal]'); if (a) { e.preventDefault(); e.stopPropagation(); lbOpen(a.dataset.gal); }
}

function galMenuClose() { document.querySelectorAll('.cmenu').forEach(x => x.remove()); }
// ---------- message menu (right-click, long-press, or the small arrow on a message): Reply, Star, Info, Select, Forward, Copy, Download, Delete ----------
function galMenuFor(ids, x, y) {
  const inSel = GAL.on && ids.every(i => GAL.sel.has(i));
  const pk = S.msgs.filter(m => (inSel ? GAL.sel.has(m.id) : ids.includes(m.id)));
  const canText = pk.some(m => (m.text || '').trim()), canDl = pk.some(m => m.media), imgs = pk.filter(m => isImg(m) && !m.error), one = pk.length === 1 ? pk[0] : null, allStar = pk.length && pk.every(m => m.starred);
  const items = [
    ...(imgs.length ? [['Open photo', 'chevR', () => lbOpen(imgs[0].id)]] : []),
    ...(one && one.dir !== 'sys' ? [['Reply', 'reply', () => galReply(one)]] : []),
    ['Forward', 'fwd', () => galForward(pk)],
    ...(canText ? [['Copy', 'copy', () => galCopy(pk)]] : []),
    [allStar ? 'Unstar' : 'Star', 'star', () => galStar(pk, !allStar)],
    ...(one ? [['Message info', 'info', () => galInfo(one)]] : []),
    [GAL.on && inSel ? 'Unselect' : 'Select', 'check', () => { GAL.on = true; ids.forEach(i => inSel ? GAL.sel.delete(i) : GAL.sel.add(i)); if (!GAL.sel.size) GAL.on = false; renderMsgs(); renderThreadHead(); }],
    ...(canDl ? [['Download', 'dl', () => galDownload(pk)]] : []),
    ['Delete', 'trash', () => galDelete(pk), true],
  ];
  galMenuClose();
  const m = document.createElement('div'); m.className = 'cmenu';
  m.innerHTML = items.map(([t, ico, , danger], i) => `<button type="button" data-i="${i}" class="${danger ? 'danger' : ''}">${ic(ico)}<span>${t}</span></button>`).join('');
  document.body.appendChild(m);
  const w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(6, Math.min(x, innerWidth - w - 6)) + 'px'; m.style.top = Math.max(6, Math.min(y, innerHeight - h - 6)) + 'px';
  m.onclick = ev => { const b = ev.target.closest('button[data-i]'); if (!b) return; galMenuClose(); items[+b.dataset.i][2](); };
  m.oncontextmenu = ev => ev.preventDefault();
}
function galCtx(e) {
  const row = e.target.closest('.mrow'); if (!row) return; e.preventDefault();
  galMenuFor(row.dataset.ids.split(','), e.clientX ?? 20, e.clientY ?? 20);
}
async function galStar(pk, on) {
  try { await api(`/conversations/${S.sel}/star`, { method: 'POST', body: { ids: pk.map(m => m.id), on } }); pk.forEach(m => { m.starred = on; }); renderMsgs(); toast(on ? 'Starred' : 'Star removed'); } catch (e) { toast(e.message, true); }
}
function galInfo(m) {
  const who = m.dir === 'out' ? (m.from === 'bot' ? 'Auto-reply (bot)' : m.from === 'phone' ? 'Sent from the phone' : (m.agentName || 'Team')) : (m.sender && (m.sender.name || m.sender.phone) ? (m.sender.name || '+' + m.sender.phone) : 'Customer');
  const kind = m.media ? (m.media.kind || 'file') + (m.media.name ? ' · ' + m.media.name : '') : 'text';
  const row = (k, v) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;
  modal(`<h3>${ic('info')} Message info</h3>${row('From', esc(who))}${row('Direction', m.dir === 'out' ? 'Sent' : 'Received')}${row('Date', esc(new Date(m.ts).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })))}${row('Type', esc(kind))}${row('Status', m.error ? '<span style="color:#d93025">Not delivered: ' + esc(m.error) + '</span>' : m.dir === 'out' ? 'Sent' : 'Received')}${row('Starred', m.starred ? 'Yes' : 'No')}${m.text ? `<div class="hint" style="margin-top:10px;white-space:pre-wrap;max-height:160px;overflow:auto">${esc(m.text)}</div>` : ''}<div class="acts"><button class="btn primary" id="ix">Close</button></div>`, (bg, close) => { $('#ix', bg).onclick = close; });
}
// Reply: the message you answer is shown above the box and added to your text as a quote ("> ...", WhatsApp shows it as a quote)
function galReply(m) {
  const t = (m.text || '').trim() || (m.media ? '[' + (m.media.kind || 'file') + ']' : ''); if (!t) return;
  const who = m.dir === 'out' ? (m.agentName || 'You') : ((m.sender && m.sender.name) || ((S.convs.find(c => c.phone === S.sel) || {}).name) || 'Customer');
  GAL.reply = { id: m.id, who, text: t.replace(/\s+/g, ' ').slice(0, 140) }; galReplyBar();
  GAL.on = false; GAL.sel.clear(); renderMsgs(); renderThreadHead(); const ta = $('#ctext'); if (ta) ta.focus();
}
function galReplyBar() {
  document.querySelectorAll('#rplbar').forEach(x => x.remove()); const w = $('#cmpwrap'); if (!w || !GAL.reply) return;
  const d = document.createElement('div'); d.id = 'rplbar'; d.className = 'rplbar'; d.innerHTML = `<div class="rq"><b>${esc(GAL.reply.who)}</b><span>${esc(GAL.reply.text)}</span></div><button type="button" class="btn ghost sm" title="Cancel reply">${ic('x')}</button>`;
  d.querySelector('button').onclick = () => { GAL.reply = null; d.remove(); }; w.insertBefore(d, w.firstChild);
}
document.addEventListener('submit', e => {
  if (!e.target || e.target.id !== 'cf' || !GAL.reply) return; const ta = $('#ctext'); if (!ta || !ta.value.trim()) return;
  ta.value = '> ' + GAL.reply.who + ': ' + GAL.reply.text + '\n\n' + ta.value; GAL.reply = null; document.querySelectorAll('#rplbar').forEach(x => x.remove());
}, true);
// search inside the chat (matches are lit, the others dimmed; arrows jump between them)
function galSearch(open) {
  document.querySelectorAll('#gsb').forEach(x => x.remove()); GAL.q = ''; if (!open) { renderMsgs(); return; }
  const th = $('#th'); if (!th) return; const b = document.createElement('div'); b.id = 'gsb'; b.className = 'gsb';
  b.innerHTML = `${ic('search')}<input type="search" placeholder="Search in this chat" autocomplete="off" spellcheck="false"><span class="gsc"></span><button type="button" class="btn ghost sm" data-d="-1" title="Previous">${ic('chevL')}</button><button type="button" class="btn ghost sm" data-d="1" title="Next">${ic('chevR')}</button><button type="button" class="btn ghost sm" data-x="1" title="Close">${ic('x')}</button>`;
  th.after(b); const inp = $('input', b); inp.focus();
  const hits = () => [...document.querySelectorAll('#msgs .mrow.hit')], go = d => { const h = hits(); if (!h.length) return; GAL.hit = (GAL.hit + d + h.length) % h.length; h.forEach((x, i) => x.classList.toggle('cur', i === GAL.hit)); h[GAL.hit].scrollIntoView({ block: 'center' }); $('.gsc', b).textContent = `${GAL.hit + 1} / ${h.length}`; };
  inp.oninput = () => { GAL.q = inp.value.trim().toLowerCase(); GAL.hit = -1; renderMsgs(); const n = hits().length; $('.gsc', b).textContent = GAL.q ? (n ? n + ' found' : 'No match') : ''; if (n) go(1); };
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(e.shiftKey ? -1 : 1); } else if (e.key === 'Escape') galSearch(false); };
  b.onclick = e => { const x = e.target.closest('button'); if (!x) return; if (x.dataset.x) galSearch(false); else go(+x.dataset.d); };
}
let galTimer = 0;
function galPress(e) { const t = e.touches[0]; galEnd(); galTimer = setTimeout(() => { galTimer = 0; const row = e.target.closest('.mrow'); if (row && !GAL.on) galCtx({ target: e.target, clientX: t.clientX, clientY: t.clientY, preventDefault() {} }); }, 520); }
function galPressEnd() { galEnd(); }
function galEnd() { if (galTimer) { clearTimeout(galTimer); galTimer = 0; } }
document.addEventListener('mousedown', e => { if (!e.target.closest('.cmenu')) galMenuClose(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (document.querySelector('.cmenu')) galMenuClose(); else if (GAL.on && !document.querySelector('.modal-bg,.lb')) { GAL.on = false; GAL.sel.clear(); renderMsgs(); renderThreadHead(); } } }, true);
addEventListener('blur', galMenuClose); addEventListener('resize', galMenuClose);
document.addEventListener('wheel', galMenuClose, { capture: true, passive: true });

// ---------- chat header: "Select" button, or the toolbar while messages are selected ----------
{
  const _h = renderThreadHead;
  renderThreadHead = function () { _h.apply(this, arguments); galHead(); };
}
function galHead() {
  const el = $('#th'); if (!el) return; el.dataset.sel = String(GAL.on) + GAL.sel.size;
  if (!GAL.on) {
    if (!el.querySelector('#gsel0') && S.sel) el.insertAdjacentHTML('beforeend', `<button class="btn ghost sm" id="gsrch" title="Search in this chat">${ic('search')}</button><button class="btn ghost sm ${GAL.star ? 'on' : ''}" id="gstr" title="Starred messages">${ic('star')}</button><button class="btn ghost sm" id="gsel0" title="Select messages">${ic("check")}</button>`);
    const g1 = $('#gsrch', el); if (g1) g1.onclick = () => galSearch(!document.querySelector('#gsb'));
    const g2 = $('#gstr', el); if (g2) g2.onclick = () => { GAL.star = !GAL.star; renderMsgs(); renderThreadHead(); toast(GAL.star ? 'Showing starred messages only' : 'Showing all messages'); };
    const g3 = $('#gsel0', el); if (g3) g3.onclick = () => { GAL.on = true; renderMsgs(); renderThreadHead(); };
    return;
  }
  const picked = S.msgs.filter(m => GAL.sel.has(m.id)), hasMedia = picked.some(m => m.media), hasText = picked.some(m => (m.text || '').trim());
  el.innerHTML = `<button class="btn ghost sm" id="gx" title="Cancel">${ic('x')}</button><div class="t"><b>${picked.length ? picked.length + ' selected' : 'Select messages'}</b><span>${picked.length ? '' : 'Click messages to select them'}</span></div>
    <button class="btn sm" id="gall" title="Select all">${ic('check')} All</button>
    <button class="btn sm" id="grp" title="Reply" ${picked.length === 1 ? '' : 'disabled'}>${ic('reply')}</button>
    <button class="btn sm" id="gst" title="Star / unstar" ${picked.length ? '' : 'disabled'}>${ic('star')}</button>
    <button class="btn sm" id="ginf" title="Message info" ${picked.length === 1 ? '' : 'disabled'}>${ic('info')}</button>
    <button class="btn sm" id="gfw" ${picked.length ? '' : 'disabled'}>${ic('fwd')} Forward</button>
    <button class="btn sm" id="gcp" title="Copy text" ${hasText ? '' : 'disabled'}>${ic('copy')}</button>
    <button class="btn sm" id="gdl" title="Download photos / files" ${hasMedia ? '' : 'disabled'}>${ic('dl')}</button>
    <button class="btn sm danger" id="gdel" ${picked.length ? '' : 'disabled'}>${ic('trash')} Delete</button>`;
  $('#gx').onclick = () => { GAL.on = false; GAL.sel.clear(); renderMsgs(); renderThreadHead(); };
  $('#gall').onclick = () => { S.msgs.filter(m => m.dir !== 'sys').forEach(m => GAL.sel.add(m.id)); renderMsgs(); renderThreadHead(); };
  $('#grp').onclick = () => galReply(picked[0]); $('#gst').onclick = () => galStar(picked, !picked.every(m => m.starred)); $('#ginf').onclick = () => galInfo(picked[0]);
  $('#gfw').onclick = () => galForward(picked);
  $('#gcp').onclick = () => galCopy(picked);
  $('#gdl').onclick = () => galDownload(picked);
  $('#gdel').onclick = () => galDelete(picked);
}
async function galCopy(picked) { const t = picked.map(m => (m.text || '').trim()).filter(Boolean).join('\n'); try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Could not copy — your browser blocked it', true); } }
// one picture -> plain download; several -> ONE zip (no "save as" window per file)
async function galDownload(picked) {
  const items = picked.filter(m => m.media); if (!items.length) return;
  if (items.length === 1) { const a = document.createElement('a'); a.href = mUrl(items[0].media.id, 1); a.download = items[0].media.name || ''; document.body.appendChild(a); a.click(); a.remove(); return; }
  toast(`Preparing ${items.length} files…`);
  try {
    const nm = (S.cur && (S.cur.name || S.cur.phone)) || 'WhatsApp'; const r = await fetch('/api/media-zip', { method: 'POST', headers: { Authorization: 'Bearer ' + S.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: `${nm} photos`, items: items.map((m, i) => ({ id: m.media.id, name: `${String(i + 1).padStart(3, '0')}-${m.media.name || ''}` })) }) });
    if (!r.ok) { let e = {}; try { e = await r.json(); } catch {} throw new Error(e.error || 'Download failed'); }
    const blob = await r.blob(), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${nm} photos.zip`.replace(/[\\/:*?"<>|]+/g, '_'); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); toast(`Downloaded ${items.length} files as one zip`);
  } catch (e) { toast(e.message || 'Download failed'); }
}
async function galDelete(picked) {
  const mine = picked.length, others = picked.some(m => m.dir !== 'out');
  if (others && !isAdmin()) return toast('Only an administrator can delete messages received from customers. You can delete the ones you sent.', true);
  if (!await gconfirm(`Delete ${mine} message${mine > 1 ? 's' : ''} from the desk?\n\nThey are removed from this desk only. WhatsApp cannot take back what was already sent or received, so the customer still has them.`)) return;
  try { await api(`/conversations/${S.sel}/delete-messages`, { method: 'POST', body: { ids: picked.map(m => m.id) } }); galDeleted({ phone: S.sel, ids: picked.map(m => m.id) }); toast(`${mine} message${mine > 1 ? 's' : ''} deleted`); }
  catch (e) { toast(e.message, true); }
}
function galDeleted(e) {
  if (S.sel !== e.phone) return; const gone = new Set(e.ids);
  S.msgs = S.msgs.filter(m => !gone.has(m.id)); ids_clear(gone);
  GAL.on = GAL.on && GAL.sel.size > 0; renderMsgs(); renderThreadHead();
}
const ids_clear = gone => gone.forEach(i => GAL.sel.delete(i));
function galForward(picked) {
  const chats = S.convs.filter(c => c.phone !== S.sel), pick = new Set();
  modal(`<h3>${ic('fwd')} Forward ${picked.length} message${picked.length > 1 ? 's' : ''} to…</h3>
    <div class="search wide" style="margin-bottom:8px">${ic('search')}<input type="search" id="fq" placeholder="Search a chat" autocomplete="off"></div>
    <div class="pk-list" id="fl"></div><div class="acts"><button class="btn" id="fx">Cancel</button><button class="btn primary" id="fgo" disabled>Forward</button></div>`, (bg, close) => {
    const l = $('#fl', bg), q = $('#fq', bg), go = $('#fgo', bg);
    const draw = () => { const k = q.value.trim().toLowerCase(); l.innerHTML = chats.filter(c => !k || (c.name + ' ' + c.phone + ' ' + (c.orgName || '')).toLowerCase().includes(k)).slice(0, 80).map(c => `<button type="button" class="pk-row ${pick.has(c.phone) ? 'on' : ''}" data-p="${c.phone}"><span class="pk-av" style="background:${hue(c.phone)}">${esc(initials(c.name || c.phone))}</span><span class="pk-b"><b>${esc(c.name)}</b><small>+${esc(c.phone)}${c.orgName ? ' · ' + esc(c.orgName) : ''}</small></span><span class="fck">${pick.has(c.phone) ? ic('check') : ''}</span></button>`).join('') || '<div class="hint" style="padding:14px 4px">No chats found.</div>'; go.disabled = !pick.size; go.textContent = pick.size ? `Forward to ${pick.size}` : 'Forward'; };
    q.oninput = draw; draw(); q.focus();
    l.onclick = e => { const b = e.target.closest('.pk-row'); if (!b) return; const p = b.dataset.p; pick.has(p) ? pick.delete(p) : pick.add(p); draw(); };
    $('#fx', bg).onclick = close;
    go.onclick = async () => {
      go.disabled = true; go.textContent = 'Sending…';
      try { const r = await api(`/conversations/${S.sel}/forward`, { method: 'POST', body: { ids: picked.map(m => m.id), to: [...pick] } }); close(); GAL.on = false; GAL.sel.clear(); renderMsgs(); renderThreadHead(); toast(r.failed ? `Forwarded ${r.sent}, ${r.failed} failed: ${r.error || ''}` : `Forwarded (${r.sent} message${r.sent === 1 ? '' : 's'})`, !!r.failed); }
      catch (e) { toast(e.message, true); go.disabled = false; go.textContent = 'Forward'; }
    };
  });
}

// ---------- full-screen photo viewer (zoom · pan · rotate · thumbnails) ----------
const LB = { list: [], i: 0, el: null, x0: 0, z: 1, rot: 0, tx: 0, ty: 0, drag: null, pin: null };
function lbOpen(msgId) {
  LB.list = S.msgs.filter(m => isImg(m) && !m.error); LB.i = Math.max(0, LB.list.findIndex(m => m.id === msgId));
  if (!LB.list.length) return; lbClose();
  const el = LB.el = document.createElement('div'); el.className = 'lb';
  el.innerHTML = `<div class="lb-top"><span class="lb-cnt"></span><span class="lb-nm"></span>
      <button class="lb-b" id="lb-zo" title="Zoom out (−)">−</button><span class="lb-zv" id="lb-zv">100%</span><button class="lb-b" id="lb-zi" title="Zoom in (+)">+</button>
      <button class="lb-b" id="lb-rot" title="Rotate (R)">⟳</button><button class="lb-b" id="lb-fit" title="Reset (0)">⤢</button>
      <a class="lb-b" id="lb-dl" title="Download">${ic('dl')}</a><button class="lb-b" id="lb-x" title="Close (Esc)">${ic('x')}</button></div>
    <button class="lb-nav l" id="lb-p" title="Previous (←)">${ic('chevL')}</button><div class="lb-stage"><img class="lb-img" alt="" draggable="false"></div><button class="lb-nav r" id="lb-n" title="Next (→)">${ic('chevR')}</button><div class="lb-cap"></div><div class="lb-strip"></div>`;
  document.body.appendChild(el); document.addEventListener('keydown', lbKey, true);
  const st = $('.lb-stage', el), im = $('.lb-img', el);
  $('#lb-x', el).onclick = lbClose; $('#lb-p', el).onclick = () => lbGo(-1); $('#lb-n', el).onclick = () => lbGo(1);
  $('#lb-zi', el).onclick = () => lbZoom(1.4); $('#lb-zo', el).onclick = () => lbZoom(1 / 1.4); $('#lb-fit', el).onclick = lbReset; $('#lb-rot', el).onclick = () => { LB.rot = (LB.rot + 90) % 360; lbApply(); };
  el.addEventListener('mousedown', e => { if (e.target === el || (e.target === st && LB.z <= 1)) lbClose(); });
  // wheel / trackpad zoom around the pointer
  st.addEventListener('wheel', e => { e.preventDefault(); lbZoom(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY); }, { passive: false });
  st.addEventListener('dblclick', e => { if (LB.z > 1.05) lbReset(); else lbZoom(2.5, e.clientX, e.clientY); });
  // drag to pan when zoomed
  st.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || LB.z <= 1) return; LB.drag = { x: e.clientX, y: e.clientY, tx: LB.tx, ty: LB.ty }; st.setPointerCapture(e.pointerId); st.classList.add('pan'); });
  st.addEventListener('pointermove', e => { if (!LB.drag) return; LB.tx = LB.drag.tx + e.clientX - LB.drag.x; LB.ty = LB.drag.ty + e.clientY - LB.drag.y; lbApply(); });
  const up = () => { LB.drag = null; st.classList.remove('pan'); }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  // touch: swipe = next/prev, two fingers = pinch zoom, one finger when zoomed = pan
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  el.addEventListener('touchstart', e => { if (e.touches.length === 2) LB.pin = { d: dist(e.touches), z: LB.z }; else { LB.x0 = e.touches[0].clientX; LB.pin = null; if (LB.z > 1) LB.drag = { x: e.touches[0].clientX, y: e.touches[0].clientY, tx: LB.tx, ty: LB.ty }; } }, { passive: true });
  el.addEventListener('touchmove', e => { if (e.touches.length === 2 && LB.pin) { e.preventDefault(); LB.z = Math.min(8, Math.max(1, LB.pin.z * dist(e.touches) / LB.pin.d)); if (LB.z === 1) { LB.tx = LB.ty = 0; } lbApply(); } else if (LB.drag && LB.z > 1 && e.touches.length === 1) { LB.tx = LB.drag.tx + e.touches[0].clientX - LB.drag.x; LB.ty = LB.drag.ty + e.touches[0].clientY - LB.drag.y; lbApply(); } }, { passive: false });
  el.addEventListener('touchend', e => { const wasPan = LB.drag, wasPin = LB.pin; LB.drag = null; if (e.touches.length) return; LB.pin = null; if (wasPin || (wasPan && LB.z > 1)) return; const d = e.changedTouches[0].clientX - LB.x0; if (Math.abs(d) > 50) lbGo(d < 0 ? 1 : -1); }, { passive: true });
  lbShow();
}
function lbApply() {
  const el = LB.el; if (!el) return; const im = $('.lb-img', el); if (LB.z <= 1) { LB.tx = LB.ty = 0; }
  im.style.transform = `translate(${LB.tx}px,${LB.ty}px) rotate(${LB.rot}deg) scale(${LB.z})`; $('#lb-zv', el).textContent = Math.round(LB.z * 100) + '%'; el.classList.toggle('zoomed', LB.z > 1);
}
function lbZoom(f, cx, cy) {
  const el = LB.el; if (!el) return; const nz = Math.min(8, Math.max(1, LB.z * f)); if (nz === LB.z) return;
  if (cx != null) { const r = $('.lb-stage', el).getBoundingClientRect(), ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2), k = nz / LB.z; LB.tx = ox - (ox - LB.tx) * k; LB.ty = oy - (oy - LB.ty) * k; }
  LB.z = nz; lbApply();
}
function lbReset() { LB.z = 1; LB.rot = 0; LB.tx = LB.ty = 0; lbApply(); }
function lbShow() {
  const el = LB.el; if (!el) return; const m = LB.list[LB.i], n = LB.list.length; LB.z = 1; LB.rot = 0; LB.tx = LB.ty = 0;
  const im = $('.lb-img', el); im.classList.remove('bad'); im.onerror = () => { im.classList.add('bad'); $('.lb-cap', el).textContent = 'This picture could not be loaded'; }; im.src = mUrl(m.media.id); lbApply();
  $('.lb-cnt', el).textContent = `${LB.i + 1} / ${n}`;
  $('.lb-nm', el).textContent = `${m.dir === 'out' ? (m.agentName || 'You') : 'Customer'} · ${dayLabel(m.ts)} ${fmtTime(m.ts)}`;
  $('.lb-cap', el).textContent = m.text || ''; const dl = $('#lb-dl', el); dl.href = mUrl(m.media.id, 1); dl.setAttribute('download', m.media.name || '');
  $('#lb-p', el).hidden = LB.i === 0; $('#lb-n', el).hidden = LB.i === n - 1;
  const strip = $('.lb-strip', el); strip.hidden = n < 2;
  if (!strip.children.length) strip.innerHTML = LB.list.map((x, j) => `<img data-j="${j}" loading="lazy" src="${mUrl(x.media.id)}" alt="">`).join('');
  [...strip.children].forEach((t, j) => t.classList.toggle('on', j === LB.i)); const on = strip.children[LB.i]; if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  strip.onclick = e => { const t = e.target.closest('[data-j]'); if (t) { LB.i = +t.dataset.j; lbShow(); } };
  [LB.i - 1, LB.i + 1].forEach(j => { if (LB.list[j]) new Image().src = mUrl(LB.list[j].media.id); }); // load the neighbours so the next one is instant
}
function lbGo(d) { const j = LB.i + d; if (j < 0 || j >= LB.list.length) return; LB.i = j; lbShow(); }
function lbKey(e) {
  if (!LB.el) return; const k = e.key, stop = () => { e.preventDefault(); e.stopPropagation(); };
  if (k === 'Escape') { stop(); LB.z > 1 ? lbReset() : lbClose(); } else if (k === 'ArrowLeft') { stop(); lbGo(-1); } else if (k === 'ArrowRight') { stop(); lbGo(1); }
  else if (k === '+' || k === '=') { stop(); lbZoom(1.3); } else if (k === '-' || k === '_') { stop(); lbZoom(1 / 1.3); } else if (k === '0') { stop(); lbReset(); } else if (k === 'r' || k === 'R') { stop(); LB.rot = (LB.rot + 90) % 360; lbApply(); }
}
function lbClose() { if (LB.el) { LB.el.remove(); LB.el = null; } document.removeEventListener('keydown', lbKey, true); }
