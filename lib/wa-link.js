// "Link a phone" mode: the desk signs in to WhatsApp the way WhatsApp Web does (scan a QR code, or type a pairing code),
// so the SAME number that is on your phone can be used here: no Meta developer account, no access tokens.
// Uses the open-source Baileys library (an optional package: `npm install`; the Docker image installs it for you).
//
// Not possible in this mode: starting or answering WhatsApp calls (the library cannot do voice calls). Incoming calls are
// shown in the chat; to ring a customer use the Call / WhatsApp buttons (they open your phone or WhatsApp Desktop).
const fs = require('fs'), path = require('path'), { EventEmitter } = require('events');
const cfg = require('./config'), store = require('./store'), media = require('./media');

const bus = new EventEmitter();
const AUTH = () => path.join(path.dirname(cfg.dataFile), 'wa-auth');
const DEFAULTS = {
  useApi: true,            // true = official Cloud API (if its keys are in .env), false = this linked phone. Switch in Settings.
  callsApi: false,         // linked-phone mode only: make WhatsApp CALLS through the Cloud API (separate API number) while chat stays on the linked phone
  enabled: true,           // reconnect automatically after a restart
  assignNew: true,        // linked-phone mode: every new chat goes straight to the person handling (their "Mine" list), the welcome menu is still sent
  handlerId: '',           // the person handling new chats ('' = automatic: least busy)
  ownOnly: true,           // linked-phone mode: team members only see the chats assigned to them (the administrator sees all)
  keepOwner: true,         // a returning customer stays with their own person (or their organization's person) instead of the handler
  groups: true,            // linked-phone mode: WhatsApp GROUPS the number is in appear in the desk (the administrator assigns each group to a team member)
  autoBot: true,           // the menu / order-tracking bot answers customers (turn off to use the desk as a plain shared inbox)
  rejectCalls: false,      // decline incoming WhatsApp calls (this also stops them ringing on the phone) and send callReply
  callReply: 'Sorry, we cannot take WhatsApp calls on this number. Please send us a message here (you can also send a voice note) and our team will reply shortly.',
};
const settings = () => { const l = (store.db.link = store.db.link || {}); for (const k of Object.keys(DEFAULTS)) if (l[k] === undefined) l[k] = DEFAULTS[k]; return l; };

let diag = 'desk build v1.2.4 (no connection attempt yet)';
// WhatsApp answers 405 when it dislikes the version number or the device name we present. On 405 during a new link, the desk automatically tries the next combination.
const ATTEMPTS = [
  { v: 'web', br: 'macOS', bn: 'Chrome' }, { v: 'static', br: 'macOS', bn: 'Chrome' }, { v: 'static', br: 'ubuntu', bn: 'Chrome' },
  { v: 'web', br: 'windows', bn: 'Chrome' }, { v: 'github', br: 'macOS', bn: 'Chrome' }, { v: 'default', br: 'ubuntu', bn: 'Chrome' },
];
let attempt = 0, tried = [], lastTry = '';
const FIXED_VERSION = [2, 3000, 1056616254];   // the live WhatsApp Web revision reported on 1 Dec 2026, after WhatsApp raised its minimum version (older numbers get 405). Override with WA_VERSION in .env.
let B = null, sock = null, starting = false, retries = 0, retryT = null, pairPhone = '', codeAsked = false, handlers = {};
let st = { state: 'idle', qr: '', code: '', me: '', error: '' };   // idle | starting | qr | code | connecting | connected | loggedout | error
const sent = new Set(), keys = new Map(), seenIds = new Set(), asked = new Set();
// what happened to the latest messages (shown in Settings → WhatsApp connection → Recent activity), to find out why a message did not appear
const evlog = [];
function note(text) { evlog.unshift({ t: Date.now(), text }); if (evlog.length > 25) evlog.pop(); bus.emit('status', status()); }
const remember = (set, v) => { set.add(v); if (set.size > 500) set.delete(set.values().next().value); };

const hasAuth = () => { try { return !!JSON.parse(fs.readFileSync(path.join(AUTH(), 'creds.json'), 'utf8')).me; } catch { return false; } };
const wipeAuth = () => { try { fs.rmSync(AUTH(), { recursive: true, force: true }); } catch {} };
const connected = () => st.state === 'connected';
const configured = () => hasAuth() || !!sock;       // this server has been linked to a phone at some point
function set(p) { st = { ...st, ...p }; bus.emit('status', status()); }
function status() { return { ...st, log: evlog, linked: hasAuth(), settings: settings(), ffmpeg: media.hasFfmpeg() }; }
function setHandlers(h) { handlers = h || {}; }

function mkLogger() {
  try { return require('pino')({ level: 'silent' }); } catch { /* fall through */ }
  const l = { level: 'silent', child: () => l }; for (const k of ['trace', 'debug', 'info', 'warn', 'error', 'fatal']) l[k] = () => {}; return l;
}
const logger = mkLogger();

