#!/usr/bin/env node
// WhatsApp Desk - PC graphics-card worker. Run this on the PC that has the GPU (Node 18+, no packages needed).
// It connects OUT to your desk (Hostinger), takes jobs, makes them on this PC and uploads the result. Nothing on the PC is opened to the internet.
// Jobs it can do (it tells the desk which ones are set up, so the desk only sends what works):
//   image    picture (character sheet, location, keyframe)   -> ComfyUI "image-workflow.json" or imageCommand
//   clip     animated shot from a keyframe                   -> ComfyUI "workflow.json" (Wan / LTX ...) or command
//   voice    one spoken line                                 -> voiceCommand  (Piper, Kokoro, edge-tts ... any text-to-speech)
//   music    a background score                              -> musicCommand  (ACE-Step, MusicGen ... any generator)
//   assemble the final film (titles, subtitles, SFX, music)  -> built in, needs ffmpeg on the PC
//   anim2d   2D cutout animation of a shot (needs Chrome/Edge)   anim3d  3D cartoon animation of a shot (needs Blender, free)
//   motion   product motion-graphics video, cut on the music's beat -> built in, needs ffmpeg + Playwright (npm install playwright)
// Settings: worker.config.json next to this file, or environment variables.
const fs = require('fs'), path = require('path'), os = require('os'), { spawn, spawnSync } = require('child_process');
let cfg = {}; try { cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'worker.config.json'), 'utf8')); } catch {}
const pick = (env, key, d) => (process.env[env] ? process.env[env] : (cfg[key] !== undefined && cfg[key] !== '' && cfg[key] !== null) ? cfg[key] : d);   // empty settings count as not set, so the built-in anime workflows are used
const C = {
  desk: String(pick('DESK_URL', 'desk', '')).replace(/\/+$/, ''), token: pick('WORKER_TOKEN', 'token', ''),
  backend: pick('BACKEND', 'backend', 'comfy'),                                              // video: comfy | command
  comfy: String(pick('COMFY_URL', 'comfy', 'http://127.0.0.1:8188')).replace(/\/+$/, ''),
  workflow: path.resolve(__dirname, pick('WORKFLOW', 'workflow', fs.existsSync(path.join(__dirname, 'workflow.json')) ? 'workflow.json' : 'workflows/ltx-video.json')),          // ComfyUI "Save (API Format)" for the VIDEO model, with {{PLACEHOLDERS}}
  imageWorkflow: path.resolve(__dirname, pick('IMAGE_WORKFLOW', 'imageWorkflow', fs.existsSync(path.join(__dirname, 'image-workflow.json')) ? 'image-workflow.json' : 'workflows/anime-image.json')),
  command: pick('COMMAND', 'command', ''), imageCommand: pick('IMAGE_COMMAND', 'imageCommand', ''), model3dCommand: pick('MODEL3D_COMMAND', 'model3dCommand', ''), voiceCommand: pick('VOICE_COMMAND', 'voiceCommand', ''), musicCommand: pick('MUSIC_COMMAND', 'musicCommand', ''),
  checkpoint: pick('CHECKPOINT', 'checkpoint', 'animagine-xl-3.1.safetensors'), ffmpeg: pick('FFMPEG', 'ffmpeg', 'ffmpeg'), font: pick('FONT', 'font', ''),
  fps: +pick('FPS', 'fps', 16), maxMinutes: +pick('MAX_MIN', 'maxMinutes', 25),
  ollama: pick('OLLAMA_URL', 'ollamaUrl', 'http://127.0.0.1:11434'), llmModel: pick('LLM_MODEL', 'llmModel', 'qwen2.5:7b'),   // free local language model (Ollama): the desk's AI can run on this PC
  imageEngine: pick('IMAGE_ENGINE', 'imageEngine', 'anime'), clipEngine: pick('CLIP_ENGINE', 'clipEngine', 'ltx'),     // anime = Animagine (keeps faces with IP-Adapter) | flux = Flux schnell (stronger backgrounds/lighting);  ltx = LTX-Video | wan = Wan 2.2
};
{ const bundled = (f, names) => new RegExp('workflows[\\\\/](' + names + ')\\.json$').test(f);          // pick the engine only when the workflow is one of the bundled ones (a workflow you wrote yourself is never replaced)
  if (C.imageEngine === 'flux' && bundled(C.imageWorkflow, 'anime-image|flux-image')) C.imageWorkflow = path.resolve(__dirname, 'workflows/flux-image.json');
  if (C.clipEngine === 'wan' && bundled(C.workflow, 'ltx-video|wan22-video')) C.workflow = path.resolve(__dirname, 'workflows/wan22-video.json'); }
