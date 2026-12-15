// ERP link (Settings -> Integrations): the desk signs in to the ERP's own web pages with a normal ERP user. NOTHING is installed or changed in the ERP.
//   - Test / connect: checks the address + user + password and lists the ERP's companies
//   - Quotations: the ERP's quotations are read (list + lines) and kept here; the ERP's own PDF (its letterhead and layout) is fetched live to view or e-mail
//   - Letterhead / theme: each ERP company's name, address, NTN, GST, phone, bank lines and logo become a desk letterhead (and a quotation company)
//   - Invoices: "Track invoices as DCs" makes the DC items source (kind erpweb) with the same login
const store = require('./store');
const erpweb = require('./erpweb');

const clip = (v, n) => String(v == null ? '' : v).slice(0, n);
const box = () => { const d = store.db; if (!d.erpLink || typeof d.erpLink !== 'object') d.erpLink = {}; return d.erpLink; };
const quotes = () => { const d = store.db; if (!Array.isArray(d.erpQuotes)) d.erpQuotes = []; return d.erpQuotes; };
let busy = null, timer = null, SESS = null;

const view = () => { const c = box(); return { url: c.url || '', user: c.user || '', hasPass: !!c.pass, minutes: c.minutes || 30, auto: c.auto !== false, tested: c.tested || null, testErr: c.testErr || '', companies: c.companies || [], quotesAt: c.quotesAt || 0, quotesErr: c.quotesErr || '', quoteCount: quotes().length, lhAt: c.lhAt || 0, track: !!trackId() }; };
function save(b) {
  const c = box(); b = b || {};
  if (b.url !== undefined) { const base = erpweb.baseOf(b.url); if (String(b.url).trim() && !base) throw new Error('The address must look like http://mrenterprises.synology.me:8000'); c.url = base; }
  if (b.user !== undefined) c.user = clip(b.user, 120).trim();
  if (b.pass) c.pass = clip(b.pass, 300); else if (b.clearPass) c.pass = '';
  if (b.minutes !== undefined) c.minutes = Math.max(5, Math.min(1440, +b.minutes || 30));
  if (b.auto !== undefined) c.auto = !!b.auto;
  SESS = null; store.save(); schedule(); return view();
}
const cfgOk = () => { const c = box(); if (!c.url || !c.user || !c.pass) throw new Error('Type the ERP address, user name and password first, then press Save.'); return c; };
async function sess() {
  const c = cfgOk();
  if (SESS && SESS.at > Date.now() - 4 * 60e3 && SESS.key === c.url + '|' + c.user + '|' + c.pass) return SESS.s;
  const s = await erpweb.connect(c); SESS = { s, at: Date.now(), key: c.url + '|' + c.user + '|' + c.pass }; return s;
}
let chain = Promise.resolve();   // the ERP shows one company at a time per login: one job at a time, each switches to its own company first
const scoped = (co, fn) => { const run = async () => { const s = await sess(); if (co) await s.go('/company/' + co); return fn(s); }; const r = chain.then(run, run); chain = r.catch(() => {}); return r; };
async function test() {
  const c = box();
  try { cfgOk(); SESS = null; const co = await scoped(null, s => erpweb.companies(s));
    c.companies = co.map(x => ({ id: x.id, name: x.fullName || x.name, code: x.code, gst: x.gst || '', ntn: x.ntn || '', detailed: !!x.detailed, hasLogo: !!x.logo }));
    c.tested = Date.now(); c.testErr = ''; store.save(); return { ok: true, ...view() };
  } catch (e) { c.testErr = e.message; c.tested = null; store.save(); throw e; }
}

