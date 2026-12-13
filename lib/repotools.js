// GitHub tools: paste a public GitHub link; the desk reads its description and README and the AI explains what it can do for the desk,
// what it needs and the exact steps for the ADMIN to install it. Nothing from a repo is ever downloaded or run automatically
// (running unknown code on the server would be a security risk).
const store = require('./store');
const L = () => (store.db.repoTools = store.db.repoTools || []);
const GH = { 'Accept': 'application/vnd.github+json', 'User-Agent': 'WhatsApp-Desk' };
function parse(u) { const m = /github\.com[/:]([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/i.exec(String(u || '').trim()); if (!m) throw new Error('Paste a link like https://github.com/owner/repo'); return { owner: m[1], repo: m[2] }; }
async function add(url, { provider } = {}) {
  const { owner, repo } = parse(url), id = `${owner}/${repo}`;
  const r = await fetch(`https://api.github.com/repos/${id}`, { headers: GH, signal: AbortSignal.timeout(25000) }); if (r.status === 404) throw new Error('That repository was not found (or it is private).'); if (!r.ok) throw new Error('GitHub answered ' + r.status + ' (try again in a few minutes).');
  const j = await r.json(); let readme = ''; try { const rr = await fetch(`https://api.github.com/repos/${id}/readme`, { headers: { ...GH, Accept: 'application/vnd.github.raw' }, signal: AbortSignal.timeout(25000) }); if (rr.ok) readme = (await rr.text()).slice(0, 9000); } catch {}
  const sys = 'You evaluate an open-source GitHub project for the owner of a small business whose "WhatsApp Desk" web app (Node.js, no dependencies, may run on a NAS) makes daily anime-style promo videos from products (stills, 2D puppet animation, ffmpeg, optional text-to-speech). Reply with ONE JSON object only. Keys: what (1-2 sentences, plain words), useful_for (array of any of: animation, voice, lipsync, video, images, music, other), fit (one of: easy, needs-install, needs-gpu, not-useful), steps (array of at most 6 short install/use steps for the admin, copy-pasteable commands where sure; never invent commands that are not in the README), needs (short string: e.g. "Python 3.10, 8 GB GPU"), risks (short string: licence, size, maturity), verdict (1 sentence). Use ONLY the facts given. If unsure, say so.';
  const t = await require('./freebudget').text(sys, `Repo: ${id}\nDescription: ${j.description || ''}\nLanguage: ${j.language || ''}  Stars: ${j.stargazers_count}  License: ${(j.license && j.license.spdx_id) || 'none listed'}  Last push: ${j.pushed_at}\nREADME:\n${readme}`, { provider, maxTokens: 900, timeout: 60000 });
  const m = t && /\{[\s\S]*\}/.exec(t); let a = {}; try { a = m ? JSON.parse(m[0]) : {}; } catch {}
  const arr = x => (Array.isArray(x) ? x : []).map(v => String(v).slice(0, 300)).slice(0, 6);
  const rec = { id, url: j.html_url, desc: String(j.description || '').slice(0, 300), stars: j.stargazers_count, license: (j.license && j.license.spdx_id) || '', pushed: j.pushed_at, what: String(a.what || '').slice(0, 400), usefulFor: arr(a.useful_for), fit: ['easy', 'needs-install', 'needs-gpu', 'not-useful'].includes(a.fit) ? a.fit : 'needs-install', steps: arr(a.steps), needs: String(a.needs || '').slice(0, 200), risks: String(a.risks || '').slice(0, 300), verdict: String(a.verdict || '').slice(0, 300), at: Date.now() };
  const l = L().filter(x => x.id !== id); l.unshift(rec); store.db.repoTools = l.slice(0, 20); store.save(); return rec;
}
const list = () => L();
function remove(id) { store.db.repoTools = L().filter(x => x.id !== id); store.save(); return list(); }
module.exports = { add, list, remove, parse };
