// Health log: writes one line every 15 s (and every error / stop) to data/health.log, so that after a crash we can see WHY.
// It shows memory, how long the app was frozen (event-loop lag), the size of db.json and how long the last save took.
// It never changes how the app works.
const fs = require('fs'), path = require('path'), v8 = require('v8');
const cfg = require('./config');
const FILE = path.join(path.dirname(cfg.dataFile), 'health.log'), MB = n => Math.round(n / 1048576);
const ts = () => new Date().toISOString().replace('T', ' ').slice(0, 19);
function put(line) {
  try { fs.appendFileSync(FILE, `${ts()} ${line}\n`); const st = fs.statSync(FILE); if (st.size > 1.5e6) { const t = fs.readFileSync(FILE, 'utf8'); fs.writeFileSync(FILE, t.slice(t.length - 700000)); } } catch {}
  console.log('[health] ' + line);
}
const rd = f => { try { return fs.readFileSync(f, 'utf8').trim(); } catch { return ''; } };
function memInfo() { const t = rd('/proc/meminfo'), g = k => { const x = new RegExp(k + ':\\s+(\\d+)').exec(t); return x ? Math.round(+x[1] / 1024) : 0; }; return g('MemTotal') ? `${g('MemAvailable')} of ${g('MemTotal')} MB` : 'n/a'; }
function boot() {
  const lim = rd('/sys/fs/cgroup/memory.max') || rd('/sys/fs/cgroup/memory/memory.limit_in_bytes'), ev = rd('/sys/fs/cgroup/memory.events').replace(/\n/g, ' ');
  put(`BOOT node ${process.version} | container memory limit: ${/^\d+$/.test(lim) && +lim < 1e13 ? MB(+lim) + ' MB' : 'none'} | V8 heap limit: ${MB(v8.getHeapStatistics().heap_size_limit)} MB | memory events since container start: ${ev || 'n/a'} | NAS RAM free ${memInfo()}`);
}

// ---- what froze the app? ----
// A small CPU profiler runs all the time (about 1 % cost). When the app was frozen for more than 3 s, the functions that used the time are written to the log,
// so the line tells us the exact file and function (for example "lib/itemidx.js readSource 98 s").
let ses = null;
function profStart() { try { const inspector = require('inspector'); ses = new inspector.Session(); ses.connect(); ses.post('Profiler.enable'); ses.post('Profiler.setSamplingInterval', { interval: 4000 }); ses.post('Profiler.start'); } catch (e) { ses = null; put('profiler not available: ' + e.message); } }
function profCycle(lag) {
  if (!ses) return;
  ses.post('Profiler.stop', (err, res) => {
    try {
      if (!err && res && res.profile && lag > 3000) {
        const pr = res.profile, nodes = new Map(), parent = new Map();
        for (const n of pr.nodes) { nodes.set(n.id, n); for (const c of n.children || []) parent.set(c, n.id); }
        const self = new Map(), incl = new Map(), name = n => { const f = n.callFrame, u = String(f.url || '').replace(/^.*\/app\//, ''); return `${u || '(native)'}:${f.lineNumber + 1} ${f.functionName || '(anonymous)'}`; };
        pr.samples.forEach((id, i) => {
          const dt = (pr.timeDeltas[i] || 0) / 1e6, n = nodes.get(id); if (!n) return;
          const k = name(n); self.set(k, (self.get(k) || 0) + dt);
          const seen = new Set(); for (let c = id; c; c = parent.get(c)) { const nn = nodes.get(c), kk = name(nn); if (!/node:|\(program\)|\(idle\)|\(root\)/.test(kk) && /^(lib|server|public)/.test(kk) && !seen.has(kk)) { seen.add(kk); incl.set(kk, (incl.get(kk) || 0) + dt); } }
        });
        const top = (m, k) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, t]) => `${n} ${t.toFixed(1)}s`).join(' ; ');
        put(`FROZE ${Math.round(lag / 1000)} s. Time spent in (whole function): ${top(incl, 8)}`); put(`  busiest single functions: ${top(self, 5)}`);
      }
    } catch (e) { put('profiler read failed: ' + e.message); }
    try { ses.post('Profiler.start'); } catch {}
  });
}
function start(store) {
  profStart();
  let last = Date.now(), worst = 0, n = 0;
  setInterval(() => {
    const now = Date.now(), lag = Math.max(0, now - last - 15000); last = now; worst = Math.max(worst, lag); n++;
    const m = process.memoryUsage(), hs = v8.getHeapStatistics(); let dbMb = 0; try { dbMb = MB(fs.statSync(cfg.dataFile).size); } catch {}
    profCycle(lag); const hot = lag > 2000 || hs.used_heap_size / hs.heap_size_limit > 0.7, mi = memInfo();
    if (hot || n <= 40 || n % 4 === 0) { put(`${hot ? 'WARN ' : ''}rss ${MB(m.rss)} MB | heap ${MB(hs.used_heap_size)}/${MB(hs.heap_size_limit)} MB | buffers/native ${MB(m.external + m.arrayBuffers)} MB | NAS RAM free ${mi} | frozen ${lag} ms (worst ${worst}) | db.json ${dbMb} MB | cpu ${(process.cpuUsage().user / 1e6).toFixed(0)}s`); worst = 0; }
  }, 15000).unref();
}
process.on('uncaughtException', e => put('uncaughtException: ' + (e && e.stack || e)));
process.on('unhandledRejection', e => put('unhandledRejection: ' + (e && e.stack || e)));
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => put('STOPPED by signal ' + sig + ' (the NAS / Docker asked it to stop)'));
process.on('exit', c => put('EXIT code ' + c));
boot();
module.exports = { start, put };