// ---- quotations ----
async function refreshQuotes() {
  if (busy) return busy;
  return busy = (async () => {
    const c = box();
    try {
      const old = new Map(quotes().map(q => [q.co + ':' + q.id, q])), out = [], seen = new Set(); let n = 0;
      const s0 = await scoped(null, async s => erpweb.companyIds(s)), ids = s0.length ? s0 : [''];
      for (const co of ids) await scoped(co, async s => {
        const list = await erpweb.quotesList(s);
        for (const r of list) {
          if (seen.has(r.id)) continue; seen.add(r.id);   // a quotation is one record even when the ERP lists it under every company
          const o = old.get(co + ':' + r.id);
          if (o && o.detail && o.total === r.total && o.status === r.status && o.subject === r.subject && o.party === r.party && o.date === r.date) { out.push(o); continue; }   // unchanged: keep what was read before
          let d = null; if (n < 300) { n++; try { d = await erpweb.quoteDetail(s, r.id); } catch { d = null; } }
          out.push({ ...(o || {}), ...r, co, uid: co + ':' + r.id, detail: d || (o && o.detail) || null, sent: (o && o.sent) || [], readAt: Date.now() });
        }
      });
      store.db.erpQuotes = out.sort((a, b) => (+b.number || 0) - (+a.number || 0));
      c.quotesAt = Date.now(); c.quotesErr = ''; store.save(); return { count: out.length };
    } catch (e) { c.quotesErr = e.message; store.save(); throw e; }
    finally { busy = null; }
  })();
}
const normN = x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// the desk company (the one you chose for this ERP customer in Integrations) a quotation was made for, and the ERP company that made it
function quoteWho(q) {
  let desk = '', cu = [];
  try { cu = require('./erpmap').view().customers || []; } catch {}
  const p = normN(q.party); if (p) { const hit = cu.find(c => normN(c.name) === p) || cu.find(c => normN(c.name).length > 3 && (p.includes(normN(c.name)) || normN(c.name).includes(p))); if (hit) desk = hit.sheetName || ''; }
  const co = (box().companies || []).find(c => String(c.id) === String(q.co));
  return { company: desk, erpCompany: co ? co.name : '' };
}
function markSent(id, b) { const q = getQuote(id); if (!q) throw new Error('Quotation not found.'); q.sent = (q.sent || []).concat([{ via: 'email', to: clip(b.to, 300), by: clip(b.by, 80), at: Date.now() }]).slice(-30); store.save(); return { ok: true }; }
const listQuotes = () => quotes().map(q => ({ ...quoteWho(q), id: q.uid || q.id, number: q.number, date: q.date, party: q.party, subject: q.subject, valid: q.valid, total: q.total, status: q.status, void: !!q.void, lines: q.detail ? q.detail.lines.length : null, email: q.detail ? q.detail.email : '', phone: q.detail ? q.detail.phone : '', sent: q.sent || [] }));
const getQuote = id => quotes().find(q => (q.uid || q.id) === String(id)) || quotes().find(q => q.id === String(id)) || null;
async function pdf(id) { const q = getQuote(id); if (!q) throw new Error('Quotation not found. Press "Read quotations" first.'); const buf = await scoped(q.co, s => erpweb.quotePdf(s, q.id)); return { buf, name: ('Quotation ' + q.number + (q.party ? ' ' + q.party : '') + '.pdf').replace(/[^A-Za-z0-9 ._-]+/g, ' ').replace(/\s+/g, ' ').trim() }; }
async function mail(id, b) {
  const reports = require('./reports'), to = String(b.to || '').split(/[,;\s]+/).filter(x => /@/.test(x)); if (!to.length) throw new Error('Type the e-mail address to send to.');
  const q = getQuote(id), { buf, name } = await pdf(id), cc = String(b.cc || '').split(/[,;\s]+/).filter(x => /@/.test(x));
  const subject = clip(b.subject, 300) || `Quotation ${q.number}${q.subject ? ' - ' + q.subject : ''}`, text = clip(b.text, 8000) || `Dear ${q.party || 'Sir / Madam'},\n\nPlease find our quotation ${q.number} attached.\n\nRegards`;
  await reports.sendMail({ to, cc, subject, text, attachments: [{ filename: name, content: buf, type: 'application/pdf' }] });
  q.sent = (q.sent || []).concat([{ via: 'email', to: to.join(', '), by: clip(b.by, 80), at: Date.now() }]).slice(-30); store.save(); return { ok: true, to };
}

// the ERP's own printed bill / DC for an invoice (exact ERP design): by DC no
async function erpDoc(dc, kind) {
  const hit = (store.db.erpInv || {})[String(dc).replace(/\s/g, '')]; if (!hit) throw new Error('This DC was not read from the ERP as an invoice, so the ERP has no printout for it.');
  const buf = await scoped(hit[1], async s => { const r = await s.go('/invoices/' + hit[0] + (kind === 'dc' ? '/dc.pdf' : '.pdf')); if (r.buf.toString('latin1', 0, 4) !== '%PDF') throw new Error('The ERP did not give a PDF (error ' + r.status + ').'); return r.buf; });
  return { buf, name: (kind === 'dc' ? 'DC ' : 'Bill ') + dc + '.pdf' };
}
const hasDoc = dc => !!(store.db.erpInv || {})[String(dc).replace(/\s/g, '')];

