// 2D cutout animation of one shot: headless Chrome draws anim/scene2d.html frame by frame, ffmpeg turns the frames into a silent MP4.
// (The voices and music are added later by the finishing step.) Uses the same Playwright / Chrome that "motion" needs.
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const mo = require('./motion');
async function make(job, o) {
  const pw = mo.playwright(); if (!pw) throw new Error('Playwright is not installed on the PC (npm install playwright-core).');
  const spec = job.spec, fps = spec.fps || 24, ffmpeg = o.ffmpeg || 'ffmpeg', dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wd2d-')), out = path.join(dir, 'out.mp4'), log = o.log || (() => {});
  const browser = await mo.launchBrowser(pw);
  try {
    const page = await browser.newPage({ viewport: { width: spec.w, height: spec.h } }); await page.goto('file://' + path.join(__dirname, 'anim', 'scene2d.html').replace(/\\/g, '/'));
    const secs = await page.evaluate(s => window.init(s), spec), N = Math.round(secs * fps);
    const enc = spawn(ffmpeg, ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
    let err = ''; enc.stderr.on('data', d => { err += d; }); const done = new Promise((ok, no) => { enc.on('error', no); enc.on('close', c => (c === 0 ? ok() : no(new Error('ffmpeg: ' + err.trim().split('\n').pop())))); });
    for (let i = 0; i < N; i++) {
      const b64 = await page.evaluate(t => { window.frame(t); return document.getElementById('c').toDataURL('image/jpeg', 0.92).split(',')[1]; }, i / fps);
      if (!enc.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => enc.stdin.once('drain', r)); if (i % 48 === 0) log(`2D frame ${i} of ${N}…`);
    }
    enc.stdin.end(); await done; return fs.readFileSync(out);
  } finally { await browser.close().catch(() => {}); try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} }
}
module.exports = { make };
