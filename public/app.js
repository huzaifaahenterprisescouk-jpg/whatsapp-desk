/* WhatsApp Desk – dashboard (vanilla JS, no build step) */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICONS = {
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path d="M16 10l-2 2 2 2"/>', panelOpen: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path d="M14 10l2 2-2 2"/>',
  chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  inbox: '<path d="M21 12a8 8 0 0 1-11.7 7L4 20l1.1-4.4A8 8 0 1 1 21 12z"/>',
  org: '<path d="M4 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16"/><path d="M14 9h5a1 1 0 0 1 1 1v11"/><path d="M8 8h2M8 12h2M8 16h2M17 13h0M17 17h0"/><path d="M3 21h18"/>',
  team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M17 14c2.2 0 4 1.8 4 4"/>',
  box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L21.5 8H6"/>',
  send: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  up: '<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 20h16"/>',
  down: '<path d="M12 4v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>',
  check: '<path d="M20 6L9 17l-5-5"/>', x: '<path d="M18 6L6 18M6 6l12 12"/>', out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  back: '<path d="M15 18l-6-6 6-6"/>', plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>', bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  shop: '<path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M3 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3"/><path d="M10 20v-5h4v5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', play: '<path d="M6 4l14 8-14 8z"/>', edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24">${ICONS[n] || ''}</svg>`;

const S = {
  collapsed: localStorage.getItem('wd_side') === '1', token: localStorage.getItem('wd_token') || '', me: null, agents: [], orgs: [], settings: {}, convs: [], live: false, verifyToken: '', orderCount: 0,
  view: 'overview', tab: 'mine', q: '', sel: null, msgs: [], selOrders: [], orders: [], orderQ: '', orderSrc: '', orderAdd: '', srcs: [], ms: null, es: null,
  sim: { open: false, phone: '923001230000', name: 'Test Customer', msgs: [] },
};

// ---------- utils ----------
async function api(path, { method = 'GET', body, raw } = {}) {
  const r = await fetch('/api' + path, { method, headers: { Authorization: 'Bearer ' + S.token, ...(raw ? {} : { 'Content-Type': 'application/json' }) }, body: raw || (body ? JSON.stringify(body) : undefined) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && S.me) { logout(); throw new Error('Session expired'); }
  if (!r.ok) throw new Error(j.error || 'Something went wrong');
  return j;
}
let toastT;
function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.className = 'show' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 3200); }
const initials = n => String(n || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const agent = id => S.agents.find(a => a.id === id);
const avatar = (a, cls = '') => `<div class="avatar ${cls}" style="background:${a ? a.color : '#94a3a0'}">${esc(initials(a ? a.name : '?'))}</div>`;
const fmtTime = ts => { const d = new Date(ts), n = new Date(); const same = d.toDateString() === n.toDateString(); return same ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : (n - d < 6 * 864e5 ? d.toLocaleDateString([], { weekday: 'short' }) : d.toLocaleDateString([], { day: 'numeric', month: 'short' })); };
const dayLabel = ts => { const d = new Date(ts), n = new Date(); if (d.toDateString() === n.toDateString()) return 'Today'; const y = new Date(n - 864e5); return d.toDateString() === y.toDateString() ? 'Yesterday' : d.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' }); };
const STATUS = { bot: ['Bot', ''], waiting: ['Waiting', 'amber'], assigned: ['Assigned', 'green'], resolved: ['Resolved', 'blue'] };
const statusPill = s => { const [l, c] = STATUS[s] || [s, '']; return `<span class="pill ${c}">${l}</span>`; };
const ORDER_COLORS = { dispatched: 'amber', 'pending dispatch': '', 'self collection': 'blue', confirmed: 'blue', processing: 'violet', packed: 'violet', shipped: 'amber', 'out for delivery': 'amber', delivered: 'green', cancelled: 'red', returned: 'red', 'on hold': 'red', pending: '' };
const orderPill = s => `<span class="pill ${ORDER_COLORS[String(s).toLowerCase()] ?? ''}">${esc(s || 'Received')}</span>`;
const ORDER_STATUSES = ['Pending', 'Pending dispatch', 'Dispatched', 'Self collection', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'On hold', 'Cancelled', 'Returned'];
const testPhoneOn = () => (S.settings || {}).showTestPhone !== '0';
const groupAvatar = (cls = '') => `<div class="avatar grp ${cls}">${ic('team')}</div>`;
const isAdmin = () => S.me && S.me.role === 'admin';
const canCheques = () => isAdmin() || !!((S.agents || []).find(x => x.id === (S.me || {}).id) || S.me || {}).chequeAccess;
const canRetail = () => isAdmin() || !!((S.agents || []).find(x => x.id === (S.me || {}).id) || S.me || {}).retailAccess;
const sortConvs = () => S.convs.sort((a, b) => b.updatedAt - a.updatedAt);


// ---------- Gmail-style confirm / prompt dialogs (replace the browser's grey pop-ups) ----------
function gdialog({ title = '', text = '', input = null, ok = 'OK', cancel = 'Cancel', danger = false }) {
  return new Promise(resolve => {
    document.querySelectorAll('.gdlg-bg').forEach(x => x.remove());
    const bg = document.createElement('div'); bg.className = 'gdlg-bg';
    bg.innerHTML = `<div class="gdlg" role="alertdialog" aria-modal="true">${title ? `<h3>${esc(title)}</h3>` : ''}${text ? `<div class="gdt-text">${esc(text)}</div>` : ''}${input !== null ? `<input class="gdlg-in" type="text" value="${esc(input)}" autocomplete="off">` : ''}<div class="gdlg-acts"><button class="gdlg-b" data-x="0">${esc(cancel)}</button><button class="gdlg-b pri ${danger ? 'dng' : ''}" data-x="1">${esc(ok)}</button></div></div>`;
    const prev = document.activeElement, field = bg.querySelector('.gdlg-in');
    const done = v => { document.removeEventListener('keydown', key, true); bg.remove(); try { prev && prev.focus && prev.focus(); } catch {} resolve(v); };
    const val = () => field ? field.value : true;
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(input !== null ? null : false); } else if (e.key === 'Enter' && !e.target.closest('[data-x="0"]')) { e.preventDefault(); e.stopPropagation(); done(val()); } }
    bg.addEventListener('mousedown', e => { if (e.target === bg) done(input !== null ? null : false); });
    bg.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) done(b.dataset.x === '1' ? val() : (input !== null ? null : false)); });
    document.addEventListener('keydown', key, true); document.body.appendChild(bg);
    (field || bg.querySelector('.pri')).focus(); field && field.select();
  });
}
// the button says what it does ("Delete", "Discard"…), like Gmail
function gconfirm(text, opts = {}) {
  const verb = (/^(delete forever|delete|remove|discard|cancel|send|unlink|disconnect|clear)\b/i.exec(String(text)) || [])[1];
  const label = verb ? verb.replace(/^./, c => c.toUpperCase()) : 'OK';
  return gdialog({ text: String(text), ok: opts.ok || label, cancel: opts.cancel || 'Cancel', title: opts.title || '' });
}
const gprompt = (title, value = '', opts = {}) => gdialog({ title, input: value, ok: opts.ok || 'OK' });

// ---------- Back / Forward (Alt+←, Alt+→, mouse buttons) works inside the open section ----------
// Opening a viewer, an email or a chat adds a history step; Back closes it (instead of jumping to another section).
const LAYERS = []; let layerSeq = 0, layerSkip = 0;
function layerPush(close, el) { navFlush(); const l = { id: ++layerSeq, close, el }; LAYERS.push(l); try { history.pushState({ wdLayer: l.id }, '', location.href); } catch {} return l; }
function layerDrop(l) { // the screen was closed by its own button / Esc: take its history step away too
  const i = l ? LAYERS.indexOf(l) : -1; if (i < 0) return; LAYERS.splice(i, 1);
  if (history.state && history.state.wdLayer === l.id) { layerSkip++; history.back(); }
}
window.addEventListener('popstate', e => {
  if (layerSkip > 0) { layerSkip--; if (!layerSkip && navPend) { navPend = false; navTrack(); } return; }
  const l = LAYERS.pop(); if (l) { l.close(); return; }
  const st = e.state; if (st && st.wdKey) navRestore(st.snap); // Back / Forward between screens of the same section (folder, search, tab) or between sections
});

// ---------- every screen is one history step ----------
// Alt+← (or the mouse Back button) returns to the screen you were just on: the mail folder / label / search you had before,
// the earlier section, etc. A section registers its own state with NAVSNAP.<view> = { get, set, refresh }.
const NAVSNAP = {}; let navT = 0, navPend = false;
function navSnap() { const s = { view: S.view }, h = NAVSNAP[S.view]; if (h) { try { s.d = h.get(); } catch {} } return s; }
function navSoon() { clearTimeout(navT); navT = setTimeout(navTrack, 150); }
function navFlush() { if (navT) { clearTimeout(navT); navTrack(); } }
function navTrack() {
  navT = 0; if (!S.me || !S.view) return;
  if (layerSkip > 0) { navPend = true; return; } // a history step is still being taken away; continue when it is done
  if (LAYERS.length) return;                     // an open viewer / chat / email has its own step
  const s = navSnap(), k = JSON.stringify(s), cur = history.state;
  if (cur && cur.wdKey === k) return;
  if (cur && cur.from === k) { layerSkip++; history.back(); return; } // back on the screen we came from: do not leave a duplicate step
  const o = cur && cur.snap, same = (a, b) => JSON.stringify({ ...a, q: 0 }) === JSON.stringify({ ...b, q: 0 });
  const qOnly = !!(o && o.view === s.view && s.d && o.d && s.d.q && o.d.q && same(s.d, o.d)); // typing in the search box edits one step
  const st = { wdKey: k, snap: s, from: qOnly ? cur.from : (cur && cur.wdKey) || '' };
  try { if (cur && cur.wdKey !== undefined && !qOnly) history.pushState(st, '', '#' + S.view); else history.replaceState(st, '', '#' + S.view); } catch {}
}
function navRestore(s) {
  if (!s || !S.me) return;
  const same = S.view === s.view, h = NAVSNAP[s.view];
  S.view = s.view; if (h && s.d) h.set(s.d);
  if (same && h && h.refresh) h.refresh();
  else { $$('.nav button').forEach(x => x.classList.toggle('on', x.dataset.v === S.view)); renderView(); }
}
NAVSNAP.inbox = { get: () => ({ t: S.tab }), set: d => { S.tab = d.t; }, refresh: () => renderList() };
new MutationObserver(() => { for (const l of [...LAYERS]) if (l.el && !l.el.isConnected) layerDrop(l); }).observe(document.body, { childList: true });

function modal(html, mount) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal">${html}</div>`;
  bg.addEventListener('mousedown', e => { if (e.target === bg) bg.remove(); });
  document.body.appendChild(bg); layerPush(() => bg.remove(), bg); mount && mount(bg, () => bg.remove()); return bg;
}

// ---------- auth ----------
function logout() { localStorage.removeItem('wd_token'); S.token = ''; S.me = null; if (S.es) S.es.close(); resetTheme(); renderLogin(); }

async function renderLogin() {
  const pubData = await fetch('/api/public').then(r => r.json());
  $('#app').innerHTML = loginHTML(pubData.login, pubData.business); // layout comes from Settings → Login page
  $('#pwtg').onclick = () => { const i = $('#pw'); i.type = i.type === 'password' ? 'text' : 'password'; };
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    try { const r = await fetch('/api/login', { method: 'POST', body: JSON.stringify({ username: $('#un').value, password: $('#pw').value }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error); S.token = j.token; localStorage.setItem('wd_token', j.token); boot(); }
    catch (err) { $('#lerr').textContent = err.message; }
  };
}

async function boot() {
  if (!S.token) return renderLogin();
  try {
    const d = await api('/bootstrap');
    Object.assign(S, { erpDocs: !!d.erpDocs, ownOnly: !!d.ownOnly, retailRegionList: d.retailRegionList || [], me: d.me, agents: d.agents, orgs: d.organizations, settings: d.settings, convs: d.conversations, live: d.live, mode: d.mode, callsApi: !!d.callsApi, verifyToken: d.verifyToken, orderCount: d.orderCount });
  } catch { return renderLogin(); }
  S.tab = 'mine'; S.view = location.hash.slice(1) || 'overview';
  // this person's own look (colour, background picture) is applied everywhere right after sign-in
  const lt = loadTheme(); applyTheme(); lt.then(applyTheme);
  renderShell(); applyBrand(); connectEvents();
}

// ---------- live events ----------
// the administrator changed who may open Cheque details (or retail): the menu of everybody updates without signing in again
let _accBusy = false;
async function accessChanged() {
  if (_accBusy || !S.me) return; _accBusy = true;
  try {
    const had = canCheques(); await reload();
    if (S.view === 'cheques' && !canCheques() && !isAdmin()) { S.view = 'inbox'; location.hash = 'inbox'; renderShell(); }
    else if (had !== canCheques()) { const nv = $('.nav'); if (nv && typeof navButtons === 'function') { nv.innerHTML = navButtons(); } else renderShell(); if (typeof toast === 'function' && !isAdmin()) toast(canCheques() ? 'Cheque details is now open for you' : 'Cheque details was switched off for you'); }
  } catch {} finally { _accBusy = false; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.me && !isAdmin()) accessChanged(); });
function connectEvents() {
  if (S.es) S.es.close();
  S.es = new EventSource('/api/events?token=' + encodeURIComponent(S.token));
  S.es.onmessage = ev => {
    const e = JSON.parse(ev.data);
    if (e.type === 'access') return accessChanged();
    if (e.type === 'wapost') return onWaPostEvent(e.status);
    if (e.type === 'mail') return mailEvent(e.thread, e.quiet);
    if (e.type === 'mailfail') { toast(`Could not send "${e.subject || 'your message'}": ${e.error}. It was saved in Drafts.`, true); if (typeof mailExtraRefresh === 'function' && S.view === 'mail') mailExtraRefresh(); return; }
    if (e.type === 'mailprog') return mailProgress(e);
    if (e.type === 'wa') return onWaEvent(e.status);
    if (e.type === 'wamode') return onWaMode(e);
    if (e.type === 'call') return onCallEvent(e.call);
    if (e.type === 'webcall') return onWebCallEvent(e.call);
    if (e.type === 'conversation') {
      const i = S.convs.findIndex(c => c.phone === e.conversation.phone);
      if (i >= 0) S.convs[i] = e.conversation; else S.convs.push(e.conversation);
      sortConvs(); refreshAgentsLoad(); updateBadges();
      if (S.view === 'inbox') { renderList(); if (S.sel === e.conversation.phone) { renderThreadHead(); renderInfo(); } }
      if (S.view === 'overview') renderView();
      if (S.view === 'groups' && e.conversation.isGroup && typeof groupsRefresh === 'function') groupsRefresh();
    } else if (e.type === 'conversation-removed') {
      S.convs = S.convs.filter(c => c.phone !== e.phone); if (S.sel === e.phone) { S.sel = null; S.msgs = []; }
      if (S.view === 'inbox') renderList(); else if (S.view === 'overview') renderView();
    } else if (e.type === 'messages-deleted') { if (typeof galDeleted === 'function') galDeleted(e);
    } else if (e.type === 'message') {
      const m = e.message;
      if (S.sel === m.phone && S.view === 'inbox') {
        const i = S.msgs.findIndex(x => x.id === m.id); if (i >= 0) S.msgs[i] = m; else S.msgs.push(m);
        renderMsgs(); refreshSugg(); if (m.dir === 'in') api(`/conversations/${m.phone}/read`, { method: 'POST' }).catch(() => {});
      }
      if (m.dir === 'in' && typeof deskNotifyMessage === 'function') deskNotifyMessage(m);
      if (S.sim.phone === m.phone) { const i = S.sim.msgs.findIndex(x => x.id === m.id); if (i >= 0) S.sim.msgs[i] = m; else S.sim.msgs.push(m); renderSim(); }
      if (m.dir === 'in' && S.sel !== m.phone) {
        const c = S.convs.find(c => c.phone === m.phone);
        if (c && (c.agentId === S.me.id || c.status === 'waiting') && m.phone !== S.sim.phone) toast(`New message from ${c.name}`);
      }
    }
  };
}
function refreshAgentsLoad() { for (const a of S.agents) a.load = S.convs.filter(c => c.agentId === a.id && c.status === 'assigned').length; }