async function lib() {
  if (B) return B;
  let mod; try { mod = await import('@whiskeysockets/baileys'); }
  catch (e) { throw new Error('The WhatsApp link packages are not installed on this server. Run "npm install" in the app folder (the Docker image does it for you), then restart.'); }
  const ns = { ...(mod.default && typeof mod.default === 'object' ? mod.default : {}), ...mod };
  const make = typeof mod.default === 'function' ? mod.default : (ns.makeWASocket || (typeof ns.default === 'function' ? ns.default : null));
  if (!make) throw new Error('Unsupported WhatsApp library version');
  B = { ...ns, make }; return B;
}

const digits = s => String(s || '').split('@')[0].split(':')[0].replace(/\D/g, '');
function phoneOf(key, msg) {
  let jid = key.remoteJid || '';
  if (/@lid$/.test(jid)) { const alt = key.remoteJidAlt || key.senderPn || (msg && msg.senderPn); if (alt) jid = alt; }
  return digits(jid);
}

// ---------- groups ----------
// A group chat is stored like any chat, keyed by the digits of the group id; its WhatsApp address (…@g.us) is kept in conv.jid.
const isGroupJid = jid => /@g\.us$/.test(jid || '');
const groupCache = new Map();      // jid -> { id, subject, size, at }
const SUBJECT_TTL = 10 * 60000;
async function groupSubject(s, jid) {
  const hit = groupCache.get(jid); if (hit && Date.now() - hit.at < SUBJECT_TTL) return hit.subject;
  try { const md = await s.groupMetadata(jid); groupCache.set(jid, { id: jid, subject: md.subject || '', size: (md.participants || []).length, at: Date.now() }); return md.subject || ''; }
  catch { return hit ? hit.subject : ''; }
}
// every group this number is in (for the administrator's Groups page)
async function listGroups() {
  if (sock && connected()) {
    try { const all = await sock.groupFetchAllParticipating(); for (const g of Object.values(all || {})) groupCache.set(g.id, { id: g.id, subject: g.subject || '', size: (g.participants || []).length, at: Date.now() }); } catch (e) { /* use what we know */ }
  }
  return [...groupCache.values()].map(g => ({ jid: g.id, phone: digits(g.id), subject: g.subject, size: g.size }));
}
function senderOf(key, msg) {
  const p = key.participant || msg.participant || '', alt = key.participantPn || key.participantAlt || msg.participantPn || '';
  return { phone: digits(/@lid$/.test(p) ? alt : (p || alt)), name: msg.pushName || '' };
}

// ---------- connect ----------
// current WhatsApp Web version. The library's built-in number goes out of date and WhatsApp then answers 405, so we read the live number from
// several places (WhatsApp's own site first). You can also force one with WA_VERSION=2.3000.1234567890 in the .env file.
function getText(url, hops = 0) {
  return new Promise(res => {
    try {
      const req = require('https').get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36', 'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8', 'Accept-Language': 'en-US,en;q=0.9', 'Sec-Fetch-Dest': 'document', 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Site': 'none' }, timeout: 10000 }, r => {
        if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && hops < 4) { r.resume(); return res(getText(new URL(r.headers.location, url).href, hops + 1)); }
        if (r.statusCode !== 200) { r.resume(); return res({ err: 'HTTP ' + r.statusCode }); }
        let d = ''; r.on('data', c => { d += c; if (d.length > 4e6) r.destroy(); }); r.on('close', () => res({ text: d })); r.on('error', e => res({ err: e.message }));
      });
      req.on('error', e => res({ err: e.code || e.message })); req.on('timeout', () => { req.destroy(); res({ err: 'timeout' }); });
    } catch (e) { res({ err: e.message }); }
  });
}
const parseVer = str => { const m = /(\d)\D{1,3}(3\d{3})\D{1,3}(\d{6,12})/.exec(String(str || '').trim()); return m ? [+m[1], +m[2], +m[3]] : null; };
async function waWebVersion() {
  if (process.env.WA_VERSION) { const v = parseVer(process.env.WA_VERSION); if (v) return { v, src: 'WA_VERSION in .env' }; note('WA_VERSION in .env is not a valid version (example: 2.3000.1043857760)'); }
  const errs = [];
  for (const url of ['https://web.whatsapp.com/sw.js', 'https://web.whatsapp.com/']) {
    const r = await getText(url);
    if (r.text) { const m = /client_revision\\?"?\s*[:=]\s*\\?"?(\d{6,12})/.exec(r.text) || /"client_revision":\s*(\d+)/.exec(r.text); if (m) return { v: [2, 3000, +m[1]], src: url.replace('https://', '') }; errs.push(url.replace('https://', '') + ': no version found in page'); }
    else errs.push(url.replace('https://', '') + ': ' + r.err);
  }
  const w = await getText('https://raw.githubusercontent.com/wppconnect-team/wa-version/main/versions.json');
  if (w.text) { try { const arr = JSON.parse(w.text); const cur = (arr.find(x => x.currentVersion) || arr[0] || {}); const v = parseVer(cur.version || cur.currentVersion); if (v) return { v, src: 'wppconnect' }; } catch {} errs.push('wppconnect: unreadable'); } else errs.push('wppconnect: ' + w.err);
  waWebVersion.errs = errs.join('; ');
  return null;
}

