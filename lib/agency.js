// SPECIALIST TEAM: ~300 expert AI personalities from "The Agency" (MIT, Michael Sitarzewski). Pick one (or let the desk choose, or call a huddle of three) and give it a job.
// The repo is TRACKED: the desk checks GitHub once a day for a newer version and the "Update" button downloads it (only .md agent files are written, into data/agency-agents).
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const store = require('./store');
const BUNDLED = path.join(__dirname, '..', 'agency-agents'), UPDATED = path.join(__dirname, '..', 'data', 'agency-agents');
const REPO = 'msitarzewski/agency-agents', fb = () => require('./freebudget'), ms = () => require('./mskills');
const D = () => (store.db.agency = store.db.agency || { sha: '', at: 0, latest: '', latestAt: 0, checkedDay: '', error: '', history: [] });
let LIB = null;
const root = () => { try { if (fs.readdirSync(UPDATED).length) return UPDATED; } catch {} return BUNDLED; };
function parse(raw) { const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw); if (!m) return null; const h = {}; for (const l of m[1].split(/\r?\n/)) { const k = /^([a-z_]+):\s*(.*)$/.exec(l); if (k) h[k[1]] = k[2].replace(/^"(.*)"$/, '$1').trim(); } return { h, body: raw.slice(m[0].length) }; }
function load() {
  if (LIB) return LIB; LIB = {}; const R = root(); let divs = {}; try { divs = JSON.parse(fs.readFileSync(path.join(R, 'divisions.json'), 'utf8')).divisions; } catch { try { divs = JSON.parse(fs.readFileSync(path.join(BUNDLED, 'divisions.json'), 'utf8')).divisions; } catch {} }
  let ds = []; try { ds = fs.readdirSync(R).filter(d => fs.statSync(path.join(R, d)).isDirectory()); } catch {}
  for (const d of ds) { let fl = []; try { fl = fs.readdirSync(path.join(R, d)).filter(f => f.endsWith('.md')); } catch {} for (const f of fl) { try { const p = parse(fs.readFileSync(path.join(R, d, f), 'utf8')); if (!p || !p.h.name) continue; const id = d + '/' + f.replace(/\.md$/, ''); LIB[id] = { id, division: d, label: (divs[d] || {}).label || d, name: p.h.name, description: p.h.description || '', emoji: p.h.emoji || '🤖', vibe: p.h.vibe || '', body: p.body }; } catch {} } }
  return LIB;
}
const list = () => Object.values(load()).map(a => ({ id: a.id, name: a.name, division: a.division, label: a.label, emoji: a.emoji, vibe: a.vibe, description: a.description.slice(0, 220) })).sort((a, b) => a.label.localeCompare(b.label) || a.name.localeCompare(b.name));
const get = id => { const a = load()[id]; if (!a) throw new Error('Unknown specialist.'); return { ...a }; };
const words = t => String(t || '').toLowerCase().match(/[a-z0-9]{3,}/g) || [];
const STOP = new Set('the and for with that this you your want when how what are can from our have make get use help need about into'.split(' '));
const PREFER = { marketing: 3, 'paid-media': 3, sales: 2, design: 1, product: 1, support: 1, finance: 1, research: 1 };
async function route(task, n) {
  const L = load(), w = words(task).filter(x => !STOP.has(x)), sc = Object.values(L).map(a => { const hay = (a.name + ' ' + a.description + ' ' + a.vibe).toLowerCase(); let s = PREFER[a.division] || 0; for (const x of w) { if (a.name.toLowerCase().includes(x)) s += 4; if (hay.includes(x)) s += 1; } return [a.id, s]; }).sort((x, y) => y[1] - x[1]);
  try { const cand = sc.slice(0, 40).map(([id]) => `${id}: ${L[id].name} - ${L[id].description.slice(0, 90)}`).join('\n'); const t = await fb().text(`Pick the ${n} specialist(s) best suited. Reply with ONE JSON object only: {"agents":["id"]}. Ids must come from the list.`, `Job: ${task}\n\n${cand}`, { maxTokens: 120, timeout: 40000 }); const m = /\{[\s\S]*\}/.exec(t || ''), ids = (JSON.parse(m[0]).agents || []).filter(i => L[i]).slice(0, n); if (ids.length) return ids; } catch {}
  return sc.slice(0, n).map(x => x[0]);
}
async function run({ task, agent, productId, huddle, skill } = {}) {
  task = String(task || '').trim().slice(0, 4000); if (!task) throw new Error('Tell the specialist what you need.');
  const M = ms(), c = M.context(productId), L = load(); const ids = agent && L[agent] ? [agent] : await route(task, huddle ? 3 : 1);
  let pb = ''; if (skill) { try { const s = M.load()[skill]; if (s) pb = `\n\n=== PLAYBOOK: ${s.title} ===\n${M.trim(s.body, c.local ? 3000 : 9000)}`; } catch {} }
  const ctx = `${c.brief ? 'SHOP BRIEF:\n' + c.brief.slice(0, 5000) + '\n\n' : ''}FACTS:\n${c.facts}\n\nJOB:\n${task}`, per = c.local ? 4500 : 14000, parts = [];
  for (const id of ids) {
    const a = L[id], sys = `You are the specialist below. Stay in this role.\n\n=== ${a.emoji} ${a.name} ===\n${M.trim(a.body, per)}${pb}\n\n=== RULES FROM THE SHOP OWNER ===\n${M.RULES}${huddle ? ' Keep this answer under 350 words: it is one voice in a team huddle.' : ''}`;
    let out; try { out = await fb().text(sys, ctx, { maxTokens: huddle ? 900 : (c.local ? 1500 : 3500), timeout: 180000 }); } catch (e) { throw new Error(e.message || 'The AI did not answer.'); }
    if (!out) throw new Error('No AI available. Connect the free Gemini key (or the local AI on your PC).'); parts.push({ id, name: a.name, emoji: a.emoji, text: out.trim() });
  }
  let output = parts[0].text;
  if (huddle && parts.length > 1) { try { const t = await fb().text(`You are the shop's marketing lead. Merge the specialists' answers into ONE clear plan: where they agree, where they differ (pick one and say why), then "Next 3 actions". ${M.RULES}`, parts.map(p => `## ${p.name}\n${p.text}`).join('\n\n') + '\n\nJOB: ' + task, { maxTokens: 2200, timeout: 150000 }); if (t) output = t.trim() + '\n\n— — —\nSpecialists consulted:\n\n' + parts.map(p => `### ${p.emoji} ${p.name}\n${p.text}`).join('\n\n'); } catch { output = parts.map(p => `### ${p.emoji} ${p.name}\n${p.text}`).join('\n\n'); } }
  const st = store.db.mkagent = store.db.mkagent || { brief: '', briefAt: 0, history: [] };
  const rec = { id: 'a_' + crypto.randomBytes(4).toString('hex'), at: Date.now(), task, skills: skill ? [skill] : [], agents: parts.map(p => p.emoji + ' ' + p.name), productId: productId || null, output }; st.history = [rec, ...(st.history || [])].slice(0, 40); store.save(); return rec;
}

