// Beat finder for the product-video maker. Uses librosa (Python) when it is installed on the PC, otherwise a built-in detector (energy onsets + tempo autocorrelation).
const { spawn, spawnSync } = require('child_process'), path = require('path');
function pcm(ffmpeg, file, sr = 11025, maxSec = 150) {
  return new Promise((ok, no) => { const p = spawn(ffmpeg, ['-v', 'error', '-nostdin', '-i', file, '-t', String(maxSec), '-ac', '1', '-ar', String(sr), '-f', 's16le', '-']), ch = []; p.stdout.on('data', d => ch.push(d)); p.on('error', no); p.on('close', c => (c === 0 ? ok(Buffer.concat(ch)) : no(new Error('Could not read the audio file')))); });
}
function viaLibrosa(file) {
  for (const py of ['python', 'python3']) { try { const r = spawnSync(py, [path.join(__dirname, 'beats.py'), file], { encoding: 'utf8', timeout: 120000 }); if (r.status === 0 && r.stdout) { const j = JSON.parse(r.stdout.trim().split('\n').pop()); if (j.beats && j.beats.length) return j; } } catch {} }
  return null;
}
async function builtin(ffmpeg, file) {
  const sr = 11025, buf = await pcm(ffmpeg, file, sr), n = buf.length >> 1, hop = 128, frames = Math.floor(n / hop), e = new Float32Array(frames);
  for (let f = 0; f < frames; f++) { let s = 0; for (let i = 0; i < hop; i++) { const v = buf.readInt16LE((f * hop + i) * 2) / 32768; s += v * v; } e[f] = Math.sqrt(s / hop); }
  const on = new Float32Array(frames); for (let f = 2; f < frames; f++) on[f] = Math.max(0, e[f] - (e[f - 1] + e[f - 2]) / 2);
  const fps = sr / hop, lo = Math.round(fps * 60 / 180), hi = Math.round(fps * 60 / 70); let best = -1, bl = lo, mean = on.reduce((a, b) => a + b, 0) / Math.max(1, frames);
  const ac = new Float32Array(hi + 2); for (let L = lo - 1; L <= hi + 1; L++) { let s = 0; for (let f = L; f < frames; f++) s += (on[f] - mean) * (on[f - L] - mean); const bpm = 60 * fps / L, w = bpm >= 85 && bpm <= 150 ? 1 : .8; ac[L] = s * w / Math.sqrt(frames - L); }
  for (let L = lo; L <= hi; L++) if (ac[L] > best) { best = ac[L]; bl = L; }
  let Lf = bl; { const a = ac[bl - 1], b = ac[bl], c = ac[bl + 1], d = a - 2 * b + c; if (d < 0) Lf = bl + .5 * (a - c) / d; }          // sub-frame tempo
  let bo = 0, bs = -1; for (let o = 0; o < bl; o++) { let s = 0; for (let f = o; f < frames; f += bl) s += on[f] + (on[f + 1] || 0) * .5 + (on[f - 1] || 0) * .5; if (s > bs) { bs = s; bo = o; } }
  const beats = []; for (let f = bo; f < frames; f += Lf) beats.push(+(f / fps).toFixed(3)); return { bpm: Math.round(60 * fps / Lf), beats, engine: 'built-in' };
}
async function analyse(ffmpeg, file) { const l = viaLibrosa(file); if (l) return { ...l, engine: 'librosa' }; return builtin(ffmpeg, file); }
module.exports = { analyse };
