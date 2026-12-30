// MARKETING AGENT: the desk's own "CMO". It reads a library of 53 marketing playbooks (MIT licence, Corey Haines "marketingskills", copied unchanged into /marketing-skills),
// picks the right playbook(s) for your request, adds your shop's brief + product facts + what the team has learned, and writes the answer with the free AI credit.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const store = require('./store');
const ROOT = path.join(__dirname, '..', 'marketing-skills', 'skills');
const fb = () => require('./freebudget'), social = () => require('./social');
const CATS = { 'SEO & content': 'seo-audit ai-seo site-architecture programmatic-seo schema content-strategy aso link-building directory-submissions', 'Conversion (CRO)': 'cro signup onboarding popups paywalls', 'Copy & content': 'copywriting copy-editing cold-email emails social video image sms', 'Paid & measurement': 'ads ad-creative ab-testing analytics conversion-tracking attribution', 'Growth & retention': 'referrals free-tools churn-prevention community-marketing lead-magnets co-marketing events influencer-marketing public-relations', 'Sales & launch': 'revops sales-enablement launch pricing offers competitors competitor-profiling prospecting', 'Strategy': 'marketing-plan marketing-ideas marketing-psychology customer-research reverse-engineer-marketing marketing-council marketing-loops product-marketing' };
const catOf = n => Object.keys(CATS).find(c => CATS[c].split(' ').includes(n)) || 'Other';
let LIB = null;
function load() {
  if (LIB) return LIB; LIB = {}; let dirs = []; try { dirs = fs.readdirSync(ROOT); } catch { return LIB; }
  for (const n of dirs) { try {
    const raw = fs.readFileSync(path.join(ROOT, n, 'SKILL.md'), 'utf8'), m = /^---\n([\s\S]*?)\n---\n?/.exec(raw), head = m ? m[1] : '', body = m ? raw.slice(m[0].length) : raw;
    const d = /^description:\s*"?([\s\S]*?)"?\s*$/m.exec(head.split('\nmetadata:')[0]); let refs = []; try { refs = fs.readdirSync(path.join(ROOT, n, 'references')).filter(f => f.endsWith('.md')); } catch {}
    LIB[n] = { name: n, title: n.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), description: (d ? d[1] : '').replace(/\\"/g, '"').replace(/\s+/g, ' ').trim(), cat: catOf(n), body, refs };
  } catch {} } return LIB;
}
const list = () => Object.values(load()).map(s => ({ name: s.name, title: s.title, description: s.description, cat: s.cat, refs: s.refs.length })).sort((a, b) => a.cat.localeCompare(b.cat) || a.name.localeCompare(b.name));
const get = n => { const s = load()[n]; if (!s) throw new Error('Unknown playbook.'); return { name: s.name, title: s.title, description: s.description, cat: s.cat, body: s.body, refs: s.refs }; };
const words = t => String(t || '').toLowerCase().match(/[a-z0-9]{3,}/g) || [];
const STOP = new Set('the and for with that this you your want when how what are can from our have make get use help need about into'.split(' '));
function scoreSkills(task) {
  const w = words(task).filter(x => !STOP.has(x)), out = [];
  for (const s of Object.values(load())) { const hay = (s.name.replace(/-/g, ' ') + ' ' + s.description).toLowerCase(); let sc = 0; for (const x of w) { if (s.name.includes(x)) sc += 4; if (hay.includes(x)) sc += 1; } out.push([s.name, sc]); }
  return out.sort((a, b) => b[1] - a[1]);
}
async function route(task, picked) {
  const L = load(); if (picked && L[picked]) return [picked];
  let names = []; const ranked = scoreSkills(task);
  try { const short = Object.values(L).map(s => `${s.name}: ${s.description.slice(0, 110)}`).join('\n'); const t = await fb().text('Pick the 1 or 2 marketing playbooks that best fit the request. Reply with ONE JSON object only: {"skills":["name","name"]}. Names must come from the list.', `Request: ${task}\n\nPlaybooks:\n${short}`, { maxTokens: 120, timeout: 40000 }); const m = /\{[\s\S]*\}/.exec(t || ''); names = (JSON.parse(m[0]).skills || []).filter(n => L[n]).slice(0, 2); } catch {}
  if (!names.length) names = ranked.filter(r => r[1] > 0).slice(0, 2).map(r => r[0]); if (!names.length) names = ['marketing-ideas'];
  return names;
}
function refExcerpt(s, task, n) {
  if (!n || !s.refs.length) return ''; const w = words(task).filter(x => !STOP.has(x)); let best = null, bs = 0;
  for (const f of s.refs) { const sc = w.reduce((a, x) => a + (f.toLowerCase().includes(x) ? 3 : 0), 0); if (sc > bs) { bs = sc; best = f; } }
  if (!best) return ''; try { return `\n\n--- reference: ${best} ---\n` + fs.readFileSync(path.join(ROOT, s.name, 'references', best), 'utf8').slice(0, n); } catch { return ''; }
}
const trim = (t, n) => t.length > n ? t.slice(0, n) + '\n…(playbook trimmed to fit the AI)…' : t;
const excerpt = (name, n = 2500) => { const s = load()[name]; return s ? trim(s.body, n) : ''; };

// ---------- the shop brief (what every playbook reads first)
const D = () => (store.db.mkagent = store.db.mkagent || { brief: '', briefAt: 0, history: [] });
function shopFacts(productId) {
  const sp = social(), prods = sp._products(), pub = prods.filter(p => !sp.isPrivate(p)); const cats = {}; for (const p of pub) for (const c of (p.cats || []).slice(0, 2)) cats[c] = (cats[c] || 0) + 1;
  let t = `Shop: ${(sp._S().site) || 'A.H. Enterprises online shop'} (Pakistan, prices in PKR, orders via website and WhatsApp). Products promoted: ${pub.length}. Top categories: ${Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0] + ' (' + x[1] + ')').join(', ') || 'n/a'}.`;
  try { const mk = store.db.marketing || {}; const mem = require('./mktgrowth').memSummary(mk); if (mem) t += `\nWhat the AI team learned from real results:\n${mem}`; const tr = (mk.track || []).slice(-1)[0]; if (tr) t += `\nGoogle (30 days): ${tr.impr} impressions, ${tr.clicks} clicks, ${tr.p1} products on page 1, ${tr.orders} orders.`; } catch {}
  if (productId) { const p = prods.find(x => x.id === +productId); if (p) { if (sp.isPrivate(p)) throw new Error('Private items are never promoted.'); t += `\n\nPRODUCT: ${p.name} · price ${p.priceText || p.price || 'n/a'} · categories ${(p.cats || []).join(', ')} · link ${p.url || ''}\nSEO title: ${(p.seo || {}).title || ''}\nSEO description: ${((p.seo || {}).desc || (p.seo || {}).description || '').slice(0, 500)}\nKeywords: ${((p.seo || {}).keywords || []).slice(0, 10).join(', ')}`; } }
  return t;
}
async function draftBrief() {
  const s = get('product-marketing'), facts = shopFacts();
  const t = await fb().text(`You write the shop's product-marketing context document, following this playbook. Use ONLY the facts given; for anything unknown write "TODO: ask the owner" instead of inventing it. Output the finished document in Markdown, no preface.\n\n${trim(s.body, 9000)}`, facts, { maxTokens: 2500, timeout: 120000 });
  if (!t) throw new Error('No AI available. Connect the free Gemini key (or the local AI on your PC).'); const d = D(); d.brief = t.trim(); d.briefAt = Date.now(); store.save(); return d.brief;
}
function setBrief(t) { const d = D(); d.brief = String(t || '').slice(0, 20000); d.briefAt = Date.now(); store.save(); return d.brief; }

// ---------- run
async function run({ task, skill, productId } = {}) {
  task = String(task || '').trim().slice(0, 4000); if (!task) throw new Error('Tell the agent what you need.');
  const d = D(), local = (() => { try { const k = require('./ai').keyStatus(); return !(k.gemini || k.anthropic) && k.local; } catch { return false; } })(), L = load();
  const names = await route(task, skill), per = local ? 4500 : Math.floor(24000 / names.length), refN = local ? 0 : 6000;
  const playbooks = names.map(n => `=== PLAYBOOK: ${L[n].title} ===\n${trim(L[n].body, per)}${refExcerpt(L[n], task, refN)}`).join('\n\n');
  const sys = `You are the AI Chief Marketing Officer of a small Pakistani online shop. Follow the playbook(s) below. The shop brief and facts are given to you: do NOT ask to read files or run tools, and ask a question only when you truly cannot proceed (prefer to state your assumptions at the end). Write for Pakistan: PKR, WhatsApp ordering, simple English (Roman Urdu only if asked). Be concrete and ready to use. Never invent statistics, reviews, testimonials, discounts, certifications or competitor data; mark unknowns as assumptions. Never promote private/intimate items and never use existing film, anime or game characters. Finish with "Next 3 actions".\n\n${playbooks}`;
  const usr = `${d.brief ? 'SHOP BRIEF:\n' + d.brief.slice(0, 7000) + '\n\n' : ''}FACTS:\n${shopFacts(productId)}\n\nREQUEST:\n${task}`;
  let out; try { out = await fb().text(sys, usr, { maxTokens: local ? 1500 : 3500, timeout: 180000 }); } catch (e) { throw new Error(e.message || 'The AI did not answer.'); }
  if (!out) throw new Error('No AI available. Connect the free Gemini key (or the local AI on your PC).');
  const rec = { id: 'a_' + crypto.randomBytes(4).toString('hex'), at: Date.now(), task, skills: names, productId: productId || null, output: out.trim() }; d.history = [rec, ...d.history].slice(0, 40); store.save(); return rec;
}
const status = () => { const d = D(); return { skills: list(), cats: Object.keys(CATS), brief: d.brief, briefAt: d.briefAt, history: d.history.slice(0, 15), count: Object.keys(load()).length }; };
function context(productId) { const d = D(), local = (() => { try { const k = require('./ai').keyStatus(); return !(k.gemini || k.anthropic) && k.local; } catch { return false; } })(); return { local, brief: d.brief || '', facts: shopFacts(productId) }; }
const RULES = 'The shop brief and facts are given to you: do NOT ask to read files or run tools, and ask a question only when you truly cannot proceed (prefer to state assumptions at the end). Write for a small Pakistani online shop: PKR, WhatsApp ordering, simple English (Roman Urdu only if asked). Be concrete and ready to use. Never invent statistics, reviews, testimonials, discounts, certifications or competitor data; mark unknowns as assumptions. Never promote private/intimate items and never use existing film, anime or game characters. Finish with "Next 3 actions".';
module.exports = { context, RULES, trim, load, status, get, run, draftBrief, setBrief, excerpt, list };