if (!C.desk || !C.token) { console.error('Set "desk" (https://your-desk-address) and "token" in worker.config.json (see README.txt).'); process.exit(1); }
const H = { Authorization: 'Bearer ' + C.token, 'X-Worker': os.hostname() };
const sleep = ms => new Promise(r => setTimeout(r, ms)), log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);
const J = async (url, o = {}) => { const r = await fetch(url, o); const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch {} if (!r.ok) throw new Error(`${r.status} ${(j.error || t).slice(0, 200)}`); return j; };
const has = f => { try { return fs.existsSync(f); } catch { return false; } };
const haveFfmpeg = () => { try { return spawnSync(C.ffmpeg, ['-version'], { stdio: 'ignore' }).status === 0; } catch { return false; } };
const FONTS = ['C:/Windows/Fonts/arialbd.ttf', 'C:/Windows/Fonts/arial.ttf', '/Library/Fonts/Arial Bold.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/TTF/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'];
const font = () => (C.font && has(C.font) ? C.font : FONTS.find(has) || '');
function capabilities() {
  const c = [];
  if (has(C.imageWorkflow) || C.imageCommand) c.push('image');
  if (model3dCmd()) c.push('model3d');
  if (llmUp) c.push('llm');
  if (C.backend === 'command' ? C.command : has(C.workflow)) c.push('clip');
  if (C.voiceCommand) c.push('voice'); if (C.musicCommand) c.push('music'); if (haveFfmpeg()) { c.push('assemble'); try { if (require('./motion').available()) c.push('motion', 'anim2d', 'promo'); } catch {} try { if (require('./anim3d').available()) c.push('anim3d'); } catch {} }
  return c;
}