// ---------- tracking the GitHub repo
async function check() {
  const d = D(); try { const r = await fetch(`https://api.github.com/repos/${REPO}/commits/main`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'WhatsApp-Desk' }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('GitHub answered ' + r.status); const j = await r.json(); d.latest = String(j.sha || '').slice(0, 40); d.latestAt = Date.parse(j.commit && j.commit.committer && j.commit.committer.date) || Date.now(); d.error = ''; d.msg = String((j.commit && j.commit.message) || '').split('\n')[0].slice(0, 120); }
  catch (e) { d.error = 'Could not reach GitHub: ' + e.message; } d.checkedDay = new Date().toISOString().slice(0, 10); store.save(); return status();
}
function unzip(buf, onFile) {   // minimal zip reader (central directory, stored + deflate)
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; if (e < 0) throw new Error('Not a zip file.');
  const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) { if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Broken zip.'); const meth = buf.readUInt16LE(p + 10), csz = buf.readUInt32LE(p + 20), usz = buf.readUInt32LE(p + 24), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42), name = buf.slice(p + 46, p + 46 + nl).toString('utf8'); p += 46 + nl + xl + cl;
    if (name.endsWith('/') || usz > 2e6) continue; const ln = buf.readUInt16LE(off + 26), lx = buf.readUInt16LE(off + 28), data = buf.slice(off + 30 + ln + lx, off + 30 + ln + lx + csz); onFile(name, () => meth === 0 ? data : zlib.inflateRawSync(data)); }
}
function install(buf) {   // writes only division/agent.md files + divisions.json, into a fresh folder, then swaps it in
  const tmp = UPDATED + '.new-' + Date.now(); let count = 0, total = 0; fs.mkdirSync(tmp, { recursive: true });
  try { unzip(buf, (name, read) => { const rel = name.split('/').slice(1).join('/'); if (!(/^[a-z0-9-]+\/[A-Za-z0-9._-]+\.md$/.test(rel) || rel === 'divisions.json' || rel === 'LICENSE')) return; if (/^(integrations|examples|scripts|strategy)\//.test(rel)) return; const data = read(); total += data.length; if (total > 40e6) throw new Error('Too big.'); const f = path.join(tmp, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); if (rel.endsWith('.md')) count++; });
    if (count < 20) throw new Error('The download has too few agents (' + count + ').'); try { fs.rmSync(UPDATED + '.old', { recursive: true, force: true }); } catch {} try { fs.renameSync(UPDATED, UPDATED + '.old'); } catch {} fs.renameSync(tmp, UPDATED); LIB = null; return count; }
  catch (e) { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} throw e; }
}
async function update() {
  const d = D(); await check(); const r = await fetch(`https://codeload.github.com/${REPO}/zip/refs/heads/main`, { headers: { 'User-Agent': 'WhatsApp-Desk' }, signal: AbortSignal.timeout(120000) }); if (!r.ok) throw new Error('GitHub download failed (' + r.status + ').');
  const n = install(Buffer.from(await r.arrayBuffer())); d.sha = d.latest || d.sha; d.at = Date.now(); d.history = [{ at: d.at, sha: d.sha.slice(0, 7), n }, ...(d.history || [])].slice(0, 10); store.save(); return status();
}
function status() { const d = D(), l = load(); return { count: Object.keys(l).length, divisions: [...new Set(Object.values(l).map(a => a.label))], agents: list(), source: root() === UPDATED ? 'downloaded from GitHub' : 'bundled copy', repo: REPO, installedSha: d.sha ? d.sha.slice(0, 7) : '', installedAt: d.at, latestSha: d.latest ? d.latest.slice(0, 7) : '', latestAt: d.latestAt, msg: d.msg || '', newer: !!(d.latest && d.sha !== d.latest), error: d.error, history: d.history || [] }; }
let timer = null; function start() { clearInterval(timer); timer = setInterval(() => { const d = D(); if (d.checkedDay !== new Date().toISOString().slice(0, 10)) check().catch(() => {}); }, 3600000); }
module.exports = { status, get, run, check, update, start, _install: install };