async function connect() {
  if (starting || sock) return; starting = true; clearTimeout(retryT);
  try {
    const b = await lib();
    const { state, saveCreds } = await b.useMultiFileAuthState(AUTH());
    const at = ATTEMPTS[attempt % ATTEMPTS.length]; let version, vsrc = 'library default';
    if (at.v === 'static') { version = FIXED_VERSION; vsrc = 'fixed number (live revision seen 1 Dec 2026)'; }
    if (at.v === 'web') { const w = await waWebVersion(); if (w) { version = w.v; vsrc = w.src; } }
    if (at.v === 'web' && !version) note('WhatsApp site refused the direct version check (' + (waWebVersion.errs || 'no answer') + ') - asking the library and GitHub instead; this is normal and not an error');
    if (at.v === 'web' && !version && typeof b.fetchLatestWaWebVersion === 'function') { try { const r = await b.fetchLatestWaWebVersion({}); if (r && r.version && !r.error) { version = r.version; vsrc = 'library live lookup'; } } catch { /* next */ } }
    if (!version && at.v !== 'default') { try { const r = await b.fetchLatestBaileysVersion(); if (r && r.version && !r.error) { version = r.version; vsrc = 'GitHub'; } } catch { /* use default */ } }
    let lv = '?'; try { lv = JSON.parse(fs.readFileSync(require.resolve('@whiskeysockets/baileys/package.json'), 'utf8')).version; } catch { try { lv = require('@whiskeysockets/baileys/package.json').version; } catch {} }
    const desc = `try ${attempt % ATTEMPTS.length + 1}/${ATTEMPTS.length}: version ${version ? version.join('.') : 'library default'} from ${vsrc}, device ${at.br} ${at.bn}`;
    note(`desk build v1.2.4 · WhatsApp library ${lv} · ${desc}`);
    diag = `[desk build v1.2.4 · library ${lv} · ${tried.length ? 'tried: ' + tried.join(' | ') + ' | ' : ''}${desc}]`; lastTry = desc;
    const browser = b.Browsers && typeof b.Browsers[at.br] === 'function' ? b.Browsers[at.br](at.bn) : ['Mac OS', 'Chrome', '10.15.7'];
    const s = b.make({ auth: state, ...(version ? { version } : {}), logger, browser, printQRInTerminal: false, markOnlineOnConnect: false, syncFullHistory: false, generateHighQualityLinkPreview: false, getMessage: async () => undefined });
    sock = s; codeAsked = false;
    if (st.state !== 'qr' && st.state !== 'code') set({ state: 'starting', error: '' });
    s.ev.on('creds.update', saveCreds);
    s.ev.on('connection.update', u => onConn(s, u).catch(e => console.error('[wa-link] connection:', e.message)));
    s.ev.on('messages.upsert', u => onUpsert(s, u).catch(e => console.error('[wa-link] message:', e.message)));
    s.ev.on('call', c => onCalls(s, c).catch(e => console.error('[wa-link] call:', e.message)));
    const keepContacts = list => { try { const m = (store.db.waContacts = store.db.waContacts || {}); let n = 0; for (const c of list || []) { const id = String((c && (c.phoneNumber || c.id)) || ''); if (/@(s\.whatsapp\.net|lid)$/.test(id) && !m[id]) { m[id] = 1; n++; } } if (n) { if (Object.keys(m).length > 5000) for (const k of Object.keys(m).slice(0, Object.keys(m).length - 5000)) delete m[k]; store.save(); } } catch {} };  // the phone's contacts = who can see a Status
    s.ev.on('contacts.upsert', c => keepContacts(c));
    s.ev.on('contacts.update', c => keepContacts(c));
    s.ev.on('messaging-history.set', h => keepContacts(h && h.contacts));
  } catch (e) { sock = null; set({ state: 'error', error: e.message, qr: '', code: '' }); }
  finally { starting = false; }
}

