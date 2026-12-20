// Bulk mail: an Excel-like contact sheet (name, phone, Gmail), bulk mail / bulk forward (one SEPARATE mail per person, nobody sees the others),
// and a Responses list: every reply or returned (bounced) mail of a person you wrote to shows there and opens the conversation to answer.
const store = require('./store'), inbox = require('./inbox');
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const D = () => { const d = (store.db.bulk = store.db.bulk || {}); d.sheets = d.sheets || []; d.campaigns = d.campaigns || []; return d; };
const isAdmin = me => me.role === 'admin';
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const okMail = e => /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]{2,}$/.test(e);
const MAX_ROWS = 5000, MAX_SEND = 300, GAP = 1200;
const running = new Map();
const escH = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- sheets ----------
const canSeeSheet = (s, me) => isAdmin(me) || s.ownerId === me.id || s.shared;
const FIELDS = ['name', 'contact', 'phone', 'ptcl', 'email', 'f1', 'f2', 'f3', 'note'];
function cleanRows(rows, old = []) {
  const byId = new Map(old.map(r => [r.id, r])), seen = new Set(), out = [];
  for (const r of (Array.isArray(rows) ? rows : []).slice(0, MAX_ROWS)) {
    const row = { id: r.id && byId.has(r.id) && !seen.has(r.id) ? r.id : 'r' + rid(), name: clean(r.name, 80), contact: clean(r.contact, 80), phone: clean(r.phone, 40), ptcl: clean(r.ptcl, 40), email: clean(r.email, 120).toLowerCase(), f1: clean(r.f1, 200), f2: clean(r.f2, 200), f3: clean(r.f3, 200), note: clean(r.note, 300) };
    seen.add(row.id); if (FIELDS.some(k => row[k])) out.push(row);
  }
  return out;
}
function sheets(me) { return D().sheets.filter(s => canSeeSheet(s, me)).map(s => ({ id: s.id, name: s.name, shared: !!s.shared, count: s.rows.length, ownerId: s.ownerId, ownerName: s.ownerName, mine: s.ownerId === me.id, at: s.at })).sort((a, b) => b.at - a.at); }
function saveSheet(me, b) {
  const d = D(); let s = b.id && d.sheets.find(x => x.id === b.id);
  if (b.id && !s) throw new Error('Sheet not found');
  if (s && !canSeeSheet(s, me)) throw new Error('This sheet belongs to someone else.');
  if (!s) { s = { id: 's' + rid(), name: 'My contacts', ownerId: me.id, ownerName: me.name, shared: false, rows: [], at: Date.now() }; d.sheets.push(s); }
  if (b.name !== undefined) s.name = clean(b.name, 60) || 'My contacts';
  if (b.shared !== undefined && (s.ownerId === me.id || isAdmin(me))) s.shared = !!b.shared;
  if (b.rows !== undefined) s.rows = cleanRows(b.rows, s.rows);
  s.at = Date.now(); store.save(); return getSheet(s.id, me);
}
function removeSheet(me, id) { const d = D(), s = d.sheets.find(x => x.id === id); if (!s) throw new Error('Sheet not found'); if (s.ownerId !== me.id && !isAdmin(me)) throw new Error('Only the owner can delete this sheet.'); d.sheets = d.sheets.filter(x => x !== s); store.save(); }
const STATE_ORDER = { bounced: 5, replied: 4, sent: 3, failed: 2, sending: 1, queued: 0 };
const itemState = it => it.bounce ? 'bounced' : it.reply ? 'replied' : it.state;
function getSheet(id, me) {
  const s = D().sheets.find(x => x.id === id); if (!s || !canSeeSheet(s, me)) throw new Error('Sheet not found');
  const last = new Map();                                              // newest mail sent to each row (by any campaign this person may see)
  for (const c of visibleCampaigns(me)) { if (c.sheetId !== id) continue; refresh(c, me); for (const it of c.items) { const p = last.get(it.rowId); if (!p || c.at >= p.at) last.set(it.rowId, { at: c.at, c, it }); } }
  return { id: s.id, name: s.name, shared: !!s.shared, ownerName: s.ownerName, mine: s.ownerId === me.id, at: s.at, rows: s.rows.map(r => { const l = last.get(r.id); return { ...r, valid: okMail(r.email), status: l ? itemState(l.it) : '', subject: l ? l.c.subject : '', campaignId: l ? l.c.id : '', sentAt: l ? l.at : 0, reply: l && l.it.reply ? { threadId: l.it.reply.threadId, snippet: l.it.reply.snippet, at: l.it.reply.at, auto: !!l.it.reply.auto } : null, bounce: l && l.it.bounce ? { threadId: l.it.bounce.threadId, snippet: l.it.bounce.snippet } : null, error: l && l.it.error || '' }; }) };
}