// ---- ComfyUI (pictures and video share this) ----
async function comfyUpload(buf, name) {
  const b = '----wd' + Date.now(), head = Buffer.from(`--${b}\r\nContent-Disposition: form-data; name="image"; filename="${name}"\r\nContent-Type: image/png\r\n\r\n`), tail = Buffer.from(`\r\n--${b}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--${b}--\r\n`);
  const j = await J(C.comfy + '/upload/image', { method: 'POST', headers: { 'Content-Type': 'multipart/form-data; boundary=' + b }, body: Buffer.concat([head, buf, tail]) }); return j.name || name;
}
async function comfyRun(file, vals, want) {                       // want: 'video' | 'image'
  let wf = fs.readFileSync(file, 'utf8');
  wf = wf.replace(/"\{\{(\w+)\}\}"|\{\{(\w+)\}\}/g, (m, a, b) => { const k = a || b, v = vals[k]; if (v === undefined) return m; return a ? JSON.stringify(v) : typeof v === 'number' ? String(v) : JSON.stringify(String(v)).slice(1, -1); });
  const left = wf.match(/\{\{(\w+)\}\}/); if (left) throw new Error(`The workflow still contains {{${left[1]}}} - it is not one of the names this worker fills in (see README.txt).`);
  const sent = await J(C.comfy + '/prompt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: JSON.parse(wf), client_id: 'wd-worker' }) });
  const t0 = Date.now(); let out; const re = want === 'image' ? /\.(png|jpe?g|webp)$/i : /\.(mp4|webm|mov|gif)$/i;
  while (!out) {
    if (Date.now() - t0 > C.maxMinutes * 60000) throw new Error('ComfyUI took too long');
    await sleep(2500); const h = (await J(`${C.comfy}/history/${sent.prompt_id}`))[sent.prompt_id]; if (!h) continue;
    if (h.status && h.status.status_str === 'error') throw new Error('ComfyUI reported an error (open its window to see which node)');
    if (!h.outputs || !Object.keys(h.outputs).length) { if (h.status && h.status.completed) throw new Error('ComfyUI finished without output'); continue; }
    for (const o of Object.values(h.outputs)) for (const k of ['gifs', 'videos', 'images']) for (const f of o[k] || []) if (!out && re.test(f.filename) && (want !== 'image' || f.type !== 'temp')) out = f;
    if (!out && want === 'video') {                                 // a workflow that saves the frames as pictures (Save Image): the worker makes the MP4 itself
      const fr = []; for (const o of Object.values(h.outputs)) for (const f of o.images || []) if (f.type !== 'temp' && /\.(png|jpe?g)$/i.test(f.filename)) fr.push(f);
      if (fr.length >= 4) return framesToMp4(fr, +vals.FPS || 16);
    }
    if (!out) throw new Error(want === 'image' ? 'The picture workflow produced no image: end it with a "Save Image" node.' : 'The workflow produced no video file: end it with a "Video Combine" / "Save Video" node.');
  }
  const r = await fetch(`${C.comfy}/view?filename=${encodeURIComponent(out.filename)}&subfolder=${encodeURIComponent(out.subfolder || '')}&type=${out.type || 'output'}`); if (!r.ok) throw new Error('Could not read the result from ComfyUI');
  return Buffer.from(await r.arrayBuffer());
}
async function framesToMp4(fr, fps) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wdf-'));
  try {
    for (let i = 0; i < fr.length; i++) { const f = fr[i], r = await fetch(`${C.comfy}/view?filename=${encodeURIComponent(f.filename)}&subfolder=${encodeURIComponent(f.subfolder || '')}&type=${f.type || 'output'}`); if (!r.ok) throw new Error('Could not read frame ' + (i + 1) + ' from ComfyUI'); fs.writeFileSync(path.join(dir, `f${String(i + 1).padStart(5, '0')}.png`), Buffer.from(await r.arrayBuffer())); }
    await new Promise((ok, no) => { const p = spawn(C.ffmpeg, ['-y', '-v', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%05d.png'), '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', path.join(dir, 'out.mp4')]); let e = ''; p.stderr.on('data', d => { e += d; }); p.on('error', no); p.on('close', code => (code === 0 ? ok() : no(new Error('ffmpeg: ' + e.trim().split('\n').pop())))); });
    return fs.readFileSync(path.join(dir, 'out.mp4'));
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} }
}
async function viaComfyClip(job) {
  const img = job.image ? await comfyUpload(Buffer.from(job.image, 'base64'), `wd_${job.id}.png`) : '';
  let frames = Math.max(9, Math.round(job.seconds * C.fps) + 1), W = job.width, H = job.height;
  try { if (/LTXVImgToVideo/.test(fs.readFileSync(C.workflow, 'utf8'))) { frames = Math.min(121, Math.max(25, Math.round((frames - 1) / 8) * 8 + 1)); W = Math.max(256, Math.round(W / 32) * 32); H = Math.max(256, Math.round(H / 32) * 32); } } catch {}   // LTX-Video wants 8n+1 frames and sizes in steps of 32
  let fps = C.fps;
  try { if (/Wan22ImageToVideoLatent/.test(fs.readFileSync(C.workflow, 'utf8'))) { fps = 24; frames = Math.min(121, Math.max(25, Math.round((Math.round(job.seconds * 24)) / 4) * 4 + 1)); W = Math.max(384, Math.round(W / 32) * 32); H = Math.max(384, Math.round(H / 32) * 32); } } catch {}   // Wan 2.2 (5B): 24 fps, 4n+1 frames, sizes in steps of 32
  return comfyRun(C.workflow, { PROMPT: job.prompt, SECONDS: job.seconds, FRAMES: frames, FPS: fps, WIDTH: W, HEIGHT: H, SEED: job.seed, IMAGE: img }, 'video');
}
let ipaOk = null;                                                      // is the IP-Adapter add-on installed in ComfyUI? (asked once, remembered)
function ipadapterReady() { return ipaOk !== false; }
async function checkIpadapter() { try { const r = await fetch(C.comfy + '/object_info/IPAdapterUnifiedLoader'); const t = await r.text(); ipaOk = r.ok && t.includes('IPAdapterUnifiedLoader'); } catch { ipaOk = null; } if (ipaOk === false) console.log('Note: the IP-Adapter add-on is not installed in ComfyUI - characters are kept similar by their text only. Run install-anime-engine.bat to add it.'); }
async function viaComfyImage(job) {
  if (ipaOk === null) await checkIpadapter();
  const refs = []; for (const [i, r] of (job.refs || []).slice(0, 3).entries()) refs[i] = await comfyUpload(Buffer.from(r, 'base64'), `wd_${job.id}_ref${i + 1}.png`);
  let wf = C.imageWorkflow;                                              // the bundled anime workflow: use the "keep the same face" version when character pictures were sent
  if (/workflows[\\/]anime-image\.json$/.test(wf) && refs.length) { const r = path.join(__dirname, 'workflows', `anime-image-ref${Math.min(2, refs.length)}.json`); if (fs.existsSync(r) && ipadapterReady()) wf = r; }
  const q = /flux-image\.json$/.test(wf) ? 16 : 8;                                        // Flux wants sizes in steps of 16
  const vals = { PROMPT: job.prompt, NEGATIVE: job.negative || '', WIDTH: Math.max(512, Math.round(job.width / q) * q), HEIGHT: Math.max(512, Math.round(job.height / q) * q), SEED: job.seed, CHECKPOINT: C.checkpoint, REF1: refs[0] || '', REF2: refs[1] || '', REF3: refs[2] || '' };
  try { return await comfyRun(wf, vals, 'image'); }
  catch (e) { if (wf === C.imageWorkflow) throw e; console.log('Same-face workflow failed (' + String(e.message).slice(0, 160) + ') - drawing without it.'); return comfyRun(C.imageWorkflow, vals, 'image'); }
}
// ---- any command (your own script) ----
function viaCommand(cmd, env, files, outName, ext) {
  return new Promise((ok, fail) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wdw-')), outF = path.join(dir, outName), e = { ...process.env, ...env, OUT_FILE: outF };
    for (const [k, b64] of Object.entries(files || {})) { if (!b64) continue; const f = path.join(dir, k.toLowerCase() + '.png'); fs.writeFileSync(f, Buffer.from(b64, 'base64')); e[k] = f; }
    const p = spawn(cmd, { shell: true, env: e, stdio: 'inherit' }), tm = setTimeout(() => { p.kill(); fail(new Error('Your command took too long')); }, C.maxMinutes * 60000);
    p.on('exit', c => { clearTimeout(tm); try { if (c !== 0 || !fs.existsSync(outF)) return fail(new Error('Your command exited with ' + c + ' and made no OUT_FILE')); ok(fs.readFileSync(outF)); } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} } });
  });
}
const S = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v == null ? '' : v)]));
function upscaleBuf(buf) {            // Studio quality: 1.5x Lanczos + gentle sharpening, done HERE on the PC so the server has no work
  return new Promise(ok => { try { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wdu-')), a = path.join(dir, 'a.png'), b = path.join(dir, 'b.png'); fs.writeFileSync(a, buf);
    const c = spawn(C.ffmpeg, ['-y', '-v', 'error', '-i', a, '-vf', 'scale=iw*1.5:ih*1.5:flags=lanczos,unsharp=5:5:0.6:5:5:0.0', b], { windowsHide: true }); c.on('error', () => ok(buf));
    c.on('exit', code => { let r = buf; try { if (code === 0 && fs.existsSync(b)) r = fs.readFileSync(b); fs.rmSync(dir, { recursive: true, force: true }); } catch {} ok(r); }); } catch { ok(buf); } });
}
// image -> real 3D model (.glb) of a product: your own command, or the bundled TripoSR add-on (install-3d-model.bat)
const model3dCmd = () => { if (C.model3dCommand) return C.model3dCommand; const py = path.join(__dirname, 'triposr', 'venv', 'Scripts', 'python.exe'); return fs.existsSync(py) ? `"${py}" "${path.join(__dirname, 'model3d-triposr.py')}"` : ''; };
const doModel3d = job => { const cmd = model3dCmd(); if (!cmd) throw new Error('No image-to-3D program is set up on this PC (run install-3d-model.bat in the worker folder).'); return viaCommand(cmd, S({ SEED: job.seed || 1 }), { IMAGE_FILE: job.image }, 'out.glb'); };
// ---- local language model through Ollama (https://ollama.com): the desk sends "llm" jobs here when no cloud AI is set or its free limit is used up ----
let llmUp = false;
async function checkLlm() { try { const r = await fetch(C.ollama + '/api/tags', { signal: AbortSignal.timeout(4000) }); const j = await r.json(); const want = String(C.llmModel).split(':')[0]; llmUp = r.ok && (j.models || []).some(m => String(m.name || m.model || '').startsWith(C.llmModel) || String(m.name || '').split(':')[0] === want); } catch { llmUp = false; } }
checkLlm(); setInterval(checkLlm, 20000);
const doLlm = async job => {
  const wantJson = /\bJSON\b/.test(String(job.system || '') + ' ' + String(job.user || ''));
  const r = await fetch(C.ollama + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20 * 60000), body: JSON.stringify({ model: C.llmModel, stream: false, ...(wantJson ? { format: 'json' } : {}), messages: [{ role: 'system', content: String(job.system || '') }, { role: 'user', content: String(job.user || '') }], options: { temperature: job.temperature === undefined ? 0.4 : job.temperature, num_predict: Math.min(8192, job.maxTokens || 700), num_ctx: 8192 } }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Ollama answered ' + r.status + ' (is the model "' + C.llmModel + '" installed? run install-local-ai.bat)');
  const t = ((j.message || {}).content || '').trim(); if (!t) throw new Error('The local AI returned nothing'); return Buffer.from(t, 'utf8');
};
const doImage0 = job => (has(C.imageWorkflow) ? viaComfyImage(job) : viaCommand(C.imageCommand, S({ PROMPT: job.prompt, NEGATIVE: job.negative, WIDTH: job.width, HEIGHT: job.height, SEED: job.seed }), { REF_FILE: (job.refs || [])[0] || '' }, 'out.png'));
const doImage = async job => { const b = await doImage0(job); return job.upscale ? upscaleBuf(b) : b; };
const doClip = job => (C.backend === 'command' ? viaCommand(C.command, S({ PROMPT: job.prompt, SECONDS: job.seconds, WIDTH: job.width, HEIGHT: job.height, SEED: job.seed }), job.image ? { IMAGE_FILE: job.image } : {}, 'out.mp4') : viaComfyClip(job));
const doVoice = job => viaCommand(C.voiceCommand, S({ TEXT: job.text, VOICE_NAME: (job.voice || {}).name, GENDER: (job.voice || {}).gender, TONE: (job.voice || {}).tone, LANG: job.lang, SEED: job.seed }), {}, 'out.wav');
const doMusic = job => viaCommand(C.musicCommand, S({ PROMPT: job.prompt, SECONDS: job.seconds, SEED: job.seed }), {}, 'out.wav');
// ---- the final film, finished here with this PC's ffmpeg ----
async function doAssemble(job) {
  const { assemble } = require('./assemble'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wda-')), out = path.join(dir, 'final.mp4');
  try {
    for (const f of job.files || []) { const r = await fetch(`${C.desk}/api/gpu/asset/${job.project}/${encodeURIComponent(f)}`, { headers: H }); if (!r.ok) throw new Error(`Could not download ${f} from the desk (${r.status})`); fs.writeFileSync(path.join(dir, f), Buffer.from(await r.arrayBuffer())); }
    const res = await assemble(job.edl, { dir, out, ffmpeg: C.ffmpeg, font: font(), log: m => log('   ', m) });
    const buf = fs.readFileSync(out); buf.meta = Buffer.from(JSON.stringify({ srt: res.srt, duration: res.duration })).toString('base64'); return buf;
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} }
}
// ---- product motion-graphics video: headless Chrome draws the frames, ffmpeg adds the music (needs Playwright, see README.txt) ----
async function doMotion(job) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wdm-'));
  try {
    for (const f of job.files || []) { const r = await fetch(`${C.desk}/api/gpu/asset/${job.project}/${encodeURIComponent(f)}`, { headers: H }); if (!r.ok) throw new Error(`Could not download ${f} from the desk (${r.status})`); fs.writeFileSync(path.join(dir, f), Buffer.from(await r.arrayBuffer())); }
    return await require('./motion').make(job, dir, { ffmpeg: C.ffmpeg, log: m => log('   ', m) });
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} }
}
async function doPromo(job) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wdp-'));
  try {
    for (const f of job.files || []) { const r = await fetch(`${C.desk}/api/gpu/asset/${job.project}/${encodeURIComponent(f)}`, { headers: H }); if (!r.ok) throw new Error(`Could not download ${f} from the desk (${r.status})`); fs.writeFileSync(path.join(dir, f), Buffer.from(await r.arrayBuffer())); }
    return await require('./promo').make(job, dir, { ffmpeg: C.ffmpeg, log: m => log('   ', m) });
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} }
}
const doAnim2d = job => require('./anim2d').make(job, { ffmpeg: C.ffmpeg, log: m => log('   ', m) }), doAnim3d = job => require('./anim3d').make(job, { ffmpeg: C.ffmpeg, log: m => log('   ', m) });
const DO = { promo: doPromo, image: doImage, clip: doClip, voice: doVoice, music: doMusic, assemble: doAssemble, motion: doMotion, anim2d: doAnim2d, anim3d: doAnim3d, model3d: doModel3d, llm: doLlm };
if (+pick('FAL_LOCAL_PORT', 'falLocalPort', 0) > 0) { try { require('./fal-local').start(DO, +pick('FAL_LOCAL_PORT', 'falLocalPort', 0), log); } catch (e) { console.log('fal-style local server not started:', e.message); } }
async function loop() {
  const caps = capabilities(); log('Worker started. Desk:', C.desk, '· can make:', caps.join(', ') || 'nothing yet (see README.txt)');
  if (!caps.includes('assemble')) log('Note: ffmpeg was not found on this PC, so the final film is finished on the desk server instead (install ffmpeg here for better speed).');
  if (!caps.length) { log('Nothing is set up. Read README.txt.'); }
  for (;;) {
    try {
      const { job } = await J(C.desk + '/api/gpu/next?caps=' + encodeURIComponent(capabilities().join(',') || 'none'), { headers: H });
      if (!job) continue; const kind = job.kind || 'clip';
      log('Job', job.id, kind, '-', String(job.prompt || job.text || '').slice(0, 70));
      try {
        if (!DO[kind]) throw new Error('This worker cannot do "' + kind + '"');
        const buf = await DO[kind](job); if (!buf || !buf.length) throw new Error('Empty result');
        if (buf.meta) await J(`${C.desk}/api/gpu/meta/${job.id}`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ meta: buf.meta }) });
        await J(`${C.desk}/api/gpu/result/${job.id}`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/octet-stream' }, body: buf }); log('Uploaded', job.id, Math.round(buf.length / 1024) + ' KB');
      } catch (e) { log('FAILED', job.id, e.message); await J(`${C.desk}/api/gpu/fail/${job.id}`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ error: e.message }) }).catch(() => {}); }
    } catch (e) { log('Desk not reachable / refused:', e.message, '- retrying in 10 s'); await sleep(10000); }
  }
}
loop();