async function onConn(s, u) {
  if (s !== sock) return;
  const { connection, lastDisconnect, qr } = u;
  if (connection) note(`WhatsApp connection: ${connection}${connection === 'close' ? ' (code ' + (((lastDisconnect || {}).error || {}).output || {}).statusCode + ': ' + String((lastDisconnect && lastDisconnect.error && lastDisconnect.error.message) || 'no message').slice(0, 120) + ')' : ''}`);
  if (qr) {
    if (s.authState.creds.registered) return;
    if (pairPhone) {
      if (!codeAsked) {
        codeAsked = true;
        try { const raw = await s.requestPairingCode(pairPhone); set({ state: 'code', code: String(raw).replace(/(.{4})(.{4})/, '$1-$2'), qr: '', error: '' }); }
        catch (e) { codeAsked = false; set({ state: 'error', error: 'Could not get a pairing code: ' + e.message }); }
      }
    } else {
      let img = ''; try { img = await require('qrcode').toDataURL(qr, { margin: 1, width: 300 }); } catch { set({ state: 'error', error: 'The "qrcode" package is missing. Run "npm install" and restart.' }); return; }
      set({ state: 'qr', qr: img, code: '', error: '' });
    }
  }
  if (connection === 'connecting' && st.state === 'idle') set({ state: 'starting' });
  if (connection === 'open') {
    const me = digits(s.user && s.user.id); pairPhone = ''; codeAsked = false; retries = 0; tried = [];
    set({ state: 'connected', me, qr: '', code: '', error: '' }); settings(); store.save();
    if (settings().groups !== false) listGroups().catch(() => {});
  }
  if (connection === 'close') {
    const code = lastDisconnect && lastDisconnect.error && lastDisconnect.error.output && lastDisconnect.error.output.statusCode;
    const DR = (B && B.DisconnectReason) || {}; const registered = s.authState.creds.registered;
    sock = null;
    if (code === (DR.loggedOut || 401)) { wipeAuth(); pairPhone = ''; return set({ state: 'loggedout', me: '', qr: '', code: '', error: 'This device was removed from WhatsApp (Linked devices). Link it again to continue.' }); }
    if (code === (DR.connectionReplaced || 440)) return set({ state: 'error', error: 'This number is now connected somewhere else (another copy of the desk). Close the other one, then press Reconnect.' });
    if (!registered && (code === (DR.timedOut || 408) || st.state === 'qr' || st.state === 'code')) return set({ state: 'idle', qr: '', code: '', error: 'The code expired. Press “Link” to get a new one.' });
    // a brand-new link (nothing registered yet) that gets closed by WhatsApp will not fix itself by retrying: show the reason instead of looping
    const why = { 405: 'WhatsApp refused the connection (405). The WhatsApp library is out of date: run “npm update @whiskeysockets/baileys” (Docker: rebuild with --no-cache) and try again.', 428: 'The connection to WhatsApp was closed (428). Check the server has internet access to web.whatsapp.com, then try again.', 403: 'WhatsApp blocked this connection (403). Wait a few hours, and try from the QR code instead of the pairing code.', 500: 'WhatsApp had an internal error (500). Press Link again in a minute.', 503: 'WhatsApp is unavailable right now (503). Try again in a few minutes.' };
    const restart = code === (DR.restartRequired || 515);
    if (!registered && code === 405 && attempt < ATTEMPTS.length - 1) {   // WhatsApp refused this combination: try the next one straight away
      tried.push(lastTry.replace(/^try (\d+)\/\d+: /, '#$1 ') + ' → 405'); attempt++;
      set({ state: 'starting', qr: '', code: '', error: '' });
      retryT = setTimeout(() => connect(), 1000); return;
    }
    if (code === 405) tried.push(lastTry.replace(/^try (\d+)\/\d+: /, '#$1 ') + ' → 405');
    if (!registered && !restart) { retries = 0; pairPhone = ''; return set({ state: 'error', qr: '', code: '', error: diag + ' ' + (why[code] || ('WhatsApp closed the connection' + (code ? ' (code ' + code + ')' : '') + '. Check that this server can reach the internet (web.whatsapp.com), then press Link again. Details are in Recent activity below.')) }); }
    retries = restart ? 0 : retries + 1;
    if (retries > 8) { retries = 0; return set({ state: 'error', error: (why[code] || 'Could not reach WhatsApp' + (code ? ' (code ' + code + ')' : '')) + ' Press Reconnect to try again.' }); }
    set({ state: 'connecting' });
    retryT = setTimeout(() => { if (settings().enabled !== false) connect(); }, restart ? 400 : Math.min(30000, 3000 * retries));
  }
}

