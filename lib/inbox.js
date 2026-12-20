// Shared email inbox, fully integrated with Gmail (IMAP + Gmail extensions), several mailboxes at once.
// Gmail mode reads "All Mail" so every label is visible; read/unread, star, Done (= archive) and labels are written back to Gmail.
// Non-Gmail servers fall back to the INBOX with read/star sync only.
const fs = require('fs'), path = require('path');
const archive = require('./archive');
const store = require('./store'), imap = require('./imap'), mailer = require('./mailer'), bot = require('./bot'), cfg = require('./config'), signature = require('./signature'), attname = require('./attname');

const FILES = () => path.join(path.dirname(cfg.dataFile), 'mail');
const norm = s => String(s || '').toLowerCase();
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const isGm = a => typeof a.gmail === 'boolean' ? a.gmail : /gmail|googlemail/i.test(a.host);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function newAcc(x) {
  return { id: 'acc_' + rid(), label: '', host: 'imap.gmail.com', port: 993, user: '', pass: '', smtpHost: 'smtp.gmail.com', smtpPort: 587, fromName: '', enabled: true, minutes: 2, days: 14, orgId: '', uidv: 0, lastUid: 0, lastSync: 0, lastError: '', ...x };
}
function box() {
  const b = (store.db.inbox = store.db.inbox || {}); b.accounts = b.accounts || []; b.threads = b.threads || []; b.mails = b.mails || [];
  if (b.user && !b.accounts.length) { // migrate the earlier single-mailbox version
    const a = newAcc({ ...Object.fromEntries(['user', 'pass', 'host', 'port', 'smtpHost', 'smtpPort', 'fromName', 'minutes', 'days', 'enabled'].map(k => [k, b[k]]).filter(([, v]) => v !== undefined)), label: b.user });
    b.accounts.push(a); b.threads.forEach(t => { t.accountId = a.id; t.labels = t.labels || []; }); b.mails.forEach(m => { m.accountId = a.id; m.seen = true; m.labels = m.labels || []; });
    for (const k of ['user', 'pass', 'host', 'port', 'smtpHost', 'smtpPort', 'fromName', 'minutes', 'days', 'enabled', 'lastUid', 'lastSync', 'lastError']) delete b[k];
    store.save();
  }
  return b;
}
// ---------- routing rules: sender domain / address -> person (optionally per mailbox) ----------
const rules = () => (box().rules = box().rules || []);
const pats = r => String(r.pattern || '').split(/[\s,;]+/).map(x => norm(x).replace(/^\*?@?/, m => m).trim()).filter(Boolean);
const patHit = (p0, from, dom) => { const p = p0.replace(/^\*/, ''); return p.includes('@') && !p.startsWith('@') ? from === p : (dom === p.replace(/^@/, '') || dom.endsWith('.' + p.replace(/^@/, ''))); };
function ruleOwner(accountId, email) {
  const from = norm(email), dom = from.split('@')[1] || '';
  for (const r of rules()) {
    if (r.all || r.except || (r.accountId && r.accountId !== accountId)) continue; // "all mail of a mailbox" rules give VIEW access (canSee), "except" rules HIDE mail; neither routes
    const a = bot.agentById(r.agentId); if (!a || !a.active) continue;
    if (excepted(a.id, accountId, [from])) continue; // this person is excepted for that sender: try the next rule
    for (const p0 of pats(r)) if (patHit(p0, from, dom)) return a;
  }
  return null;
}
// "Except" rules: this person never gets (and never sees) mail from / with these domains or addresses, in that mailbox (or in all mailboxes).
// (an All-mail rule's own "except" list (r.skip) counts as an Except rule for that person in that mailbox)
const exceptRules = (agentId, accountId) => rules().filter(r => (r.except || (r.all && r.skip)) && r.agentId === agentId && (!r.accountId || r.accountId === accountId)).map(r => r.except ? r : { ...r, pattern: r.skip });
function excepted(agentId, accountId, emails) {
  const rs = exceptRules(agentId, accountId); if (!rs.length) return false;
  return emails.some(e => { const from = norm(e), dom = from.split('@')[1] || ''; return from && rs.some(r => pats(r).some(p => patHit(p, from, dom))); });
}
function threadAddrs(t) { // the same addresses the routing looks at: sender, reply-to, To / CC and forwarded originals of the first incoming mail
  const ms = mailIdx().thread.get(t.id) || [], m0 = ms.find(m => m.dir === 'in') || ms[0];
  return [...(m0 ? candidates(m0, m0.dir === 'out') : []), t.whoEmail, t.via].filter(Boolean);
}
// true when an "except" rule hides this conversation from this person (admins and conversations handed to / shared with them by hand are never hidden)
// An "except" rule that is exactly one of YOUR mailbox addresses (e.g. huzaifa@mrenterprises.co.uk) hides that whole mailbox from the person, assigned mail included.
const mailboxHidden = (agentId, a) => !!a && (exceptRules(agentId, a.id).some(r => pats(r).includes(norm(a.user))) || rules().some(r => r.all && r.only && r.agentId === agentId && r.accountId !== a.id)); // 'only this mailbox' on an All-mail rule hides every other mailbox
const hiddenFrom = (t, me) => me.role !== 'admin' && (mailboxHidden(me.id, acct(t.accountId)) || (!t.manual && !(t.sharedWith || []).includes(me.id) && excepted(me.id, t.accountId, threadAddrs(t))));
const acct = id => box().accounts.find(a => a.id === id);
let quiet = false; // true while old mail is being loaded: the screen updates but shows no "New email" popups
const qPending = new Map(); let qTimer = null; // while old mail loads, each conversation is announced at most once per 2 s (not once per mail)
const emit = t => {
  if (!quiet) { qPending.delete(t.id); return bot.bus.emit('event', { type: 'mail', thread: view(t), quiet }); }
  qPending.set(t.id, t); if (qTimer) return;
  qTimer = setTimeout(() => { qTimer = null; const l = [...qPending.values()]; qPending.clear(); for (const x of l.slice(0, 200)) { quiet = true; try { bot.bus.emit('event', { type: 'mail', thread: view(x), quiet: true }); } finally { quiet = false; } } }, 2000);
};
const tick = () => new Promise(r => setImmediate(r)); // lets the rest of the app (WhatsApp, other pages) run between mails
// Gmail sorts by the time a mail ARRIVED (INTERNALDATE), not by the Date header the sender wrote (which can be hours off or in the future).
const mkey = m => Math.min(m.idate || m.date || 0, Date.now() + 300000);
// Lookups used to scan every stored mail each time (thousands of mails x thousands of conversations = minutes of frozen app).
// Now they use small indexes that are built once and updated when a mail / conversation is added; if anything else changed the lists, they are rebuilt.
let MI = null, TI = null;
function mailIdx() {
  const b = box(); if (MI && MI.arr === b.mails && MI.len === b.mails.length) return MI;
  MI = { arr: b.mails, len: b.mails.length, thread: new Map(), msg: new Map(), thr: new Map() };
  b.mails.forEach((m, i) => miPut(m, i)); return MI;
}
function miPut(m, i) {
  let l = MI.thread.get(m.threadId); if (!l) MI.thread.set(m.threadId, l = []); l.push(m);
  if (m.messageId) { const k = m.accountId + '|' + m.messageId; if (!MI.msg.has(k)) MI.msg.set(k, { m, i }); }
  if (m.thrid) { const k = m.accountId + '|' + m.thrid; if (!MI.thr.has(k)) MI.thr.set(k, { m, i }); }
}
function miAdd(m) { const b = box(); if (MI && MI.arr === b.mails && MI.len === b.mails.length - 1) { miPut(m, b.mails.length - 1); MI.len = b.mails.length; } }
function threadIdx() {
  const b = box(); if (TI && TI.arr === b.threads && TI.len === b.threads.length) return TI;
  TI = { arr: b.threads, len: b.threads.length, map: new Map() }; for (const t of b.threads) if (!TI.map.has(t.id)) TI.map.set(t.id, t); return TI;
}
function tiAdd(t) { const b = box(); if (TI && TI.arr === b.threads && TI.len === b.threads.length - 1) { if (!TI.map.has(t.id)) TI.map.set(t.id, t); TI.len = b.threads.length; } }
const threadById = id => threadIdx().map.get(id);
const mailsOf = t => (mailIdx().thread.get(t.id) || []).slice().sort((x, y) => mkey(x) - mkey(y));

// ---------- routing ----------
function matchOrg(email, subject) {
  const from = norm(email), dom = from.split('@')[1] || '';
  for (const o of store.db.organizations) for (const e of (o.emails || []).map(norm).filter(Boolean)) {
    const d = e.replace(/^@/, ''); if (e.includes('@') ? from === e : dom === d || dom.endsWith('.' + d)) return o;
  }
  const subj = norm(subject);
  return store.db.organizations.find(o => [o.name, ...(o.aliases || [])].some(n => norm(n).length >= 3 && subj.includes(norm(n)))) || null;
}
const ownerOf = o => { if (!o) return null; for (const id of [o.agentId, o.backupAgentId]) { const a = bot.agentById(id); if (a && a.active) return a; } return null; };

// ---------- who should get this mail? (sender, then CC / To, then the original sender inside a forwarded mail) ----------
// Your own company's addresses ("internal") are skipped: if a colleague forwards or CCs a client's mail to you,
// the client (or the person in CC) decides who handles it.
const internal = () => (box().internal = box().internal || []);
const setInternal = list => { box().internal = [...new Set((Array.isArray(list) ? list : String(list || '').split(/[\s,;]+/)).map(x => norm(x).replace(/^\*?@?/, '')).filter(Boolean))]; store.save(); return internal(); };
function isInternal(email) {
  const e = norm(email), dom = e.split('@')[1] || ''; if (!e) return true;
  if (box().accounts.some(a => norm(a.user) === e)) return true; // our own mailboxes
  return internal().some(p => p.includes('@') ? e === p : dom === p || dom.endsWith('.' + p));
}
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
function forwardedFrom(text) { // "From: Name <a@b.com>" lines of a forwarded / quoted original
  const out = []; for (const line of String(text || '').slice(0, 60000).split('\n')) { const m = line.match(/^\W*(?:from|de|von)\s*:\s*(.+)$/i); if (m) (m[1].match(EMAIL_RE) || []).forEach(e => out.push(norm(e))); if (out.length >= 10) break; }
  return out;
}
function candidates(m, out) {
  const list = out ? [...m.to, ...m.cc].map(x => x.email) : [m.from.email, ...(m.replyTo ? [m.replyTo] : []), ...m.to.map(x => x.email), ...m.cc.map(x => x.email), ...forwardedFrom(m.text)];
  return [...new Set(list.map(norm).filter(e => e && !box().accounts.some(a => norm(a.user) === e)))]; // never our own mailboxes
}
function routeMail(a, m, out) {
  const dedicated = a.orgId && store.db.organizations.find(o => o.id === a.orgId), cands = candidates(m, out);
  const ok = o => o && !excepted(o.id, a.id, cands); // an "except" rule beats every other way of reaching that person
  for (const c of cands) {
    const mine = isInternal(c); // colleagues: only an explicit rule counts, never the company match
    const o = ruleOwner(a.id, c); if (ok(o)) return { org: dedicated || (mine ? null : matchOrg(c, '')), owner: o, via: c };
    if (mine) continue;
    const org = dedicated || matchOrg(c, ''); const own = ownerOf(org); if (ok(own)) return { org, owner: own, via: c };
  }
  const org = dedicated || matchOrg('', m.subject), own = ownerOf(org); if (ok(own)) return { org, owner: own, via: '' };
  // nobody matched: a mailbox rule "everything else / unassigned mail goes to this person" (minus its except list) takes it
  const ca = rules().find(r => r.all && r.catchAll && r.accountId === a.id && ok(bot.agentById(r.agentId)) && (bot.agentById(r.agentId) || {}).active);
  return { org, owner: ca ? bot.agentById(ca.agentId) : null, via: '' };
}