// ---- letterhead + theme ----
async function importLetterheads(only) {
  const letterhead = require('./letterhead'), qt = require('./quotes'), cos = await scoped(null, s => erpweb.companies(s));
  if (!cos.length) throw new Error('No companies were found in the ERP (it may have only one company, or the user cannot see the company list).');
  const res = []; const lh = letterhead.list(), co = qt.companyList();
  const dup = n => cos.filter(x => (x.fullName || x.name).toLowerCase().replace(/[^a-z0-9]/g, '') === n.toLowerCase().replace(/[^a-z0-9]/g, '')).length > 1;
  const seenName = new Set();
  for (const c of cos) {
    if (only && only.length && !only.includes(c.id)) continue;
    const base = c.fullName || c.name, name = dup(base) && c.code ? `${base} (${c.code})` : base, label = 'ERP: ' + name;   // two companies can have (almost) the same name: the code tells them apart
    const first = !seenName.has(base.toLowerCase().replace(/[^a-z0-9]/g, '')); seenName.add(base.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const body = { label, name: base.toUpperCase(), address: c.address || '', ntn: c.ntn || '', gst: c.gst || '', phone: c.phone || '', extra: [c.email, c.website].filter(Boolean).join('   '), bank: c.bank || '', billNote: c.note || '', logo: c.logo || undefined };
    const ex = lh.find(p => p.label === label); const row = letterhead.save(ex ? ex.id : null, { ...body, match: ex ? ex.match : '' });   // a second company with the same name gets no automatic "used for" name: set it in Letterheads
    // the quotation company of the same name (JPEG logos only: PNG logos stay on the bill / DC letterhead)
    const jpeg = c.logo && /^data:image\/jpe?g/i.test(c.logo) ? c.logo : '';
    const qc = co.find(x => x.name.toLowerCase().replace(/[^a-z0-9]/g, '') === name.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const head = { company: base, address: c.address || '', lines: [c.phone && 'Tel: ' + c.phone, c.email, c.ntn && 'NTN: ' + c.ntn, c.gst && 'GST: ' + c.gst].filter(Boolean).join('\n'), ...(jpeg ? { logo: jpeg } : {}) };
    try { qt.saveCompany(qc ? qc.id : null, { name, email: c.email || '', phone: c.phone || '', head: { ...(qc && qc.head ? qc.head : {}), ...head } }); } catch { /* quotation company is optional */ }
    (box().lhByCo = box().lhByCo || {})[c.id] = row.id;
    res.push({ id: c.id, name, letterhead: row.id, logo: c.logo ? (jpeg ? 'logo imported' : 'logo on bill/DC letterhead only') : 'no logo', detailed: !!c.detailed });
  }
  box().lhAt = Date.now(); store.save(); relink(); return { imported: res };
}

// every ERP company prints on its own letterhead: the customers read from that ERP company (and the desk companies they are tied to) are added to the letterhead's "used for" list
function relink() {
  try {
    const letterhead = require('./letterhead'), scopes = require('./erpweb').scopes(), by = box().lhByCo || {}; if (!scopes.length) return 0;
    const inv = {}; for (const [dc, v] of require('./erpweb').invIds()) inv[dc] = [v.id, v.co]; store.db.erpInv = inv;
    const view = require('./erpmap').view(), deskOf = new Map((view.customers || []).map(c => [c.name, c.sheetName || '']));
    const all = letterhead.list(); let n = 0;
    for (const sc of scopes) {
      const lh = all.find(p => p.id === by[sc.id]); if (!lh) continue;
      const have = new Set(String(lh.match || '').split(/[,\n;]+/).map(x => x.trim()).filter(Boolean)), low = new Set([...have].map(x => x.toLowerCase()));
      for (const c of sc.customers || []) for (const nm of [c, deskOf.get(c)]) if (nm && !low.has(nm.toLowerCase())) { have.add(nm); low.add(nm.toLowerCase()); }
      const m = [...have].join(', ').slice(0, 590); if (m !== lh.match) { letterhead.save(lh.id, { ...lh, match: m }); n++; }
    }
    return n;
  } catch { return 0; }
}

// ---- invoices as DCs: the same login becomes a "DC items sync" source ----
const trackId = () => { try { return require('./itemidx').erpwebIds()[0] || ''; } catch { return ''; } };
function trackInvoices() {
  const c = cfgOk(), itemidx = require('./itemidx'), cur = itemidx.source(trackId());
  const s = itemidx.saveSource(cur ? cur.id : null, { name: cur ? cur.name : 'ERP invoices', kind: 'erpweb', url: c.url, user: c.user, pass: c.pass, sinceDays: (cur && cur.sinceDays) || 180, minutes: 15 });
  return { ok: true, id: s.id, created: !cur };
}

function schedule() { clearInterval(timer); timer = null; const c = box(); if (c.auto === false || !c.url || !c.user || !c.pass) return; timer = setInterval(() => refreshQuotes().catch(() => {}), Math.max(5, c.minutes || 30) * 60e3); if (timer.unref) timer.unref(); }
function start() { schedule(); const c = box(); if (c.url && c.pass && c.auto !== false) setTimeout(() => refreshQuotes().catch(() => {}), 20e3).unref(); }
module.exports = { markSent, erpDoc, hasDoc, relink, view, save, test, refreshQuotes, listQuotes, getQuote, pdf, mail, importLetterheads, trackInvoices, start };