// ---------- incoming ----------
function describe(b, msg) {
  const c = (b.normalizeMessageContent ? b.normalizeMessageContent(msg.message) : msg.message) || {};
  const o = { text: '', replyId: undefined, media: null };
  if (c.conversation) o.text = c.conversation;
  else if (c.extendedTextMessage) o.text = c.extendedTextMessage.text || '';
  else if (c.imageMessage) { o.text = c.imageMessage.caption || ''; o.media = { mime: c.imageMessage.mimetype || 'image/jpeg' }; }
  else if (c.videoMessage) { o.text = c.videoMessage.caption || ''; o.media = { mime: c.videoMessage.mimetype || 'video/mp4' }; }
  else if (c.audioMessage) o.media = { mime: c.audioMessage.mimetype || 'audio/ogg; codecs=opus', voice: !!c.audioMessage.ptt, secs: c.audioMessage.seconds };
  else if (c.documentMessage) { o.text = c.documentMessage.caption || ''; o.media = { mime: c.documentMessage.mimetype || 'application/octet-stream', name: c.documentMessage.fileName }; }
  else if (c.ptvMessage) { o.media = { mime: c.ptvMessage.mimetype || 'video/mp4' }; }
  else if (c.stickerMessage) o.text = '[sticker]';
  else if (c.liveLocationMessage) o.text = `📍 Live location: https://maps.google.com/?q=${c.liveLocationMessage.degreesLatitude},${c.liveLocationMessage.degreesLongitude}`;
  else if (c.contactsArrayMessage) o.text = `👤 Contacts: ${(c.contactsArrayMessage.contacts || []).map(x => x.displayName).filter(Boolean).join(', ')}`;
  else if (c.pollCreationMessage || c.pollCreationMessageV2 || c.pollCreationMessageV3) { const pm = c.pollCreationMessage || c.pollCreationMessageV2 || c.pollCreationMessageV3; o.text = `📊 Poll: ${pm.name || ''}${(pm.options || []).length ? '\n' + pm.options.map(x => '• ' + x.optionName).join('\n') : ''}`; }
  else if (c.locationMessage) o.text = `📍 Location: https://maps.google.com/?q=${c.locationMessage.degreesLatitude},${c.locationMessage.degreesLongitude}`;
  else if (c.contactMessage) o.text = `👤 Contact: ${c.contactMessage.displayName || ''}`;
  else if (c.listResponseMessage) { o.text = c.listResponseMessage.title || ''; o.replyId = c.listResponseMessage.singleSelectReply && c.listResponseMessage.singleSelectReply.selectedRowId; }
  else if (c.buttonsResponseMessage) { o.text = c.buttonsResponseMessage.selectedDisplayText || ''; o.replyId = c.buttonsResponseMessage.selectedButtonId; }
  else if (c.albumMessage || c.reactionMessage || c.protocolMessage || c.senderKeyDistributionMessage || c.pollUpdateMessage) return null;
  else o.text = '[this message type is not supported here — open it on the phone]';
  return o;
}

async function onUpsert(s, { messages, type }) {
  if (s !== sock || !handlers.onMessage) return;
  note(`WhatsApp delivered ${(messages || []).length} message(s) to the desk (${type})`);
  for (const msg of messages || []) {
    const key = msg.key || {}, jid = key.remoteJid || '';
    if (jid && jid !== 'status@broadcast') note(`Received ${type} from ${jid.replace(/@.*/, '').slice(0, 6)}…@${(jid.split('@')[1] || '?')}${key.fromMe ? ' (sent by this phone)' : ''}`);
    if (!msg.message && jid) note(`Skipped: the message could not be read (WhatsApp stub ${msg.messageStubType || '-'} ${(msg.messageStubParameters || []).join(' ').slice(0, 80)}). If this repeats, update the WhatsApp package: npm update @whiskeysockets/baileys`);
    if (!msg.message && jid && key.id && !asked.has(key.id) && typeof s.requestPlaceholderResend === 'function') {   // unreadable message: ask WhatsApp to send it again
      remember(asked, key.id);
      s.requestPlaceholderResend(key).then(() => note('Asked WhatsApp to send the unreadable message again'), e => note('Could not ask WhatsApp to resend it: ' + e.message));
    }
    if (!msg.message || !jid || /(@broadcast|@newsletter)$/.test(jid) || jid === 'status@broadcast') continue;
    const group = isGroupJid(jid); if (group && settings().groups === false) continue;
    if (key.fromMe && (type !== 'notify' || sent.has(key.id))) continue;       // our own sends are recorded when we send them
    if (!key.fromMe && type !== 'notify' && type !== 'append') { note(`Skipped: message type “${type}” (history sync)`); continue; }
    if (key.id) { if (seenIds.has(key.id)) continue; remember(seenIds, key.id); }
    const ts = (+msg.messageTimestamp || 0) * 1000; if (ts && Date.now() - ts > 3 * 864e5) { note('Skipped: message is more than 3 days old'); continue; } // ignore very old backlog
    const d = describe(B, msg); if (!d) { note('Skipped: not a chat message (reaction / system)'); continue; }
    const phone = group ? digits(jid) : phoneOf(key, msg); if (phone.length < 6) { note('Skipped: could not read the sender number'); continue; }
    let med = null;
    if (d.media) {
      try {
        let buf, err; for (let i = 0; i < 3 && !buf; i++) { try { buf = await B.downloadMediaMessage(msg, 'buffer', {}, { logger, reuploadRequest: s.updateMediaMessage }); } catch (e) { err = e; await new Promise(r => setTimeout(r, 1200 * (i + 1))); } }
        if (!buf) throw err; med = { buf, ...d.media };
      } catch (e) { note(`Could not download a file: ${String(e && e.message).slice(0, 100)}`); d.text = (d.text ? d.text + '\n' : '') + `[a file was sent but could not be downloaded${e && e.message ? ': ' + String(e.message).replace(/\s+/g, ' ').slice(0, 80) : ''}]`; }
    }
    if (group) {   // groups are never marked as read automatically (that would show blue ticks to everyone in the group)
      const subject = await groupSubject(s, jid), who = senderOf(key, msg);
      await handlers.onMessage({ phone, jid, isGroup: true, group: subject, name: who.name, senderPhone: who.phone, text: d.text, waId: key.id, media: med, fromMe: !!key.fromMe });
      continue;
    }
    if (!key.fromMe && key.id) { keys.set(key.id, key); if (keys.size > 300) keys.delete(keys.keys().next().value); }
    // the same chat can arrive under a @lid address or the phone-number address: always answer on the phone-number address when we know it, so replies reach the customer
    const replyJid = /@lid$/.test(jid) && (key.remoteJidAlt || key.senderPn || msg.senderPn) ? phone + '@s.whatsapp.net' : jid;
    await handlers.onMessage({ phone, jid: replyJid, name: msg.pushName || '', text: d.text, replyId: d.replyId, waId: key.id, media: med, fromMe: !!key.fromMe });
  }
}
async function onCalls(s, calls) {
  if (s !== sock || !handlers.onCall) return;
  for (const c of calls || []) {
    if (c.status !== 'offer' || c.isGroup) continue;
    const from = c.callerPn || c.from || '', phone = digits(from);
    const r = await handlers.onCall({ phone, jid: c.from, video: !!c.isVideo, id: c.id });
    if (r && r.reject) { try { await s.rejectCall(c.id, c.from); } catch { /* already ended */ } }
  }
}