// ---------- campaigns ----------
const visibleCampaigns = me => D().campaigns.filter(c => isAdmin(me) || c.ownerId === me.id);
const first = n => String(n || '').trim().split(/\s+/)[0] || '';
const fill = (str, r) => String(str || '').replace(/\{(name|company|first|contact|phone|mobile|ptcl|email)\}/gi, (m, k) => ({ name: r.name || r.contact || first(r.email.split('@')[0]), company: r.name || '', first: first(r.contact) || first(r.name) || r.email.split('@')[0], contact: r.contact || r.name || '', phone: r.phone, mobile: r.phone, ptcl: r.ptcl || '', email: r.email })[k.toLowerCase()] || '');
async function runCampaign(c, me, spec) {
  running.set(c.id, c);
  try {
    for (const it of c.items) {
      if (c.state === 'stopping') break;
      if (it.state !== 'queued') continue;
      it.state = 'sending'; store.save();
      const row = { name: it.name, contact: it.contact, phone: it.phone, ptcl: it.ptcl, email: it.email };
      try {
        const subject = clean(fill(spec.subject, row), 250), text = fill(spec.text, row), html = spec.fwd ? spec.fwdHtml(row) : `<div style="white-space:pre-wrap">${escH(text)}</div>`;
        const v = await inbox.send(null, me, { accountId: spec.accountId, to: [it.email], subject, text: spec.fwd ? spec.fwdText(row) : text, html, attachments: spec.attachments, noSignature: false });
        const tid = v && v.id, outs = inbox.allMails().filter(m => m.threadId === tid && m.dir === 'out'), sm = outs[outs.length - 1];
        if (spec.markFollow) { const sh = D().sheets.find(x => x.id === c.sheetId), rw = sh && sh.rows.find(x => x.id === it.rowId); if (rw) { const k = ['f1', 'f2', 'f3'].find(f => !String(rw[f] || '').trim()); if (k) { rw[k] = 'Mail sent ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' }); sh.at = Date.now(); } } }
        Object.assign(it, { state: 'sent', threadId: tid || '', mailId: sm ? sm.id : '', sentAt: Date.now(), error: '' });
      } catch (e) { Object.assign(it, { state: 'failed', error: String(e.message || e).slice(0, 200) }); if (/not set up|app password|authentication|login/i.test(it.error)) { c.error = it.error; c.state = 'stopping'; } }
      store.save(); await new Promise(r => setTimeout(r, GAP));
    }
    c.state = c.items.some(i => i.state === 'queued') ? 'stopped' : 'done';
  } catch (e) { c.state = 'stopped'; c.error = String(e.message || e).slice(0, 200); }
  finally { running.delete(c.id); store.save(); }
}
function start(me, b) {
  const d = D(), s = d.sheets.find(x => x.id === b.sheetId); if (!s || !canSeeSheet(s, me)) throw new Error('Sheet not found');
  const want = new Set(Array.isArray(b.rowIds) ? b.rowIds : []), seen = new Set(), items = [];
  for (const r of s.rows) { if (!want.has(r.id) || !okMail(r.email) || seen.has(r.email)) continue; seen.add(r.email); items.push({ rowId: r.id, name: r.name, contact: r.contact, phone: r.phone, ptcl: r.ptcl, email: r.email, state: 'queued' }); }
  if (!items.length) throw new Error('Tick at least one person who has a valid Gmail / email address.');
  if (items.length > MAX_SEND) throw new Error(`At most ${MAX_SEND} people at a time (mail servers block bigger bursts). Send in parts.`);
  const kind = b.mode === 'fwd' ? 'fwd' : 'mail';
  const spec = { accountId: b.accountId || '', attachments: (Array.isArray(b.attachments) ? b.attachments : []).slice(0, 25), markFollow: b.markFollow !== false, subject: clean(b.subject, 250), text: String(b.text || '').slice(0, 20000) };
  let subject = spec.subject;
  if (kind === 'fwd') {
    const t = inbox.get(String(b.fwd && b.fwd.threadId), me); if (!t) throw new Error('Choose the mail to forward.');
    const ms = inbox.messages(t, true), m = ms.find(x => x.id === (b.fwd && b.fwd.mid)) || ms[ms.length - 1]; if (!m) throw new Error('That mail has no messages.');
    subject = spec.subject || (/^fwd?:/i.test(t.subject) ? t.subject : 'Fwd: ' + t.subject); spec.subject = subject;
    const addr = a => (a || []).map(x => x.name ? `${x.name} <${x.email}>` : x.email).join(', '), head = `---------- Forwarded message ----------\nFrom: ${addr([m.from])}\nDate: ${m.date || ''}\nSubject: ${m.subject || t.subject}\nTo: ${addr(m.to)}\n`;
    let body = ''; try { body = inbox.messageHtml(t, m.id) || ''; } catch {} if (!body) body = `<div style="white-space:pre-wrap">${escH(m.text || '')}</div>`;
    const keep = Array.isArray(b.keep) ? new Set(b.keep.map(Number)) : null, edited = typeof b.html === 'string' && b.html.trim() ? String(b.html).replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, '').slice(0, 400000) : '';
    spec.fwdText = r => edited ? fill(spec.text, r) : `${fill(spec.text, r)}\n\n${head}\n${m.text || ''}`;
    const fillH = (h, r) => String(h).replace(/\{(name|company|first|contact|phone|mobile|ptcl|email)\}/gi, (x, k) => escH(fill('{' + k + '}', r)));
    spec.fwdHtml = r => edited ? fillH(edited, r) :  `<div style="white-space:pre-wrap">${escH(fill(spec.text, r))}</div><br><div style="border-left:2px solid #ccc;padding-left:10px;color:#444"><div style="white-space:pre-wrap;font-size:13px">${escH(head)}</div><br>${body}</div>`;
    spec.fwd = true; spec.attachments = [...(m.files || []).filter(f => !f.inline && (!keep || keep.has(Number(f.i)))).map(f => ({ fwd: { mid: m.id, i: f.i } })), ...spec.attachments];
  } else { if (!spec.subject) throw new Error('Write a subject.'); if (!spec.text.trim()) throw new Error('The message is empty.'); }
  const c = { id: 'c' + rid(), ownerId: me.id, ownerName: me.name, sheetId: s.id, sheetName: s.name, kind, subject, at: Date.now(), state: 'running', items, error: '' };
  d.campaigns.unshift(c); d.campaigns = d.campaigns.slice(0, 200); store.save();
  runCampaign(c, me, spec); return pub(c);
}
const pub = c => ({ id: c.id, kind: c.kind, subject: c.subject, sheetName: c.sheetName, at: c.at, state: running.has(c.id) || c.state !== 'running' ? c.state : 'stopped', error: c.error || '', total: c.items.length, sent: c.items.filter(i => i.state === 'sent').length, failed: c.items.filter(i => i.state === 'failed').length, replied: c.items.filter(i => i.reply).length, bounced: c.items.filter(i => i.bounce).length, ownerName: c.ownerName });
function stop(me, id) { const c = D().campaigns.find(x => x.id === id); if (!c || (c.ownerId !== me.id && !isAdmin(me))) throw new Error('Not found'); if (c.state === 'running') c.state = 'stopping'; store.save(); return pub(c); }