// ---------- shell ----------
const NAV = [['overview', 'home', 'Overview'], ['inbox', 'inbox', 'WhatsApp'], ['find', 'search', 'Company report'], ['dcs', 'doc', 'DC files'], ['itemsync', 'bolt', 'DC items sync'], ['mail', 'mail', 'Email'], ['orgs', 'org', 'Organizations'], ['links', 'link', 'WhatsApp links'], ['groups', 'team', 'Groups'], ['orders', 'box', 'Order tracking'], ['quotes', 'doc', 'Quotations'], ['scan', 'box', 'Scan backup'], ['pofollow', 'mail', 'PO follow-up'], ['cheques', 'doc', 'Cheque details'], ['store', 'cart', 'Store'], ['social', 'send', 'Social posting'], ['prodstats', 'chart', 'Product analytics'], ['retail', 'shop', 'Retail shops'], ['team', 'team', 'Team'], ['reports', 'mail', 'Reports'], ['daily', 'chart', 'Daily report'], ['integrations', 'bolt', 'Integrations'], ['settings', 'cog', 'Settings']];
// the sections this person is allowed to use (admin-only pages are not offered to team members)
const navAllowed = () => NAV.filter(n => (n[0] === 'settings' || isAdmin() || !(S.me && Array.isArray(S.me.navAllow)) || S.me.navAllow.includes(n[0])) && ((n[0] !== 'settings' && n[0] !== 'scan' && n[0] !== 'integrations' && n[0] !== 'itemsync' && n[0] !== 'reports' && n[0] !== 'daily' && n[0] !== 'orgs' && n[0] !== 'links' && n[0] !== 'groups' && n[0] !== 'social' && n[0] !== 'prodstats') || isAdmin()) && (n[0] !== 'retail' || canRetail()) && (n[0] !== 'cheques' || canCheques()));
// ...minus the ones this person chose to hide (their own choice only; hidden sections keep running in the background)
const navStd = () => NAV.filter(n => !['settings', 'scan', 'integrations', 'itemsync', 'reports', 'daily', 'orgs', 'links', 'groups', 'social', 'prodstats'].includes(n[0]));
const navShown = () => { const h = (S.me && S.me.hiddenNav) || []; return navAllowed().filter(n => n[0] === 'settings' || !h.includes(n[0])); };
const navButtons = () => navShown().map(([k, i, l]) => `<button data-v="${k}" title="${l}" class="${S.view === k ? 'on' : ''}">${ic(i)}<span>${l}</span>${k === 'inbox' ? '<span class="count" id="ibadge" hidden></span>' : k === 'find' ? '<span class="count dcabadge" id="dcabadge" hidden></span>' : ''}</button>`).join('');
// the name and logo chosen in Settings → Login page (and the business name) are used inside the app too: sidebar, empty chat, browser tab
function brandInfo() {
  let lp = {}; try { lp = JSON.parse((S.settings && S.settings.loginPage) || '{}') || {}; } catch {}
  return { name: String(lp.brandName || (S.settings && S.settings.businessName) || 'WhatsApp Desk'), image: typeof lp.brandImage === 'string' && lp.brandImage.startsWith('data:image/') ? lp.brandImage : '' };
}
const brandMark = b => `<div class="logo-mark ${b.image ? 'pic' : ''}">${b.image ? `<img src="${esc(b.image)}" alt="">` : ic('inbox')}</div>`;
function applyBrand() {
  const b = brandInfo(), lg = $('.side-top .logo'); if (lg) lg.innerHTML = `${brandMark(b)}<span class="lt">${esc(b.name)}</span>`;
  const e = $('#chat-brand'); if (e) e.textContent = b.name;
  window.BASE_TITLE = b.name; try { document.title = b.name; if (typeof updateBadges === 'function') updateBadges(); } catch {}
  let ic0 = document.querySelector('link[rel="icon"]'); if (ic0) { if (!ic0.dataset.orig) ic0.dataset.orig = ic0.href; if (b.image) ic0.href = b.image; else ic0.href = ic0.dataset.orig; }
}
function renderShell() {
  $('#app').innerHTML = `
  <div class="shell ${S.collapsed ? 'collapsed' : ''}" id="shell">
    <aside class="side">
      <div class="side-top"><div class="logo">${brandMark(brandInfo())}<span class="lt">${esc(brandInfo().name)}</span></div><button class="side-toggle" id="sidetg" title="${S.collapsed ? 'Expand sidebar' : 'Collapse sidebar'}" aria-label="Toggle sidebar">${ic(S.collapsed ? 'panelOpen' : 'panel')}</button></div>
      <nav class="nav">${navButtons()}</nav>
      <div class="side-foot">
        <button class="navedit" id="mnu" title="Choose which menu sections to show">${ic('sliders')}<span>Customize menu</span></button>
        <div class="conn">${connHtml()}</div>
        <div class="me">${avatar(S.me)}<div>${esc(S.me.name)}<small>${isAdmin() ? 'Administrator' : 'Team member'}</small></div><button title="Downloads – where files are saved" id="dlset">${ic('down')}</button><button title="Theme & background" id="thm">${ic('palette')}</button><button title="Sign out" id="lo">${ic('out')}</button></div>
      </div>
    </aside>
    <main class="main" id="main"></main>
  </div>
  <button class="fab" id="fab" ${testPhoneOn() ? '' : 'hidden style="display:none"'}>${ic('phone')} Test phone</button><div id="simhost"></div>`;
  $('.nav').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.view = b.dataset.v; location.hash = S.view; $$('.nav button').forEach(x => x.classList.toggle('on', x === b)); renderView(); };
  $('#sidetg').onclick = () => { S.collapsed = !S.collapsed; localStorage.setItem('wd_side', S.collapsed ? '1' : '0'); $('#shell').classList.toggle('collapsed', S.collapsed); const b = $('#sidetg'); b.innerHTML = ic(S.collapsed ? 'panelOpen' : 'panel'); b.title = S.collapsed ? 'Expand sidebar' : 'Collapse sidebar'; };
  $('#thm').onclick = () => openTheme(); $('#dlset').onclick = () => window.DL && DL.openSettings(); $('#mnu').onclick = () => modal(`<h3>Menu sections</h3><div id="navpick"></div><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn primary" onclick="this.closest('.modal-bg').remove()">Done</button></div>`, bg => navPicker($('#navpick', bg))); $('#lo').onclick = logout; $('#fab').onclick = () => { S.sim.open = true; openSim(); };
  updateBadges(); renderView(); if (S.sim.open && testPhoneOn()) openSim();
}
function updateBadges() { const b = $('#ibadge'); if (!b) return; const n = S.convs.filter(c => c.status === 'waiting' || (c.agentId === S.me.id && c.unread > 0)).length; b.hidden = !n; b.textContent = n; }
function renderView() {
  if ((S.view === 'scan' || S.view === 'orgs' || S.view === 'links' || S.view === 'groups' || S.view === 'integrations' || S.view === 'itemsync' || S.view === 'social' || S.view === 'prodstats' || S.view === 'daily' || (S.view === 'cheques' && !canCheques())) && !isAdmin()) { S.view = 'inbox'; location.hash = 'inbox'; $$('.nav button').forEach(x => x.classList.toggle('on', x.dataset.v === 'inbox')); }
  if (S.view === 'retail' && !canRetail()) { S.view = 'inbox'; location.hash = 'inbox'; $$('.nav button').forEach(x => x.classList.toggle('on', x.dataset.v === 'inbox')); }
  const v = { overview: viewOverview, inbox: viewInbox, find: viewFind, mail: viewMail, orgs: viewOrgs, links: viewLinks, groups: typeof viewGroups === 'function' ? viewGroups : viewOverview, scan: typeof viewScanLog === 'function' ? viewScanLog : viewOverview, orders: viewOrders, store: viewStore, social: typeof viewSocial === 'function' ? viewSocial : viewOverview, prodstats: typeof viewProdStats === 'function' ? viewProdStats : viewOverview, retail: viewRetail, team: viewTeam, reports: viewReports, daily: typeof viewDaily === 'function' ? viewDaily : viewOverview, pofollow: typeof viewPoFollow === 'function' ? viewPoFollow : viewOverview, cheques: typeof viewCheques === 'function' ? viewCheques : viewOverview, quotes: typeof viewQuotes === 'function' ? viewQuotes : viewOverview, dcs: typeof viewDcs === 'function' ? viewDcs : viewOverview, integrations: viewIntegrations, itemsync: typeof viewItemSync === 'function' ? viewItemSync : viewOverview, settings: viewSettings }[S.view] || viewOverview;
  $('#main').innerHTML = ''; v(); navSoon();
}
const pageHead = (t, sub, actions = '') => `<div class="page-h"><div><h1>${t}</h1><p>${sub}</p></div><div class="row">${actions}</div></div>`;

// ---------- overview ----------
function viewOverview() {
  if (!isAdmin()) return viewMyOverview();
  const c = S.convs.filter(x => !x.isGroup), today = new Date().setHours(0, 0, 0, 0);
  const open = c.filter(x => x.status === 'assigned').length, waiting = c.filter(x => x.status === 'waiting').length;
  const resolved = c.filter(x => x.status === 'resolved' && x.resolvedAt >= today).length, bot = c.filter(x => x.status === 'bot').length;
  const max = Math.max(1, ...S.agents.map(a => a.load || 0));
  $('#main').innerHTML = `<div class="page">
    ${pageHead('Overview', `Hello ${esc(S.me.name.split(' ')[0])} — here is what is happening in ${esc(S.settings.businessName)} today.`, `<button class="btn primary" onclick="S.view='inbox';location.hash='inbox';renderShell()">${ic('inbox')} Open inbox</button>`)}
    <div class="grid" style="margin-bottom:16px;grid-template-columns:repeat(auto-fit,minmax(190px,1fr))">
      <div class="card kpi"><div class="l">${ic('inbox')} With team</div><div class="v">${open}</div><div class="s">chats assigned to a person</div></div>
      <div class="card kpi"><div class="l">${ic('bolt')} Waiting</div><div class="v" style="color:${waiting ? 'var(--amber)' : 'inherit'}">${waiting}</div><div class="s">need an agent</div></div>
      <div class="card kpi"><div class="l">${ic('check')} Resolved today</div><div class="v">${resolved}</div><div class="s">${bot} chat${bot === 1 ? '' : 's'} with the bot right now</div></div>
      <span id="od_top_x" style="display:contents"></span>
    </div>
    <div class="card pad" id="odpanel" style="margin-bottom:16px"><div class="hint">Loading orders…</div></div>
    <div class="grid g2">
      <div class="card pad"><div class="h3">Team workload</div>
        ${S.agents.map(a => `<div class="load-row"><div class="row">${avatar(a, 'sm')}<span style="font-weight:600">${esc(a.name)}</span></div><div class="bar"><i style="width:${(a.load || 0) / max * 100}%;background:${a.color}"></i></div><b>${a.load || 0}</b></div>`).join('')}
        <p class="hint" style="margin-top:8px">Off-duty members are skipped by routing. Organizations fall back to their backup person.</p></div>
      <div class="card pad"><div class="h3">How a chat flows</div><div class="flow">
        <div class="step"><div class="n">1</div><div><b>Customer messages your number</b><div class="hint">The bot greets them with a tap-to-choose menu.</div></div></div>
        <div class="step"><div class="n">2</div><div><b>They say which organization they are from</b><div class="hint">Matched against your ${S.orgs.length} organizations (typos and short names work).</div></div></div>
        <div class="step"><div class="n">3</div><div><b>The chat goes to the person handling it</b><div class="hint">Primary owner first, then backup, then least busy member.</div></div></div>
        <div class="step"><div class="n">4</div><div><b>Order questions answer themselves</b><div class="hint">Looked up from your tracking sheet by Order ID or phone.</div></div></div>
      </div></div>
    </div></div>`;
  odMount('#odpanel', 'overview');
}


// what a team member sees: only their own chats and the orders of the companies they look after (nothing about the team, routing or settings)
function viewMyOverview() {
  $('#main').innerHTML = `<div class="page">
    ${pageHead('Overview', `Hello ${esc(S.me.name.split(' ')[0])} — the orders of the companies you look after.`, `<button class="btn primary" onclick="S.view='inbox';location.hash='inbox';renderShell()">${ic('inbox')} Open inbox</button>`)}
    <div class="card pad" id="odpanel" style="margin-bottom:16px"><div class="hint">Loading orders…</div></div></div>`;
  odMount('#odpanel', 'overview');
}