// ---------- outgoing ----------
const jidFor = phone => { const c = store.db.conversations[phone]; return (c && c.jid) || phone + '@s.whatsapp.net'; };
function need() { if (!sock || !connected()) throw new Error('WhatsApp is not connected. Open Settings → WhatsApp connection and press Reconnect.'); return sock; }
async function sendText(to, text) { const r = await need().sendMessage(jidFor(to), { text }); if (r && r.key) remember(sent, r.key.id); return r; }
// A message with a link. Plain text always reaches the customer: the label on one line and the address on its own line below it
// (WhatsApp makes the address tappable by itself).
// LINK_BUTTON=1 in .env: try a real "button" (label only, no address shown) that opens the address. WhatsApp does not allow these from a linked
// number on every phone, so this is a try-out: if it throws an error the plain text above is sent instead, but if WhatsApp quietly drops the
// message the customer sees nothing. Test with your own second phone first.
// LINK_CARD=1: the older "link card" (also dropped by some WhatsApp versions).
async function sendLinkCard(to, body, label, url) {
  if (process.env.LINK_BUTTON) {
    try {
      const b = await lib(), s = need(), jid = jidFor(to);
      const content = { viewOnceMessage: { message: {
        messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
        interactiveMessage: b.proto.Message.InteractiveMessage.create({
          body: { text: String(body).slice(0, 1000) }, footer: { text: '' }, header: { title: '', subtitle: '', hasMediaAttachment: false },
          nativeFlowMessage: { buttons: [{ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: String(label).slice(0, 25), url, merchant_url: url }) }] },
        }),
      } } };
      const full = b.generateWAMessageFromContent(jid, content, { userJid: s.user && s.user.id });
      await s.relayMessage(jid, full.message, { messageId: full.key.id, additionalNodes: [{ tag: 'biz', attrs: {}, content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' }, content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }] }] });
      remember(sent, full.key.id); return full;
    } catch (e) { note(`Link button could not be sent (${String(e.message || e).slice(0, 100)}); sent as text instead.`); }
  }
  if (process.env.LINK_CARD) {
    const r = await need().sendMessage(jidFor(to), { text: `${body}\n\n${url}`, contextInfo: { externalAdReply: { title: label, body: 'Tap here', mediaType: 1, sourceUrl: url, renderLargerThumbnail: false, showAdAttribution: false } } });
    if (r && r.key) remember(sent, r.key.id); return r;
  }
  return sendText(to, `${body}\n\n👉 *${label}*\n${url}`);
}
async function sendMedia(to, { buf, mime, filename, caption, voice }) {
  const kind = media.kindOf(mime); let content;
  if (voice) content = { audio: buf, mimetype: mime, ptt: true };
  else if (kind === 'audio') content = { audio: buf, mimetype: media.baseMime(mime) };
  else if (kind === 'image') content = { image: buf, mimetype: media.baseMime(mime), ...(caption ? { caption } : {}) };
  else if (kind === 'video') content = { video: buf, mimetype: media.baseMime(mime), ...(caption ? { caption } : {}) };
  else content = { document: buf, mimetype: media.baseMime(mime), fileName: filename || 'file', ...(caption ? { caption } : {}) };
  const r = await need().sendMessage(jidFor(to), content); if (r && r.key) remember(sent, r.key.id); return r;
}
async function markRead(id) { const k = keys.get(id); if (k && sock && connected()) { try { await sock.readMessages([k]); } catch {} } }

// ---------- control (used by the Settings screen) ----------
// method 'qr': show a QR code to scan (WhatsApp → Linked devices → Link a device).  method 'code': 8-letter code typed on the phone.
async function link({ method = 'qr', phone } = {}) {
  if (connected()) throw new Error('Already linked. Unlink first to link a different number.');
  if (sock) { try { sock.end(undefined); } catch {} sock = null; }
  clearTimeout(retryT); retries = 0; attempt = 0; tried = [];
  wipeAuth(); pairPhone = '';
  if (method === 'code') { pairPhone = digits(phone); if (pairPhone.length < 8) throw new Error('Type the phone number with country code, e.g. 923001234567'); }
  settings().enabled = true; store.save();
  set({ state: 'starting', qr: '', code: '', error: '', me: '' });
  await connect(); return status();
}
async function reconnect() { retries = 0; attempt = 0; tried = []; if (sock) { try { sock.end(undefined); } catch {} sock = null; } settings().enabled = true; store.save(); set({ state: 'starting', error: '' }); await connect(); return status(); }
async function unlink() {
  settings().enabled = false; store.save(); clearTimeout(retryT);
  const s = sock; sock = null; if (s) { try { await s.logout(); } catch { try { s.end(undefined); } catch {} } }
  wipeAuth(); pairPhone = ''; set({ state: 'idle', me: '', qr: '', code: '', error: '' }); return status();
}
function updateSettings(b) {
  const l = settings();
  if (b.useApi !== undefined) l.useApi = !!b.useApi;
  if (b.callsApi !== undefined) l.callsApi = !!b.callsApi;
  if (b.groups !== undefined) l.groups = !!b.groups;
  if (b.autoBot !== undefined) l.autoBot = !!b.autoBot;
  if (b.assignNew !== undefined) l.assignNew = !!b.assignNew;
  if (b.keepOwner !== undefined) l.keepOwner = !!b.keepOwner;
  if (b.ownOnly !== undefined) l.ownOnly = !!b.ownOnly;
  if (b.handlerId !== undefined) l.handlerId = (store.db.agents || []).some(a => a.id === b.handlerId) ? b.handlerId : '';
  if (b.rejectCalls !== undefined) l.rejectCalls = !!b.rejectCalls;
  if (b.callReply !== undefined) l.callReply = String(b.callReply).slice(0, 500);
  store.save(); bus.emit('status', status()); return l;
}
function start() { if (hasAuth() && settings().enabled !== false) connect(); }

// ---------- Status + Channels (linked-phone connection only) ----------
// WhatsApp Status: a picture / video / text everyone in `jids` (and you) can see for 24 hours. A Channel: a one-way broadcast you own.
// Neither exists in the official Cloud API, so they need the linked-phone connection (Settings → WhatsApp connection).
function contentOf({ buf, mime, caption }) {
  const kind = media.kindOf(mime), cap = caption ? { caption } : {};
  if (kind === 'image') return { image: buf, mimetype: media.baseMime(mime), ...cap };
  if (kind === 'video') return { video: buf, mimetype: media.baseMime(mime), ...cap };
  return null;
}
async function postStatusOn(s, o, jids, contacts) {
  const me = digits(s.user && s.user.id); if (!me) throw new Error('Could not read your own number from the link.');
  const mine = new Set([me + '@s.whatsapp.net', s.user && s.user.lid ? String(s.user.lid).replace(/:\d+@/, '@') : '']);
  const extra = ((store.db.social && store.db.social.waStatusTo) || []).map(x => digits(x)).filter(x => x.length >= 8).map(x => x + '@s.whatsapp.net');
  const others = [...new Set([...(jids || []), ...Object.keys(contacts || {}), ...extra])].filter(j => j && !mine.has(j) && /@s\.whatsapp\.net$/.test(j)); // phone-number ids only: mixing @lid and phone ids makes WhatsApp answer 400
  const list = [...new Set([...others.slice(0, 2500), ...[...mine].filter(Boolean)])];
  if (!others.length) throw new Error('Nobody can see this Status yet. WhatsApp only shows a Status to people you send it to, and the desk does not know any of your contacts yet. Add phone numbers under Social posting → Platforms → “Who can see your Status”, or wait for the contact list to sync after linking.');
  const content = o.buf ? contentOf(o) : { text: String(o.caption || '').slice(0, 700), backgroundColor: '#075E54', font: 1 };
  if (!content) throw new Error('Status takes pictures, videos or text.');
  const tryOnce = async ids => {                      // one send of the Status to the people in `ids`; waits for WhatsApp's answer
    let rej = { id: '', err: '', ack: false };
    const onUpd = u => { for (const x of u || []) if (x && x.key && x.key.id === rej.id && x.update && x.update.status === 0) rej.err = (x.update.messageStubParameters || [])[0] || 'rejected'; else if (x && x.key && x.key.id === rej.id && x.update && x.update.status >= 2) rej.ack = true; };
    s.ev.on('messages.update', onUpd);
    let r; try { r = await s.sendMessage('status@broadcast', content, { statusJidList: ids, ...(o.buf ? {} : { backgroundColor: '#075E54', font: 1 }) }); if (r && r.key) { rej.id = r.key.id; for (let i = 0; i < 16 && !rej.err && !rej.ack; i++) await new Promise(x => setTimeout(x, 500)); } } finally { s.ev.off('messages.update', onUpd); }
    return { r, rej };
  };
  let { r, rej } = await tryOnce(list);
  if (rej.err) {                                       // numbers moved to WhatsApp's "LID" addressing can refuse a Status addressed by phone number: try again with everybody addressed by LID (never a mix of both)
    try {
      const lm = s.signalRepository && s.signalRepository.lidMapping, conv = async pn => { try { const v = lm && lm.getLIDForPN ? await lm.getLIDForPN(pn) : ''; return v ? String(v).replace(/:\d+@/, '@') : ''; } catch { return ''; } };
      if (lm) {
        const lids = []; for (const pn of others.slice(0, 2500)) { const l = await conv(pn); if (l && /@lid$/.test(l)) lids.push(l); }
        const own = s.user && s.user.lid ? String(s.user.lid).replace(/:\d+@/, '@') : '';
        if (lids.length && own) { const first = rej.err, t = await tryOnce([...new Set([...lids, own])]); if (!t.rej.err) { r = t.r; rej = t.rej; } else rej.err = first; }
      }
    } catch { /* keep the first answer */ }
  }
  if (rej.err) throw Object.assign(new Error(`WhatsApp's server rejected this Status (error ${rej.err}). This is a known bug of the WhatsApp library (Baileys) on numbers WhatsApp has moved to its new "LID" system: Status is accepted by the library but never delivered (github.com/WhiskeySockets/Baileys/issues/2794). Until it is fixed, set WhatsApp Status to “Manual” under Platforms & automation and post it yourself (the desk gives you the caption and pictures). Normal chat messages and Channels are not affected.`), { statusRejected: true });
  if (r && r.key) remember(sent, r.key.id); if (!r || !r.key) throw new Error('WhatsApp did not accept the Status. Press Reconnect in Settings → WhatsApp connection and try again.'); return { ...r, viewers: others.length, acked: !!rej.ack };
}
const postStatus = (o, jids) => postStatusOn(need(), o, jids, store.db.waContacts);
const chanCode = x => { const m = /channel\/([A-Za-z0-9_-]+)/.exec(String(x || '')); return m ? m[1] : /^[A-Za-z0-9_-]{15,40}$/.test(String(x || '').trim()) ? String(x).trim() : ''; };
async function channelResolveOn(s, linkOrCode) {
  const code = chanCode(linkOrCode); if (!code) throw new Error('Paste the channel link (whatsapp.com/channel/…). In WhatsApp: open your channel → ⋮ → Share → Copy link.');
  if (typeof s.newsletterMetadata !== 'function') throw new Error('This WhatsApp library version cannot post to Channels. Update the app (npm update @whiskeysockets/baileys).');
  const md = await s.newsletterMetadata('invite', code); if (!md || !md.id) throw new Error('Channel not found. Check the link.');
  const role = String((md.viewer_metadata && md.viewer_metadata.role) || md.role || '').toUpperCase(), name = (md.name && md.name.text) || md.name || (md.thread_metadata && md.thread_metadata.name && md.thread_metadata.name.text) || 'Channel';
  if (role && !['OWNER', 'ADMIN'].includes(role)) throw new Error(`You are not an owner/admin of “${name}”, so you cannot post to it.`);
  return { jid: md.id, name: String(name).slice(0, 80) };
}
const channelResolve = l => channelResolveOn(need(), l);
async function sendChannelOn(s, jid, o) {
  const content = o.buf ? contentOf(o) : { text: String(o.caption || '') }; if (!content) throw new Error('Channels take pictures, videos or text.');
  const r = await s.sendMessage(jid, content); return r;
}
const sendChannel = (jid, o) => sendChannelOn(need(), jid, o);
module.exports = { postStatusOn, channelResolveOn, sendChannelOn, mkLogger, lib, postStatus, channelResolve, sendChannel, sendLinkCard, note, listGroups, isGroupJid, bus, status, setHandlers, start, link, reconnect, unlink, updateSettings, settings, connected, configured, sendText, sendMedia, markRead, digits };