// ---------- replies and returned mail ----------
const BOUNCER = /mailer-daemon|postmaster|mail delivery|maildelivery|no-?reply.*(bounce|delivery)|delivery.status/i, AUTO = /automatic reply|auto-?reply|out of (the )?office|autoreply|vacation/i;
const when = m => Date.parse(m.date) || 0;
let IDX = null;
function idx() {   // all incoming mails grouped by thread + the delivery-failure mails: built once and reused, so opening Bulk mail stays fast on a big mailbox
  const all = inbox.allMails(), key = all.length + ':' + (all.length ? all[all.length - 1].id : '');
  if (IDX && IDX.key === key && Date.now() - IDX.at < 6000) return IDX;
  const byThread = new Map(), bouncers = [];
  for (const m of all) { if (m.dir !== 'in') continue; if (BOUNCER.test((m.from && (m.from.email + ' ' + m.from.name)) || '')) bouncers.push(m); let a = byThread.get(m.threadId); if (!a) byThread.set(m.threadId, (a = [])); a.push(m); }
  return (IDX = { key, at: Date.now(), byThread, bouncers, open: new Map() });
}
function refresh(c, me) {
  const sentItems = c.items.filter(i => i.state === 'sent' && i.threadId); if (!sentItems.length) return;
  const X = idx(), byThread = X.byThread, bouncers = X.bouncers.filter(m => !when(m) || when(m) >= c.at - 60000);
  const canOpen = tid => { const k = me.id + ':' + tid; if (!X.open.has(k)) { let v = false; try { v = !!inbox.get(tid, me); } catch { } X.open.set(k, v); } return X.open.get(k); }, snip = m => String(m.text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  for (const it of sentItems) {
    const ins = byThread.get(it.threadId) || [], rep = ins.filter(m => !BOUNCER.test((m.from && m.from.email) || '')), bounceIn = ins.find(m => BOUNCER.test((m.from && m.from.email) || ''));
    const bounce = bounceIn || bouncers.find(m => (String(m.text || '') + ' ' + (m.subject || '')).toLowerCase().includes(it.email));
    if (rep.length) { const m = rep[rep.length - 1]; it.reply = { mailId: m.id, threadId: m.threadId, at: m.date || '', snippet: snip(m), from: (m.from && m.from.email) || '', auto: AUTO.test(m.subject || '') }; } else delete it.reply;
    if (bounce) it.bounce = { mailId: bounce.id, threadId: bounce.threadId, at: bounce.date || '', snippet: snip(bounce) || bounce.subject || 'Mail returned' }; else delete it.bounce;
    for (const k of ['reply', 'bounce']) if (it[k]) it[k].canOpen = canOpen(it[k].threadId);
  }
}
function campaigns(me) { const out = visibleCampaigns(me); out.forEach(c => { if (c.state === 'running' && !running.has(c.id)) { c.state = 'stopped'; } refresh(c, me); }); return out.map(pub); }
function campaign(me, id) { const c = visibleCampaigns(me).find(x => x.id === id); if (!c) throw new Error('Not found'); refresh(c, me); return { ...pub(c), items: c.items.map(i => ({ rowId: i.rowId, name: i.name, email: i.email, state: itemState(i), error: i.error || '', reply: i.reply || null, bounce: i.bounce || null })) }; }
// every reply / returned mail of the people this person wrote to, newest first
function responses(me) {
  const out = [];
  for (const c of visibleCampaigns(me)) { refresh(c, me); for (const it of c.items) for (const k of ['reply', 'bounce']) if (it[k]) out.push({ kind: k === 'reply' ? 'reply' : 'bounce', auto: !!(it[k] && it[k].auto), campaignId: c.id, rowId: it.rowId, subject: c.subject, name: it.name, email: it.email, threadId: it[k].threadId, mailId: it[k].mailId, at: it[k].at, snippet: it[k].snippet, canOpen: !!it[k].canOpen, seen: !!(it.seen && it.seen[k] && it.seen[k] === it[k].mailId), sentAt: it.sentAt || c.at }); }
  out.sort((a, b) => (Date.parse(b.at) || b.sentAt) - (Date.parse(a.at) || a.sentAt));
  return { items: out.slice(0, 500), unseen: out.filter(x => !x.seen).length };
}
function seen(me, b) { for (const c of visibleCampaigns(me)) { if (b.campaignId && c.id !== b.campaignId) continue; for (const it of c.items) { if (b.rowId && it.rowId !== b.rowId) continue; it.seen = it.seen || {}; for (const k of ['reply', 'bounce']) if (it[k] && (!b.kind || b.kind === k)) it.seen[k] = it[k].mailId; } } store.save(); }
module.exports = { sheets, getSheet, saveSheet, removeSheet, start, campaigns, campaign, stop, responses, seen, _refresh: refresh };
