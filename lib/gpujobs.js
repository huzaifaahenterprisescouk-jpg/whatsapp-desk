// GPU worker queue. The desk (e.g. on Hostinger) cannot reach a PC behind a router, so the PC calls the desk instead:
// tools/gpu-worker/worker.js on the PC asks "any job?" (long poll), makes the clip with the PC's own graphics card (ComfyUI / any command)
// and uploads the MP4 back. The desk only queues jobs and waits. The worker signs in with its own token (never a person's password).
const crypto = require('crypto'), store = require('./store');
const jobs = new Map(); let seen = 0, workerInfo = '', workerCaps = ['clip'], waiters = [];
const S = () => (store.db.gpu = store.db.gpu || { token: '' });
const mk = () => 'gpu_' + crypto.randomBytes(24).toString('hex');
function newToken() { S().token = mk(); store.save(); return S().token; }
function keyOk(req) {
  const t = S().token; if (!t) return false; const h = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim() || String(req.headers['x-api-key'] || '').trim();
  const a = Buffer.from(h), b = Buffer.from(t); return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function touch(info, caps) { seen = Date.now(); if (info) workerInfo = String(info).slice(0, 80); if (caps) { const c = String(caps).split(',').map(x => x.trim()).filter(Boolean); if (c.length) workerCaps = c; } }
const can = k => online() && workerCaps.includes(k);   // what the connected PC says it can make: image, clip, voice, music, assemble
const online = () => Date.now() - seen < 45000;
function status() { let p = 0, r = 0; for (const j of jobs.values()) { if (j.state === 'pending') p++; else if (j.state === 'running') r++; } return { hasToken: !!S().token, online: online(), worker: online() ? workerInfo : '', caps: online() ? workerCaps : [], pending: p, running: r, lastSeen: seen }; }
// the desk side: queue a job and wait for the MP4 (rejects on failure / timeout)
function enqueue(spec, { wait = 20 * 60000 } = {}) {
  if (!S().token) return Promise.reject(new Error('No GPU worker token yet (Anime series → My PC graphics card → Create token).'));
  if (!online()) return Promise.reject(new Error('Your PC worker is not running (start tools/gpu-worker on the PC with the graphics card).'));
  const id = crypto.randomBytes(6).toString('hex');
  return new Promise((ok, fail) => {
    const j = { id, spec, state: 'pending', at: Date.now(), ok, fail, tm: null };
    j.tm = setTimeout(() => { jobs.delete(id); fail(new Error('The PC did not finish the job in ' + Math.round(wait / 60000) + ' minutes.')); }, wait);
    jobs.set(id, j); const ws = waiters; waiters = []; ws.forEach(w => w());
  });
}
function take(caps) {                                      // oldest pending job; a running one whose worker vanished (30 min) goes back to pending
  const now = Date.now(); for (const j of jobs.values()) if (j.state === 'running' && now - j.lease > 30 * 60000) j.state = 'pending';
  const j = [...jobs.values()].filter(x => x.state === 'pending' && (!caps || caps.includes(x.spec.kind || 'clip'))).sort((a, b) => a.at - b.at)[0]; if (!j) return null;
  j.state = 'running'; j.lease = now; return { id: j.id, ...j.spec };
}
function next(ms = 20000, caps) { return new Promise(res => { const t = take(caps); if (t) return res(t); let done = false; const w = () => { if (done) return; done = true; res(take(caps)); }; waiters.push(w); setTimeout(() => { if (done) return; done = true; waiters = waiters.filter(x => x !== w); res(null); }, ms); }); }
function setMeta(id, meta) { const j = jobs.get(id); if (j) j.meta = String(meta || '').slice(0, 3e6); }
function finish(id, buf) { const j = jobs.get(id); if (!j) throw new Error('Unknown or expired job'); clearTimeout(j.tm); jobs.delete(id); buf.meta = j.meta || ''; j.ok(buf); }
function failJob(id, msg) { const j = jobs.get(id); if (!j) return; clearTimeout(j.tm); jobs.delete(id); j.fail(new Error('PC worker: ' + String(msg || 'failed').slice(0, 200))); }
module.exports = { newToken, keyOk, touch, status, enqueue, next, finish, failJob, online, can, setMeta };