// ---------- html bodies ----------
function cleanHtml(h, files) {
  h = h.replace(/cid:([^"'\s)>]+)/gi, (m, id) => { const f = files.find(x => x.cid === id && x.size < 3e6); return f ? `data:${f.type};base64,${f.data.toString('base64')}` : m; });
  h = h.replace(/<!--[\s\S]*?-->/g, '').replace(/<o:p>\s*<\/o:p>/gi, '').replace(/[ \t]*\r?\n[ \t\r\n]*/g, '\n'); // Excel / Word pastes carry huge comment blocks; the table itself is what matters
  return h.replace(/<(script|iframe|object|embed)\b[\s\S]*?<\/\1\s*>/gi, '').replace(/<\/?(script|iframe|object|embed|base|link|meta|form|input|button)\b[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '').replace(/javascript:/gi, 'blocked:');
}

// ---------- state helpers ----------
function applyMeta(m, uid, x) {
  if (m.pend && Date.now() < m.pend && m.uid === uid) return false; // you just changed this here; Gmail is still being updated, so don't let a stale poll undo it
  const seen = /\\Seen/.test(x.flags), flagged = /\\Flagged/.test(x.flags), labels = x.labels || [];
  const changed = m.uid !== uid || m.seen !== seen || m.flagged !== flagged || (m.labels || []).join('|') !== labels.join('|');
  m.uid = uid; m.seen = seen; m.flagged = flagged; m.labels = labels; if (x.thrid) m.thrid = x.thrid; return changed;
}
function recompute(t) {
  const ms = mailsOf(t), a = acct(t.accountId);
  t.count = ms.length; t.unread = ms.filter(m => !m.seen).length; t.starred = ms.some(m => m.flagged); t.sent = ms.some(m => m.dir === 'out'); t.important = ms.some(m => (m.labels || []).includes('\\Important')); t.hasFiles = ms.some(m => (m.files || []).length);
  t.labels = [...new Set(ms.flatMap(m => m.labels || []).filter(l => !l.startsWith('\\')))];
  if (a && isGm(a) && ms.some(m => m.uid)) t.status = ms.some(m => (m.labels || []).includes('\\Inbox')) ? 'open' : 'resolved';
  const last = ms[ms.length - 1]; if (last) { t.updatedAt = mkey(last); t.snippet = last.text.replace(/\s+/g, ' ').slice(0, 120); }
}
// bulk loading of old mail: the screen updates but nobody gets "New email" pop-ups (the flag is only set while ingest runs, never across an await)
function ingestQuiet(a, uid, x, m) { quiet = true; try { return ingest(a, uid, x, m); } finally { quiet = false; } }
function ingest(a, uid, x, m) {
  const b = box(), labels = x.labels || []; if (labels.includes('\\Draft')) return false;
  if (x.idate && x.idate < archive.cutoff()) return false; // older than the retention window: it lives in the archive, not in the app
  const out = labels.includes('\\Sent') || m.from.email === norm(a.user);
  const MX = mailIdx(), ex = m.messageId && (MX.msg.get(a.id + '|' + m.messageId) || {}).m;
  if (ex) { if (!ex.idate && x.idate) ex.idate = x.idate; applyMeta(ex, uid, x); const t = threadById(ex.threadId); if (t) { recompute(t); emit(t); } return false; }
  const refs = (m.inReplyTo + ' ' + m.references).split(/\s+/).filter(Boolean);
  let prevE = x.thrid ? MX.thr.get(a.id + '|' + x.thrid) : null; for (const r of refs) { const e = MX.msg.get(a.id + '|' + r); if (e && (!prevE || e.i < prevE.i)) prevE = e; }   // the earliest matching mail, as before
  const prev = prevE && prevE.m;
  let t = prev && threadById(prev.threadId); const id = rid();
  if (!t) {
    const other = out ? (m.to[0] || { email: '', name: '' }) : m.from;
    const r0 = routeMail(a, m, out), org = r0.org, owner = r0.owner;
    t = { id: 't' + id, accountId: a.id, thrid: x.thrid || '', subject: m.subject.replace(/^((re|fw|fwd):\s*)+/i, ''), orgId: org ? org.id : '', agentId: owner ? owner.id : '', via: r0.via && r0.via !== norm(other.email) ? r0.via : '', status: 'open', starred: false, unread: 0, updatedAt: 0, who: other.name || other.email, whoEmail: other.email, snippet: '', count: 0, labels: [] };
    b.threads.push(t); tiAdd(t);
  }
  // a picture the mail itself shows (logo, signature) stays inside the mail like in Gmail: it is not listed as an attachment
  const files = m.files.slice(0, 20).map((f, i) => { if (f.size > 15e6) return null; fs.mkdirSync(path.join(FILES(), id), { recursive: true }); fs.writeFileSync(path.join(FILES(), id, String(i)), f.data); return { i, name: f.name, type: f.type, size: f.size, inline: !!f.cid && (f.name === 'inline-image' || !!(m.html && m.html.includes('cid:' + f.cid))) }; }).filter(Boolean);
  let hasHtml = false;
  if (m.html && m.html.length < 8e6) { fs.mkdirSync(path.join(FILES(), id), { recursive: true }); fs.writeFileSync(path.join(FILES(), id, 'body.html'), cleanHtml(m.html, m.files)); hasHtml = true; }
  const rec = { id, threadId: t.id, accountId: a.id, thrid: x.thrid || '', uid, dir: out ? 'out' : 'in', from: m.from, to: m.to, cc: m.cc, replyTo: m.replyTo, subject: m.subject, text: m.text.slice(0, quiet ? 12000 : 100000), date: m.date, idate: x.idate || 0, messageId: m.messageId, references: m.references, files: files.filter(f => !f.inline), hasHtml, htmlTried: true };
  applyMeta(rec, uid, x); b.mails.push(rec); miAdd(rec); recompute(t); if (!quiet && !out) t.newAt = Date.now(); emit(t); if (!quiet && !out) setImmediate(() => { try { require('./cheques').onMail(t, rec); } catch {} try { require('./automail').onMail(t, rec).catch(e => console.error('automail:', e.message)); } catch (e) { console.error('automail:', e.message); } }); return true; // newAt: the screen flashes it and keeps it on top
}

// ---------- sync with Gmail ----------
const busy = new Set();
const userLabels = boxes => boxes.filter(f => !/\\Noselect/i.test(f.flags) && f.label && !/^(INBOX$|\[)/i.test(f.label)).map(f => f.label).sort((x, y) => x.localeCompare(y));
async function folderOf(c, a, lite) {
  if (!isGm(a)) return 'INBOX';
  if (lite && a.allMail) return a.allMail; // pushing a change: no need to list every label again
  const boxes = await c.list(); a.gmLabels = userLabels(boxes); // every label that exists in Gmail, even with no mail in it yet
  return (a.allMail = (boxes.find(f => /\\All\b/i.test(f.flags)) || { name: '[Gmail]/All Mail' }).name);
}
const lastFull = new Map();
// Loads ALL the older mail of the mailbox (not only the first few days), newest first, in the background on its own connection,
// several mails per round trip, so it never delays the 10-second check for new mail.
const backList = new Map(), backRunning = new Set(), lastBackSave = new Map();
const progress = a => ({ type: 'mailprog', accountId: a.id, left: a.backDone ? 0 : (a.backLeft || 0), total: a.backTotal || 0, done: !!a.backDone });
const emitProgress = a => bot.bus.emit('event', progress(a));
async function backfillRun(a, budgetMs) {
  if (a.loadAll === false || a.backDone || backRunning.has(a.id)) return;
  backRunning.add(a.id); const deadline = Date.now() + budgetMs; let c;
  try {
    c = await imap.connect(a); const gm = isGm(a), sel = await c.select(await folderOf(c, a, true));
    if (a.uidv && sel.uidv && a.uidv !== sel.uidv) return; // the sync resets everything on its next round
    if (!a.backUid) { const us = box().mails.filter(m => m.accountId === a.id && m.uid).map(m => m.uid); a.backUid = us.length ? us.reduce((lo, u) => Math.min(lo, u), Infinity) : a.lastUid || 0; }
    if (a.backUid <= 1) { a.backDone = true; a.backLeft = 0; emitProgress(a); return; }
    let list = backList.get(a.id);
    if (!list) {
      const have = new Set(box().mails.filter(m => m.accountId === a.id && m.uid).map(m => m.uid));
      list = (await c.search(`UID 1:${a.backUid - 1}`)).filter(u => !have.has(u)).sort((x, y) => y - x); backList.set(a.id, list);
      a.backTotal = list.length + box().mails.filter(m => m.accountId === a.id).length;
    }
    while (list.length && Date.now() < deadline && a.loadAll !== false) {
      const todo = list.slice(0, 60), metas = new Map((await c.meta(todo.join(','), gm)).map(x => [x.uid, x])), cut = archive.cutoff();
      const isOld = u => { const x = metas.get(u); return !!(x && x.idate && x.idate < cut); };
      for (let k = 0; k < todo.length; k += 8) {
        const part = todo.slice(k, k + 8), raws = await c.fetchMany(part.filter(u => metas.has(u) && !isOld(u)));
        for (const uid of part) { const raw = raws.get(uid); if (raw) { try { ingestQuiet(a, uid, metas.get(uid), imap.parseMail(raw)); } catch (e) { console.error('mail backfill:', e.message); } } await tick(); }
      }
      list.splice(0, todo.length); a.backUid = Math.min(a.backUid, ...todo); a.backLeft = list.length; emitProgress(a);
      if (todo.length && todo.every(u => !metas.has(u) || isOld(u))) list.length = 0; // newest first: everything after this is older than one year, so loading stops here
      if (Date.now() - (lastBackSave.get(a.id) || 0) > 60000) { lastBackSave.set(a.id, Date.now()); store.save(); } // writing the whole database is heavy: not after every batch
      await new Promise(r => setTimeout(r, 400)); // breathing space so the app stays fast while thousands of old mails load
    }
    if (!list.length) { a.backDone = true; a.backLeft = 0; backList.delete(a.id); store.save(); emitProgress(a); }
  } catch (e) { console.error('mail backfill:', e.message); a.backError = e.message; }
  finally { backRunning.delete(a.id); if (c) c.close(); }
}
async function syncAccount(a, opt = {}) {
  const b = box(); if (busy.has(a.id)) return { added: 0 }; if (!a.user || !a.pass) throw new Error('Set up the mailbox first.');
  busy.add(a.id); let c, added = 0; const fresh = [], firstSync = !a.lastUid;
  try {
    c = await imap.connect(a); const gm = isGm(a), sel = await c.select(await folderOf(c, a));
    if (a.uidv && sel.uidv && a.uidv !== sel.uidv) { a.lastUid = 0; a.backUid = 0; a.backDone = false; backList.delete(a.id); if (a.loadAll !== false) a.backLeft = 0; b.mails.forEach(m => { if (m.accountId === a.id) m.uid = null; }); }
    a.uidv = sel.uidv; const since = new Date(Date.now() - a.days * 864e5);
    const uids = (a.lastUid ? (await c.search(`UID ${a.lastUid + 1}:*`)).filter(u => u > a.lastUid) : await c.search(`SINCE ${since.getDate()}-${MON[since.getMonth()]}-${since.getFullYear()}`)).sort((x, y) => x - y);
    const todo = firstSync ? uids.slice(-60) : uids.slice(0, 60), metas = new Map(todo.length ? (await c.meta(todo.join(','), gm)).map(x => [x.uid, x]) : []);
    for (const uid of todo) {
      const x = metas.get(uid), raw = x && await c.fetch(uid); if (raw && ingest(a, uid, x, imap.parseMail(raw))) { added++; fresh.push(b.mails[b.mails.length - 1]); }
      a.lastUid = uid; if (firstSync && (!a.backUid || uid < a.backUid)) a.backUid = uid; await tick();
    }
    // bring read / star / label / archive / delete changes made in Gmail into the app
    // (the cheap 10-second poll only looks for new mail; flag/label changes are reconciled every 30 seconds)
    const full = !opt.quick || Date.now() - (lastFull.get(a.id) || 0) >= 30000; if (full) lastFull.set(a.id, Date.now());
    const known = full ? b.mails.filter(m => m.accountId === a.id && m.uid && m.date >= since.getTime() - 864e5) : [];
    if (known.length) {
      const by = new Map((await c.meta(`${known.reduce((lo, m) => Math.min(lo, m.uid), Infinity)}:*`, gm)).map(x => [x.uid, x])), touched = new Set(), changed = new Set(), goneM = new Set();
      for (const m of known) { const x = by.get(m.uid); if (!x && (threadById(m.threadId) || {}).trashed) continue; if (!x) { goneM.add(m); fs.rmSync(path.join(FILES(), m.id), { recursive: true, force: true }); touched.add(m.threadId); changed.add(m.threadId); } else if (applyMeta(m, m.uid, x)) { touched.add(m.threadId); changed.add(m.threadId); } }
      if (goneM.size) b.mails = b.mails.filter(y => !goneM.has(y));
      for (const id of changed) { const t = threadById(id); if (!t) continue; if (!mailsOf(t).length) b.threads = b.threads.filter(y => y !== t); else { recompute(t); emit(t); } }
    }
    a.lastError = '';
    if (fresh.length && !firstSync) await runFilters(fresh).catch(e => console.error('mail filters:', e.message)); // team members' filters (like Gmail's)
  } catch (e) { a.lastError = e.message; throw e; }
  finally { busy.delete(a.id); a.lastSync = Date.now(); if (c) c.close(); store.save(); }
  return { added };
}
async function sync(id) {
  const list = id ? [acct(id)].filter(Boolean) : box().accounts.filter(a => a.enabled); let added = 0, err = '';
  if (!list.length) throw new Error('Add a mailbox first.');
  for (const a of list) { try { added += (await syncAccount(a)).added; } catch (e) { err = `${a.user}: ${e.message}`; } }
  if (err && !added && list.length === 1) throw new Error(err.replace(/^[^:]*: /, '')); return { added, error: err };
}
const POLL_MS = 10000; // new mail is fetched automatically every 10 seconds
const failedAt = new Map();
// one-time clean-up: stored attachments that came without an extension (e.g. "PO10574") become "PO10574.pdf" so they show and download as PDFs
function fixStoredNames() {
  let n = 0;
  try { for (const m of box().mails) for (const f of m.files || []) { if (f.name === 'inline-image' || (attname.extOf(f.name) && f.type !== 'application/octet-stream')) continue; const x = attname.fixFile(f.name, f.type, path.join(FILES(), m.id, String(f.i))); if (x.name !== f.name || x.type !== f.type) { f.name = x.name; f.type = x.type; n++; } } } catch (e) { console.error('fix attachment names:', e.message); }
  if (n) { store.save(); console.log('Attachment names fixed (now .pdf):', n); }
  return n;
}
function start() {
  setTimeout(() => fixStoredNames(), 3000);
  setInterval(() => runScheduled().catch(() => {}), 20000);
  setTimeout(() => { runArchive(); setInterval(runArchive, 5000); }, 20000); // moves mail older than one year to the archive (a few hundred conversations at a time)
  setInterval(() => { for (const a of box().accounts) if (a.enabled && a.user && a.pass && a.lastUid && !a.backDone && a.loadAll !== false && !backRunning.has(a.id) && Date.now() - (failedAt.get('b' + a.id) || 0) >= 60000) backfillRun(a, 25000).then(() => { if (a.backError) { failedAt.set('b' + a.id, Date.now()); a.backError = ''; } }); }, 8000);
  setInterval(() => {
    for (const a of box().accounts) {
      if (!a.enabled || !a.user || !a.pass || busy.has(a.id)) continue;
      if (a.lastError && Date.now() - (failedAt.get(a.id) || 0) < 60000) continue; // back off for a minute after an error (e.g. wrong password)
      syncAccount(a, { quick: true }).then(() => failedAt.delete(a.id)).catch(() => failedAt.set(a.id, Date.now()));
    }
  }, POLL_MS);
}

// ---------- search like Gmail ----------
// 1) "local": instant, runs over every mail already loaded here with the same operators Gmail has (lib/search.js).
// 2) "gmail": Gmail itself runs the query (X-GM-RAW) over ALL mail, every hit that is not loaded yet is fetched, so nothing is missed.
const searchLib = require('./search');
function gmailQuery(q) {
  return String(q || '').replace(/\bin:(bin)\b/gi, 'in:trash').replace(/\bin:(done|archive[d]?)\b/gi, '-in:inbox').replace(/\bis:(done|archived)\b/gi, '-in:inbox')
    .replace(/\bin:star(?:red)?\b/gi, 'is:starred').replace(/\bin:all\b/gi, 'in:anywhere').replace(/\b(?:org|assigned):\S+/gi, '').trim();
}
function localSearch(me, q, accId) {
  const by = new Map(); for (const m of box().mails) { const l = by.get(m.threadId); if (l) l.push(m); else by.set(m.threadId, [m]); }
  const accU = new Map(box().accounts.map(a => [a.id, norm(a.user)]));
  const threads = box().threads.filter(t => canSee(t, me) && (!accId || t.accountId === accId)).map(t => ({ t: forViewer(t, me), ms: by.get(t.id) || [] }));
  return searchLib.run(q, threads, { userOf: m => accU.get(m.accountId) || '', labelsOf: t => t.labels || [], orgName: t => (store.db.organizations.find(o => o.id === t.orgId) || {}).name || '' }).map(t => t.id);
}
const searchCache = new Map(); // account + query -> { uids, at }: the same search is not repeated while the rest of its hits are still loading
async function remoteSearch(me, q, accId, mode) {
  q = String(q || '').trim(); if (!q) return { ids: [], total: 0 };
  const local = localSearch(me, q, accId);
  if (mode === 'local') return { ids: local, total: local.length, local: true };
  const raw = gmailQuery(q), sc = searchLib.scope(searchLib.parse(q)), ids = new Set(); let loadedNow = 0, pending = 0, hits = 0, err = '';
  const accs = box().accounts.filter(x => x.enabled && x.user && x.pass && isGm(x) && (!accId || x.id === accId));
  if (!accs.length || !raw) return { ids: local, total: local.length, local: true };
  const started = Date.now();
  for (const a of accs) {
    let c; try {
      const ck = a.id + '|' + raw; let hit = searchCache.get(ck); c = await imap.connect(a); await c.select(await folderOf(c, a));
      if (!hit || Date.now() - hit.at > 120000) { hit = { uids: (/[^\x20-\x7e]/.test(raw) ? await c.rawSearch(raw) : await c.search('X-GM-RAW "' + raw.replace(/([\\"])/g, '\\$1') + '"')).sort((x, y) => y - x), at: Date.now() }; searchCache.set(ck, hit); if (searchCache.size > 40) searchCache.delete(searchCache.keys().next().value); }
      // a single word is also looked for INSIDE the From / To / Cc / Bcc addresses ("am5" finds purchase-am5@...): Gmail's own search only knows whole words
      if (/^[A-Za-z0-9._+@-]{2,60}$/.test(raw) && !/^(OR|AND)$/i.test(raw) && !/^-/.test(raw) && !hit.addr) { try { const ex = await c.search(`OR OR FROM "${raw}" TO "${raw}" OR CC "${raw}" BCC "${raw}"`); hit.uids = [...new Set([...hit.uids, ...ex])].sort((x, y) => y - x); } catch (e) { } hit.addr = true; }
      const uids = hit.uids.slice(0, 5000); hits += uids.length;
      const have = new Set(box().mails.filter(m => m.accountId === a.id && m.uid).map(m => m.uid)), missing = uids.filter(u => !have.has(u));
      for (let k = 0; k < missing.length && Date.now() - started < 20000; k += 40) { // fetch the hits that are not loaded yet, newest first, several per round trip
        const part = missing.slice(k, k + 40), metas = new Map((await c.meta(part.join(','), true)).map(x => [x.uid, x]));
        for (let j = 0; j < part.length; j += 8) { const sub = part.slice(j, j + 8), raws = await c.fetchMany(sub.filter(u => metas.has(u))); for (const uid of sub) { const body = raws.get(uid); if (body) try { if (ingestQuiet(a, uid, metas.get(uid), imap.parseMail(body))) loadedNow++; } catch {} } }
        store.save();
      }
      const byUid = new Map(box().mails.filter(m => m.accountId === a.id && m.uid).map(m => [m.uid, m]));
      for (const u of uids) { const m = byUid.get(u); if (m) { const t = threadById(m.threadId); if (t && canSee(t, me)) ids.add(t.id); } else pending++; }
    } catch (e) { err = e.message; }
    finally { try { c && c.close(); } catch {} }
  }
  if (err && !ids.size) return { ids: local, total: local.length, local: true, error: err };
  // the Bin and Spam are not part of Gmail's "All Mail", so those hits come from what is stored here
  if (sc.trash || sc.spam) for (const id of local) { const t = threadById(id); if (t && (t.trashed || t.spam)) ids.add(id); }
  return { ids: [...ids], total: ids.size, loaded: loadedNow, pending, hits, error: err };
}

// ---------- reading ----------
const view = (t, ms = mailsOf(t)) => {
  const atts = []; let attTotal = 0; // attachments of the newest mails first, so the list can show Gmail-style chips
  // PDF and Excel files go first (newest first), then everything else, so a real document is never hidden behind logos / signature pictures
  const isDoc = f => /\.(pdf|xlsx?|xlsm|xlsb)$/i.test(f.name || '') || /pdf|spreadsheet|ms-excel/i.test(f.type || '');
  if (ms.some(m => (m.files || []).length)) { const docs = [], rest = []; for (const m of [...ms].sort((x, y) => y.date - x.date)) for (const f of m.files || []) { attTotal++; (isDoc(f) ? docs : rest).push({ mid: m.id, i: f.i, name: f.name, type: f.type, size: f.size }); } atts.push(...docs.concat(rest).slice(0, 12)); }
  // who wrote in this conversation, oldest first with the newest sender last (like Gmail's "Muhammad, Zohaib 2"); unread = that person has an unread mail
  const pm = new Map(); for (const m of ms) { const k = m.dir === 'out' ? 'me' : (m.from.email || m.from.name || '?'); const e = pm.get(k) || { name: m.dir === 'out' ? 'me' : (m.from.name || m.from.email || '?'), unread: false }; e.unread = e.unread || !m.seen; pm.delete(k); pm.set(k, e); }
  const people = [...pm.values()].slice(-4), nPeople = pm.size, firstWho = pm.size ? (() => { const fk = (() => { const m0 = ms[0]; return m0 ? (m0.dir === 'out' ? 'me' : (m0.from.email || m0.from.name || '?')) : ''; })(); return pm.get(fk) || null; })() : null, lastM = ms[ms.length - 1], lastFrom = lastM ? (lastM.dir === 'out' ? 'me' : lastM.from.name || lastM.from.email || '') : '';
  return { ...t, people, nPeople, firstWho, lastFrom, atts, attTotal, size: ms.reduce((n, m) => n + (m.text || '').length + (m.files || []).reduce((k, f) => k + (f.size || 0), 0), 0), sent: ms.some(m => m.dir === 'out'), hasFiles: attTotal > 0, orgName: (store.db.organizations.find(o => o.id === t.orgId) || {}).name || '', accountLabel: (acct(t.accountId) || {}).label || '' }; };
// A person with a "all mail of this mailbox" rule sees every conversation of that mailbox (their own routed mail stays theirs).
const fullAccess = (accountId, agentId) => !!accountId && rules().some(r => r.all && r.accountId === accountId && r.agentId === agentId);
const canSee = (t, me) => me.role === 'admin' || ((t.agentId === me.id || (t.sharedWith || []).includes(me.id) || fullAccess(t.accountId, me.id)) && !hiddenFrom(t, me));
const LIST_CAP = 2500; // the newest conversations are enough to open the page fast; searching still reaches everything (see remoteSearch)
const list = (me, all) => { // group the mails by conversation once (instead of re-scanning every mail for every conversation)
  const by = new Map(); for (const m of box().mails) { const l = by.get(m.threadId); if (l) l.push(m); else by.set(m.threadId, [m]); }
  const l = box().threads.filter(t => canSee(t, me)).sort((a, b) => b.updatedAt - a.updatedAt); const keep = all ? l : [...l.slice(0, LIST_CAP), ...l.slice(LIST_CAP).filter(t => t.keepUntil > Date.now())]; return keep.map(t => forViewer(view(t, by.get(t.id) || []), me));
};
// A mail that was saved as plain text only (its HTML body was too big for the old limit) gets its HTML body fetched again, once,
// the first time its conversation is opened. Safe to call every time: it does nothing when there is nothing to repair.
async function recoverHtml(t) {
  const todo = mailsOf(t).filter(m => m.dir === 'in' && !m.hasHtml && !m.htmlTried && m.uid && !m.sentHtml); if (!todo.length) return 0;
  const a = acct(t.accountId); if (!a || !a.user || !a.pass) return 0;
  let c; try {
    c = await imap.connect(a); await c.select(await folderOf(c, a, true));
    for (const m of todo) {
      m.htmlTried = true;
      try { const raw = await c.fetch(m.uid), p = raw && imap.parseMail(raw); if (p && p.html && p.html.length < 8e6) { fs.mkdirSync(path.join(FILES(), m.id), { recursive: true }); fs.writeFileSync(path.join(FILES(), m.id, 'body.html'), cleanHtml(p.html, p.files)); m.hasHtml = true; } } catch (e) { console.error('re-fetch html:', e.message); }
    }
    store.save(); return todo.length;
  } catch (e) { console.error('re-fetch html:', e.message); return -1; } finally { try { c && c.close(); } catch {} }
}
// Opening a mail never waits for Gmail: missing HTML bodies are fetched again IN THE BACKGROUND (a conversation of 11 mails with big
// scans used to hang on "Loading…" for minutes). The screen shows them when they arrive. Returns true while that is going on.
const htmlJobs = new Map(), htmlFail = new Map();
function recoverHtmlBg(t) {
  if (htmlJobs.has(t.id)) return true;
  if (!mailsOf(t).some(m => m.dir === 'in' && !m.hasHtml && !m.htmlTried && m.uid && !m.sentHtml)) return false;
  if ((htmlFail.get(t.id) || 0) > Date.now() - 600000) return false;         // it failed lately: do not hammer Gmail on every click
  const a = acct(t.accountId); if (!a || !a.user || !a.pass) return false;
  htmlJobs.set(t.id, 1); const timer = setTimeout(() => htmlFail.set(t.id, Date.now()), 120000);
  recoverHtml(t).then(n => { if (n < 0) htmlFail.set(t.id, Date.now()); }).catch(() => htmlFail.set(t.id, Date.now())).finally(() => { clearTimeout(timer); htmlJobs.delete(t.id); });
  return true;
}
const get = (id, me) => { const t = threadById(id); return t && canSee(t, me) ? t : null; };
// lite = the conversation WITHOUT the formatted (HTML) bodies: they are big (every reply carries the whole quoted chain and the signature pictures), so the
// screen gets the readable text at once and asks for the HTML of each opened message separately (messageHtml)
const messages = (t, lite) => mailsOf(t).map(m => {
  if (m.sentHtml) return lite ? { ...m, sentHtml: undefined, hasHtml: true } : { ...m, html: m.sentHtml };
  if (!m.hasHtml) return m; if (lite) return m;
  try { return { ...m, html: fs.readFileSync(path.join(FILES(), m.id, 'body.html'), 'utf8') }; } catch { return m; }
});
function messageHtml(t, mid) {
  const m = mailsOf(t).find(x => x.id === mid); if (!m) return ''; if (m.sentHtml) return m.sentHtml;
  if (!m.hasHtml) return ''; try { return fs.readFileSync(path.join(FILES(), m.id, 'body.html'), 'utf8'); } catch { return ''; }
}
function file(mailId, i, me) {
  const m = box().mails.find(x => x.id === mailId), t = m && get(m.threadId, me), f = t && m.files.find(x => x.i === +i);
  if (f) { const p = path.join(FILES(), m.id, String(f.i)); return { ...f, ...attname.fixFile(f.name, f.type, p), path: p }; }
  const th = archive.get(archive.threadOfMail(mailId)), am = th && th.mails.find(x => x.id === mailId), af = am && canSee(th.thread, me) && (am.files || []).find(x => x.i === +i);
  if (!af) return null; const ap = path.join(archive.filesDir(mailId), String(af.i)); return { ...af, ...attname.fixFile(af.name, af.type, ap), path: ap };
}

// An attachment that is listed on a mail but missing from the app's own storage (data folder moved / rebuilt / cleaned) is fetched
// again from the mailbox (read-only) and saved back, so "File not found" fixes itself. Returns the same thing as file(), or null.
const recovering = new Map();
// a stored file counts as good when it exists and is not empty while the mail says it has bytes (a 0 KB copy is what a failed save leaves behind)
const ZIPLIKE = /\.(xlsx|xlsm|docx|pptx|zip)$/i;
// an Office / zip file must start with "PK" and still contain its end-of-archive record; a cut-off copy makes Excel say "file format or extension is not valid"
function zipIntact(p, size) {
  let fd; try {
    fd = fs.openSync(p, 'r'); const head = Buffer.alloc(2); fs.readSync(fd, head, 0, 2, 0); if (head.toString('latin1') !== 'PK') return false;
    const n = Math.min(size, 66000), tail = Buffer.alloc(n); fs.readSync(fd, tail, 0, n, size - n); return tail.includes(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  } catch { return false; } finally { try { fd !== undefined && fs.closeSync(fd); } catch {} }
}
const fileOk = f => { try {
  if (!f || !fs.existsSync(f.path)) return false; const sz = fs.statSync(f.path).size;
  if (sz === 0) return !(f.size > 0);
  if (f.size > 0 && sz !== f.size) return false;                         // not the size the mail was stored with: cut off or overwritten
  return !ZIPLIKE.test(String(f.name)) || zipIntact(f.path, sz);
} catch { return false; } };
async function recoverFile(mailId, i, me) {
  const f0 = file(mailId, i, me); if (!f0) return null; if (fileOk(f0)) return f0;
  const key = mailId + '/' + i; if (recovering.has(key)) return recovering.get(key);
  const job = (async () => {
    const m = box().mails.find(x => x.id === mailId); if (!m) return null; // archived mail lives on the NAS; nothing to re-fetch here
    const a = acct(m.accountId); if (!a || !a.user || !a.pass) return null;
    let c; try {
      c = await imap.connect(a); await c.select(await folderOf(c, a, true));
      let uid = m.uid; if (!uid && m.messageId) uid = (await c.search(`HEADER Message-ID ${JSON.stringify(m.messageId)}`))[0];
      const raw = uid && await c.fetch(uid); if (!raw) return null;
      const files = imap.parseMail(raw).files; if (!files.length) return null;
      const want = (m.files || []).find(x => x.i === +i);
      const hit = (files[+i] && files[+i].size === want.size && files[+i]) || files.find(x => x.size === want.size) || files.find(x => x.name === want.name) || null;
      if (!hit) return null;
      fs.mkdirSync(path.join(FILES(), m.id), { recursive: true }); fs.writeFileSync(f0.path, hit.data);
      return file(mailId, i, me);
    } catch (e) { console.error('re-fetch attachment:', e.message); return null; } finally { try { c && c.close(); } catch {} }
  })();
  recovering.set(key, job); try { return await job; } finally { recovering.delete(key); }
}

// ---------- archive: mail older than one year lives on the NAS (see lib/archive.js) ----------
let archiving = false, archNext = 0;
async function archiveOld(max = 150) {
  if (archiving) return 0; archiving = true;
  try {
    const b = box(), cut = archive.cutoff(), by = new Map();
    for (const m of b.mails) { const l = by.get(m.threadId); if (l) l.push(m); else by.set(m.threadId, [m]); }
    const old = b.threads.filter(t => t.updatedAt && t.updatedAt < cut && !(t.keepUntil > Date.now())).sort((x, y) => x.updatedAt - y.updatedAt).slice(0, max), gone = [];
    for (const t of old) {
      const ms = (by.get(t.id) || []).sort((x, y) => mkey(x) - mkey(y)); if (ms.some(m => m.pend && Date.now() < m.pend)) continue;
      const x = (ms.flatMap(m => (m.files || []).map(f => f.name)).join(' ') + ' ' + ms.map(m => m.text || '').join(' ')).replace(/\s+/g, ' ').slice(0, 600).toLowerCase();
      archive.put(t, ms, FILES(), { ...view(t, ms), atts: [], unread: 0, x }); // throws when the NAS folder is not reachable: nothing is removed then
      gone.push({ t, ms }); await tick();
    }
    if (gone.length) {
      const ids = new Set(gone.map(g => g.t.id)); b.threads = b.threads.filter(t => !ids.has(t.id)); b.mails = b.mails.filter(m => !ids.has(m.threadId));
      for (const g of gone) for (const m of g.ms) fs.rmSync(path.join(FILES(), m.id), { recursive: true, force: true });
      store.save(); for (const g of gone.slice(0, 200)) bot.bus.emit('event', { type: 'mail', thread: { id: g.t.id, agentId: g.t.agentId, gone: true } });
    }
    return gone.length;
  } finally { archiving = false; }
}
async function runArchive() {
  if (Date.now() < archNext) return;
  try { const n = await archiveOld(); archNext = Date.now() + (n >= 150 ? 3000 : 6 * 3600e3); if (n) console.log(`mail archive: ${n} conversations older than ${archive.keepDays()} days moved to ${archive.dir()}`); }
  catch (e) { console.error('mail archive failed (is the archive folder reachable?):', e.message); archNext = Date.now() + 600e3; }
}
function archSearch(me, q) {
  const live = new Set(box().threads.map(t => t.id)), r = archive.search(q, row => canSee(row, me) && !live.has(row.id));
  return { rows: r.rows.map(x => forViewer(x, me)), capped: r.capped, missing: !!r.missing, keepDays: archive.keepDays() };
}
function archived(id, me) {
  const th = archive.get(id); if (!th || !canSee(th.thread, me)) return null;
  const mails = th.mails.map(m => { if (m.sentHtml) return { ...m, html: m.sentHtml }; if (!m.hasHtml) return m; const h = archive.bodyHtml(m.id); return h ? { ...m, html: h } : m; });
  return { thread: { ...th.thread, archived: true }, mails };
}
function restore(id, me) { // bring one old conversation back into the mailbox (to reply / forward); it stays for 30 days
  const b = box(); if (b.threads.some(t => t.id === id)) return view(b.threads.find(t => t.id === id));
  const th = archive.get(id); if (!th || !canSee(th.thread, me)) throw new Error('Archived email not found');
  const t = { ...th.thread, keepUntil: Date.now() + 30 * 864e5 }; delete t.archived;
  for (const m of th.mails) { const s = archive.filesDir(m.id); if (s && fs.existsSync(s)) { fs.cpSync(s, path.join(FILES(), m.id), { recursive: true }); fs.rmSync(path.join(FILES(), m.id, '.t'), { force: true }); } }
  b.threads.push(t); b.mails.push(...th.mails.map(m => ({ ...m, pend: 0 }))); recompute(t); t.updatedAt = th.thread.updatedAt; store.save(); emit(t); return view(t);
}

// ---------- changes written back to Gmail ----------
const kept = new Map(), pushQ = new Map(); // mailbox id -> { c, timer } (open connection) / queue of changes
async function getConn(a) {
  const k = kept.get(a.id); if (k && k.c.alive()) { clearTimeout(k.timer); return k; }
  const c = await imap.connect(a); await c.select(await folderOf(c, a, true)); const n = { c, timer: 0 }; kept.set(a.id, n); return n;
}
function freeConn(a, k, bad) {
  clearTimeout(k.timer); if (bad) { try { k.c.close(); } catch {} if (kept.get(a.id) === k) kept.delete(a.id); return; }
  k.timer = setTimeout(() => { try { k.c.close(); } catch {} if (kept.get(a.id) === k) kept.delete(a.id); }, 90000); // keep it open for 90 s so the next click is instant
}
async function pushOnce(a, ops) {
  const k = await getConn(a); let bad = null;
  try { const gm = isGm(a); for (const [uids0, item, vals, gmOnly, thr] of ops) { let uids = uids0; if (gm && thr && thr.length) { // a Gmail conversation is moved as a whole: mails of it that are not loaded here (older / still being loaded) must change too, or the conversation comes back
        const all = new Set(uids0); for (const th of thr) { try { (await k.c.search('X-GM-THRID ' + th)).forEach(u => all.add(u)); } catch (e) { if (/closed|timeout|ECONN|socket|EPIPE/i.test(e.message)) throw e; } } uids = [...all]; }
      if (uids.length && (gm || !gmOnly)) for (let i = 0; i < uids.length; i += 100) { try { await k.c.store(uids.slice(i, i + 100), item, vals); } catch (e) { bad = bad || e; if (/closed|timeout|ECONN|socket|EPIPE/i.test(e.message)) throw e; } } } freeConn(a, k, !!bad); } catch (e) { freeConn(a, k, true); throw e; }
  if (bad) throw bad;
}
function push(a, ops) {
  const p = (pushQ.get(a.id) || Promise.resolve()).catch(() => {}).then(() => pushOnce(a, ops).catch(() => pushOnce(a, ops))); // one retry on a fresh connection
  pushQ.set(a.id, p); return p;
}
async function act(t, me, action, body = {}, collect = null) {
  const a = acct(t.accountId), ms = mailsOf(t), uids = l => l.filter(m => m.uid).map(m => m.uid).slice(0, 40), uidsAll = l => l.filter(m => m.uid).map(m => m.uid), thr = [...new Set(ms.map(m => m.thrid).filter(Boolean))], ops = [];
  if (action !== 'assign' && action !== 'purge') ms.forEach(m => { m.pend = Date.now() + 60000; });
  const lastIn = [...ms].reverse().find(m => m.dir === 'in') || ms[ms.length - 1], lastOne = ms[ms.length - 1];
  if (action === 'read') { const l = ms.filter(m => !m.seen); l.forEach(m => m.seen = true); ops.push([uids(l), '+FLAGS', '\\Seen']); }
  else if (action === 'unread') { lastIn.seen = false; ops.push([uids([lastIn]), '-FLAGS', '\\Seen']); }
  else if (action === 'star') { if (t.starred) { const l = ms.filter(m => m.flagged); l.forEach(m => m.flagged = false); ops.push([uids(l), '-FLAGS', '\\Flagged']); } else { lastOne.flagged = true; ops.push([uids([lastOne]), '+FLAGS', '\\Flagged']); } }
  else if (action === 'resolve') { const l = ms.filter(m => (m.labels || []).includes('\\Inbox')); l.forEach(m => m.labels = m.labels.filter(x => x !== '\\Inbox')); t.status = 'resolved'; ops.push([uidsAll(l), '-X-GM-LABELS', '\\Inbox', true, thr]); }
  else if (action === 'reopen') { lastIn.labels = [...(lastIn.labels || []), '\\Inbox']; t.status = 'open'; ops.push([uids([lastIn]), '+X-GM-LABELS', '\\Inbox', true]); }
  else if (action === 'label' && usePriv(me)) { // the admin hid the Gmail labels: team members keep their own private labels (never written to Gmail)
    const name = cleanLabel(body.label), p = priv(me.id);
    if (body.add !== false) { if (!p.names.includes(name)) p.names.push(name); p.threads[t.id] = [...new Set([...(p.threads[t.id] || []), name])]; } else p.threads[t.id] = (p.threads[t.id] || []).filter(x => x !== name);
    if (!p.threads[t.id].length) delete p.threads[t.id];
  }
  else if (action === 'label') {
    const name = String(body.label || '').trim().replace(/["\\]/g, ''); if (!name || name.startsWith('\\')) throw new Error('Enter a label name');
    if (a && !isGm(a)) throw new Error('Labels need a Gmail mailbox');
    if (body.add !== false && me && me.role !== 'admin' && !perms().createLabels && !labelNames().has(name)) throw new Error('Only the admin can create new labels. Pick an existing one.');
    ms.forEach(m => { m.labels = body.add === false ? (m.labels || []).filter(x => x !== name) : [...new Set([...(m.labels || []), name])]; });
    ops.push([uidsAll(ms), body.add === false ? '-X-GM-LABELS' : '+X-GM-LABELS', imap.qlabel(name), true, thr]);
  } else if (action === 'important') { const on = !t.important; ms.forEach(m => { m.labels = on ? [...new Set([...(m.labels || []), '\\Important'])] : (m.labels || []).filter(x => x !== '\\Important'); }); ops.push([uids(ms), on ? '+X-GM-LABELS' : '-X-GM-LABELS', '\\Important', true]); }
  else if (action === 'trash') { t.trashed = true; t.trashedAt = Date.now(); ops.push([uids(ms), '+X-GM-LABELS', '\\Trash', true]); }
  else if (action === 'delmsg') { // delete ONE message of the conversation (Gmail: "Delete this message"); the rest of the conversation stays
    const m = ms.find(x => x.id === body.mid); if (!m) throw new Error('Message not found');
    if (ms.length < 2) { t.trashed = true; t.trashedAt = Date.now(); ops.push([uids(ms), '+X-GM-LABELS', '\\Trash', true]); }
    else { // the message moves into the Bin as its own conversation (so the Bin shows everything that was deleted, like Gmail); its files stay for Restore
      ops.push([uids([m]), '+X-GM-LABELS', '\\Trash', true]);
      const nt = { ...t, id: 't' + rid(), thrid: '', trashed: true, trashedAt: Date.now(), spam: false, starred: false, unread: 0, labels: [], count: 1 };
      box().threads.push(nt); m.threadId = nt.id; m.labels = [...new Set([...(m.labels || []), '\\Trash'])]; recompute(nt); emit(nt);
    }
  }
  else if (action === 'restore') { t.trashed = false; t.spam = false; ops.push([uids(ms), '-X-GM-LABELS', '\\Trash', true], [uids(ms), '-X-GM-LABELS', '\\Spam', true]); }
  else if (action === 'spam') { t.spam = true; t.trashed = false; ops.push([uids(ms), '+X-GM-LABELS', '\\Spam', true]); }
  else if (action === 'purge') { if (!t.trashed) throw new Error('Only conversations in the Bin can be deleted forever'); for (const m of ms) fs.rmSync(path.join(FILES(), m.id), { recursive: true, force: true }); box().mails = box().mails.filter(m => m.threadId !== t.id); box().threads = box().threads.filter(y => y !== t); store.save(); bot.bus.emit('event', { type: 'mail', thread: { ...view(t), gone: true } }); return {}; }
  else if (action === 'assign') { const x = bot.agentById(body.agentId); if (!x) throw new Error('Choose a team member'); t.agentId = x.id; t.manual = true; }
  if (action === 'label' && body.add !== false && body.hide) { // dragged from the Inbox into a label: label it AND take it out of the Inbox in the same step (like Gmail's "Move to")
    ms.forEach(m => { m.labels = (m.labels || []).filter(x => x !== '\\Inbox'); }); t.status = 'resolved'; ops.unshift([uidsAll(ms), '-X-GM-LABELS', '\\Inbox', true, thr]);
  }
  recompute(t); if ((action === 'resolve' || (action === 'label' && body.hide && body.add !== false)) && !(a && isGm(a))) t.status = 'resolved'; if (action === 'reopen' && !(a && isGm(a))) t.status = 'open';
  store.save(); emit(t);
  if (collect) { collect.push({ a, ops, ms }); return {}; }
  if (a && ops.some(o => o[0].length || (o[4] && o[4].length))) { // the screen already shows the change; Gmail is updated in the background (the user no longer waits for it)
    const mine = ms.slice();
    const done = push(a, ops).then(() => { mine.forEach(m => { m.pend = Date.now() + (body.hide ? 25000 : 5000); }); store.save(); return ''; }).catch(e => { mine.forEach(m => { delete m.pend; }); console.error('Gmail update failed:', e.message); return e.message || 'unknown error'; });
    if (body.hide) { const err = await done; if (err) return { warn: `Moved here, but Gmail did not accept the change (${err}). It may come back to the Inbox.` }; } // a drag-move waits for Gmail, so a refusal is shown instead of the mail silently coming back
  } else ms.forEach(m => { delete m.pend; });
  return {};
}


// ---------- team permissions, labels and filters (like Gmail's "Create filter") ----------
// Each filter belongs to the person who made it and only touches conversations that are theirs
// (the admin's filters cover the admin's own and unassigned conversations). The admin's routing rules above are separate and unchanged.
const perms = () => ({ filters: true, createLabels: true, deleteLabels: false, showGmailLabels: false, forward: { all: true, ids: [] }, bulk: { ids: [] }, ...(box().perms || {}) });
const canBulk = me => !!me && (me.role === 'admin' || ((perms().bulk || {}).ids || []).includes(me.id));   // Bulk mail: only the team members the admin ticked
const canForward = me => !me || me.role === 'admin' || !perms().forward || perms().forward.all !== false || (perms().forward.ids || []).includes(me.id);   // the admin picks which team members may forward mail
function setPerms(x = {}) { const b = box(); b.perms = { ...perms(), ...Object.fromEntries(['filters', 'createLabels', 'deleteLabels', 'showGmailLabels'].filter(k => x[k] !== undefined).map(k => [k, !!x[k]])) }; if (x.forward && typeof x.forward === 'object') b.perms.forward = { all: x.forward.all !== false, ids: Array.isArray(x.forward.ids) ? x.forward.ids.map(String).slice(0, 500) : [] }; if (x.bulk && typeof x.bulk === 'object') b.perms.bulk = { ids: Array.isArray(x.bulk.ids) ? x.bulk.ids.map(String).slice(0, 500) : [] }; store.save(); return perms(); }
function labelNames(accountId) {
  const s = new Set();
  for (const a of box().accounts) if (!accountId || a.id === accountId) (a.gmLabels || []).forEach(l => s.add(l));
  for (const t of box().threads) if (!accountId || t.accountId === accountId) (t.labels || []).forEach(l => s.add(l));
  return s;
}
// Admin switch "Show the original Gmail labels to the team": when it is OFF, team members don't see the labels that already exist in Gmail;
// they make labels of their own (kept in the app, private to each person, never written to Gmail) and filter their mail with them.
const privRead = id => (box().plabels || {})[id] || { names: [], threads: {} };
const priv = id => { const p = (box().plabels = box().plabels || {}); p[id] = p[id] || { names: [], threads: {} }; return p[id]; };
const usePriv = me => !!me && me.role !== 'admin' && !perms().showGmailLabels;
const seesGmail = me => !me || me.role === 'admin' || perms().showGmailLabels;
function forViewer(v, me) { // the conversation as THIS person should see its labels
  if (!me) return v; const own = privRead(me.id).threads[v.id] || [];
  const base = seesGmail(me) && !own.length ? v : { ...v, labels: [...new Set([...(seesGmail(me) ? v.labels || [] : []), ...own])] };
  return me.role !== 'admin' && fullAccess(v.accountId, me.id) ? { ...base, viaFull: true } : base; // viaFull: they see it because they have the whole mailbox -> it belongs in their Inbox
}
const labelsFor = me => [...new Set([...(seesGmail(me) ? labelNames() : []), ...privRead(me.id).names])].sort((x, y) => x.localeCompare(y));
const cleanLabel = n => { n = String(n || '').trim().replace(/["\\]/g, ''); if (!n || n.startsWith('\\') || n.startsWith('[') || /^inbox$/i.test(n)) throw new Error('Enter a label name'); return n; };
async function createLabel(me, name, accountId) {
  name = cleanLabel(name);
  if (usePriv(me)) { const p = priv(me.id); if (!p.names.includes(name)) p.names.push(name); p.names.sort((x, y) => x.localeCompare(y)); store.save(); return { labels: labelsFor(me) }; }
  if (me.role !== 'admin' && !perms().createLabels) throw new Error('Only the admin can create labels.');
  const accs = box().accounts.filter(a => a.enabled && a.user && a.pass && isGm(a) && (!accountId || a.id === accountId)); if (!accs.length) throw new Error('Add a Gmail mailbox first.');
  for (const a of accs) {
    if ((a.gmLabels || []).includes(name)) continue;
    const c = await imap.connect(a); try { await c.create(name); } catch (e) { if (!/exist/i.test(e.message)) throw e; } finally { c.close(); }
    a.gmLabels = [...new Set([...(a.gmLabels || []), name])].sort((x, y) => x.localeCompare(y));
  }
  store.save(); return { labels: [...labelNames()].sort((x, y) => x.localeCompare(y)) };
}
async function deleteLabel(me, name) {
  name = cleanLabel(name);
  if (usePriv(me)) { const p = priv(me.id); p.names = p.names.filter(l => l !== name); const touched = Object.keys(p.threads).filter(id => p.threads[id].includes(name)); for (const id of touched) { p.threads[id] = p.threads[id].filter(l => l !== name); if (!p.threads[id].length) delete p.threads[id]; const t = box().threads.find(x => x.id === id); if (t) emit(t); } store.save(); return {}; }
  if (me.role !== 'admin' && !perms().deleteLabels) throw new Error('Only the admin can delete labels.');
  const b = box(); let err = '';
  for (const a of b.accounts.filter(x => x.enabled && x.user && x.pass && isGm(x) && (x.gmLabels || []).includes(name))) {
    try { const c = await imap.connect(a); try { await c.remove(name); } finally { c.close(); } a.gmLabels = a.gmLabels.filter(l => l !== name); } catch (e) { if (!/not exist|nonexistent/i.test(e.message)) err = e.message; else a.gmLabels = a.gmLabels.filter(l => l !== name); }
  }
  const touched = new Set(); for (const m of b.mails) if ((m.labels || []).includes(name)) { m.labels = m.labels.filter(l => l !== name); touched.add(m.threadId); }
  for (const id of touched) { const t = threadById(id); if (t) { recompute(t); emit(t); } }
  store.save(); if (err) throw new Error('Removed here, but Gmail said: ' + err); return {};
}

const filters = () => (box().filters = box().filters || []);
function cleanCriteria(c = {}) {
  const o = {}; for (const k of ['from', 'to', 'subject', 'has', 'not']) { const v = String(c[k] || '').trim().slice(0, 300); if (v) o[k] = v; }
  if (+c.sizeBytes > 0 && ['gt', 'lt'].includes(c.sizeOp)) { o.sizeOp = c.sizeOp; o.sizeBytes = Math.round(+c.sizeBytes); }
  if (c.attach) o.attach = true;
  if (!Object.keys(o).length) throw new Error('Add at least one thing to match (From, To, Subject, words, size or attachment).');
  return o;
}
function cleanActions(x = {}) {
  const o = {}; for (const k of ['archive', 'read', 'star', 'trash', 'important', 'notImportant']) if (x[k]) o[k] = true;
  if (x.label) o.label = cleanLabel(x.label);
  if (o.important && o.notImportant) delete o.notImportant;
  if (!Object.keys(o).length) throw new Error('Choose at least one action.');
  return o;
}
// Gmail-style words: all words must appear, "quoted phrases", a OR b, -excluded
const qtoks = s => { const out = []; String(s || '').replace(/(-?)"([^"]+)"|(\S+)/g, (_, neg, q, w) => { out.push(q !== undefined ? { neg: !!neg, t: q } : w.length > 1 && w[0] === '-' ? { neg: true, t: w.slice(1) } : { neg: false, t: w }); }); return out; };
const textTest = (hay, q) => { hay = hay.toLowerCase(); return String(q || '').split(/\s+OR\s+/i).some(g => qtoks(g).every(k => !k.t || hay.includes(k.t.toLowerCase()) !== k.neg)); };
const people = l => (l || []).map(x => `${x.name || ''} ${x.email || ''}`).join(' ');
const msgSize = m => (m.text || '').length + (m.files || []).reduce((n, f) => n + (f.size || 0), 0);
function msgMatches(c, m) {
  if (m.dir !== 'in') return false;
  const all = [m.subject, m.text, people([m.from]), people(m.to), people(m.cc)].join(' ');
  if (c.from && !textTest(people([m.from]), c.from)) return false;
  if (c.to && !textTest(people(m.to) + ' ' + people(m.cc), c.to)) return false;
  if (c.subject && !textTest(m.subject || '', c.subject)) return false;
  if (c.has && !textTest(all, c.has)) return false;
  if (c.not && qtoks(c.not).some(k => k.t && all.toLowerCase().includes(k.t.toLowerCase()))) return false;
  if (c.attach && !(m.files || []).length) return false;
  if (c.sizeBytes && (c.sizeOp === 'gt' ? !(msgSize(m) > c.sizeBytes) : !(msgSize(m) < c.sizeBytes))) return false;
  return true;
}
const inScope = (t, owner) => t.agentId === owner.id || (!t.agentId && owner.role === 'admin');
async function applyTo(t, owner, a, collect) {
  const as = { ...owner, role: 'admin' }; // permissions were checked when the filter was made
  if (a.archive && t.status === 'open') await act(t, as, 'resolve', {}, collect);
  if (a.read && t.unread) await act(t, as, 'read', {}, collect);
  if (a.star && !t.starred) await act(t, as, 'star', {}, collect);
  if (a.label) { if (usePriv(owner)) { if (!(privRead(owner.id).threads[t.id] || []).includes(a.label)) await act(t, owner, 'label', { label: a.label, add: true }, collect); } else if (!(t.labels || []).includes(a.label)) await act(t, as, 'label', { label: a.label, add: true }, collect); }
  if (a.important && !t.important) await act(t, as, 'important', {}, collect);
  if (a.notImportant && t.important) await act(t, as, 'important', {}, collect);
  if (a.trash && !t.trashed) await act(t, as, 'trash', {}, collect);
}
async function flush(collected) { // one Gmail call per kind of change, not one per conversation
  const by = new Map(); let err = '';
  for (const { a, ops, ms } of collected) {
    if (!a) continue; const g = by.get(a.id) || { a, ops: new Map(), ms: [] }; by.set(a.id, g); g.ms.push(...ms);
    for (const [uids, item, vals, gm, thr] of ops) { const k = item + '|' + vals + '|' + !!gm, e = g.ops.get(k) || [new Set(), item, vals, gm, new Set()]; uids.forEach(u => e[0].add(u)); (thr || []).forEach(x => e[4].add(x)); g.ops.set(k, e); }
  }
  for (const g of by.values()) {
    const ops = [...g.ops.values()].map(([s, i, v, gm, th]) => [[...s], i, v, gm, [...th]]).filter(o => o[0].length || o[4].length);
    if (ops.length) { try { await push(g.a, ops); g.ms.forEach(m => { m.pend = Date.now() + 5000; }); } catch (e) { err = e.message; g.ms.forEach(m => { delete m.pend; }); } } else g.ms.forEach(m => { delete m.pend; });
  }
  store.save(); return err;
}
async function runFilters(newMails) { // called for every freshly arrived email
  const fl = filters().filter(f => f.enabled !== false); if (!fl.length) return;
  const collected = [];
  for (const m of newMails) {
    const t = threadById(m.threadId); if (!t || m.dir !== 'in') continue;
    for (const f of fl) { const owner = bot.agentById(f.ownerId); if (!owner || !owner.active || (f.accountId && f.accountId !== m.accountId) || !inScope(t, owner) || !msgMatches(f.criteria, m)) continue; await applyTo(t, owner, f.actions, collected); }
  }
  if (collected.length) await flush(collected);
}
const matching = (owner, criteria, accountId) => box().threads.filter(t => !t.trashed && !t.spam && inScope(t, owner) && (!accountId || t.accountId === accountId) && mailsOf(t).some(m => msgMatches(criteria, m)));
const countMatches = (me, criteria, accountId) => matching(me, cleanCriteria(criteria), accountId || '').length;
async function applyFilterNow(f) { // "also apply to N matching conversations"
  const owner = bot.agentById(f.ownerId); if (!owner) return { n: 0 };
  const list = matching(owner, f.criteria, f.accountId), collected = []; for (const t of list) await applyTo(t, owner, f.actions, collected);
  const err = await flush(collected); return { n: list.length, warn: err ? 'Done here, but Gmail could not be updated: ' + err : '' };
}
function saveFilter(me, id, x = {}) {
  if (me.role !== 'admin' && !perms().filters) throw new Error('The admin has turned filters off for the team.');
  const list = filters(); let f = id && list.find(y => y.id === id); if (id && (!f || (f.ownerId !== me.id && me.role !== 'admin'))) throw new Error('Filter not found');
  const criteria = x.criteria || !f ? cleanCriteria(x.criteria) : f.criteria, actions = x.actions || !f ? cleanActions(x.actions) : f.actions;
  if (actions.label && me.role !== 'admin' && !usePriv(me) && !perms().createLabels && !labelNames().has(actions.label)) throw new Error('Only the admin can create new labels. Pick an existing one.');
  if (!f) { f = { id: 'f_' + rid(), ownerId: me.id, created: Date.now() }; list.push(f); }
  Object.assign(f, { criteria, actions, accountId: x.accountId !== undefined ? String(x.accountId || '') : f.accountId || '', enabled: x.enabled !== undefined ? !!x.enabled : f.enabled !== false });
  store.save(); return f;
}
function removeFilter(me, id) { const f = filters().find(y => y.id === id); if (!f || (f.ownerId !== me.id && me.role !== 'admin')) throw new Error('Filter not found'); box().filters = filters().filter(y => y !== f); store.save(); }
const listFilters = me => filters().filter(f => me.role === 'admin' || f.ownerId === me.id).map(f => ({ ...f, ownerName: (bot.agentById(f.ownerId) || {}).name || '' }));

// ---------- sending ----------
// the conversation so far, quoted under a reply like Gmail / Outlook do: "On <date>, <name> <email> wrote:" + the earlier message (which itself carries the older ones)
function quoteOf(m) {
  if (!m) return null;
  const esc1 = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const src = String((m.text || '') + (m.chain || '')).replace(/\r/g, '').trim().slice(0, 60000); if (!src) return null;
  let when = ''; try { when = new Date(m.date).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' }); } catch { when = new Date(m.date).toUTCString(); }
  const nm = (m.from && m.from.name) || '', em = (m.from && m.from.email) || '', who = nm && nm !== em ? `${nm} <${em}>` : em, head = `On ${when}, ${who} wrote:`;
  return { text: `\n\n${head}\n${src.split('\n').map(l => '> ' + l).join('\n')}\n`, html: `<br><div style="font-family:Arial,sans-serif;font-size:13px;color:#555;margin-top:14px">${esc1(head)}</div><blockquote style="margin:6px 0 0 0;padding-left:12px;border-left:2px solid #ccc;color:#555;font-family:Arial,sans-serif;font-size:13px;white-space:pre-wrap">${esc1(src)}</blockquote>` };
}
async function send(t, me, o) {
  const b = box(), a = t ? acct(t.accountId) : acct(o.accountId) || b.accounts.find(x => x.enabled);
  if (!a || !a.user || !a.pass) throw new Error('The mailbox is not set up yet.');
  const ms = t ? mailsOf(t) : [], last = [...ms].reverse().find(x => x.dir === 'in') || ms[ms.length - 1], self = norm(a.user);
  let to = o.to, cc = o.cc || [], bcc = o.bcc || [], subject = o.subject;
  if (t) {
    if (o.forward) to = o.to || [];
    else if (!to || !to.length) to = [last ? (last.dir === 'in' ? last.replyTo || last.from.email : (last.to[0] || {}).email) : t.whoEmail];
    if (o.replyAll && last) cc = [...new Set([...last.to, ...last.cc].map(x => x.email))].filter(e => e !== self && !to.includes(e));
    subject = /^re:/i.test(t.subject) ? t.subject : 'Re: ' + t.subject;
    if (o.forward) { subject = /^fwd?:/i.test(t.subject) ? t.subject : 'Fwd: ' + t.subject; }
  }
  // forwarding inside a conversation: the person who handles the ORIGINAL sender's organization / domain (routing rules, then organizations)
  // gets a copy by email (as Bcc) and the conversation shows up in their Mail
  let handlerCopy = null;
  if (t && o.forward && o.copyHandler !== false) {
    const src = ms.find(x => x.dir === 'in') || ms[0], r = src ? routeMail(a, src, src.dir === 'out') : { owner: null };
    const h = r.owner || ownerOf(store.db.organizations.find(x => x.id === t.orgId));
    if (h && h.id !== me.id) {
      if (t.agentId !== h.id) t.sharedWith = [...new Set([...(t.sharedWith || []), h.id])];
      const em = norm(h.email), all = [...(to || []), ...cc, ...bcc].map(norm);
      if (em && !all.includes(em)) { bcc = [...bcc, em]; handlerCopy = { name: h.name, emailed: true, org: r.org ? r.org.name : '' }; }
      else handlerCopy = { name: h.name, emailed: !!em, noEmail: !em, org: r.org ? r.org.name : '' };
    }
  }
  to = (to || []).filter(Boolean); if (!to.length) throw new Error('Add at least one recipient.'); if (!String(o.text || '').trim()) throw new Error('The message is empty.');
  const messageId = `<${rid()}.${Math.random().toString(36).slice(2, 8)}@${a.user.split('@')[1] || 'localhost'}>`;
  const headers = {}; if (last && last.messageId) { headers['In-Reply-To'] = last.messageId; headers.References = ((last.references || '') + ' ' + last.messageId).trim(); }
  const escH = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const safeHtml = h => String(h || '').replace(/<(script|iframe|object|embed|style|link|meta|form)\b[\s\S]*?<\/\1\s*>/gi, '').replace(/<\/?(script|iframe|object|embed|style|link|meta|form|base)\b[^>]*>/gi, '').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '').replace(/javascript:/gi, 'blocked:');
  // pictures pasted / inserted in the editor travel as data: addresses; Gmail and Outlook do not show those, so each one becomes an inline attachment (cid:)
  const bodyInline = [];
  const cidHtml = h => String(h || '').replace(/(<img\b[^>]*?\bsrc\s*=\s*)(["'])data:(image\/(?:png|jpe?g|gif|webp|bmp));base64,([A-Za-z0-9+\/=\s]+)\2/gi, (m, pre, q, type, data) => {
    const n = bodyInline.length + 1, ext = type.split('/')[1].replace('jpeg', 'jpg'), cid = `img${n}.${rid()}@inline`;
    bodyInline.push({ cid, type, filename: `image${String(n).padStart(3, '0')}.${ext}`, content: Buffer.from(data.replace(/\s+/g, ''), 'base64') });
    return `${pre}${q}cid:${cid}${q}`;
  });
  const bodyHtml = o.html ? `<div style="font-family:Arial,sans-serif;font-size:14px">${cidHtml(safeHtml(o.html))}</div>` : `<div style="white-space:pre-wrap;font-family:Arial,sans-serif">${escH(o.text)}</div>`;
  const sg = o.noSignature ? null : signature.block(me); // the sender's own signature (text + optional GIF)
  const q = t && !o.forward && !o.noQuote ? quoteOf(ms[ms.length - 1]) : null;   // replies and reply-alls carry the previous conversation
  // forwarding: the attachments of the original mail are taken from the desk's own copy (the browser only names them)
  o.attachments = (o.attachments || []).map(x => { if (!x || !x.fwd) return x; try { const f = file(String(x.fwd.mid), x.fwd.i, me); return f ? { filename: f.name, type: f.type, b64: fs.readFileSync(f.path).toString('base64'), size: f.size } : null; } catch { return null; } }).filter(Boolean);
  const attachments = (o.attachments || []).filter(x => x && !x.big).slice(0, 25).map(x => { const content = Buffer.from(x.b64 || '', 'base64'), fx = attname.fix(String(x.filename || 'file').replace(/["\r\n]/g, ''), x.type, content); return { filename: fx.name, type: fx.type, content }; });
  // large files: kept on the desk and sent as download links (mail servers refuse attachments above ~25 MB); anything too heavy for one mail is turned into a link as well
  const bigfiles = require('./bigfiles'), bigs = (o.attachments || []).filter(x => x && x.big && x.id).map(x => bigfiles.get(x.id)).filter(Boolean);
  { let total = attachments.reduce((n, x) => n + x.content.length, 0); const base = require('./shortlinks').base('');
    while (total > 20e6 && attachments.length && base) { const k = attachments.reduce((bi, x, ix) => x.content.length > attachments[bi].content.length ? ix : bi, 0), x = attachments.splice(k, 1)[0]; total -= x.content.length; bigs.push(bigfiles.keepBuffer(x.content, x.filename, x.type, me, base)); } }
  const bigTxt = bigs.length ? `\n\nLarge files (download links, valid for ${bigfiles.days()} days):\n${bigs.map(m => `- ${m.name} (${bigfiles.fmt(m.size)}): ${bigfiles.urlOf(m)}`).join('\n')}\n` : '';
  const bigHtml = bigs.length ? `<div style="margin-top:14px;font-family:Arial,sans-serif;font-size:14px;padding:10px 12px;border:1px solid #dadce0;border-radius:8px;background:#f8f9fa"><b>Large files</b> <span style="color:#666;font-size:12px">(download links, valid for ${bigfiles.days()} days)</span><br>${bigs.map(m => `<a href="${escH(bigfiles.urlOf(m))}">${escH(m.name)}</a> <span style="color:#666">(${bigfiles.fmt(m.size)})</span>`).join('<br>')}</div>` : '';
  const deliver = () => mailer.send({ host: a.smtpHost, port: a.smtpPort, security: +a.smtpPort === 465 ? 'ssl' : 'starttls', user: a.user, pass: a.pass, from: a.user, fromName: `${me.name}${a.fromName ? ' – ' + a.fromName : ''}` },
    { to, cc, bcc, headers, messageId, subject, text: o.text + bigTxt + (sg ? sg.text : '') + (q ? q.text : ''), html: bodyHtml + bigHtml + (sg ? sg.html : '') + (q ? q.html : ''), attachments, inline: [...bodyInline, ...(sg ? sg.inline : [])] });
  // background: the screen gets its answer at once and the mail server is talked to afterwards (a failure goes to Drafts, nothing is lost).
  // Scheduled sends still wait for the server so they can retry.
  if (!o.background) await deliver();
  const isNew = !t;
  if (!t) {
    const org = (a.orgId && store.db.organizations.find(x => x.id === a.orgId)) || matchOrg(to[0], subject);
    t = { id: 't' + rid(), accountId: a.id, thrid: '', subject, orgId: org ? org.id : '', agentId: me.id, status: 'open', starred: false, unread: 0, updatedAt: 0, who: to[0], whoEmail: to[0], snippet: '', count: 0, labels: [] }; b.threads.push(t);
  }
  const sid = rid(); attachments.forEach((x, i) => { try { fs.mkdirSync(path.join(FILES(), sid), { recursive: true }); fs.writeFileSync(path.join(FILES(), sid, String(i)), x.content); } catch (e) { console.error('keep sent attachment:', e.message); } }); // keep what was sent so it can be previewed / opened later
  b.mails.push({ id: sid, threadId: t.id, accountId: a.id, thrid: '', uid: null, dir: 'out', by: me.name, from: { name: me.name, email: a.user }, to: to.map(email => ({ name: '', email })), cc: cc.map(email => ({ name: '', email })), bcc: bcc.map(email => ({ name: '', email })), subject, text: o.text + bigTxt, chain: q ? q.text : '', date: Date.now(), messageId, references: headers.References || '', files: attachments.map((x, i) => ({ i, name: x.filename, type: x.type, size: x.content.length })), sent: true, seen: true, labels: ['\\Sent'], sentHtml: o.html ? safeHtml(o.html) + bigHtml + (sg ? sg.storedHtml : '') : '' });
  const sentMail = b.mails[b.mails.length - 1];
  t.status = 'open'; t.agentId = t.agentId || me.id; recompute(t); store.save(); emit(t);
  if (t.unread) act(t, me, 'read').catch(() => {}); // Gmail is told in the background: the sender no longer waits for it
  if (o.background) {
    sentMail.sending = true;
    deliver().then(() => { delete sentMail.sending; store.save(); emit(t); }).catch(e => {
      // not delivered: take it out of the conversation again and keep what was written as a draft with the reason
      b.mails = b.mails.filter(x => x !== sentMail); try { fs.rmSync(path.join(FILES(), sid), { recursive: true, force: true }); } catch {}
      if (isNew) b.threads = b.threads.filter(x => x !== t); else recompute(t);
      const d = saveDraft(me, { accountId: a.id, to, cc, bcc, subject: isNew ? subject : o.subject || subject, html: o.html || escH(o.text || ''), threadId: isNew ? '' : t.id, replyMode: o.forward ? 'fwd' : o.replyAll ? 'all' : 'reply' });
      d.error = e.message; store.save();
      if (isNew) bot.bus.emit('event', { type: 'mail', thread: { ...view(t), gone: true } }); else emit(t);
      bot.bus.emit('event', { type: 'mailfail', agentId: me.id, error: e.message, subject });
    });
  }
  return { ...view(t), handlerCopy, queued: !!o.background };
}

// ---------- mailbox accounts ----------
// The mailboxes a team member can see in the mailbox picker: only those where they have mail (assigned / shared), a rule, or the whole mailbox. Admin: all.
function accountsFor(me) {
  const all = accounts(); if (!me || me.role === 'admin') return all;
  const vis = new Set(); for (const t of box().threads) if (!vis.has(t.accountId) && canSee(t, me)) vis.add(t.accountId);
  return all.filter(a => !mailboxHidden(me.id, acct(a.id)) && (vis.has(a.id) || fullAccess(a.id, me.id) || rules().some(r => !r.except && r.agentId === me.id && r.accountId === a.id)));
}
const publicAcc = a => ({ id: a.id, label: a.label || a.user, user: a.user, host: a.host, port: a.port, smtpHost: a.smtpHost, smtpPort: a.smtpPort, fromName: a.fromName, enabled: a.enabled, minutes: a.minutes, days: a.days, orgId: a.orgId, hasPass: !!a.pass, loadAll: a.loadAll !== false, backDone: !!a.backDone, backLeft: a.backLeft || 0, backTotal: a.backTotal || 0, lastSync: a.lastSync, lastError: a.lastError, gmail: isGm(a), total: box().threads.filter(t => t.accountId === a.id).length });
const accounts = () => box().accounts.map(publicAcc);
function saveAccount(id, x) {
  const b = box(); let a = id && acct(id);
  if (id && !a) throw new Error('Mailbox not found');
  if (!a) { if (!String(x.user || '').includes('@')) throw new Error('Enter the email address'); if (!x.pass) throw new Error('Enter the app password'); a = newAcc({}); b.accounts.push(a); }
  for (const k of ['label', 'host', 'smtpHost', 'user', 'fromName']) if (x[k] !== undefined) a[k] = String(x[k]).trim();
  for (const k of ['port', 'smtpPort']) if (+x[k]) a[k] = +x[k];
  if (x.pass) a.pass = String(x.pass).replace(/\s/g, ''); if (+x.minutes) a.minutes = Math.min(60, Math.max(1, +x.minutes)); if (+x.days) a.days = Math.min(90, Math.max(1, +x.days)); if (x.loadAll !== undefined) { a.loadAll = !!x.loadAll; if (a.loadAll) a.backDone = false; }
  if (typeof x.gmail === 'boolean') a.gmail = x.gmail; if (x.enabled !== undefined) a.enabled = !!x.enabled; if (x.orgId !== undefined) a.orgId = String(x.orgId);
  if (!a.label) a.label = a.user; if (x.user !== undefined || x.host !== undefined) { a.lastUid = 0; a.uidv = 0; }
  store.save(); return a;
}
function removeAccount(id) {
  const b = box(), ids = new Set(b.mails.filter(m => m.accountId === id).map(m => m.id));
  for (const m of ids) fs.rmSync(path.join(FILES(), m), { recursive: true, force: true });
  b.mails = b.mails.filter(m => m.accountId !== id); b.threads = b.threads.filter(t => t.accountId !== id); b.accounts = b.accounts.filter(a => a.id !== id); store.save();
}
function saveRule(id, x) {
  const list = rules(); let r = id && list.find(y => y.id === id); if (id && !r) throw new Error('Rule not found');
  const except = !!x.except, all = !except && !!x.all, pattern = all ? '' : String(x.pattern || '').trim(); if (!all && !pattern) throw new Error('Enter a domain (like hilton.com) or an email address');
  if (!bot.agentById(x.agentId)) throw new Error('Choose a team member');
  if (all && !x.accountId) throw new Error('Choose the mailbox whose mail this person should see.');
  if (x.accountId && !acct(x.accountId)) throw new Error('Mailbox not found');
  if (all && list.some(y => y !== r && y.all && y.accountId === x.accountId && y.agentId === x.agentId)) throw new Error('This person already sees all the mail of that mailbox.');
  if (!r) { r = { id: 'r_' + rid() }; list.push(r); }
  Object.assign(r, { pattern, all, except, only: all && !!x.only, catchAll: all && !!x.catchAll, skip: all ? String(x.skip || '').trim() : '', accountId: x.accountId || '', agentId: x.agentId }); store.save(); return r;
}
const removeRule = id => { box().rules = rules().filter(r => r.id !== id); store.save(); };
// re-route existing conversations (skips ones someone handed over by hand)
function applyRules() {
  let n = 0;
  for (const t of box().threads) {
    if (t.manual) continue; const first = mailsOf(t).find(m => m.dir === 'in') || mailsOf(t)[0]; if (!first) continue;
    const a = acct(t.accountId); if (!a) continue; const r = routeMail(a, first, first.dir === 'out');
    // rules may move a conversation; mail nobody has picked up yet also gets the company's person
    const viaRule = r.via && ruleOwner(t.accountId, r.via);
    if (r.owner && r.owner.id !== t.agentId && (viaRule || !t.agentId)) { t.agentId = r.owner.id; if (r.org && !t.orgId) t.orgId = r.org.id; if (r.via && r.via !== norm(t.whoEmail)) t.via = r.via; n++; emit(t); }
    else if (t.agentId && !r.owner && !(t.sharedWith || []).includes(t.agentId) && excepted(t.agentId, t.accountId, threadAddrs(t))) { t.agentId = ''; n++; emit(t); } // an "except" rule now hides it from its owner: back to the admin as Unassigned
  }
  store.save(); return n;
}
// ---------- drafts & scheduled sends (per person) ----------
const drafts = me => (box().drafts = box().drafts || []).filter(d => d.agentId === me.id).sort((a, b) => b.updatedAt - a.updatedAt);
function saveDraft(me, x) {
  const all = (box().drafts = box().drafts || []); let d = x.id && all.find(y => y.id === x.id && y.agentId === me.id);
  if (!d) { d = { id: 'd_' + rid(), agentId: me.id }; all.push(d); }
  Object.assign(d, { accountId: x.accountId || '', to: x.to || [], cc: x.cc || [], bcc: x.bcc || [], subject: String(x.subject || ''), html: String(x.html || '').slice(0, 11e6), threadId: String(x.threadId || ''), replyMode: ['reply', 'all', 'fwd'].includes(x.replyMode) ? x.replyMode : '', mid: String(x.mid || ''), updatedAt: Date.now() }); delete d.error; store.save(); return d;
}
const removeDraft = (me, id) => { box().drafts = (box().drafts || []).filter(d => !(d.id === id && d.agentId === me.id)); store.save(); };
const scheduled = me => (box().scheduled = box().scheduled || []).filter(d => d.agentId === me.id).sort((a, b) => a.sendAt - b.sendAt).map(({ attachments, ...r }) => ({ ...r, files: (attachments || []).length }));
function schedule(me, x) {
  const at = +x.sendAt; if (!at || at < Date.now() + 30000) throw new Error('Pick a time in the future');
  const to = (x.to || []).filter(Boolean); if (!to.length) throw new Error('Add at least one recipient.');
  const r = { id: 's_' + rid(), agentId: me.id, sendAt: at, accountId: x.accountId, to, cc: x.cc || [], bcc: x.bcc || [], subject: String(x.subject || '(no subject)'), text: x.text, html: x.html, attachments: x.attachments || [] };
  (box().scheduled = box().scheduled || []).push(r); store.save(); return r;
}
const cancelScheduled = (me, id) => { box().scheduled = (box().scheduled || []).filter(d => !(d.id === id && d.agentId === me.id)); store.save(); };
async function runScheduled() {
  const due = (box().scheduled || []).filter(r => r.sendAt <= Date.now() && !r.busy);
  for (const r of due) {
    r.busy = true; const me = bot.agentById(r.agentId);
    try { await send(null, me, r); box().scheduled = box().scheduled.filter(y => y !== r); }
    catch (e) { r.busy = false; r.error = e.message; r.sendAt = Date.now() + 10 * 60000; }
    store.save();
  }
}
module.exports = { canBulk, canForward, allMails: () => box().mails, threadById: id => threadById(id), messageHtml, recoverHtml, recoverHtmlBg, recoverFile, fileOk, fixStoredNames, archSearch, archived, restore, archiveOld, progress, remoteSearch, forViewer, labelsFor, perms, setPerms, labelNames, createLabel, deleteLabel, listFilters, saveFilter, removeFilter, countMatches, applyFilterNow, drafts, saveDraft, removeDraft, scheduled, schedule, cancelScheduled, rules, fullAccess, hiddenFrom, accountsFor, saveRule, removeRule, applyRules, internal, setInternal, sync, start, list, get, messages, file, send, act, accounts, saveAccount, removeAccount, acct, publicAcc, ingest, matchOrg };