// (the orders panel of the Overview and of Find PO lives in orderdash.js)
const ymd = (back = 0) => { const d = new Date(); d.setDate(d.getDate() - back); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ---------- inbox ----------
function viewInbox() {
  $('#main').innerHTML = `<div class="inbox ${S.sel ? 'chat-open' : ''}" id="ib">
    <section class="list"><div class="list-h"><div class="lh-t"><h2>Inbox</h2><button class="btn sm primary" id="newchat" title="Start a WhatsApp chat with a phone number">+ New chat</button></div><div class="search">${ic('search')}<input type="search" id="q" placeholder="Search name, phone or organization" value="${esc(S.q)}"></div></div>
      <div class="tabs" id="tabs"></div><div class="convs" id="convs"></div></section>
    <section class="thread" id="thread"></section>
    <aside class="info" id="info"></aside></div>`;
  $('#q').oninput = e => { S.q = e.target.value; renderList(); };
  $('#newchat').onclick = newChatModal;
  renderList(); renderThread(); renderInfo();
}
// "New chat": a team member types a phone number (and optionally a name and first message) and starts the WhatsApp conversation
function newChatModal() {
  modal(`<h3>New WhatsApp chat</h3><p class="hint" style="margin:0 0 12px">Type the customer's number with the country code (03xx… is read as Pakistan, +92). The chat is added to your <b>Mine</b> list.</p>
    <div class="field"><label>Phone number</label><input type="tel" id="nc-ph" placeholder="e.g. 92 300 1234567" autocomplete="off"></div>
    <div class="field"><label>Name (optional)</label><input type="text" id="nc-nm" placeholder="Customer or company name" autocomplete="off"></div>
    <div class="field"><label>First message (optional)</label><textarea id="nc-tx" rows="3" placeholder="Leave empty to just open the chat"></textarea></div>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px"><button class="btn" id="nc-x">Cancel</button><button class="btn primary" id="nc-go">Start chat</button></div>`, (bg, close) => {
    const ph = $('#nc-ph', bg); ph.focus(); $('#nc-x', bg).onclick = close;
    const go = async () => {
      const b = $('#nc-go', bg); b.disabled = true;
      try {
        const r = await api('/conversations/new', { method: 'POST', body: { phone: ph.value, name: $('#nc-nm', bg).value, text: $('#nc-tx', bg).value } });
        close(); S.tab = 'mine'; S.q = ''; const q = $('#q'); if (q) q.value = ''; setTimeout(() => { renderList(); openConv(r.phone); }, 200);
      } catch (e) { toast(e.message, true); b.disabled = false; if (e.phone) { close(); setTimeout(() => openConv(e.phone), 200); } }
    };
    $('#nc-go', bg).onclick = go; ph.onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}
function tabFilter(t) {
  const c = S.convs;
  return t === 'groups' ? c.filter(x => x.isGroup && x.status !== 'resolved') : t === 'mine' ? c.filter(x => x.agentId === S.me.id && x.status === 'assigned') : t === 'waiting' ? c.filter(x => x.status === 'waiting')
    : t === 'resolved' ? c.filter(x => x.status === 'resolved') : c.filter(x => x.status !== 'resolved');
}
function renderList() {
  navSoon();
  if (!$('#convs')) return;
  const tabs = S.ownOnly ? [['mine', 'Mine'], ['resolved', 'Resolved']] : [['mine', 'Mine'], ['waiting', 'Unassigned'], ['all', 'All'], ['resolved', 'Resolved']];   // ownOnly: a team member only has their own chats
  if (S.convs.some(x => x.isGroup)) tabs.splice(tabs.length - 1, 0, ['groups', 'Groups']);   // WhatsApp groups (members see only the ones assigned to them)
  if (!tabs.some(t => t[0] === S.tab)) S.tab = 'mine';
  $('#tabs').innerHTML = tabs.map(([k, l]) => `<button data-t="${k}" class="${S.tab === k ? 'on' : ''}">${l}<span class="c">${tabFilter(k).length}</span></button>`).join('');
  $('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) { S.tab = b.dataset.t; renderList(); } };
  const q = S.q.toLowerCase();
  const list = tabFilter(S.tab).filter(c => !q || [c.name, c.isGroup ? '' : c.phone, c.orgName].join(' ').toLowerCase().includes(q));
  $('#convs').innerHTML = list.length ? list.map(c => {
    const a = agent(c.agentId);
    return `<button class="conv ${S.sel === c.phone ? 'on' : ''}" data-p="${c.phone}">${c.isGroup ? groupAvatar() : avatar(a || null)}
      <div class="body"><div class="top"><span class="nm">${esc(c.name)}</span><span class="tm">${fmtTime(c.updatedAt)}</span></div>
      <div class="top"><span class="cpv">${esc(c.lastPreview || '—')}</span>${c.unread ? `<span class="badge">${c.unread}</span>` : ''}</div>
      <div class="meta">${c.isGroup ? `<span class="pill blue">Group</span>${a ? '' : '<span class="pill amber">Not assigned</span>'}` : statusPill(c.status)}${c.orgName ? `<span class="pill violet">${esc(c.orgName)}</span>` : ''}${a && c.agentId !== S.me.id ? `<span class="hint">${esc(a.name.split(' ')[0])}</span>` : ''}</div></div></button>`;
  }).join('') : `<div class="empty"><div><div class="big">${ic('inbox')}</div><b>Nothing here</b><div class="hint">${S.tab === 'mine' ? 'Chats assigned to you will appear here.' : 'No chats match.'}</div></div></div>`;
  $('#convs').onclick = e => { const b = e.target.closest('.conv'); if (b) openConv(b.dataset.p); };
}
const closeChat = () => { S.chatLay = null; S.sel = null; if ($('#ib')) $('#ib').classList.remove('chat-open'); renderThread(); renderList(); renderInfo(); };
async function openConv(phone) {
  S.sel = phone; $('#ib') && $('#ib').classList.add('chat-open');
  if (!S.chatLay || !LAYERS.includes(S.chatLay)) S.chatLay = layerPush(closeChat);
  try { const d = await api(`/conversations/${phone}/messages`); S.msgs = d.messages.filter(m => !(m.dir !== 'out' && !m.media && /^\[(unsupported|reaction|system)( received)?\]$|^\[this message type is not supported here/.test(String(m.text || '').trim())));  S.selOrders = d.orders; S.sugg = d.suggestion && d.suggestion.since !== S.suggDismissed ? d.suggestion : null; S.aiOut = null; } catch (e) { toast(e.message, true); }
  const c = S.convs.find(c => c.phone === phone); if (c && c.unread) { c.unread = 0; api(`/conversations/${phone}/read`, { method: 'POST' }).catch(() => {}); updateBadges(); }
  renderList(); renderThread(); renderInfo();
}
const QUICK = ['Thanks for contacting us — one moment please.', 'Could you please share your order ID?', 'Your order is on its way 🚚', 'Is there anything else I can help you with?'];
function renderThread() {
  const el = $('#thread'); if (!el) return;
  const c = S.convs.find(c => c.phone === S.sel);
  const ibx = $('#ib'); if (ibx) ibx.classList.toggle('nochat', !c);
  if (!c) { el.innerHTML = `<div class="empty"><div><div class="big">${ic('inbox')}</div><b style="font-size:18px" id="chat-brand">${esc(brandInfo().name)}</b><div class="hint" style="margin-top:6px">Select a conversation on the left to read and reply,<br>send voice notes, photos and files.</div></div></div>`; return; }
  el.innerHTML = `<div class="thread-h" id="th"></div><div class="msgs" id="msgs"></div><div id="sugg"></div><div id="cmpwrap"></div>`;
  renderThreadHead(); renderMsgs(); renderSugg();
  $('#cmpwrap').innerHTML = composerHtml(); if (c.isGroup) { const q = $('.qr'); if (q) q.remove(); }   // the customer quick replies make no sense in a group
  const ta = $('#ctext');
  $$('.qr button').forEach(b => b.onclick = () => { ta.value = b.textContent; ta.dispatchEvent(new Event('input')); ta.focus(); });
  ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#cf').requestSubmit(); } };
  ta.oninput = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 130) + 'px'; };
  $('#cf').onsubmit = async e => {
    e.preventDefault(); const text = ta.value.trim(); if (!text) return; ta.value = ''; ta.style.height = 'auto';
    try { await api(`/conversations/${S.sel}/send`, { method: 'POST', body: { text } }); } catch (err) { toast(err.message, true); ta.value = text; }
  };
  bindComposer(ta);
  ta.focus();
}
function renderThreadHead() {
  const c = S.convs.find(c => c.phone === S.sel), el = $('#th'); if (!c || !el) return; const a = agent(c.agentId);
  const lock = c.isGroup && !isAdmin();   // in a group a team member can only chat and call: assigning / resolving is for the administrator
  el.innerHTML = `<button class="btn ghost sm back" id="bk">${ic('back')}</button>${c.isGroup ? groupAvatar('lg') : avatar(a || null, 'lg')}
    <div class="t"><b>${esc(c.name)}</b><span>${c.isGroup ? 'WhatsApp group' + (a ? ' · ' + esc(a.name) : ' · not assigned') : '+' + esc(c.phone) + (c.orgName ? ' · ' + esc(c.orgName) : '')}</span></div>${c.isGroup ? '' : statusPill(c.status)}
    ${lock ? '' : `<select id="tr" style="width:auto;max-width:${c.isGroup ? 150 : 260}px;padding:6px 10px"><option value="">${c.isGroup ? 'Nobody (not assigned)' : 'Assign to…'}</option>${S.agents.filter(x => x.active).map(x => `<option value="${x.id}" ${x.id === c.agentId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
    ${c.status === 'resolved' ? `<button class="btn sm" id="ro">Reopen</button>` : `<button class="btn sm primary" id="rs">${ic('check')} Resolve</button>`}`}`;
  $('#bk').onclick = () => { const l = S.chatLay; S.chatLay = null; layerDrop(l); S.sel = null; $('#ib').classList.remove('chat-open'); renderThread(); renderList(); renderInfo(); };
  if ($('#tr')) $('#tr').onchange = async e => { if (!e.target.value && !c.isGroup) return; try { await api(`/conversations/${c.phone}/assign`, { method: 'POST', body: { agentId: e.target.value } }); toast(c.isGroup ? 'Group assignment saved' : 'Chat reassigned'); } catch (err) { toast(err.message, true); } };
  const rs = $('#rs'); if (rs) rs.onclick = async () => { try { await api(`/conversations/${c.phone}/resolve`, { method: 'POST' }); toast('Marked as resolved'); } catch (err) { toast(err.message, true); } };
  const ro = $('#ro'); if (ro) ro.onclick = async () => { try { await api(`/conversations/${c.phone}/reopen`, { method: 'POST' }); } catch (err) { toast(err.message, true); } };
  afterHead(c);
}
// chat text: web addresses become clickable links and *bold* shows bold, like in WhatsApp
const rich = t => esc(t).replace(/(https?:\/\/[^\s<]+?)([.,;:!?)\]]*)(?=\s|$)/g, (_, u, tail) => `<a href="${u}" target="_blank" rel="noopener" style="color:#0a66c2;text-decoration:underline;word-break:break-all">${u}</a>${tail}`).replace(/(^|[\s(])\*([^*\n]+)\*(?=$|[\s).,!?:])/g, '$1<b>$2</b>').replace(/(^|\n)&gt; ([^\n]*)\n*/g, '$1<span class="qt">$2</span>');   // "> text" = the message that was answered (Reply)
function bubble(m, sim) {
  if (m.dir === 'sys') return `<div class="sys">${esc(m.text)}</div>`;
  const out = m.dir === 'out';
  const who = !sim && out ? (m.from === 'bot' ? `<div class="w bot">${ic('bolt')} Auto-reply</div>` : m.from === 'phone' ? `<div class="w ag">${ic('phone')} Sent from the phone</div>` : `<div class="w ag">${esc(m.agentName || 'Team')}</div>`) : '';
  const opts = m.options && !sim ? `<div class="opts">${m.options.map(o => `<span>${esc(o.title)}</span>`).join('')}</div>` : '';
  const sn = !out && m.sender && (m.sender.name || m.sender.phone) ? `<div class="w sn">${esc(m.sender.name || '+' + m.sender.phone)}${m.sender.name && m.sender.phone ? `<small>+${esc(m.sender.phone)}</small>` : ''}</div>` : '';
  return `<div class="m ${out ? 'out' : 'in'} ${m.error ? 'err' : ''}">${who}${sn}${mediaHtml(m)}${m.text ? `<div class="mt">${rich(m.text)}</div>` : ''}${(m.links || []).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener" style="display:block;margin-top:8px;padding:8px;text-align:center;border-top:1px solid #0001;color:#0a66c2;font-weight:600;text-decoration:none">↗ ${esc(l.text)}</a>`).join('')}${opts}<div class="ts">${fmtTime(m.ts)}${m.error ? ' · not delivered: ' + esc(m.error) : ''}</div></div>`;
}
function renderMsgs() {
  const el = $('#msgs'); if (!el) return; let last = '', html = '';
  const stick = el.scrollHeight - el.scrollTop - el.clientHeight < 120 || !el.dataset.init;
  for (const m of S.msgs) { const d = dayLabel(m.ts); if (d !== last) { html += `<div class="day">${d}</div>`; last = d; } html += bubble(m); }
  el.innerHTML = html; el.dataset.init = 1; if (stick) el.scrollTop = el.scrollHeight;
}
function renderInfo() {
  const el = $('#info'); if (!el) return; const c = S.convs.find(c => c.phone === S.sel);
  if (!c) { el.innerHTML = `<div class="empty"><div class="hint">Customer details appear here.</div></div>`; return; }
  const a = agent(c.agentId), org = S.orgs.find(o => o.id === c.orgId);
  if (c.isGroup) {
    el.innerHTML = `<div class="who1">${groupAvatar('lg')}<b style="font-size:16px">${esc(c.name)}</b><div class="hint">WhatsApp group</div></div>
      <h4>Group</h4>
      <div class="kv"><span>Handled by</span><b>${a ? esc(a.name) : 'Not assigned'}</b></div>
      <div class="kv"><span>First seen</span><b>${new Date(c.createdAt).toLocaleDateString([], { day: 'numeric', month: 'short' })}</b></div>
      <div class="hint" style="margin-top:12px">${isAdmin() ? 'You can assign this group to a team member from the box at the top of the chat or on the Groups page. They can chat and voice-call in it; you can do everything.' : 'You can chat and start a voice call in this group. Assigning, resolving and deleting are done by the administrator.'}</div>`;
    return afterInfo(c);
  }
  el.innerHTML = `<div class="who1">${avatar(a || null, 'lg')}<b style="font-size:16px">${esc(c.name)}</b><div class="hint">+${esc(c.phone)}</div></div>
    <h4>Chat</h4>
    <div class="kv"><span>Status</span><b>${statusPill(c.status)}</b></div>
    <div class="kv"><span>Organization</span><b>${esc(c.orgName || '—')}</b></div>
    ${c.retailId ? `<div class="kv"><span>Retail shop</span><b>${esc(c.retailName)}</b></div><div class="kv"><span>Account no</span><b>${esc(c.retailId)}</b></div><div class="kv"><span>Region</span><b>${esc(c.retailRegion || '—')}</b></div>` : ''}
    <div class="kv"><span>Handled by</span><b>${a ? esc(a.name) : '—'}</b></div>
    ${org && org.backupAgentId ? `<div class="kv"><span>Backup</span><b>${esc((agent(org.backupAgentId) || {}).name || '—')}</b></div>` : ''}
    <div class="kv"><span>First seen</span><b>${new Date(c.createdAt).toLocaleDateString([], { day: 'numeric', month: 'short' })}</b></div>
    <h4 style="margin-top:20px">Orders for this number</h4>
    ${S.selOrders.length ? S.selOrders.map(o => `<div class="ord"><div class="r"><b>${esc(o.orderId)}</b>${orderPill(o.status)}</div><small>${esc([o.courier, o.updated].filter(Boolean).join(' · ') || 'No courier yet')}</small>${o.notes ? `<small>${esc(o.notes)}</small>` : ''}${wooLinks(o)}</div>`).join('') : '<div class="hint">No orders in the tracking sheet match this number.</div>'}`;
  afterInfo(c);
}

// ---------- organizations ----------
function agentOptions(sel, blank = '— None —') { return `<option value="">${blank}</option>` + S.agents.map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${esc(a.name)}${a.active ? '' : ' (off duty)'}</option>`).join(''); }
function viewOrgs() {
  const ad = isAdmin();
  $('#main').innerHTML = `<div class="page">${pageHead('Organizations', 'When a customer names one of these, their chat goes to the person assigned here.', ad ? `<button class="btn primary" id="addo">${ic('plus')} Add organization</button>` : '')}
    <div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Organization</th><th>Also recognised as</th><th>Handled by</th><th>Backup</th><th></th></tr></thead><tbody>
    ${S.orgs.map(o => `<tr data-id="${o.id}"><td><b>${esc(o.name)}</b></td><td><div class="chips">${(o.aliases || []).map(x => `<span class="pill">${esc(x)}</span>`).join('') || '<span class="hint">—</span>'}</div></td>
      <td><select data-k="agentId" ${ad ? '' : 'disabled'}>${agentOptions(o.agentId)}</select></td><td><select data-k="backupAgentId" ${ad ? '' : 'disabled'}>${agentOptions(o.backupAgentId)}</select></td>
      <td style="text-align:right;white-space:nowrap">${ad ? `<button class="btn sm ghost" data-e="1">Edit</button><button class="btn sm ghost danger" data-d="1">${ic('trash')}</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="5"><div class="empty" style="padding:30px">No organizations yet.</div></td></tr>`}
    </tbody></table></div></div>
    <p class="hint" style="margin-top:12px">Customers who name an organization that is not on this list are passed to the least busy team member, and the name they typed is saved on the chat.</p></div>`;
  if (!ad) return;
  const form = o => { o = o || {}; return `<h3>${o.id ? 'Edit' : 'Add'} organization</h3>
    <div class="field"><label>Organization name</label><input type="text" id="on" value="${esc(o.name || '')}" placeholder="e.g. Hilton Hotels"></div>
    <div class="field"><label>Other names people may use (comma separated)</label><input type="text" id="oa" value="${esc((o.aliases || []).join(', '))}" placeholder="hilton, hilton uk"></div>
    <div class="field"><label>Email domains or addresses (mail from these goes to the person below)</label><input type="text" id="oem" value="${esc((o.emails || []).join(', '))}" placeholder="hilton.com, buyer@hilton.com"></div>
    <div class="field"><label>Handled by</label><select id="oag">${agentOptions(o.agentId, 'Choose a person')}</select></div>
    <div class="field"><label>Backup (used when the main person is off duty)</label><select id="obk">${agentOptions(o.backupAgentId)}</select></div>
    <div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="sv">Save</button></div>`; };
  const edit = o => modal(form(o), (bg, close) => {
    $('#cx', bg).onclick = close;
    $('#sv', bg).onclick = async () => {
      const body = { name: $('#on', bg).value, aliases: $('#oa', bg).value.split(','), emails: $('#oem', bg).value.split(','), agentId: $('#oag', bg).value, backupAgentId: $('#obk', bg).value };
      try { if (o) await api('/organizations/' + o.id, { method: 'PATCH', body }); else await api('/organizations', { method: 'POST', body }); close(); await reload(); viewOrgs(); toast('Saved'); } catch (e) { toast(e.message, true); }
    };
  });
  $('#addo').onclick = () => edit(null);
  $('tbody').onchange = async e => { const tr = e.target.closest('tr'); try { await api('/organizations/' + tr.dataset.id, { method: 'PATCH', body: { [e.target.dataset.k]: e.target.value } }); await reload(); toast('Routing updated'); } catch (err) { toast(err.message, true); } };
  $('tbody').onclick = async e => {
    const tr = e.target.closest('tr'); if (!tr) return; const o = S.orgs.find(x => x.id === tr.dataset.id);
    if (e.target.closest('[data-e]')) edit(o);
    if (e.target.closest('[data-d]') && await gconfirm(`Remove ${o.name}?`)) { await api('/organizations/' + o.id, { method: 'DELETE' }); await reload(); viewOrgs(); }
  };
}
async function reload() { const d = await api('/bootstrap'); if (d.me) S.me = { ...S.me, ...d.me }; Object.assign(S, { ownOnly: !!d.ownOnly, retailRegionList: d.retailRegionList || S.retailRegionList || [], agents: d.agents, orgs: d.organizations, settings: d.settings, convs: d.conversations, orderCount: d.orderCount }); }

// ---------- orders ----------
// The Order tracking page asks the server for the rows it shows (search, company and "added" filters are done there) and the small totals,
// instead of downloading every order of every company at each visit.
const ordersPageUrl = () => `/orders/page?limit=200&today=${ymd()}${S.orderQ ? '&q=' + encodeURIComponent(S.orderQ) : ''}${S.orderSrc ? '&src=' + encodeURIComponent(S.orderSrc) : ''}${S.orderAdd ? '&add=' + encodeURIComponent(S.orderAdd) : ''}`;
const EMPTY_PAGE = { rows: [], total: 0, matched: 0, counts: {}, today: 0, yday: 0, week: 0, by: {}, more: false };
async function viewOrders() {
  // show what we already have straight away (or a loading card on the very first visit), then refresh quietly
  if (S.ordersLoaded) drawOrders(); else $('#main').innerHTML = `<div class="page">${pageHead('Order tracking', 'Loading orders…')}<div class="card pad"><div class="hint">Loading…</div></div></div>`;
  const key = ordersPageUrl(), [pg, sy] = await Promise.all([api(key), api('/sources')]);
  pg._key = key; S.orderPage = pg; S.ordersLoaded = true; S.orderCount = pg.total; S.srcs = sy.sources; S.ms = sy.ms; S.scan = sy.scan;
  if (S.view !== 'orders') return;
  const typing = document.activeElement && document.activeElement.id === 'oq';
  if (!typing) drawOrders(); else { const f = window.__ordersRows; f && f(true); }
}
const ago = t => { if (!t) return 'never'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago'; };
const needsMs = e => /error 401|unauthenticated|without a Microsoft sign-in/i.test(e || '');

function msStrip() {
  const m = S.ms || {}, ad = isAdmin();
  return `<div class="card pad" style="margin-bottom:16px"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
    <div><div class="h3" style="margin:0">Microsoft sign-in <span class="hint" style="font-weight:500">(only needed for OneDrive / Excel links)</span></div>
    <div class="hint" style="margin-top:4px">${m.signedIn ? `Signed in${m.account ? ' as <b>' + esc(m.account) + '</b>' : ''}. Private OneDrive and SharePoint links can be read.` : m.clientId ? 'App (client) ID saved. Press <b>Set up</b> and sign in once.' : 'Add your Microsoft app (client) ID so OneDrive links connect without the "unauthenticated" error.'}</div></div>
    <div class="row">${m.signedIn ? '<span class="pill green">Connected</span>' : '<span class="pill">Not connected</span>'}${ad ? `<button class="btn ${m.signedIn ? '' : 'primary'}" id="msbtn">${m.signedIn ? 'Manage' : 'Set up'}</button>` : ''}</div></div></div>`;
}

function scanStrip() {
  const c = S.scan; if (!c || !isAdmin()) return '';
  let pill, msg;
  const bad = c.badAt && c.badAt > (c.lastAt || 0);
  if (!c.tokenSet) { pill = '<span class="pill red">Not set up</span>'; msg = 'Add <b>SCAN_TOKEN=your-secret-word</b> to the desk <b>.env</b> file and restart the desk.'; }
  else if (bad) { pill = '<span class="pill red">Problem</span>'; msg = `${esc(c.badWhy)} · ${ago(c.badAt)}.`; }
  else if (c.lastAt) { const fresh = Date.now() - c.lastAt < 36e5 * 24; pill = `<span class="pill ${fresh ? 'green' : 'amber'}">Connected</span>`; msg = `Last entry <b>${esc(c.lastOrderId)}</b> ${ago(c.lastAt)} · <b>${c.today}</b> today · ${c.total.toLocaleString()} in total.`; }
  else { pill = '<span class="pill amber">Waiting for first entry</span>'; msg = 'Ready. Save one entry in the ScanSheet team app to confirm the link.'; }
  return `<div class="card pad" style="margin-bottom:16px"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
    <div><div class="h3" style="margin:0">ScanSheet backup link <span class="hint" style="font-weight:500">(entries are kept as a backup only, not counted as orders)</span></div>
    <div class="hint" style="margin-top:4px">${msg}</div>
    <div class="hint" style="margin-top:4px">${c.entries || 0} saved in the backup · files in <b>${esc(c.backupDir || '')}</b> · <a href="#scan" onclick="S.view='scan';renderShell();return false" style="color:var(--brand);font-weight:600">Open Scan backup</a></div>
    <div class="hint" style="margin-top:4px">Address for <b>DESK_URL</b> in scansheet.php: <b>${esc(location.origin)}${c.path}</b></div></div>
    <div class="row">${pill}</div></div></div>`;
}

function srcCard(s) {
  const ad = isAdmin(), on = !!s.url;
  const pill = s.id === 'scansheet' ? (s.lastSync ? `<span class="pill green">Live · last entry ${ago(s.lastSync)}</span>` : '<span class="pill amber">Waiting for first entry</span>') : on ? (s.lastError ? '<span class="pill red">Sync problem</span>' : s.lastSync ? `<span class="pill green">Live · synced ${ago(s.lastSync)}</span>` : '<span class="pill amber">Waiting for first sync</span>') : '<span class="pill blue">Uploaded by hand</span>';
  return `<div class="card pad" data-sid="${s.id}" style="margin-bottom:14px">
    <div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px">
      <div class="row" style="gap:10px"><div class="avatar" style="background:var(--brand)">${esc(initials(s.name))}</div><div><b style="font-size:16px">${esc(s.name)}</b><div class="hint">${s.orders} order${s.orders === 1 ? '' : 's'} in this sheet</div></div></div>${pill}</div>
    ${s.lastError ? `<div class="notice" style="margin:0 0 12px;background:var(--red-soft);color:var(--red);word-break:break-word">${esc(s.lastError)}${needsMs(s.lastError) && ad && !(S.ms && S.ms.signedIn) ? `<div style="margin-top:8px"><button class="btn sm primary" data-ms="1">Fix with Microsoft sign-in</button></div>` : ''}</div>` : ''}
    <div class="row" style="flex-wrap:wrap"><input type="text" data-f="name" style="width:150px" value="${esc(s.name)}" title="Company / sheet name" ${ad ? '' : 'disabled'}>
      <input type="text" data-f="url" style="flex:1;min-width:240px" placeholder="OneDrive / SharePoint share link, or leave empty and upload a file below" value="${esc(s.url)}" ${ad ? '' : 'disabled'}>
      <select data-f="minutes" style="width:auto" ${ad ? '' : 'disabled'}>${[1, 2, 5, 10, 15, 30, 60].map(n => `<option value="${n}" ${n === s.minutes ? 'selected' : ''}>every ${n} min</option>`).join('')}</select>
      ${ad ? `<button class="btn primary" data-a="save">Save</button>${on ? '<button class="btn" data-a="sync">Sync now</button>' : s.stored ? '<button class="btn" data-a="sync" title="Read the file you uploaded again (for example after the file it copies from changed)">Read again</button>' : ''}<button class="btn" data-a="cols">${ic('cog')} Columns</button><button class="btn danger" data-a="del" title="Remove this sheet and its orders">${ic('trash')}</button>` : ''}</div>
    ${on || !ad ? '' : `<div style="margin-top:12px"><label class="drop" for="file_${s.id}" data-drop="${s.id}" style="padding:16px">${ic('up')}<b>Drop ${esc(s.name)}'s Excel file here, or click to browse</b><input type="file" id="file_${s.id}" data-file="${s.id}" accept=".xlsx" hidden></label>
      <div class="row" style="margin-top:8px;gap:18px;flex-wrap:wrap"><label class="row" style="gap:6px"><input type="radio" name="mode_${s.id}" value="replace" checked> Replace this company's orders</label><label class="row" style="gap:6px"><input type="radio" name="mode_${s.id}" value="merge"> Merge — update matching IDs, keep the rest</label></div></div>`}
    ${oldFilesBox(s, ad)}
  </div>`;
}

// Older files of the same company (last year's sheet, an archive ...): each is read with its own Columns and its orders are kept next to the main sheet's.
function oldFilesBox(s, ad) {
  const fl = s.files || []; if (!fl.length && !ad) return '';
  const row = f => {
    const on = !!f.url, pill = on ? (f.lastError ? '<span class="pill red">Sync problem</span>' : f.lastSync ? `<span class="pill green">Live · synced ${ago(f.lastSync)}</span>` : '<span class="pill amber">Waiting for first sync</span>') : f.stored ? '<span class="pill blue">Uploaded file</span>' : '<span class="pill amber">No file yet</span>';
    return `<div class="row" data-fid="${f.id}" style="gap:10px;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--line);border-radius:12px;margin-top:8px"><div style="flex:1;min-width:200px"><b>${esc(f.name)}</b> ${pill}<div class="hint">${f.orders} order${f.orders === 1 ? '' : 's'}${on ? ' · reads its link every ' + f.minutes + ' min' : ''}</div>${f.lastError ? `<div class="hint" style="color:var(--red);word-break:break-word">${esc(f.lastError)}</div>` : ''}</div>
      ${ad ? `${on ? '<button class="btn sm" data-pa="sync">Sync now</button>' : `<label class="btn sm" style="cursor:pointer" title="Upload a newer copy of this file">${ic('up')} ${f.stored ? 'Replace file' : 'Upload file'}<input type="file" data-pfile="${f.id}" accept=".xlsx,.xlsm" hidden></label>${f.stored ? '<button class="btn sm" data-pa="sync" title="Read the uploaded file again">Read again</button>' : ''}`}<button class="btn sm" data-pa="edit" title="Rename, or set a link">Edit</button><button class="btn sm" data-pa="cols">${ic('cog')} Columns</button><button class="btn sm danger" data-pa="del" title="Remove this old file and its orders">${ic('trash')}</button>` : ''}</div>`;
  };
  return `<div style="margin-top:16px;padding-top:14px;border-top:1px dashed var(--line)"><div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap"><div style="flex:1;min-width:260px"><b>Old sheets of ${esc(s.name)}</b> <span class="hint">${fl.length ? fl.length + ' file' + (fl.length === 1 ? '' : 's') : ''}</span><div class="hint">Older files of this company. Their orders can be searched here and by customers on WhatsApp, and the main sheet above stays the live one. An order found in both is kept once.</div></div>${ad ? `<button class="btn sm" data-a="addold">${ic('plus')} Add old sheet</button>` : ''}</div>${fl.map(row).join('')}</div>`;
}

// Add old sheets: pick one or many Excel files (each becomes its own old sheet), or paste a link. Edit: rename / change the link.
function oldSheetModal(s, f) {
  modal(`<h3>${f ? 'Edit old sheet' : 'Add old sheets to ' + esc(s.name)}</h3>
    ${f ? '' : `<p class="hint" style="margin:-8px 0 14px">Choose one or many Excel files: each becomes its own old sheet, named after its file. Or paste a OneDrive / SharePoint link for one.</p>`}
    <div class="field"><label>Name ${f ? '' : '<span class="hint">(optional when you choose files)</span>'}</label><input type="text" id="on" value="${esc(f ? f.name : '')}" placeholder="e.g. 2024 old sheet"></div>
    <div class="field"><label>OneDrive / SharePoint share link <span class="hint">(optional)</span></label><input type="text" id="ou" value="${esc(f ? f.url : '')}" placeholder="https://1drv.ms/x/…"></div>
    ${f ? `<div class="field"><label>Check for changes</label><select id="om">${[5, 15, 30, 60, 240, 1440].map(n => `<option value="${n}" ${n === f.minutes ? 'selected' : ''}>every ${n >= 60 ? n / 60 + ' h' : n + ' min'}</option>`).join('')}</select></div>`
      : `<div class="field"><label>Excel files</label><input type="file" id="of" accept=".xlsx,.xlsm" multiple></div>
    <label class="row" style="gap:8px;margin:4px 0 14px"><input type="checkbox" id="oc" checked> Start with the same Columns settings as the main sheet <span class="hint">(you can change them for each old sheet)</span></label>`}
    <div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="sv">${f ? 'Save' : 'Add'}</button></div>`, (bg, close) => {
    $('#cx', bg).onclick = close;
    $('#sv', bg).onclick = async e => {
      const btn = e.target, name = $('#on', bg).value.trim(), link = $('#ou', bg).value.trim(), files = f ? [] : [...($('#of', bg).files || [])];
      if (!f && !files.length && !link) return toast('Choose one or more Excel files, or paste a link.', true);
      btn.disabled = true; const label = btn.textContent;
      try {
        if (f) { await api(`/sources/${s.id}/files/${f.id}`, { method: 'PUT', body: { name: name || f.name, url: link, minutes: $('#om', bg).value, syncNow: !!link } }); close(); toast('Saved'); return viewOrders(); }
        const copyCfg = $('#oc', bg).checked, done = [], bad = [];
        if (link && !files.length) { await api(`/sources/${s.id}/files`, { method: 'POST', body: { name: name || 'Old sheet', url: link, copyCfg } }); done.push(0); }
        for (const [i, file] of files.entries()) {
          btn.textContent = `Reading ${i + 1} of ${files.length}…`;
          const nm = (files.length === 1 && name) || file.name.replace(/\.[^.]+$/, '');
          let made; try { made = await api(`/sources/${s.id}/files`, { method: 'POST', body: { name: nm, copyCfg } }); } catch (err) { bad.push(`${nm}: ${err.message}`); continue; }
          try { const r = await api(`/sources/${s.id}/files/${made.id}/upload?mode=replace`, { method: 'POST', raw: await file.arrayBuffer() }); done.push(r.total); } catch (err) { bad.push(`${nm}: ${err.message}`); }
        }
        close(); toast(`${done.length} old sheet${done.length === 1 ? '' : 's'} added${done.length && done[0] ? ` (${done.reduce((a, b) => a + b, 0)} orders)` : ''}${bad.length ? '. Problem: ' + bad.join(' · ') + ' — open its Columns to fix' : ''}`, !!bad.length); viewOrders();
      } catch (err) { toast(err.message, true); btn.disabled = false; btn.textContent = label; }
    };
  });
}

function addSheet() {
  modal(`<h3>Add a company sheet</h3><p class="hint" style="margin:-8px 0 14px">One sheet per company (BAFL, another client…). A customer who sends a PO / P.R / CN number gets the answer from whichever sheet contains it. If the customer already said which organization they are from, that company's sheet is used first.</p>
    <div class="field"><label>Company / sheet name</label><input type="text" id="an" placeholder="e.g. BAFL"></div>
    <div class="field"><label>OneDrive / SharePoint share link <span class="hint">(optional — or upload a file after adding)</span></label><input type="text" id="au" placeholder="https://1drv.ms/x/…"></div>
    <div class="field"><label>Check for changes</label><select id="am">${[1, 2, 5, 10, 15, 30, 60].map(n => `<option value="${n}" ${n === 5 ? 'selected' : ''}>every ${n} min</option>`).join('')}</select></div>
    <div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="sv">Add sheet</button></div>`, (bg, close) => {
    $('#cx', bg).onclick = close; setTimeout(() => $('#an', bg).focus(), 30);
    $('#sv', bg).onclick = async e => {
      e.target.disabled = true; e.target.textContent = 'Adding…';
      try { const s = await api('/sources', { method: 'POST', body: { name: $('#an', bg).value, url: $('#au', bg).value, minutes: $('#am', bg).value } }); close(); toast(s.lastError ? 'Sheet added, but it could not be read yet — see the red message' : `${esc(s.name)} added`, !!s.lastError); viewOrders(); }
      catch (err) { toast(err.message, true); e.target.disabled = false; e.target.textContent = 'Add sheet'; }
    };
  });
}

// when an order first appeared (stamped on each sync; the very first read of a sheet is only the starting point)
const dayStart = (back = 0) => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() - back * 864e5; };
function addedOk(o, mode) { // by the DC date / order date written in the sheet
  if (!mode) return true; const d = o.orderDay || ''; if (!d) return false;
  return mode === 'today' ? d === ymd() : mode === 'yday' ? d === ymd(1) : d >= ymd(6) && d <= ymd();
}
function newTodayCard() {
  const P = S.orderPage || EMPTY_PAGE, by = P.by || {};
  const name = id => { const s = (S.srcs || []).find(x => x.id === id); return s ? s.name : id || 'Other'; };
  return `<div class="card pad" style="margin-bottom:16px"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
    <div><div class="h3" style="margin:0">New POs added today</div><div class="hint" style="margin-top:4px">Counted from the DC date / order date in each company sheet. Yesterday: <b>${P.yday}</b> · Last 7 days: <b>${P.week}</b> · Total: <b>${P.total}</b></div></div>
    <div style="font-size:30px;font-weight:800;line-height:1">${P.today}</div></div>
    <div class="chips" style="margin-top:10px">${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<button class="pill violet" data-nt="${esc(k)}" style="cursor:pointer;border:0" title="Show only these">${esc(name(k))} · ${n}</button>`).join('') || '<span class="hint">No order in the sheets has today’s DC date / order date yet.</span>'}</div></div>`;
}

function drawOrders() {
  const P0 = S.orderPage || EMPTY_PAGE, counts = P0.counts || {};
  const live = id => { const s = (S.srcs || []).find(x => x.id === id); return s && s.url; };
  const ad = isAdmin();
  $('#main').innerHTML = `<div class="page">${pageHead('Order tracking', ad ? 'Customers send a PO, P.R or CN number on WhatsApp and get the status and details from the matching company sheet.' : 'Orders of the companies assigned to you. Search by PO, P.R, CN, address or customer.', `${ad ? `<button class="btn primary" id="adds">${ic('plus')} Add company sheet</button>` : ''}<button class="btn" id="rcnew">${ic('print')} Tracking receipt</button><a class="btn" href="/api/orders/template?token=${encodeURIComponent(S.token)}">${ic('down')} Excel template</a>`)}
    ${ad ? msStrip() + scanStrip() : ''}
    ${ad ? newTodayCard() : ''}
    <div id="srcs" ${ad ? '' : 'hidden'}>${(S.srcs || []).map(srcCard).join('') || `<div class="card empty" style="padding:36px;margin-bottom:16px"><div><div class="big">${ic('box')}</div><b style="font-size:16px">No company sheets yet</b><div class="hint" style="margin-top:4px">${ad ? 'Press <b>Add company sheet</b>, name it (e.g. BAFL) and paste its OneDrive link or upload its Excel file.' : 'Ask an administrator to add the order sheets.'}</div></div></div>`}</div>
    ${!ad && !P0.total ? `<div class="card empty" style="padding:30px;margin-bottom:16px"><div><div class="big">${ic('box')}</div><b style="font-size:16px">No company assigned to you yet</b><div class="hint" style="margin-top:4px">You see the orders of the companies the administrator assigned to you (Organizations → Handled by / Backup).</div></div></div>` : ''}
    <div class="row" style="margin-bottom:12px;flex-wrap:wrap"><div class="search" style="flex:1;min-width:220px">${ic('search')}<input type="search" id="oq" placeholder="Search PO, P.R, CN, address, customer" value="${esc(S.orderQ)}"></div>
      ${ad ? `<select id="oadd" style="width:auto">${[['', 'Added: any time'], ['today', 'Added today'], ['yday', 'Added yesterday'], ['7', 'Added last 7 days']].map(([v, l]) => `<option value="${v}" ${S.orderAdd === v ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}
      ${(S.srcs || []).length > 1 ? `<select id="ocmp" style="width:auto"><option value="">All companies</option>${S.srcs.map(s => `<option value="${s.id}" ${S.orderSrc === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>` : ''}
      ${Object.entries(counts).map(([k, v]) => `<span>${orderPill(k)} <b>${v}</b></span>`).join('')}<span class="hint" id="ocount"></span></div>
    <div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>PO / P.R no</th><th>Company</th><th>CN no</th><th>Details</th><th>Status</th><th>Courier</th><th>Updated</th></tr></thead><tbody id="obody"></tbody></table></div></div></div>`;
  const draw = P => {
    const l = P.rows, cnt = $('#ocount'); if (cnt) cnt.textContent = P.more ? `${l.length} of ${P.matched} shown · type to narrow down` : `${l.length} shown`;
    const body = $('#obody'); if (!body) return;
    body.innerHTML = l.map(o => `<tr data-id="${esc(o.orderId)}" data-src="${esc(o.src || '')}"><td><b>${esc(o.po || o.orderId)}</b><div class="hint">${o.pr ? 'PR ' + esc(o.pr) : ''}${o.customer ? ' · ' + esc(o.customer) : ''}</div></td><td><span class="pill violet">${esc(o.company || '—')}</span>${o.part ? '<div class="hint">old sheet</div>' : ''}${o.fi ? '<div class="hint" title="Found in DC items sync; the sheet has no row for it yet">from DC items</div>' : ''}</td><td>${esc(o.cn || '—')}</td>
      <td class="hint" style="max-width:340px">${esc((o.extra || []).filter(x => /address|location|branch/i.test(x[0])).map(x => x[1]).join(' ') || o.notes || '')}${wooLinks(o)}${(o.extra || []).length ? `<div>${esc((o.extra || []).filter(x => !/address|location|branch/i.test(x[0])).slice(0, 4).map(x => x[0] + ': ' + x[1]).join(' · '))}</div>` : ''}</td>
      <td><select class="st" style="width:auto;padding:4px 8px" ${o.woo ? 'disabled title="This order comes from your WooCommerce shop: change its status in WordPress"' : live(o.src) && !o.part && !o.fi ? 'disabled title="This sheet is read live: change the status in its Excel file"' : ''}>${[...new Set([o.status || 'Pending', ...ORDER_STATUSES])].map(s => `<option ${s === (o.status || 'Pending') ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>${o.receivedBy ? `<div class="hint" title="Received by">✔ ${esc(o.receivedBy)}</div>` : ''}</td>
      <td>${o.trackUrl && /^https?:/.test(o.trackUrl) ? `<a href="${esc(o.trackUrl)}" target="_blank" rel="noopener" title="Track CN ${esc(o.cn || '')} on the courier website" style="color:var(--brand);font-weight:600">${esc(o.courier || 'Track')} ↗</a>` : esc(o.courier || '—')}</td><td>${esc(o.updated || '')}</td></tr>`).join('') || `<tr><td colspan="7"><div class="empty" style="padding:30px">${S.orderQ || S.orderSrc || S.orderAdd ? 'No order matches.' : 'No orders yet. Add a company sheet above.'}</div></td></tr>`;
  };
  // fresh = the page was just fetched by viewOrders for these very filters, so it is drawn without asking again
  const rows = async fresh => {
    const key = ordersPageUrl();
    if (fresh === true && S.orderPage && S.orderPage._key === key) return draw(S.orderPage);
    const my = S._ordReq = (S._ordReq || 0) + 1, cnt = $('#ocount'); if (cnt) cnt.textContent = 'Searching…';
    let P; try { P = await api(key); } catch (err) { if (cnt) cnt.textContent = ''; return toast(err.message, true); }
    if (my !== S._ordReq || S.view !== 'orders') return;   // a newer search is already running
    P._key = key; S.orderPage = P; draw(P);
  };
  rows(true); window.__ordersRows = rows;
  if ($('#adds')) $('#adds').onclick = addSheet;
  if ($('#rcnew')) $('#rcnew').onclick = () => openReceipt();
  if ($('#msbtn')) $('#msbtn').onclick = msSetup;
  $('#oq').oninput = e => { S.orderQ = e.target.value; clearTimeout(S._oqT); S._oqT = setTimeout(rows, 200); };
  if ($('#oadd')) $('#oadd').onchange = e => { S.orderAdd = e.target.value; rows(); };
  document.querySelectorAll('[data-nt]').forEach(b => b.onclick = () => { S.orderSrc = b.dataset.nt; S.orderAdd = 'today'; drawOrders(); });
  if ($('#ocmp')) $('#ocmp').onchange = e => { S.orderSrc = e.target.value; rows(); };
  $('#obody').onchange = async e => {
    if (!e.target.classList.contains('st')) return; const tr = e.target.closest('tr'), id = tr.dataset.id;
    try { await api('/orders/' + encodeURIComponent(id), { method: 'PATCH', body: { status: e.target.value } }); toast('Status updated — customers will see it right away'); rows(); } catch (err) { toast(err.message, true); }
  };
  const up = async (sid, f) => {
    if (!f) return; const mode = ($(`input[name=mode_${sid}]:checked`) || { value: 'replace' }).value;
    try { const r = await api(`/sources/${sid}/upload?mode=${mode}`, { method: 'POST', raw: await f.arrayBuffer() }); toast(`${r.count} orders imported`); viewOrders(); }
    catch (err) { toast(err.message, true); }
  };
  const box = $('#srcs');
  box.onchange = async e => {
    if (e.target.dataset.file) return up(e.target.dataset.file, e.target.files[0]);
    if (e.target.dataset.pfile && e.target.files[0]) {   // a newer copy of an old sheet
      const sid = e.target.closest('[data-sid]').dataset.sid, fid = e.target.dataset.pfile; toast('Reading the file…');
      try { const r = await api(`/sources/${sid}/files/${fid}/upload?mode=replace`, { method: 'POST', raw: await e.target.files[0].arrayBuffer() }); toast(`${r.total} orders read${(r.warnings || []).length ? '. ' + r.warnings.join(' ') : ''}`); viewOrders(); } catch (err) { toast(err.message, true); }
    }
  };
  box.onclick = async e => {
    const card = e.target.closest('[data-sid]'); if (!card) return; const sid = card.dataset.sid, s = S.srcs.find(x => x.id === sid), btn = e.target.closest('button'); if (!btn) return;
    if (btn.dataset.ms) return msSetup();
    if (btn.dataset.pa) {   // a button of an old sheet
      const fid = btn.closest('[data-fid]').dataset.fid, f = (s.files || []).find(x => x.id === fid), pa = btn.dataset.pa;
      try {
        if (pa === 'cols') return sheetSetup(sid, fid);
        if (pa === 'edit') return oldSheetModal(s, f);
        if (pa === 'sync') { btn.disabled = true; btn.textContent = 'Reading…'; try { const r = await api(`/sources/${sid}/files/${fid}/sync`, { method: 'POST' }); toast(`${r.count} orders read from ${f.name}`); } catch (err) { toast(err.message, true); } return viewOrders(); }
        if (pa === 'del' && await gconfirm(`Remove the old sheet "${f.name}" and its ${f.orders} orders from the app? (Your Excel file is not touched.)`)) { await api(`/sources/${sid}/files/${fid}`, { method: 'DELETE' }); toast('Old sheet removed'); viewOrders(); }
      } catch (err) { toast(err.message, true); }
      return;
    }
    const a = btn.dataset.a, val = f => $(`[data-f=${f}]`, card).value;
    if (a === 'addold') return oldSheetModal(s);
    try {
      if (a === 'save') { btn.disabled = true; const r = await api('/sources/' + sid, { method: 'PUT', body: { name: val('name'), url: val('url'), minutes: val('minutes') } }); toast(r.lastError ? 'Saved, but the sheet could not be read — see the red message' : 'Saved', !!r.lastError); viewOrders(); }
      if (a === 'sync') { btn.disabled = true; btn.textContent = 'Syncing…'; try { const r = await api(`/sources/${sid}/sync`, { method: 'POST' }); toast(`Synced ${r.count} orders for ${s.name}`); } catch (err) { toast(err.message, true); } viewOrders(); }
      if (a === 'cols') sheetSetup(sid);
      if (a === 'del' && await gconfirm(`Remove "${s.name}" and its ${s.orders} orders from the app? (Your Excel file is not touched.)`)) { await api('/sources/' + sid, { method: 'DELETE' }); toast('Sheet removed'); viewOrders(); }
    } catch (err) { toast(err.message, true); btn.disabled = false; }
  };
  $$('[data-drop]').forEach(dz => { ['dragenter', 'dragover'].forEach(n => dz.addEventListener(n, e => { e.preventDefault(); dz.classList.add('over'); })); ['dragleave', 'drop'].forEach(n => dz.addEventListener(n, e => { e.preventDefault(); dz.classList.remove('over'); })); dz.addEventListener('drop', e => up(dz.dataset.drop, e.dataTransfer.files[0])); });
}

// ---------- Microsoft app (client) ID sign-in ----------
function msSetup() {
  let timer;
  modal(`<div id="msbody"></div>`, (bg, close) => {
    $('.modal', bg).style.maxWidth = '560px';
    const body = $('#msbody', bg); let st = null;
    const stop = () => clearInterval(timer);
    const draw = () => {
      const m = st, wait = m.pending && m.pending.userCode;
      body.innerHTML = `<h3>Microsoft sign-in</h3>
        <p class="hint" style="margin:-8px 0 14px">Only needed for <b>OneDrive / Excel</b> links. Enter your Microsoft app (client) ID once and sign in once; after that the desk can read your Excel files even when OneDrive refuses anonymous downloads. It only ever <b>reads</b> files.</p>
        <div class="field"><label>Microsoft app (client) ID</label><input type="text" id="mcid" value="${esc(m.clientId)}" placeholder="8a1b2c3d-1234-5678-9abc-def012345678" spellcheck="false" ${m.fromEnv ? 'disabled' : ''}>${m.fromEnv ? '<div class="hint">Set by MS_CLIENT_ID in the .env file.</div>' : ''}</div>
        <div class="field"><label>Tenant <span class="hint">(optional — leave empty for "common")</span></label><input type="text" id="mten" value="${esc(m.tenant)}" placeholder="common"></div>
        ${m.error ? `<div class="notice" style="margin:0 0 12px;background:var(--red-soft);color:var(--red);word-break:break-word">${esc(m.error)}</div>` : ''}
        ${m.signedIn ? `<div class="notice" style="margin:0 0 12px;background:var(--brand-soft);color:var(--brand)">Signed in${m.account ? ' as ' + esc(m.account) : ''}. You can press <b>Sync now</b> on any sheet.</div>` : ''}
        ${wait ? `<div class="card pad" style="margin:0 0 12px;text-align:center"><div class="hint">1. Open <a href="${esc(m.pending.url)}" target="_blank" rel="noopener" style="color:var(--brand);font-weight:700">${esc(m.pending.url)}</a><br>2. Type this code and sign in with the Microsoft account that can open your Excel file:</div>
          <div style="font-size:30px;font-weight:800;letter-spacing:.12em;margin:10px 0;user-select:all">${esc(m.pending.userCode)}</div><div class="hint">Waiting for you to finish… this window updates by itself.</div></div>`
          : m.pending && m.pending.error ? `<div class="notice" style="margin:0 0 12px;background:var(--red-soft);color:var(--red)">${esc(m.pending.error)}</div>` : ''}
        <div class="acts" style="justify-content:space-between;flex-wrap:wrap"><div class="row">${m.signedIn ? '<button class="btn danger" id="mso">Sign out</button>' : ''}</div><div class="row"><button class="btn" id="cx">Close</button><button class="btn" id="msv">Save</button><button class="btn primary" id="msl">${m.signedIn ? 'Sign in again' : 'Sign in with Microsoft'}</button></div></div>
        <details style="margin-top:14px"><summary style="cursor:pointer;font-weight:700;font-size:13px">How do I get a client ID? (2 minutes, free)</summary>
          <ol class="hint" style="margin:10px 0 0 18px;line-height:1.7">
            <li>Open <b>portal.azure.com</b> and sign in (a free Microsoft account works) → search <b>App registrations</b> → <b>New registration</b>.</li>
            <li>Name: <b>WhatsApp Desk</b>. Supported account types: <b>Accounts in any organizational directory and personal Microsoft accounts</b>. Leave Redirect URI empty → <b>Register</b>.</li>
            <li>Copy the <b>Application (client) ID</b> from the overview page and paste it above.</li>
            <li>Left menu <b>Authentication</b> → <b>Advanced settings</b> → <b>Allow public client flows = Yes</b> → Save.</li>
            <li>Left menu <b>API permissions</b> → Add a permission → Microsoft Graph → <b>Delegated</b> → <b>Files.Read.All</b> → Add. (If your company asks for it, press "Grant admin consent".)</li>
            <li>Back here: <b>Save</b>, then <b>Sign in with Microsoft</b>. Use the account that can open the shared Excel link (for example the BAFL sheet).</li></ol></details>`;
      $('#cx', body).onclick = () => { stop(); close(); viewOrders(); };
      $('#msv', body).onclick = save;
      $('#msl', body).onclick = async () => { try { await save(true); st = await api('/ms/login', { method: 'POST' }); draw(); watch(); } catch (e) { toast(e.message, true); try { st = await api('/ms'); draw(); } catch {} } };
      if ($('#mso', body)) $('#mso', body).onclick = async () => { st = await api('/ms/logout', { method: 'POST' }); draw(); };
    };
    const save = async quiet => { st = await api('/ms', { method: 'PUT', body: { clientId: $('#mcid', body).disabled ? st.clientId : $('#mcid', body).value, tenant: $('#mten', body).value } }); if (!quiet) { draw(); toast('Saved'); } };
    const watch = () => { stop(); timer = setInterval(async () => { if (!document.body.contains(bg)) return stop(); try { const was = st.signedIn; st = await api('/ms'); if (!st.pending || st.signedIn !== was) { draw(); if (st.signedIn && !was) { toast('Signed in to Microsoft'); stop(); } } else if (st.pending && st.pending.error) { draw(); stop(); } } catch { /* keep waiting */ } }, 3000); };
    api('/ms').then(r => { st = r; draw(); if (st.pending && st.pending.userCode) watch(); }).catch(e => { toast(e.message, true); close(); });
  });
}

// ---------- team ----------
function viewTeam() {
  const ad = isAdmin();
  $('#main').innerHTML = `<div class="page">${pageHead('Team', 'Everyone who can answer customers. Switch someone off duty and routing skips them.', ad ? `<button class="btn primary" id="addm">${ic('plus')} Add team member</button>` : '')}
    <div class="team">${S.agents.map(a => {
      const orgs = S.orgs.filter(o => o.agentId === a.id); const can = ad || a.id === S.me.id;
      const open = S.teamOpen && S.teamOpen.has(a.id), self = a.id === S.me.id;
      const regionsHtml = a.role === 'admin' ? '<div class="hint">All regions</div>' : `<div class="chips">${(S.retailRegionList || []).map(g => `<label class="chk rc"><input type="checkbox" data-rr="${esc(g.code)}" ${(a.retailRegions || []).includes(g.code) ? 'checked' : ''}><span>${esc(g.name)}</span></label>`).join('') || '<span class="hint">No regions yet</span>'}</div>`;
      return `<div class="card person ${open ? 'open' : ''}" data-id="${a.id}">
        <div class="hd">${avatar(a, 'lg')}<div class="who-t"><b>${esc(a.name)}</b><span class="hint">${a.role === 'admin' ? 'Administrator' : 'Team member'}${a.username ? ' · @' + esc(a.username) : ''}</span><span class="hint">${a.load || 0} open chat${a.load === 1 ? '' : 's'}</span></div>
          <label class="switch" title="On duty"><input type="checkbox" ${a.active ? 'checked' : ''} ${can ? '' : 'disabled'}><i></i></label></div>
        ${a.phone ? `<div class="ph-line"><span>+${esc(normPhone(a.phone))}</span><div class="cbtns">${contactBtns(a.phone, a.name)}</div></div>` : ''}
        <div class="la"><div class="lbl">Looks after</div><div class="chips">${orgs.map(o => `<span class="pill violet">${esc(o.name)}</span>`).join('') || '<span class="hint">No organizations assigned</span>'}</div></div>
        ${ad ? (() => { const gs = S.convs.filter(x => x.isGroup && x.agentId === a.id); return gs.length ? `<div class="la"><div class="lbl">WhatsApp groups</div><div class="chips">${gs.map(g => `<span class="pill blue">${esc(g.name)}</span>`).join('')}</div></div>` : ''; })() : ''}
        ${!ad && (a.retailRegions || []).length && a.role !== 'admin' ? `<div class="chips">${(a.retailRegions || []).map(c => `<span class="pill violet">Retail · ${esc(((S.retailRegionList || []).find(g => g.code === c) || {}).name || c)}</span>`).join('')}</div>` : ''}
        ${can ? `<button class="btn sm setbtn" data-set="1" aria-expanded="${open ? 'true' : 'false'}">${ic('cog')} Settings<span class="car"></span></button>
        <div class="setpanel">
          <div class="srow"><div class="lbl">Phone / WhatsApp</div><div class="sval"><span>${a.phone ? '+' + esc(normPhone(a.phone)) : 'Not saved'}</span><button class="btn sm" data-ph="1">${a.phone ? 'Change' : 'Add'}</button></div></div>
          <div class="srow"><div class="lbl" title="Used to email this person a copy when a mail from one of their organizations is forwarded">Email</div><div class="sval"><span>${a.email ? esc(a.email) : 'Not saved'}</span><button class="btn sm" data-em="1">${a.email ? 'Change' : 'Add'}</button></div></div>
          <div class="srow"><div class="lbl">Sign-in</div><div class="sval"><span>${a.username ? '@' + esc(a.username) : '—'}</span><button class="btn sm" data-pin="1">${ad ? 'Name, username & password' : 'Change password'}</button></div></div>
          ${ad ? `<div class="srow"><div class="lbl" title="This person sees Retail shops, invoices and chats only for the regions you tick">Retail regions (sees only these)</div>${regionsHtml}</div>` : ''}
          ${ad && a.role !== 'admin' ? `<div class="srow"><div class="lbl" title="Shows the Cheque details menu to this person">Cheque details</div><div class="sval"><label class="chk"><input type="checkbox" data-chq="on" ${a.chequeAccess ? 'checked' : ''}><span>Can open Cheque details</span></label><button class="btn sm" data-chqm="1">Companies &amp; edit…</button></div></div>` : ''}
          ${ad && a.role !== 'admin' ? `<div class="srow"><div class="lbl" title="The menu sections this person can open. Everything else is removed from their menu">Menu sections</div><div class="sval"><span>${Array.isArray(a.navAllow) ? a.navAllow.length + ' section(s) chosen' : 'Standard set'}</span><button class="btn sm" data-nav="1">Choose sections</button></div></div>` : ''}
          ${ad && !self ? `<div class="srow end"><button class="btn sm danger" data-del="1">Remove from team</button></div>` : ''}
        </div>` : ''}</div>`;
    }).join('')}</div><div class="card pad" id="shpanel" style="margin-top:18px"><div class="hint">Loading company sheets…</div></div>${ad ? '<div class="card pad" id="odpanel" style="margin-top:18px"><div class="hint">Loading orders…</div></div>' : ''}</div>`;
  if (ad) odMount('#odpanel', 'team');
  teamSheets();
  $('.team').onchange = async e => { const id = e.target.closest('.person').dataset.id;
    if (e.target.dataset.chq !== undefined) { const on = e.target.checked; try { const cur = (await api('/cheques')).access; const m = (cur.members || []).find(x => x.id === id) || {}; await api('/cheques/access', { method: 'PUT', body: { agentId: id, on, all: on && !m.all && !(m.companies || []).length ? true : m.all } }); await reload(); viewTeam(); toast(on ? 'Cheque details is open for this person' : 'Cheque details switched off for this person'); } catch (err) { toast(err.message, true); e.target.checked = !on; } return; }
    if (e.target.dataset.rr !== undefined) { const codes = [...e.target.closest('.person').querySelectorAll('[data-rr]:checked')].map(x => x.dataset.rr); try { await api('/agents/' + id, { method: 'PATCH', body: { retailRegions: codes } }); await reload(); viewTeam(); toast(codes.length ? 'Retail regions saved' : 'Retail shops hidden for this person'); } catch (err) { toast(err.message, true); e.target.checked = !e.target.checked; } return; }
    try { await api('/agents/' + id, { method: 'PATCH', body: { active: e.target.checked } }); await reload(); viewTeam(); toast(e.target.checked ? 'On duty' : 'Off duty — chats will route to others'); } catch (err) { toast(err.message, true); } };
  $('.team').onclick = async e => {
    const id = e.target.closest('.person') && e.target.closest('.person').dataset.id, a = agent(id);
    if (e.target.closest('[data-nav]')) {   // the administrator picks which menu sections this team member can use
      const cur = Array.isArray(a.navAllow) ? a.navAllow : navStd().map(n => n[0]), all = navStd();
      return modal(`<h3>Menu sections for ${esc(a.name)}</h3><p class="hint" style="margin:-6px 0 12px">Tick what ${esc(a.name.split(' ')[0])} can use. Unticked sections are removed from their menu.</p><div class="navpick">${all.map(([k, i, l]) => `<label class="navopt"><input type="checkbox" data-k="${k}" ${cur.includes(k) ? 'checked' : ''}>${ic(i)}<span>${l}</span></label>`).join('')}</div>
        <div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn" id="nv-std">Back to standard set</button><span class="row" style="gap:8px"><button class="btn" id="nv-c">Cancel</button><button class="btn primary" id="nv-s">Save</button></span></div>`, (bg, close) => {
        bg.querySelector('#nv-c').onclick = close;
        const put = async v => { try { await api('/agents/' + id, { method: 'PATCH', body: { navAllow: v } }); await reload(); close(); viewTeam(); toast('Menu sections saved'); } catch (er) { toast(er.message, true); } };
        bg.querySelector('#nv-std').onclick = () => put(null);
        bg.querySelector('#nv-s').onclick = () => put([...bg.querySelectorAll('[data-k]:checked')].map(x => x.dataset.k));
      });
    }
    if (e.target.closest('[data-chqm]')) return chAccessModal(id);
    const tg = e.target.closest('[data-set]'); if (tg) { const card = tg.closest('.person'), on = card.classList.toggle('open'); tg.setAttribute('aria-expanded', on); S.teamOpen = S.teamOpen || new Set(); on ? S.teamOpen.add(id) : S.teamOpen.delete(id); return; }
    if (e.target.closest('[data-em]')) return modal(`<h3>Email for ${esc(a.name)}</h3><div class="field"><label>Email address</label><input type="email" id="em" value="${esc(a.email || '')}" placeholder="name@company.com"><div class="hint">When a mail from an organization ${esc(a.name.split(' ')[0])} handles is forwarded in Mail, a copy is emailed here.</div></div><div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="sv">Save</button></div>`, (bg, close) => { $('#cx', bg).onclick = close; $('#sv', bg).onclick = async () => { try { await api('/agents/' + id, { method: 'PATCH', body: { email: $('#em', bg).value } }); close(); await reload(); viewTeam(); toast('Email saved'); } catch (err) { toast(err.message, true); } }; });
    if (e.target.closest('[data-ph]')) return modal(`<h3>Phone for ${esc(a.name)}</h3><div class="field"><label>Phone / WhatsApp number with country code</label><input type="tel" id="ph" value="${esc(a.phone || '')}" placeholder="923001234567"><div class="hint">Customers and teammates use this to call or message ${esc(a.name.split(' ')[0])}.</div></div><div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="sv">Save</button></div>`, (bg, close) => { $('#cx', bg).onclick = close; $('#sv', bg).onclick = async () => { try { await api('/agents/' + id, { method: 'PATCH', body: { phone: $('#ph', bg).value } }); close(); await reload(); viewTeam(); toast('Phone saved'); } catch (err) { toast(err.message, true); } }; });
    if (e.target.closest('[data-pin]')) { const self = a.id === S.me.id; return modal(`<h3>${ad ? 'Name & sign-in for ' + esc(a.name) : 'Change my password'}</h3>
      ${ad ? `<div class="field"><label>Name</label><input type="text" id="nn" value="${esc(a.name)}" autocomplete="off"></div><div class="field"><label>Username</label><input type="text" id="nu" value="${esc(a.username || '')}" autocomplete="off" autocapitalize="none" spellcheck="false"><div class="hint">3–32 letters, numbers, dot, dash or underscore.</div></div>` : ''}
      ${self ? `<div class="field"><label>Current password</label><input type="password" id="cp" autocomplete="current-password"></div>` : ''}
      <div class="field"><label>${ad && !self ? 'New password' : 'New password'} ${ad && !self ? '<span class="hint">(leave empty to keep the current one)</span>' : ''}</label><input type="password" id="np" autocomplete="new-password"><div class="hint">At least 6 characters. ${self ? 'Other devices will be signed out.' : 'They will be signed out and must use the new one.'}</div></div>
      <div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="sv">Save</button></div>`, (bg, close) => { $('#cx', bg).onclick = close; $('#sv', bg).onclick = async () => {
        const body = {}; if (ad && $('#nn', bg).value.trim() && $('#nn', bg).value.trim() !== a.name) body.name = $('#nn', bg).value.trim(); if (ad && $('#nu', bg).value.trim() !== (a.username || '')) body.username = $('#nu', bg).value;
        if ($('#np', bg).value) { body.password = $('#np', bg).value; if (self) body.currentPassword = $('#cp', bg).value; }
        if (!Object.keys(body).length) return close();
        try { const r = await api('/agents/' + id, { method: 'PATCH', body }); if (r.token) { S.token = r.token; localStorage.setItem('wd_token', r.token); } close(); await reload(); viewTeam(); toast(body.password ? 'Password changed' : body.name && !body.username ? 'Name saved' : 'Saved'); } catch (err) { toast(err.message, true); } }; }); }
    if (e.target.closest('[data-del]') && await gconfirm(`Remove ${a.name}? Their chats become unassigned.`)) { await api('/agents/' + id, { method: 'DELETE' }); await reload(); viewTeam(); }
  };
  if (ad) $('#addm').onclick = () => modal(`<h3>Add team member</h3><div class="field"><label>Name</label><input type="text" id="an"></div><div class="field"><label>Username</label><input type="text" id="au" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="e.g. sara.khan"></div><div class="field"><label>Password <span class="hint">(at least 6 characters)</span></label><input type="password" id="ap" autocomplete="new-password"></div><div class="field"><label>Phone / WhatsApp (with country code)</label><input type="tel" id="aph" placeholder="923001234567"></div><div class="field"><label>Role</label><select id="ar"><option value="agent">Team member</option><option value="admin">Administrator</option></select></div><div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="sv">Add</button></div>`, (bg, close) => {
    $('#cx', bg).onclick = close;
    $('#sv', bg).onclick = async () => { try { await api('/agents', { method: 'POST', body: { name: $('#an', bg).value, username: $('#au', bg).value, password: $('#ap', bg).value, role: $('#ar', bg).value, phone: $('#aph', bg).value } }); close(); await reload(); viewTeam(); toast('Team member added'); } catch (err) { toast(err.message, true); } };
  });
}

// ---------- Team -> Company sheets: one button per sheet that opens its live OneDrive / SharePoint file in a new tab ----------
// Administrator: every attached sheet. Team member: only the sheets of the companies assigned to them (the server decides).
const sheetOpenUrl = l => { try { const u = new URL(l); if (/onedrive\.live\.com$/i.test(u.hostname) && /^\/embed/i.test(u.pathname)) u.pathname = '/view.aspx'; return u.toString(); } catch { return l; } };
async function teamSheets() {
  const box = $('#shpanel'); if (!box) return;
  let d; try { d = await api('/sheet-links'); } catch (e) { box.innerHTML = `<div class="hint">${esc(e.message)}</div>`; return; }
  const ago = t => { if (!t) return 'not synced yet'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'synced just now' : m < 60 ? `synced ${m} min ago` : m < 1440 ? `synced ${Math.round(m / 60)} h ago` : `synced ${Math.round(m / 1440)} d ago`; };
  const rows = d.sheets.map(s => `<div class="row" style="gap:12px;padding:10px 0;border-top:1px solid var(--line,#e5e7eb);align-items:center;flex-wrap:wrap">
      <div style="flex:1;min-width:180px"><b>${esc(s.name)}</b><div class="hint">${s.orders} order${s.orders === 1 ? '' : 's'} · ${ago(s.lastSync)}</div></div>
      ${s.link ? `<a class="btn primary sm" href="${esc(sheetOpenUrl(s.link))}" target="_blank" rel="noopener noreferrer">${ic('link')} Open in OneDrive</a>` : `<span class="hint">${d.admin ? 'No online link — add one in Order tracking' : 'No online link yet — ask the administrator'}</span>`}
    </div>`).join('');
  box.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center;margin-bottom:4px"><div><h3 style="margin:0">${d.admin ? 'Company sheets' : 'My company sheets'}</h3><div class="hint">${d.admin ? 'Every Excel sheet attached to the desk. Open any of them live in OneDrive.' : 'The sheets of the companies assigned to you. Opens the live file in OneDrive.'}</div></div></div>
    ${rows || `<div class="hint" style="padding:10px 0">${d.admin ? 'No sheets attached yet. Add one in Order tracking.' : 'No company sheet is assigned to you yet.'}</div>`}`;
}

// ---------- hide menu sections (per person) ----------
// Tick = shown. Saved at once, for this person only; a hidden section keeps working in the background.
function navPicker(host) {
  const draw = () => {
    const hid = S.me.hiddenNav || [];
    host.innerHTML = `<p class="hint" style="margin:0 0 12px">Untick the sections you do not use. They disappear from <b>your</b> menu only — nobody else is affected, and everything keeps running in the background. Tick one again to bring it back.</p>
      <div class="navpick">${navAllowed().map(([k, i, l]) => `<label class="navopt ${k === 'settings' ? 'lock' : ''}"><input type="checkbox" data-nk="${k}" ${hid.includes(k) ? '' : 'checked'} ${k === 'settings' ? 'disabled' : ''}>${ic(i)}<span>${l}</span></label>`).join('')}</div>
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn sm" data-all="1">Show all</button></div>`;
  };
  const save = async hidden => {
    const before = S.me.hiddenNav || []; S.me.hiddenNav = hidden;
    try { const r = await api('/me/nav', { method: 'PUT', body: { hidden } }); S.me.hiddenNav = r.hiddenNav; }
    catch (e) { S.me.hiddenNav = before; toast(e.message, true); }
    const nav = $('.nav'); if (nav) { nav.innerHTML = navButtons(); updateBadges(); } draw();
  };
  host.onchange = e => { const k = e.target.dataset.nk; if (!k) return; const h = new Set(S.me.hiddenNav || []); e.target.checked ? h.delete(k) : h.add(k); save([...h]); };
  host.onclick = e => { if (e.target.closest('[data-all]')) save([]); };
  draw();
}

// ---------- settings ----------
function applyTestPhone() {
  const f = $('#fab'); if (!f) return;
  if (testPhoneOn()) { if (!S.sim.open) { f.hidden = false; f.style.display = ''; } }
  else { f.hidden = true; f.style.display = 'none'; S.sim.open = false; const h = $('#simhost'); if (h) h.innerHTML = ''; }
}
// ---- collapsible sections: a card with an arrow on the right that minimizes / maximizes it (remembered per browser) ----
const secShut = (k, def = true) => { try { const m = JSON.parse(localStorage.getItem('wd_sec') || '{}'); return k in m ? !m[k] : !def; } catch { return !def; } };
const secSave = (k, open) => { try { const m = JSON.parse(localStorage.getItem('wd_sec') || '{}'); m[k] = open ? 1 : 0; localStorage.setItem('wd_sec', JSON.stringify(m)); } catch {} };
function secHTML(key, title, body, { sub = '', id = '', bodyId = '', def = true, sub: isSub } = {}) {
  const shut = secShut(key, def), small = typeof sub === 'string' ? sub : '';
  return `<section class="card sec ${isSub === true || sub === true ? 'sub' : ''} ${shut ? 'shut' : ''}" data-sec="${key}" ${id ? `id="${id}"` : ''}>
    <button type="button" class="sec-h" aria-expanded="${shut ? 'false' : 'true'}"><span class="sec-t"><b>${title}</b>${small ? `<small>${small}</small>` : ''}</span><span class="sec-ar">${ic('chev')}</span></button>
    <div class="sec-w"><div class="sec-b"><div class="sec-bi" ${bodyId ? `id="${bodyId}"` : ''}>${body}</div></div></div></section>`;
}
function secToggle(sec, open) {
  const shut = open === undefined ? !sec.classList.contains('shut') : !open;
  if (sec.classList.contains('shut') === shut) return;
  sec.classList.add('anim'); sec.classList.toggle('shut', shut);
  const h = sec.querySelector(':scope>.sec-h'); if (h) h.setAttribute('aria-expanded', shut ? 'false' : 'true');
  secSave(sec.dataset.sec, !shut);
  clearTimeout(sec._t); sec._t = setTimeout(() => sec.classList.remove('anim'), 320);
}
function wireSections(root) {
  $$('.sec>.sec-h', root).forEach(h => { if (h._w) return; h._w = 1; h.onclick = () => secToggle(h.parentElement); });
}

function viewSettings() {
  const s = S.settings, hook = location.origin + '/webhook'; S.lpDraft = null;
  const ta = (k, l, h = '') => `<div class="field"><label>${l}</label><textarea data-k="${k}">${esc(s[k])}</textarea>${h ? `<div class="hint">${h}</div>` : ''}</div>`;
  const bot = `<div class="field"><label>Business name</label><input type="text" data-k="businessName" value="${esc(s.businessName)}"></div>
        ${ta('greeting', 'Greeting', 'Use {business} for your business name.')}
        <div class="h3" style="margin-top:6px">Menu buttons <span class="hint" style="font-weight:500">(max 24 characters)</span></div>
        <div class="grid g2" style="gap:10px">${[['guide', 'Option 1'], ['org', 'Option 2'], ['track', 'Option 3'], ['human', 'Option 4'], ['retail', 'Option 5'], ['call', 'Option 6'], ['ai', 'Option 7 · AI chat']].map(([k, l]) => `<div class="field"><label>${l}</label><input type="text" maxlength="24" data-m="${k}" value="${esc(s.menu[k])}"><label class="chk" style="margin-top:4px"><input type="checkbox" data-show="${k}" ${String(s.menuShow === undefined ? 'guide,track,human' : s.menuShow).split(',').includes(k) ? 'checked' : ''}><span>Show this button</span></label></div>`).join('')}</div>
        <div class="hint">Customers see only the ticked buttons. Anything else they type is answered by the AI bot (Settings → AI assistant: switch on “AI auto-reply” and paste your Gemini key). The bot never shares confidential or security information.</div>
        <label class="chk"><input type="checkbox" data-show="custom" ${String(s.menuShow === undefined ? 'guide,track,human' : s.menuShow).split(',').includes('custom') ? 'checked' : ''}><span>Show my custom buttons (below)</span></label>
        <div class="h3" style="margin-top:6px">Track my order · who needs only the order number</div>
        <div class="field"><label class="chk"><input type="checkbox" id="ot-woo" ${s.openTrackWoo !== '0' ? 'checked' : ''}><span>Online store (WordPress / WooCommerce) orders</span></label>
          <div class="hint">Customers type just their order number and get the details. Orders of other companies still ask for the company name first.</div></div>
        <div class="field" id="ot-src"><div class="hint">Loading your order sheets…</div></div>
        ${ta('trackOpenPrompt', 'Ask for order number', 'Shown when a customer chooses Track my order.')}
        <div class="h3" style="margin-top:6px">Custom menu buttons</div>
        ${ta('customMenu', 'Add your own buttons (up to 3)', 'One per line: <b>Button title = reply text</b>. Example: <b>Opening hours = Mon–Sat, 9am to 6pm</b>. Titles up to 24 characters. They appear after “Chat with bot”.')}
        <div class="h3" style="margin-top:6px">Chat with bot (AI)</div>
        ${ta('aiChatIntro', 'Bot greeting', 'Use {business}. The bot answers customers with the AI key from Settings → AI assistant, using your guide text and only the customer’s own orders.')}${ta('aiFollowUp', 'After every AI answer', 'Added under each AI answer so the customer knows what to do next. Leave empty for none.')}${ta('aiChatOff', 'When the AI is not connected')}
        ${ta('courierLinks', 'Courier tracking links', 'The “Track order” button opens the courier’s own website for the CN number in the sheet. One courier per line: <b>name = address</b>, with <b>{cn}</b> where the CN number goes. Add any courier you use; lines here replace the built-in ones.')}${ta('cnRules', 'CN number → courier', 'When one DC has two CNs in the same cell (for example <b>KI2016227262, 9147017096</b>) each CN is shown and tracked as its own parcel. If the Courier column does not say which courier each CN belongs to, these patterns decide. One per line: <b>courier = pattern</b> (the first line that matches wins). Built-in: letters + digits (KI…) = LCS, 91… = TCS.')}${ta('guideText', 'Guide & information reply')}${ta('orgPrompt', 'Ask for organization')}${ta('trackOrgPrompt', 'Track: ask for organization first')}${ta('trackOrgFirst', 'Track: number sent before organization')}${ta('trackOrgNotFound', 'Track: organization not found', 'Use {q} for what the customer typed.')}${ta('trackPrompt', 'Ask for PO / P.R / CN number')}${ta('retailPrompt', 'Ask for retail account number')}
        ${ta('handoffMessage', 'When connected to a person', 'Use {agent} and {org}.')}${ta('noAgentMessage', 'When nobody is on duty')}${ta('notFoundOrg', 'Organization not recognised')}${ta('notFoundOrder', 'Order not found', 'Use {q} for what the customer typed.')}${ta('closedMessage', 'Chat resolved')}`;
  const tp = `<div class="field" style="margin-bottom:0"><label class="chk"><input type="checkbox" id="tp-on" ${testPhoneOn() ? 'checked' : ''}><span>Show the “Test phone” button</span></label>
          <div class="hint">The round button at the bottom right that lets you chat as a pretend customer. Untick to hide it for everyone; tick it again whenever you need it.</div></div>`;
  const ms = `<p class="hint" style="margin-bottom:12px">Only needed for OneDrive / Excel order sheets. Lets the desk sign in to Microsoft once so private OneDrive and SharePoint links connect without the "unauthenticated" error.</p><button class="btn primary" id="msopen">Set up Microsoft sign-in</button>`;
  $('#main').innerHTML = `<div class="page">${pageHead('Settings', 'Everything the bot says, how it connects to WhatsApp, and how the sign-in page looks.', `<button class="btn" id="sec-all"></button><button class="btn primary" id="save">Save changes</button>`)}
    <div class="set-list">
        ${secHTML('bot', 'Bot messages', bot, { sub: 'What the bot says to customers' })}
        ${secHTML('dl', 'Downloads', `<p class="hint" style="margin-bottom:12px">Choose whether files ask “Save as” (like Chrome) or save automatically into a folder you pick. This is remembered on this computer and you can change it any time.</p><button class="btn primary" id="dlopen">${ic('down')} Download location…</button>`, { sub: 'Where downloaded files are saved' })}
        ${secHTML('dca', 'DC pending alerts', '<div class="hint">Loading…</div>', { bodyId: 'dcacfg', sub: 'Warn a person about DCs not dispatched after some days' })}
        ${secHTML('amail', 'Auto mail & dispatch follow-up', '<div class="hint">Loading…</div>', { bodyId: 'amcard', sub: 'Answer status e-mails by itself and chase pending dispatch on WhatsApp' })}
        ${secHTML('test', 'Test phone', tp, { sub: 'Chat as a pretend customer' })}
        ${secHTML('wa', 'WhatsApp connection', '<div class="hint">Loading…</div>', { bodyId: 'wacard', sub: 'Link your number' })}
        ${secHTML('wapost', 'Posting number', '<div class="hint">Loading…</div>', { bodyId: 'wapostcard', sub: 'Second WhatsApp: Status, Channels and posts only' })}
        ${secHTML('menu', 'My menu sections', '', { bodyId: 'navcard', sub: 'Hide the sections you do not use' })}
        ${secHTML('ms', 'Microsoft app (client) ID', ms, { sub: 'OneDrive / Excel sign-in' })}
        ${secHTML('login', 'Login page', '<div class="hint">Loading…</div>', { bodyId: 'lpcard', sub: 'Change everything on the sign-in screen and see it live' })}
    </div>
  </div>`;
  wireSections($('#main'));
  const allBtn = $('#sec-all'), tops = () => $$('.set-list>.sec');
  const allLabel = () => { allBtn.innerHTML = `${ic('chev')} ${tops().every(x => x.classList.contains('shut')) ? 'Expand all' : 'Collapse all'}`; };
  allBtn.onclick = () => { const shut = !tops().every(x => x.classList.contains('shut')); tops().forEach(x => secToggle(x, !shut)); allLabel(); };
  $$('.set-list>.sec>.sec-h').forEach(h => h.addEventListener('click', allLabel)); allLabel();
  navPicker($('#navcard')); lpEditor($('#lpcard')); if (typeof dcaSettingsCard === 'function') dcaSettingsCard($('#dcacfg')); if (typeof amSettingsCard === 'function') amSettingsCard($('#amcard'));
  $('#msopen').onclick = msSetup; $('#dlopen').onclick = () => window.DL && DL.openSettings(); renderWaCard(); if (typeof renderWaPostCard === 'function') renderWaPostCard();
  let openSrc = null;
  api('/sources').then(r => { const on = new Set(String(S.settings.openTrackSrc || '').split(',').filter(Boolean)); openSrc = r.sources || []; const h = $('#ot-src'); if (!h) return;
    h.innerHTML = openSrc.length ? '<label>Other order sheets that work the same way</label>' + openSrc.map(x => `<label class="chk"><input type="checkbox" data-os="${esc(x.id)}" ${on.has(String(x.id)) ? 'checked' : ''}><span>${esc(x.name)}</span></label>`).join('') : '<div class="hint">No company sheets added yet.</div>'; }).catch(() => { const h = $('#ot-src'); if (h) h.innerHTML = ''; });
  $('#tp-on').onchange = async e => {
    try { S.settings = await api('/settings', { method: 'PUT', body: { showTestPhone: e.target.checked ? '1' : '0' } }); applyTestPhone(); toast(e.target.checked ? 'Test phone shown' : 'Test phone hidden'); }
    catch (err) { toast(err.message, true); e.target.checked = !e.target.checked; }
  };
  $('#save').onclick = async () => {
    const body = { menu: {} }; if (S.lpDraft) body.loginPage = JSON.stringify(S.lpDraft);
    body.openTrackWoo = $('#ot-woo').checked ? '1' : '0'; if (openSrc) body.openTrackSrc = $$('[data-os]').filter(el => el.checked).map(el => el.dataset.os).join(',');
    body.menuShow = $$('[data-show]').filter(el => el.checked).map(el => el.dataset.show).join(',') || 'guide,track,human'; $$('[data-k]').forEach(el => body[el.dataset.k] = el.value); $$('[data-m]').forEach(el => body.menu[el.dataset.m] = el.value);
    try { S.settings = await api('/settings', { method: 'PUT', body }); applyBrand(); toast('Settings saved'); } catch (e) { toast(e.message, true); }
  };
}

// ---------- test phone ----------
async function openSim() {
  $('#fab').style.display = 'none';
  const p = S.sim.phone;
  try { S.sim.msgs = (await api(`/conversations/${p}/messages`)).messages; } catch { S.sim.msgs = []; }
  $('#simhost').innerHTML = `<div class="sim"><div class="sim-in">
    <div class="sim-h"><div class="avatar" style="background:#fff;color:#0f766e">${ic('inbox')}</div><div><b>${esc(S.settings.businessName)}</b><small>business account · test</small></div><button class="x" id="sx">${ic('x')}</button></div>
    <div class="sim-set"><input type="text" id="sp" value="${esc(S.sim.phone)}" title="Customer phone number" style="flex:1.3"><input type="text" id="sn" value="${esc(S.sim.name)}" title="Customer name" style="flex:1"><button class="sim-reset" id="snew">New</button></div>
    <div class="sim-msgs" id="smsgs"></div><div class="sim-opts" id="sopts"></div>
    <form class="sim-f" id="sf"><input type="text" id="st" placeholder="Type a message" autocomplete="off"><button>${ic('send')}</button></form></div></div>`;
  $('#sx').onclick = () => { S.sim.open = false; $('#simhost').innerHTML = ''; $('#fab').style.display = ''; };
  $('#snew').onclick = () => { S.sim.phone = '9230' + String(Math.floor(Math.random() * 1e8)).padStart(8, '0'); S.sim.name = 'Test Customer'; openSim(); };
  $('#sp').onchange = e => { S.sim.phone = e.target.value.replace(/\D/g, ''); openSim(); };
  $('#sn').onchange = e => S.sim.name = e.target.value;
  $('#sf').onsubmit = e => { e.preventDefault(); const t = $('#st').value.trim(); if (t) { $('#st').value = ''; simSend({ text: t }); } };
  renderSim(); $('#st').focus();
}
async function simSend(b) { try { await api('/simulate', { method: 'POST', body: { phone: S.sim.phone, name: S.sim.name, ...b } }); } catch (e) { toast(e.message, true); } }
function renderSim() {
  const box = $('#smsgs'); if (!box) return;
  box.innerHTML = S.sim.msgs.filter(m => m.dir !== 'sys' && m.from !== 'agent' || m.from === 'agent').map(m => bubble(m, true)).join('') || `<div class="sys" style="display:block;align-self:center;text-align:center">Say "hi", or "I'm from Hilton" — just like a real customer.</div>`;
  box.scrollTop = box.scrollHeight;
  const last = S.sim.msgs[S.sim.msgs.length - 1], o = $('#sopts');
  o.innerHTML = last && last.dir === 'out' && last.options ? last.options.map(x => `<button data-id="${x.id}" data-t="${esc(x.title)}">${esc(x.title)}</button>`).join('') : '';
  o.onclick = e => { const b = e.target.closest('button'); if (b) simSend({ text: b.dataset.t, replyId: b.dataset.id }); };
}

window.addEventListener('hashchange', () => { const v = location.hash.slice(1) || 'overview'; if (S.me && v !== S.view) { S.view = v; renderShell(); } });
// start only when every script file (mail.js, retail.js ...) has loaded: starting earlier left a blank page on a fast machine
if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);

// ---------- scheduled reports ----------
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const daysText = d => d.length === 7 ? 'Every day' : d.length === 5 && !d.includes(0) && !d.includes(6) ? 'Mon–Fri' : d.map(x => DAYS[x]).join(', ');
const chk = (name, val, label, on) => `<label class="chk"><input type="checkbox" name="${name}" value="${esc(val)}" ${on ? 'checked' : ''}><span>${esc(label)}</span></label>`;

async function viewReports() {
  const [d, mail] = await Promise.all([api('/reports'), api('/mail')]); S.rep = d; S.mailCfg = mail;
  const ready = mail.ready || (mail.host && mail.from);
  $('#main').innerHTML = `<div class="page">${pageHead('Reports', 'Pick the orders you want, and the app emails them as PDF and Excel on a schedule.', `<button class="btn" id="aiset">${ic('spark')} Gemini</button><button class="btn" id="mset">${ic('cog')} Email settings</button><button class="btn primary" id="newr">${ic('plus')} New report</button>`)}
    ${mail.via ? `<div class="hint" style="margin:0 0 14px">Reports are sent from your Gmail mailbox <b>${esc(mail.via.user)}</b>. Use <b>Email settings</b> only if you want a different sender.</div>` : ''}
    ${ready ? '' : `<div class="notice" style="margin:0 0 16px;font-size:13.5px">Set up the email account first — press <b>Email settings</b> and enter the account the reports will be sent from.</div>`}
    <div class="team" style="grid-template-columns:repeat(auto-fill,minmax(420px,1fr))">${d.reports.map(reportCard).join('') || `<div class="card empty" style="padding:50px;grid-column:1/-1"><div><div class="big">${ic('mail')}</div><b style="font-size:16px">No reports yet</b><div class="hint" style="margin-top:4px">Create one, for example "Shipped orders" to the warehouse, or one report per organization to its account manager.</div></div></div>`}</div></div>`;
  $('#newr').onclick = () => editReport(null); $('#mset').onclick = mailSettings; $('#aiset').onclick = aiSettings;
  $('.team').onclick = async e => {
    const card = e.target.closest('[data-rid]'); if (!card) return; const r = d.reports.find(x => x.id === card.dataset.rid);
    if (e.target.closest('[data-edit]')) editReport(r);
    if (e.target.closest('[data-del]') && await gconfirm(`Delete "${r.name}"?`)) { await api('/reports/' + r.id, { method: 'DELETE' }); viewReports(); }
    if (e.target.closest('[data-run]')) { const b = e.target.closest('[data-run]'); b.disabled = true; b.textContent = 'Sending…'; try { await api(`/reports/${r.id}/run`, { method: 'POST' }); toast('Report sent now'); } catch (err) { toast(err.message, true); } viewReports(); }
  };
  $('.team').onchange = async e => { if (!e.target.closest('.switch')) return; const id = e.target.closest('[data-rid]').dataset.rid; await api('/reports/' + id, { method: 'PATCH', body: { enabled: e.target.checked } }); toast(e.target.checked ? 'Report switched on' : 'Report paused'); };
}
function reportCard(r) {
  const f = r.filter, bits = [];
  if (f.organizations.length) bits.push(f.organizations.join(', ')); if (f.statuses.length) bits.push(f.statuses.join(', '));
  const dm = f.dateMode || (f.updatedWithinDays !== '' && f.updatedWithinDays != null ? 'last' : 'any'), dd = f.dateDays ?? f.updatedWithinDays;
  if (dm === 'on') bits.push(dd == 0 ? 'updated today' : dd == 1 ? 'updated yesterday' : `updated ${dd} days ago`); if (dm === 'date') bits.push(`updated on ${f.dateFrom}`); if (dm === 'range') bits.push(`updated ${f.dateFrom} to ${f.dateTo}`); if (dm === 'last') bits.push(`updated in last ${dd} day${dd == 1 ? '' : 's'}`); if (f.search) bits.push(`"${f.search}"`);
  const lr = r.lastRun, tok = encodeURIComponent(S.token);
  return `<div class="card person" data-rid="${r.id}">
    <div class="hd"><div class="avatar lg" style="background:var(--brand)">${ic('mail')}</div><div style="flex:1;min-width:0"><b>${esc(r.name)}</b><span class="hint">${daysText(r.days)} at ${esc(r.time)} · ${[r.excel && 'Excel', r.pdf && 'PDF'].filter(Boolean).join(' + ')}</span></div>
      <label class="switch" title="On / paused"><input type="checkbox" ${r.enabled ? 'checked' : ''}><i></i></label></div>
    <div><div class="hint" style="font-weight:700;margin-bottom:6px">Data · ${r.matching} order${r.matching === 1 ? '' : 's'} right now</div><div class="chips"><span class="pill violet">${esc(bits.join(' · ') || 'All orders')}</span></div></div>
    <div><div class="hint" style="font-weight:700;margin-bottom:6px">Sent to</div><div class="chips">${r.recipients.map(x => `<span class="pill">${esc(x)}</span>`).join('')}${(r.cc || []).map(x => `<span class="pill violet">CC ${esc(x)}</span>`).join('')}${(r.bcc || []).map(x => `<span class="pill">BCC ${esc(x)}</span>`).join('')}</div></div>
    <div class="hint">${lr ? (lr.ok ? `<span class="pill green">Last: ${new Date(lr.ts).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span> ${esc(lr.note)}` : `<span class="pill red">Failed</span> ${esc(lr.note)}`) : 'Not sent yet'}</div>
    <div class="row" style="flex-wrap:wrap"><button class="btn sm primary" data-run="1">${ic('send')} Send now</button>
      ${r.pdf ? `<a class="btn sm" href="/api/reports/${r.id}/download?format=pdf&token=${tok}">PDF</a>` : ''}${r.excel ? `<a class="btn sm" href="/api/reports/${r.id}/download?format=xlsx&token=${tok}">Excel</a>` : ''}
      <button class="btn sm ghost" data-edit="1" style="margin-left:auto">${ic('edit')} Edit</button><button class="btn sm ghost danger" data-del="1">${ic('trash')}</button></div></div>`;
}
function editReport(r) {
  const x = r || { name: '', filter: { organizations: [], statuses: [], dateMode: 'any', dateDays: 0, search: '' }, columns: S.rep.defaultColumns || ['po', 'pr', 'cn', 'customer', 'organization', 'status', 'courier', 'link', 'updated', 'notes'], pdf: true, excel: true, recipients: [], cc: [], bcc: [], subject: '', message: '', time: '09:00', days: [0, 1, 2, 3, 4, 5, 6], skipIfEmpty: false };
  const orgs = [...new Set([...S.rep.organizations, ...S.orgs.map(o => o.name), ...x.filter.organizations])];
  const sts = [...new Set([...ORDER_STATUSES, ...S.rep.statuses, ...x.filter.statuses])];
  const f0 = x.filter, dmode0 = f0.dateMode || (f0.updatedWithinDays !== '' && f0.updatedWithinDays != null ? 'last' : 'any'), ddays0 = f0.dateDays ?? f0.updatedWithinDays ?? 0;
  const dsel = ['date', 'range'].includes(dmode0) ? dmode0 : dmode0 === 'on' ? (+ddays0 === 0 ? 'today' : +ddays0 === 1 ? 'yesterday' : 'ago') : dmode0;
  const oldCols = x.columns.includes('orderId') && !x.columns.some(k => ['po', 'pr', 'cn'].includes(k)) ? ['po', 'pr', 'cn'] : [];
  const onCol = k => x.columns.includes(k) || oldCols.includes(k);
  const known = new Set([...S.rep.columns, ...(S.rep.extraColumns || [])].map(c => c.key)), lostX = x.columns.filter(k => k.startsWith('x:') && !known.has(k)).map(k => ({ key: k, label: k.slice(2) }));
  const allowedFor = sel => { const sets = sel.map(n => (S.rep.byOrg || {})[String(n).toLowerCase()]).filter(Boolean); return sets.length ? new Set(sets.flat()) : null; };
  const dateOpts = (sel, cur) => {
    const dc = S.rep.dateCols || { bySheet: {}, all: [] }, sets = sel.map(n => dc.bySheet[String(n).toLowerCase()]).filter(Boolean);
    let list = sets.length ? [...new Map(sets.flat().map(c => [c.label, c])).values()] : dc.all;
    if (cur && !list.some(c => c.label === cur)) list = [{ label: cur, date: true }, ...list];
    const opt = c => `<option value="${esc(c.label)}" ${cur === c.label ? 'selected' : ''}>${esc(c.label)}</option>`, d = list.filter(c => c.date), o = list.filter(c => !c.date), where = sel.length ? sel.join(', ') : 'all sheets';
    return `<option value="">Last updated / dispatch date</option>${d.length ? `<optgroup label="Date columns · ${esc(where)}">${d.map(opt).join('')}</optgroup>` : ''}${o.length ? `<optgroup label="Other columns · ${esc(where)}">${o.map(opt).join('')}</optgroup>` : ''}`;
  };
  const colsHtml = (sel, checked) => {
    const al = allowedFor(sel), ok = c => !al || al.has(c.key), on = c => checked ? checked.has(c.key) : (onCol(c.key) || x.columns.includes(c.key));
    const main = S.rep.layout.main.filter(ok), rest = [...S.rep.layout.rest, ...lostX].filter(ok);
    return `<div class="hint" style="font-weight:700;margin:2px 0 6px">${sel.length ? 'Columns of ' + esc(sel.join(', ')) : 'Main columns'} <span style="font-weight:500">${sel.length ? '— only the columns this sheet has. Tick any to add it.' : '— tick a bank above to see only its columns'}</span></div>
      <div class="chips" id="rcol">${main.map(c => chk('c', c.key, c.label, on(c))).join('') || '<span class="hint">No main columns for this sheet.</span>'}</div>
      ${rest.length ? `<div class="row" style="margin:10px 0 6px;gap:10px"><div class="hint" style="font-weight:700">Other columns</div><button type="button" class="btn sm ghost" id="xall" style="margin-left:auto">Select all</button><button type="button" class="btn sm ghost" id="xnone">Clear</button></div><div class="chips" id="rcolx">${rest.map(c => chk('c', c.key, c.label, on(c))).join('')}</div>` : ''}`;
  };
  const m = modal(`<h3>${r ? 'Edit' : 'New'} report</h3>
    <div class="field"><label>Report name</label><input type="text" id="rn" value="${esc(x.name)}" placeholder="e.g. Daily shipped orders"></div>
    <div class="field" style="background:var(--bg-soft,rgba(127,127,127,.08));padding:10px;border-radius:10px"><label>${ic('spark')} Ask Gemini to fill this in</label><div class="row" style="gap:8px"><input type="text" id="rai" placeholder="e.g. Bank Al Falah dispatched orders of yesterday with DC no, PO, branch code, CN no, courier"><button type="button" class="btn sm primary" id="raib">Fill</button></div></div>
    <div class="h3" style="margin-top:4px">1 · Which orders?</div>
    <div class="field"><label>Organizations <span class="hint">(none ticked = all)</span></label><div class="chips" id="rorg">${orgs.map(o => chk('o', o, o, x.filter.organizations.includes(o))).join('') || '<span class="hint">Organizations appear once your sheet is loaded.</span>'}</div></div>
    <div class="field"><label>Status <span class="hint">(none ticked = all)</span></label><div class="chips" id="rst">${sts.map(o => chk('s', o, o, x.filter.statuses.includes(o))).join('')}</div></div>
    <div class="grid g2" style="gap:12px"><div class="field"><label>Orders updated</label><div class="row" style="gap:8px"><select id="rdm"><option value="any" ${dsel === 'any' ? 'selected' : ''}>Any time</option><option value="today" ${dsel === 'today' ? 'selected' : ''}>Today</option><option value="yesterday" ${dsel === 'yesterday' ? 'selected' : ''}>Yesterday (one day before today)</option><option value="ago" ${dsel === 'ago' ? 'selected' : ''}>On a day … days ago</option><option value="last" ${dsel === 'last' ? 'selected' : ''}>In the last … days</option><option value="date" ${dsel === 'date' ? 'selected' : ''}>On a specific date</option><option value="range" ${dsel === 'range' ? 'selected' : ''}>Between two dates</option></select><input type="number" id="rdays" min="0" style="width:80px;${dsel === 'ago' || dsel === 'last' ? '' : 'display:none'}" value="${esc(ddays0)}"></div></div><div class="field" id="rdrow" style="grid-column:1/-1;${dsel === 'date' || dsel === 'range' ? '' : 'display:none'}"><div class="row" style="gap:8px;flex-wrap:wrap"><input type="date" id="rdf" value="${esc(f0.dateFrom || '')}" style="width:auto"><span id="rdto" style="${dsel === 'range' ? '' : 'display:none'}">to <input type="date" id="rdt" value="${esc(f0.dateTo || '')}" style="width:auto"></span></div></div>
      <div class="field" style="grid-column:1/-1"><label>Date taken from <span class="hint">(which date the Today / Yesterday / date choices above look at)</span></label><select id="rdc">${dateOpts(x.filter.organizations, f0.dateField)}</select><div class="hint" id="rdp" style="margin-top:5px"></div></div>
      <div class="field"><label>Contains text</label><input type="text" id="rq" value="${esc(x.filter.search)}" placeholder="optional"></div></div>
    <div class="field"><label>Columns to include <span class="hint">(every column you tick is included, even if it is empty for now)</span></label>
      <div id="rcolwrap">${colsHtml(x.filter.organizations, null)}</div>
      <div class="row" style="margin:12px 0 6px;gap:10px"><div class="hint" style="font-weight:700">Your column order &amp; names</div><label class="row" style="gap:6px;margin-left:auto"><input type="checkbox" id="rco" ${x.customOrder ? 'checked' : ''}> Use my own order</label></div><div id="rord" class="hint"></div>
      <div class="hint" style="margin-top:6px"><b>Width</b> (the box on the right of each column): type about how many characters wide it should be, e.g. 8 = narrow, 20 = medium, 40 = wide. Leave empty for automatic. It applies to both Excel and PDF; a PDF page is a fixed size, so there the widths are shared out in proportion.</div><div class="hint" style="margin-top:6px">Web addresses (tracking links, image links) appear as a clickable “Open link” / “View image” in both Excel and PDF.</div></div>
    <div class="field"><label>Files to attach</label><div class="chips">${chk('f', 'excel', 'Excel (.xlsx)', x.excel).replace('name="f"', 'id="rx"')}${chk('f', 'pdf', 'PDF', x.pdf).replace('name="f"', 'id="rp"')}</div></div>
    <div class="h3" style="margin-top:8px">2 · Who gets it?</div>
    <div class="field"><label>Email addresses <span class="hint">(separate with commas or new lines)</span></label><textarea id="rr" placeholder="boss@company.com, accounts@company.com">${esc(x.recipients.join(', '))}</textarea></div>
    <div class="grid g2" style="gap:12px"><div class="field"><label>CC <span class="hint">(optional, everyone sees these)</span></label><textarea id="rcc" style="min-height:48px" placeholder="manager@company.com">${esc((x.cc || []).join(', '))}</textarea></div><div class="field"><label>BCC <span class="hint">(optional, hidden from others)</span></label><textarea id="rbcc" style="min-height:48px" placeholder="archive@company.com">${esc((x.bcc || []).join(', '))}</textarea></div></div>
    <div class="field"><label>Subject <span class="hint">({date} and {count} work here)</span></label><input type="text" id="rs" value="${esc(x.subject)}" placeholder="Daily shipped orders — {date}"></div>
    <div class="field"><label>Message</label><textarea id="rm" style="min-height:60px" placeholder="Good morning, please find today's report attached.">${esc(x.message)}</textarea></div>
    <div class="h3" style="margin-top:8px">3 · When?</div>
    <div class="row" style="flex-wrap:wrap;margin-bottom:10px"><input type="time" id="rt" value="${esc(x.time)}" style="width:auto"><div class="chips" id="rdy">${DAYS.map((d, i) => chk('d', i, d, x.days.includes(i))).join('')}</div></div>
    <label class="row" style="gap:8px;margin-bottom:6px"><input type="checkbox" id="rsk" ${x.skipIfEmpty ? 'checked' : ''}> Don't send when no orders match</label>
    <div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="sv">${r ? 'Save' : 'Create report'}</button></div>`, (bg, close) => {
    $('.modal', bg).style.maxWidth = '640px';
    const vals = (sel, n) => $$(`${sel} input[name=${n}]:checked`, bg).map(i => i.value);
    $('#cx', bg).onclick = close;
    bg.addEventListener('click', e => { const a = e.target.closest('#xall'), n = e.target.closest('#xnone'); if (a || n) { $$('#rcolx input', bg).forEach(i => { i.checked = !!a; }); drawOrd(); } });
    const labels = { ...(x.labels || {}) }, widths = { ...(x.widths || {}) }; let ord = [...x.columns];
    const lab = k => labels[k] || ([...S.rep.columns, ...(S.rep.extraColumns || [])].find(c => c.key === k) || { label: k.replace(/^x:/, '') }).label;
    const ticked = () => [...vals('#rcol', 'c'), ...vals('#rcolx', 'c')];
    const drawOrd = () => {
      const t = ticked(); ord = [...ord.filter(k => t.includes(k)), ...t.filter(k => !ord.includes(k))];
      const own = $('#rco', bg).checked, list = own ? ord : S.rep.layout.order.filter(k => t.includes(k)).concat(t.filter(k => !S.rep.layout.order.includes(k)));
      $('#rord', bg).innerHTML = list.map((k, i) => `<div class="row" style="gap:6px;margin:3px 0"><span style="width:22px;color:var(--ink-3)">${i + 1}</span><input type="text" data-lb="${esc(k)}" value="${esc(labels[k] || '')}" placeholder="${esc(lab(k))}" style="flex:1"><input type="number" min="3" max="120" data-wd="${esc(k)}" value="${esc(widths[k] || '')}" placeholder="auto" title="Column width (about this many characters). Empty = automatic." style="width:74px">${own ? `<button type="button" class="btn sm ghost" data-up="${esc(k)}">↑</button><button type="button" class="btn sm ghost" data-dn="${esc(k)}">↓</button>` : ''}</div>`).join('') || 'Tick the columns you want above.';
    };
    $('#rord', bg).onclick = e => { const u = e.target.closest('[data-up]'), d = e.target.closest('[data-dn]'); if (!u && !d) return; const k = (u || d).dataset[u ? 'up' : 'dn'], i = ord.indexOf(k), j = u ? i - 1 : i + 1; if (j < 0 || j >= ord.length) return; [ord[i], ord[j]] = [ord[j], ord[i]]; drawOrd(); };
    $('#rord', bg).oninput = e => { const w = e.target.dataset.wd; if (w) { if (+e.target.value > 0) widths[w] = +e.target.value; else delete widths[w]; return; } const k = e.target.dataset.lb; if (k) { if (e.target.value.trim()) labels[k] = e.target.value; else delete labels[k]; } };
    $('#rco', bg).onchange = drawOrd; bg.addEventListener('change', e => {
      if (e.target.closest('#rorg')) { const keep = new Set(ticked()); $('#rcolwrap', bg).innerHTML = colsHtml(vals('#rorg', 'o'), keep); $('#rdc', bg).innerHTML = dateOpts(vals('#rorg', 'o'), $('#rdc', bg).value); drawOrd(); }
      else if (e.target.closest('#rcol,#rcolx')) drawOrd();
    }); drawOrd();
    $('#rdm', bg).onchange = e => { const v = e.target.value; $('#rdays', bg).style.display = ['ago', 'last'].includes(v) ? '' : 'none'; $('#rdrow', bg).style.display = ['date', 'range'].includes(v) ? '' : 'none'; $('#rdto', bg).style.display = v === 'range' ? '' : 'none'; };
    $('#raib', bg).onclick = async () => {
      const b = $('#raib', bg), q = $('#rai', bg).value.trim(); if (!q) return; b.disabled = true; b.textContent = 'Thinking…';
      try {
        const a = await api('/reports/assist', { method: 'POST', body: { prompt: q } });
        if (a.name && !$('#rn', bg).value) $('#rn', bg).value = a.name;
        const tick = (sel, n, list) => { if (Array.isArray(list)) $$(`${sel} input[name=${n}]`, bg).forEach(i => { i.checked = list.map(v => String(v).toLowerCase()).includes(i.value.toLowerCase()); }); };
        tick('#rorg', 'o', a.organizations); tick('#rst', 's', a.statuses); $('#rcolwrap', bg).innerHTML = colsHtml(vals('#rorg', 'o'), new Set());
        if (Array.isArray(a.columns) && a.columns.length) { $$('#rcol input, #rcolx input', bg).forEach(i => { i.checked = a.columns.includes(i.value); }); ord = a.columns.filter(k => ticked().includes(k)); $('#rco', bg).checked = true; }
        const dm = { any: 'any', today: 'today', yesterday: 'yesterday', last: 'last', date: 'date', range: 'range' }[a.dateMode]; if (dm) { $('#rdm', bg).value = dm; $('#rdm', bg).onchange({ target: $('#rdm', bg) }); if (a.dateDays != null) $('#rdays', bg).value = a.dateDays; if (a.dateFrom) $('#rdf', bg).value = a.dateFrom; if (a.dateTo) $('#rdt', bg).value = a.dateTo; }
        if (a.search != null) $('#rq', bg).value = a.search; drawOrd(); toast('Filled in. Please check it, then save.');
      } catch (e) { toast(e.message, true); } b.disabled = false; b.textContent = 'Fill';
    };
    const curFilter = () => { const dm = $('#rdm', bg).value, dateMode = ['any', 'last', 'date', 'range'].includes(dm) ? dm : 'on', dateDays = dm === 'today' ? 0 : dm === 'yesterday' ? 1 : (+$('#rdays', bg).value || 0); return { organizations: vals('#rorg', 'o'), statuses: vals('#rst', 's'), dateMode, dateDays, dateFrom: $('#rdf', bg).value, dateTo: $('#rdt', bg).value, dateField: $('#rdc', bg).value, search: $('#rq', bg).value }; };
    let pvT; const pv = () => { clearTimeout(pvT); pvT = setTimeout(async () => { const el = $('#rdp', bg); if (!el) return; try { const p = await api('/reports/preview', { method: 'POST', body: { filter: curFilter() } }); const col = $('#rdc', bg).value || 'Last updated / dispatch date'; el.innerHTML = `<b>${p.matching}</b> order${p.matching === 1 ? '' : 's'} match right now${p.noDate && $('#rdm', bg).value !== 'any' ? ` · <span style="color:var(--warn,#b45309)">${p.noDate} row${p.noDate === 1 ? ' has' : 's have'} no readable date in “${esc(col)}” and ${p.noDate === 1 ? 'is' : 'are'} left out</span>` : ''}`; } catch { el.textContent = ''; } }, 250); };
    bg.addEventListener('change', pv); bg.addEventListener('input', e => { if (e.target.matches('#rq,#rdays')) pv(); }); pv();
    $('#sv', bg).onclick = async () => {
      const body = { name: $('#rn', bg).value, filter: curFilter(), columns: $('#rco', bg).checked ? ord : [...vals('#rcol', 'c'), ...vals('#rcolx', 'c')], customOrder: $('#rco', bg).checked, labels: Object.fromEntries(Object.entries(labels).filter(([k]) => ticked().includes(k))), widths: Object.fromEntries(Object.entries(widths).filter(([k]) => ticked().includes(k))), excel: $('#rx', bg).checked, pdf: $('#rp', bg).checked, recipients: $('#rr', bg).value, cc: $('#rcc', bg).value, bcc: $('#rbcc', bg).value, subject: $('#rs', bg).value, message: $('#rm', bg).value, time: $('#rt', bg).value, days: vals('#rdy', 'd'), skipIfEmpty: $('#rsk', bg).checked };
      try { await api(r ? '/reports/' + r.id : '/reports', { method: r ? 'PUT' : 'POST', body }); close(); toast('Report saved'); viewReports(); } catch (e) { toast(e.message, true); }
    };
  });
}
function mailSettings() {
  const c = S.mailCfg, boxes = c.mailboxes || [];
  modal(`<h3>Email settings</h3><p class="hint" style="margin:-8px 0 14px">The account reports are sent from. For Gmail use <b>smtp.gmail.com</b>, port 587, STARTTLS and an <b>App password</b>. For Microsoft 365 use <b>smtp.office365.com</b>, port 587, STARTTLS (your admin must allow SMTP sign-in for this mailbox).</p>
    ${boxes.length ? `<div class="field"><label>Send reports from</label><select id="mbx"><option value="">The account typed below${c.host && c.from ? '' : ' (not filled in)'} / first mailbox automatically</option>${boxes.map(a => `<option value="${esc(a.id)}" ${c.accountId === a.id ? 'selected' : ''}>Gmail mailbox · ${esc(a.user)}${a.label && a.label !== a.user ? ' (' + esc(a.label) + ')' : ''}</option>`).join('')}</select><div class="hint" style="margin-top:4px">Pick a mailbox you already added under Email and there is nothing else to fill in.</div></div>` : ''}
    <div class="grid g2" style="gap:12px"><div class="field" style="grid-column:1/-1"><label>Mail server</label><input type="text" id="mh" value="${esc(c.host)}" placeholder="smtp.office365.com"></div>
    <div class="field"><label>Port</label><input type="number" id="mp" value="${esc(c.port || 587)}"></div>
    <div class="field"><label>Security</label><select id="ms"><option value="starttls" ${c.security === 'starttls' ? 'selected' : ''}>STARTTLS (587)</option><option value="ssl" ${c.security === 'ssl' ? 'selected' : ''}>SSL/TLS (465)</option><option value="none" ${c.security === 'none' ? 'selected' : ''}>None (25)</option></select></div>
    <div class="field"><label>Username</label><input type="text" id="mu" value="${esc(c.user)}" placeholder="reports@yourcompany.com"></div>
    <div class="field"><label>Password</label><input type="password" id="mw" placeholder="${c.hasPass ? '•••••••• (leave blank to keep)' : ''}" autocomplete="new-password"></div>
    <div class="field"><label>Send from (email)</label><input type="text" id="mf" value="${esc(c.from)}" placeholder="reports@yourcompany.com"></div>
    <div class="field"><label>Sender name</label><input type="text" id="mn" value="${esc(c.fromName)}" placeholder="${esc(S.settings.businessName)} Reports"></div></div>
    <div class="field"><label>Send a test email to</label><input type="text" id="mt" value="${esc(S.me.name ? '' : '')}" placeholder="you@yourcompany.com"></div>
    <div class="acts"><button class="btn" id="cx">Close</button><button class="btn" id="tst">Save &amp; send test</button><button class="btn primary" id="sv">Save</button></div>`, (bg, close) => {
    const save = async () => { const port = +$('#mp', bg).value; await api('/mail', { method: 'PUT', body: { accountId: $('#mbx', bg) ? $('#mbx', bg).value : '', host: $('#mh', bg).value, port, security: $('#ms', bg).value, user: $('#mu', bg).value, pass: $('#mw', bg).value, from: $('#mf', bg).value, fromName: $('#mn', bg).value } }); S.mailCfg = await api('/mail'); };
    $('#ms', bg).onchange = e => { $('#mp', bg).value = { starttls: 587, ssl: 465, none: 25 }[e.target.value]; };
    $('#cx', bg).onclick = () => { close(); viewReports(); };
    $('#sv', bg).onclick = async () => { try { await save(); close(); toast('Email settings saved'); viewReports(); } catch (e) { toast(e.message, true); } };
    $('#tst', bg).onclick = async () => { const b = $('#tst', bg); b.disabled = true; b.textContent = 'Sending…'; try { await save(); await api('/mail/test', { method: 'POST', body: { to: $('#mt', bg).value } }); toast('Test email sent — check the inbox'); } catch (e) { toast(e.message, true); } b.disabled = false; b.textContent = 'Save & send test'; };
  });
}
