#!/usr/bin/env node
// WhatsApp Desk - PC graphics-card worker. Run this on the PC that has the GPU (Node 18+, no packages needed).
// It connects OUT to your desk (Hostinger), takes anime clip jobs, makes them on this PC with ComfyUI (or any command) and uploads the MP4.
// Nothing on the PC is opened to the internet. Settings: worker.config.json next to this file, or environment variables.
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
let cfg = {}; try { cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'worker.config.json'), 'utf8')); } catch {}
const C = {
  desk: (process.env.DESK_URL || cfg.desk || '').replace(/\/+$/, ''), token: process.env.WORKER_TOKEN || cfg.token || '',
  backend: process.env.BACKEND || cfg.backend || 'comfy',                                  // comfy | command
  comfy: (process.env.COMFY_URL || cfg.comfy || 'http://127.0.0.1:8188').replace(/\/+$/, ''),
  workflow: process.env.WORKFLOW || cfg.workflow || path.join(__dirname, 'workflow.json'),   // ComfyUI "Save (API Format)" file with {{PLACEHOLDERS}}
  command: process.env.COMMAND || cfg.command || '',                                      // e.g.  python my_video.py   (gets PROMPT, SECONDS, WIDTH, HEIGHT, IMAGE_FILE, OUT_FILE in the environment)
  fps: +(process.env.FPS || cfg.fps || 16), maxMinutes: +(process.env.MAX_MIN || cfg.maxMinutes || 25),
};
if (!C.desk || !C.token) { console.error('Set "desk" (https://your-desk-address) and "token" in worker.config.json (see README.txt).'); process.exit(1); }
const H = { Authorization: 'Bearer ' + C.token, 'X-Worker': os.hostname() };
const sleep = ms => new Promise(r => setTimeout(r, ms)), log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);
const J = async (url, o = {}) => { const r = await fetch(url, o); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch {} if (!r.ok) throw new Error(`${r.status} ${(j.error || t).slice(0, 200)}`); return j; };

// ---- ComfyUI ----
async function comfyUpload(buf, name) {          // multipart upload of the first-frame picture
  const b = '----wd' + Date.now(), head = Buffer.from(`--${b}\r\nContent-Disposition: form-data; name="image"; filename="${name}"\r\nContent-Type: image/png\r\n\r\n`), tail = Buffer.from(`\r\n--${b}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--${b}--\r\n`);
  const j = await J(C.comfy + '/upload/image', { method: 'POST', headers: { 'Content-Type': 'multipart/form-data; boundary=' + b }, body: Buffer.concat([head, buf, tail]) }); return j.name || name;
}
async function viaComfy(job) {
  let wf = fs.readFileSync(C.workflow, 'utf8'); const img = job.image ? await comfyUpload(Buffer.from(job.image, 'base64'), `wd_${job.id}.png`) : '';
  const frames = Math.max(9, Math.round(job.seconds * C.fps) + 1), vals = { PROMPT: job.prompt, SECONDS: job.seconds, FRAMES: frames, FPS: C.fps, WIDTH: job.width, HEIGHT: job.height, SEED: job.seed, IMAGE: img };
  wf = wf.replace(/"\{\{(\w+)\}\}"|\{\{(\w+)\}\}/g, (m, a, b) => { const k = a || b, v = vals[k]; if (v === undefined) return m; return a ? JSON.stringify(v) : typeof v === 'number' ? String(v) : JSON.stringify(String(v)).slice(1, -1); });
  const sent = await J(C.comfy + '/prompt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: JSON.parse(wf), client_id: 'wd-worker' }) });
  const t0 = Date.now(); let out;
  while (!out) {
    if (Date.now() - t0 > C.maxMinutes * 60000) throw new Error('ComfyUI took too long');
    await sleep(3000); const h = (await J(`${C.comfy}/history/${sent.prompt_id}`))[sent.prompt_id]; if (!h) continue;
    if (h.status && h.status.status_str === 'error') throw new Error('ComfyUI reported an error (open its window to see which node)');
    if (!h.outputs || !Object.keys(h.outputs).length) { if (h.status && h.status.completed) throw new Error('ComfyUI finished without output'); continue; }
    for (const o of Object.values(h.outputs)) for (const k of ['gifs', 'videos', 'images']) for (const f of o[k] || []) if (!out && /\.(mp4|webm|mov|gif)$/i.test(f.filename)) out = f;
    if (!out) throw new Error('The workflow produced no video file: end it with a "Video Combine" / "Save Video" node.');
  }
  const r = await fetch(`${C.comfy}/view?filename=${encodeURIComponent(out.filename)}&subfolder=${encodeURIComponent(out.subfolder || '')}&type=${out.type || 'output'}`); if (!r.ok) throw new Error('Could not read the result from ComfyUI');
  return Buffer.from(await r.arrayBuffer());
}
// ---- any command (your own script) ----
function viaCommand(job) {
  return new Promise((ok, fail) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wdw-')), outF = path.join(dir, 'out.mp4'), imgF = path.join(dir, 'in.png'); if (job.image) fs.writeFileSync(imgF, Buffer.from(job.image, 'base64'));
    const p = spawn(C.command, { shell: true, env: { ...process.env, PROMPT: job.prompt, SECONDS: String(job.seconds), WIDTH: String(job.width), HEIGHT: String(job.height), SEED: String(job.seed), IMAGE_FILE: job.image ? imgF : '', OUT_FILE: outF }, stdio: 'inherit' });
    const tm = setTimeout(() => { p.kill(); fail(new Error('Your command took too long')); }, C.maxMinutes * 60000);
    p.on('exit', c => { clearTimeout(tm); try { if (c !== 0 || !fs.existsSync(outF)) return fail(new Error('Your command exited with ' + c + ' and made no OUT_FILE')); ok(fs.readFileSync(outF)); } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} } });
  });
}
async function loop() {
  log('Worker started. Desk:', C.desk, '· backend:', C.backend);
  for (;;) {
    try {
      const { job } = await J(C.desk + '/api/gpu/next', { headers: H });
      if (!job) continue;
      log('Job', job.id, `${job.seconds}s`, job.image ? '(with first frame)' : '(text only)', '-', job.prompt.slice(0, 70));
      try {
        const buf = C.backend === 'command' ? await viaCommand(job) : await viaComfy(job);
        await J(`${C.desk}/api/gpu/result/${job.id}`, { method: 'POST', headers: { ...H, 'Content-Type': 'video/mp4' }, body: buf }); log('Uploaded', job.id, Math.round(buf.length / 1024) + ' KB');
      } catch (e) { log('FAILED', job.id, e.message); await J(`${C.desk}/api/gpu/fail/${job.id}`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ error: e.message }) }).catch(() => {}); }
    } catch (e) { log('Desk not reachable / refused:', e.message, '- retrying in 10 s'); await sleep(10000); }
  }
}
loop();
