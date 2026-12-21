// 3D cartoon animation of one shot with Blender (free, blender.org): anim/blender_scene.py builds the place and characters and renders PNG frames,
// ffmpeg turns them into a silent MP4 (voices and music are added by the finishing step). Uses EEVEE (graphics card) and falls back to Cycles.
const fs = require('fs'), path = require('path'), os = require('os'), { spawn, spawnSync } = require('child_process');
function find() {
  const c = [process.env.BLENDER, process.env.BLENDER_PATH].filter(Boolean);
  for (const root of ['C:/Program Files/Blender Foundation', 'C:/Program Files (x86)/Blender Foundation']) { try { for (const d of fs.readdirSync(root).sort().reverse()) c.push(path.join(root, d, 'blender.exe')); } catch {} }
  c.push('/Applications/Blender.app/Contents/MacOS/Blender', '/usr/bin/blender', '/snap/bin/blender', 'blender');
  for (const b of c) { try { if (b === 'blender' ? spawnSync(b, ['--version'], { stdio: 'ignore' }).status === 0 : fs.existsSync(b)) return b; } catch {} }
  return '';
}
const available = () => !!find();
const run = (bin, args, env, log) => new Promise(ok => { const p = spawn(bin, args, { env: { ...process.env, ...env } }); let tail = ''; const on = d => { tail = (tail + d).slice(-1500); const m = /Saved: '.*f_(\d+)\.png'/.exec(String(d)); if (m && log) log(`3D frame ${+m[1]}…`); }; p.stdout.on('data', on); p.stderr.on('data', on); p.on('error', e => ok({ code: -1, tail: e.message })); p.on('close', code => ok({ code, tail })); });
const ffm = (ffmpeg, args) => new Promise((ok, no) => { const p = spawn(ffmpeg, ['-y', '-v', 'error', ...args]); let e = ''; p.stderr.on('data', d => { e += d; }); p.on('error', no); p.on('close', c => (c === 0 ? ok() : no(new Error('ffmpeg: ' + e.trim().split('\n').pop())))); });
async function make(job, o) {
  const blender = find(); if (!blender) throw new Error('Blender was not found on this PC. Install it from blender.org (free) or set "blender" in the worker settings.');
  const spec = job.spec, ffmpeg = o.ffmpeg || 'ffmpeg', log = o.log || (() => {}), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wd3d-')), frames = path.join(dir, 'frames'), sj = path.join(dir, 'spec.json'), out = path.join(dir, 'out.mp4');
  if (spec.scene === 'product' && spec.imageB64) { const ip = path.join(dir, 'product.' + (spec.imageExt || 'png')); fs.writeFileSync(ip, Buffer.from(spec.imageB64, 'base64')); spec.image = ip; delete spec.imageB64; }
  if (spec.scene === 'product' && spec.modelB64) { const mp = path.join(dir, 'product-model.' + (spec.modelExt || 'glb')); fs.writeFileSync(mp, Buffer.from(spec.modelB64, 'base64')); spec.model = mp; delete spec.modelB64; }
  fs.writeFileSync(sj, JSON.stringify(spec)); fs.mkdirSync(frames);
  try {
    const script = path.join(__dirname, 'anim', spec.scene === 'product' ? 'product_scene.py' : 'blender_scene.py'), N = Math.round(spec.sec * (spec.fps || 24)), have = () => { try { return fs.readdirSync(frames).filter(f => /\.png$/.test(f)).length; } catch { return 0; } };
    let r = await run(blender, ['-b', '--factory-startup', '-P', script, '--', sj, frames], {}, log);
    if (have() < N) { log('Graphics-card render failed, trying the processor (Cycles)…'); fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames); r = await run(blender, ['-b', '--factory-startup', '-P', script, '--', sj, frames], { WD_BLENDER_ENGINE: 'CYCLES', WD_CYCLES_SAMPLES: '16' }, log); }
    if (have() < N) throw new Error('Blender did not render the shot (' + (r.tail || '').split('\n').filter(Boolean).slice(-3).join(' | ').slice(0, 300) + ')');
    await ffm(ffmpeg, ['-framerate', String(spec.fps || 24), '-i', path.join(frames, 'f_%04d.png'), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
    return fs.readFileSync(out);
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} }
}
module.exports = { make, available, find };
