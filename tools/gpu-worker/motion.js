// Product motion-graphics film, rendered on this PC: a headless Chrome draws every frame of motion/scene.html (deterministic Canvas2D shot recipes),
// the frames go straight into ffmpeg together with the music; cuts are snapped to the music's beat (librosa if installed, otherwise a built-in beat finder).
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const { analyse } = require('./beats');
function playwright() { for (const m of ['playwright', 'playwright-core']) { try { return require(m); } catch {} } return null; }
const available = () => !!playwright();
// Chrome for the frames: Playwright's own Chromium if it was installed, otherwise the Chrome / Edge already on this PC (CHROME_PATH overrides)
function browserPath() {
  const c = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
  return c.find(f => { try { return fs.existsSync(f); } catch { return false; } }) || '';
}
async function launchBrowser(pw) {
  const args = ['--disable-gpu-vsync', '--font-render-hinting=none'], own = process.env.CHROME_PATH || '';
  if (own) return pw.chromium.launch({ executablePath: own, args });
  try { return await pw.chromium.launch({ args }); } catch (e) { const p = browserPath(); if (!p) throw new Error('No Chrome or Edge found for drawing the video. Install Google Chrome, or run:  npx playwright install chromium'); return pw.chromium.launch({ executablePath: p, args }); }
}
const run = (bin, args) => new Promise((ok, no) => { const p = spawn(bin, ['-y', '-v', 'error', '-nostdin', ...args]); let err = ''; p.stderr.on('data', d => { err += d; }); p.on('error', no); p.on('close', c => (c === 0 ? ok() : no(new Error('ffmpeg: ' + err.trim().split('\n').slice(-3).join(' | '))))); });
async function synthTrack(ffmpeg, bpm, len, file) {                    // a simple punchy beat when no music file was chosen: kick on every beat + a soft pad
  const P = (60 / bpm).toFixed(4);
  await run(ffmpeg, ['-f', 'lavfi', '-i', `aevalsrc='0.9*sin(2*PI*(52+90*exp(-30*mod(t,${P})))*mod(t,${P}))*exp(-7*mod(t,${P}))':s=44100:d=${len}`, '-f', 'lavfi', '-i', `sine=f=130:d=${len}`, '-f', 'lavfi', '-i', `sine=f=196:d=${len}`, '-filter_complex', '[1][2]amix=inputs=2,tremolo=f=0.25:d=0.5,lowpass=f=900,volume=0.25[pad];[0][pad]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.9', file]);
  return { bpm, beats: Array.from({ length: Math.floor(len / (60 / bpm)) }, (_, i) => +(i * 60 / bpm).toFixed(3)), engine: 'built-in beat' };
}
// job: { storyboard, files:[names] (already downloaded into dir), audio:'name'|'' , duration }
async function make(job, dir, o) {
  const pw = playwright(); if (!pw) throw new Error('Playwright is not installed on the PC. In the gpu-worker folder run:  npm install playwright   then   npx playwright install chromium');
  const log = o.log || (() => {}), sb = JSON.parse(JSON.stringify(job.storyboard)), fps = sb.fps || 30, ffmpeg = o.ffmpeg || 'ffmpeg', target = Math.min(60, Math.max(8, +job.duration || 20));
  let beat; const audio = job.audio && fs.existsSync(path.join(dir, job.audio)) ? path.join(dir, job.audio) : '';
  if (audio) { log('Finding the beat of the music…'); beat = await analyse(ffmpeg, audio); } else { log('Making a beat track…'); beat = await synthTrack(ffmpeg, +job.bpm || 110, target + 2, path.join(dir, 'synth.wav')); }
  const per = 60 / (beat.bpm || 110), beats = (beat.beats || []).filter(b => b < target + 2); log(`Music: ${beat.bpm} BPM (${beat.engine}), ${beats.length} beats.`);
  // snap every shot to whole beats (multiples of 2), keep the film close to the target length
  const nominal = sb.shots.reduce((a, s) => a + s.sec, 0), k = target / nominal; let total = 0;
  sb.shots.forEach(s => { const b = Math.max(2, Math.round(s.sec * k / per / 2) * 2); s.sec = +(b * per).toFixed(3); total += s.sec; });
  const first = beats[0] || 0; sb.beats = beats.map(b => +(b - 0).toFixed(3)); sb.shift = first;
  const w = sb.w, h = sb.h, imgUrl = job.imageFile && fs.existsSync(path.join(dir, job.imageFile)) ? 'data:image/' + (/\.png$/i.test(job.imageFile) ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(path.join(dir, job.imageFile)).toString('base64') : '';
  const out = path.join(dir, 'out.mp4'), browser = await launchBrowser(pw);
  try {
    const page = await browser.newPage({ viewport: { width: w, height: h } }); await page.goto('file://' + path.join(__dirname, 'motion', 'scene.html').replace(/\\/g, '/'));
    const secs = await page.evaluate(([s, u]) => window.init(s, u), [sb, imgUrl]), N = Math.round(secs * fps);
    const enc = spawn(ffmpeg, ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-i', audio || path.join(dir, 'synth.wav'), '-filter_complex', `[1:a]atrim=0:${secs.toFixed(3)},afade=t=in:d=0.3,afade=t=out:st=${Math.max(0, secs - 1.2).toFixed(2)}:d=1.2,volume=${job.musicVol || 0.9}[a]`, '-map', '0:v', '-map', '[a]', '-t', secs.toFixed(3), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out]);
    let err = ''; enc.stderr.on('data', d => { err += d; }); const done = new Promise((ok, no) => { enc.on('error', no); enc.on('close', c => (c === 0 ? ok() : no(new Error('ffmpeg: ' + err.trim().split('\n').slice(-3).join(' | '))))); });
    for (let i = 0; i < N; i++) {
      const b64 = await page.evaluate(t => { window.frame(t); return document.getElementById('c').toDataURL('image/jpeg', 0.92).split(',')[1]; }, i / fps);
      if (!enc.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => enc.stdin.once('drain', r)); if (i % 60 === 0) log(`Drawing frame ${i} of ${N}…`);
    }
    enc.stdin.end(); await done;
  } finally { await browser.close().catch(() => {}); }
  return fs.readFileSync(out);
}
module.exports = { make, available, playwright, launchBrowser, browserPath, synthTrack, run };
