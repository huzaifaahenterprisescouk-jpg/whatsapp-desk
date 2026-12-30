// PROMO VIDEO from an HTML page (the "product promo from code" method): the page has a seek(t) function, a headless Chrome draws every frame, ffmpeg adds the voice-over + music.
//   mode "stills": draws the middle of every scene (and auto-fixes text that does not fit), returns small pictures for the owner to check
//   mode "render": draws every frame (quality "draft" = fast half-size 30 fps, "final" = full size 60 fps) and mixes the sound
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const M = require('./motion');
const sh = (bin, args) => M.run(bin, args);
async function open(job, dir, o) {
  const pw = M.playwright(); if (!pw) throw new Error('Playwright is not installed on the PC. In the gpu-worker folder run:  npm install playwright-core   (Chrome or Edge on the PC is used)');
  const browser = await M.launchBrowser(pw), scale = job.scale || 1, w = Math.round(job.w * scale), h = Math.round(job.h * scale);
  const page = await browser.newPage({ viewport: { width: job.w, height: job.h }, deviceScaleFactor: scale }); await page.addInitScript(() => { window.RENDER = true; });
  await page.goto('file://' + path.join(dir, job.page).replace(/\\/g, '/')); await page.waitForFunction('window.seek && window.fit', null, { timeout: 30000 });
  await page.evaluate(() => document.fonts && document.fonts.ready); return { browser, page, w, h };
}
async function mixAudio(job, dir, secs, ffmpeg, out, log) {
  const music = job.music && fs.existsSync(path.join(dir, job.music)) ? path.join(dir, job.music) : path.join(dir, 'synth.wav');
  if (music === path.join(dir, 'synth.wav') && !fs.existsSync(music)) await M.synthTrack(ffmpeg, +job.bpm || 100, secs + 2, music);
  const voices = (job.voice || []).filter(v => fs.existsSync(path.join(dir, v.file))), args = ['-i', music];
  voices.forEach(v => args.push('-i', path.join(dir, v.file)));
  let f = `[0:a]atrim=0:${secs.toFixed(3)},volume=${voices.length ? 0.55 : 0.9},afade=t=in:d=0.3,afade=t=out:st=${Math.max(0, secs - 0.8).toFixed(3)}:d=0.8[m]`;
  if (voices.length) { f += ';' + voices.map((v, i) => `[${i + 1}:a]aresample=44100,adelay=${Math.round(v.t * 1000)}|${Math.round(v.t * 1000)},apad=whole_dur=${secs.toFixed(3)}[v${i}]`).join(';') + ';' + voices.map((_, i) => `[v${i}]`).join('') + `amix=inputs=${voices.length}:normalize=0:duration=longest[vo];[vo]asplit=2[vo1][vo2];[m][vo1]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[md];[md][vo2]amix=inputs=2:normalize=0:duration=longest[mx]`; } else f += ';[m]anull[mx]';
  f += `;[mx]loudnorm=I=-16:TP=-1.5:LRA=11,atrim=0:${secs.toFixed(3)}[a]`;
  await sh(ffmpeg, [...args, '-filter_complex', f, '-map', '[a]', '-ar', '44100', '-c:a', 'aac', '-b:a', '192k', out]); log('Sound mixed (' + voices.length + ' voice lines).');
}
async function make(job, dir, o) {
  const log = o.log || (() => {}), ffmpeg = o.ffmpeg || 'ffmpeg', { browser, page, w, h } = await open(job, dir, o);
  try {
    const fit = await page.evaluate(() => window.fit()); log(`Text check: ${fit.fixed} fix(es), ${fit.issues.length} problem(s).`);
    if (job.mode === 'stills') {
      const mids = await page.evaluate(() => window.sceneMids()), shots = [];
      for (const t of mids) { await page.evaluate(t => window.seek(t), t); shots.push((await page.screenshot({ type: 'jpeg', quality: 72, clip: { x: 0, y: 0, width: job.w, height: job.h } })).toString('base64')); }
      const buf = Buffer.from(shots[0], 'base64'); buf.meta = Buffer.from(JSON.stringify({ fit, stills: shots })).toString('base64'); return buf;
    }
    const fps = job.fps || 30, N = Math.round(job.dur * fps), video = path.join(dir, 'v.mp4'), audio = path.join(dir, 'a.m4a'), out = path.join(dir, 'out.mp4');
    await mixAudio(job, dir, job.dur, ffmpeg, audio, log);
    const enc = spawn(ffmpeg, ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${w}:${h}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', job.quality === 'final' ? 'medium' : 'veryfast', '-crf', job.quality === 'final' ? '16' : '23', '-r', String(fps), video]);
    let err = ''; enc.stderr.on('data', d => { err += d; }); const done = new Promise((ok, no) => { enc.on('error', no); enc.on('close', c => (c === 0 ? ok() : no(new Error('ffmpeg: ' + err.trim().split('\n').slice(-3).join(' | '))))); });
    for (let i = 0; i < N; i++) {
      await page.evaluate(t => window.seek(t), i / fps); const b = await page.screenshot({ type: 'jpeg', quality: job.quality === 'final' ? 94 : 80, clip: { x: 0, y: 0, width: job.w, height: job.h } });
      if (!enc.stdin.write(b)) await new Promise(r => enc.stdin.once('drain', r)); if (i % 90 === 0) log(`Drawing frame ${i} of ${N}…`);
    }
    enc.stdin.end(); await done; await sh(ffmpeg, ['-i', video, '-i', audio, '-c', 'copy', '-shortest', '-movflags', '+faststart', out]); return fs.readFileSync(out);
  } finally { await browser.close().catch(() => {}); }
}
module.exports = { make, available: () => M.available() };
