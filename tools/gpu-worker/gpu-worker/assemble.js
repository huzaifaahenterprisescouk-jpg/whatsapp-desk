// Anime Studio finishing: turns the pieces (animated clips or still pictures, voice lines, music) into ONE finished film with
// title card, burned-in subtitles, sound effects, finishing effects, a ducked music bed and an end card. Pure ffmpeg, no packages.
// The very same file runs on the desk (if its server has ffmpeg) and inside tools/gpu-worker on the PC (keep both copies identical).
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');

function run(bin, args, ms = 900000, wantErr = false) {
  return new Promise((ok, no) => {
    const p = spawn(bin, args); let out = '', err = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; if (err.length > 20000) err = err.slice(-8000); });
    const t = setTimeout(() => { p.kill('SIGKILL'); no(new Error('ffmpeg took too long')); }, ms);
    p.on('error', e => { clearTimeout(t); no(e.code === 'ENOENT' ? new Error('ffmpeg is not installed here') : e); });
    p.on('close', c => { clearTimeout(t); if (wantErr) return ok(err); c === 0 ? ok(out) : no(new Error('ffmpeg: ' + err.trim().split('\n').slice(-4).join(' | ').slice(0, 600))); });
  });
}
const FF = o => o.ffmpeg || 'ffmpeg';
const ff = (o, args, ms) => run(FF(o), ['-y', '-v', 'error', '-nostdin', ...args], ms);
async function duration(o, file) {                                   // read the length from ffmpeg's own banner, so ffprobe is not needed
  const err = await run(FF(o), ['-hide_banner', '-nostdin', '-i', file], 60000, true), m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(err);
  return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) : 0;
}
const esc = p => String(p).replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
const wrap = (t, n) => { const w = String(t).split(/\s+/), o = []; let c = ''; for (const x of w) { if ((c + ' ' + x).trim().length > n && c) { o.push(c); c = x; } else c = (c + ' ' + x).trim(); } if (c) o.push(c); return o.join('\n'); };
const f2 = n => (Math.round(n * 100) / 100).toString();
const stamp = s => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), x = Math.floor(ms % 60000 / 1000); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };

// ---- sound effects, made from nothing (no sound library needed) ----
async function sfxFile(o, kind, len, file) {
  const L = f2(Math.max(0.5, len)), a = {
    whoosh: ['-f', 'lavfi', '-i', 'anoisesrc=d=0.9:c=pink:a=0.7', '-af', 'highpass=f=350,lowpass=f=5500,afade=t=in:d=0.4,afade=t=out:st=0.4:d=0.5,volume=1.6'],
    ding: ['-f', 'lavfi', '-i', 'sine=f=1320:d=1.3', '-af', 'afade=t=out:st=0.02:d=1.25,volume=0.5'],
    sting: ['-f', 'lavfi', '-i', 'sine=f=233:d=1.8', '-af', 'tremolo=f=9:d=0.8,afade=t=out:st=0.2:d=1.6,volume=0.8'],
    rain: ['-f', 'lavfi', '-i', `anoisesrc=d=${L}:c=white:a=0.3`, '-af', `highpass=f=1200,lowpass=f=9000,afade=t=in:d=0.5,afade=t=out:st=${f2(Math.max(0.1, len - 0.5))}:d=0.5`],
    wind: ['-f', 'lavfi', '-i', `anoisesrc=d=${L}:c=brown:a=0.8`, '-af', 'lowpass=f=500,tremolo=f=0.25:d=0.6,volume=1.2'],
  };
  if (kind === 'impact') return ff(o, ['-f', 'lavfi', '-i', 'sine=f=52:d=0.8', '-f', 'lavfi', '-i', 'anoisesrc=d=0.3:c=white:a=0.6', '-filter_complex', '[0]afade=t=out:st=0.05:d=0.75[a];[1]lowpass=f=1800,afade=t=out:d=0.3[b];[a][b]amix=inputs=2:duration=longest,volume=3', '-ar', '44100', file], 60000);
  if (!a[kind]) return false;
  await ff(o, [...a[kind].slice(0, 4), ...a[kind].slice(4), '-ar', '44100', file], 60000); return true;
}
const SFX_LONG = new Set(['rain', 'wind']);
// a gentle synthetic music bed when no real score is available (calm / tense / bright)
async function padMusic(o, mood, len, file) {
  const ch = { calm: [196, 247, 294], tense: [196, 233, 277], bright: [262, 330, 392] }[mood] || [196, 247, 294], L = f2(len + 2);
  await ff(o, ['-f', 'lavfi', '-i', `sine=f=${ch[0]}:d=${L}`, '-f', 'lavfi', '-i', `sine=f=${ch[1]}:d=${L}`, '-f', 'lavfi', '-i', `sine=f=${ch[2]}:d=${L}`, '-f', 'lavfi', '-i', `sine=f=${ch[0] / 2}:d=${L}`, '-filter_complex', '[0][1][2][3]amix=inputs=4:duration=longest,tremolo=f=0.18:d=0.45,lowpass=f=1400,volume=4', '-ar', '44100', file], 120000);
}

// finishing effects (names come from the plan: vignette, grain, shake, bw, warm, glow, flash)
const VFX = { vignette: 'vignette=PI/4.5', grain: 'noise=alls=10:allf=t', bw: 'hue=s=0,eq=contrast=1.15', warm: 'colorbalance=rs=.08:gs=.02:bs=-.08:rm=.06:bm=-.05' };
function vfxChain(names, W, H, dur) {
  let pre = '', post = [];
  for (const n of names) {
    if (VFX[n]) post.push(VFX[n]);
    else if (n === 'shake') post.push(`crop=iw-28:ih-28:14+9*sin(t*24):14+9*cos(t*29),scale=${W}:${H}`);
    else if (n === 'flash') post.push('fade=t=in:st=0:d=0.3:color=white');
    else if (n === 'glow') pre = 'glow';
  }
  return { glow: pre === 'glow', chain: post.join(',') };
}

// ---- one shot ----
async function buildShot(o, sh, i, W, H, fps, work) {
  const P = n => (path.isAbsolute(n) ? n : path.join(o.dir, n)), voices = [];
  let t = 0.35; const lines = [];
  for (const v of sh.voice || []) {
    if (!v.file || !fs.existsSync(P(v.file))) { if (v.line) { const d = Math.max(1.6, Math.min(6, String(v.line).length / 14)); lines.push({ a: t, b: t + d, text: v.line }); t += d + 0.3; } continue; }
    const d = (await duration(o, P(v.file))) || 2; voices.push({ file: P(v.file), at: t, d }); if (v.line) lines.push({ a: t, b: t + d + 0.1, text: v.line }); t += d + 0.3;
  }
  const dur = Math.max(1.5, +sh.sec || 4, t + 0.3), N = Math.max(2, Math.round(dur * fps)), inputs = [], fc = [];
  let clipOk = sh.clip && fs.existsSync(P(sh.clip)), stillOk = sh.still && fs.existsSync(P(sh.still));
  if (!clipOk && !stillOk) { inputs.push('-f', 'lavfi', '-t', f2(dur), '-i', `color=c=0x15121f:s=${W}x${H}:r=${fps}`); }
  else if (clipOk) inputs.push('-i', P(sh.clip)); else inputs.push('-loop', '1', '-framerate', String(fps), '-t', f2(dur), '-i', P(sh.still));
  // video
  let v = '[0:v]';
  if (clipOk) {
    const cd = (await duration(o, P(sh.clip))) || dur, slow = cd < dur ? Math.min(1.6, dur / cd) : 1;
    fc.push(`${v}${slow > 1.001 ? `setpts=PTS*${f2(slow)},` : ''}scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,fps=${fps},tpad=stop_mode=clone:stop_duration=${f2(dur)}[v0]`);
  } else if (stillOk) {
    const mv = sh.move || 'push', e = `(pow(on/${N},2)*(3-2*on/${N}))`, sway = `iw*0.004*sin(on*0.06+${i})`,          // eased (slow-in, slow-out) camera with a tiny hand-held drift, so stills feel filmed, not slid
      z = { push: `1+0.2*${e}`, pull: `1.2-0.2*${e}`, left: `1.16+0.02*${e}`, right: `1.16+0.02*${e}`, none: `1.03+0.03*${e}` }[mv] || `1+0.2*${e}`,
      x = (mv === 'left' ? `(iw-iw/zoom)*(1-${e})` : mv === 'right' ? `(iw-iw/zoom)*${e}` : 'iw/2-(iw/zoom/2)') + `+${sway}`,
      y = mv === 'push' || mv === 'none' ? (i % 3 === 1 ? `(ih-ih/zoom)*(0.62-0.3*${e})` : i % 3 === 2 ? `(ih-ih/zoom)*(0.38+0.3*${e})` : 'ih/2-(ih/zoom/2)') : 'ih/2-(ih/zoom/2)';
    fc.push(`${v}scale=${W * 2}:${H * 2}:force_original_aspect_ratio=increase,crop=${W * 2}:${H * 2},zoompan=z='${z}':x='${x}':y='${y}':d=${N}:s=${W}x${H}:fps=${fps},setsar=1[v0]`);
  } else fc.push(`${v}null[v0]`);
  const vx = vfxChain(sh.vfx || [], W, H, dur); let cur = 'v0';
  if (vx.glow) { fc.push(`[${cur}]split[ga][gb];[gb]gblur=sigma=16,eq=brightness=0.04[gc];[ga][gc]blend=all_mode=screen:all_opacity=0.35[vg]`); cur = 'vg'; }
  if (vx.chain) { fc.push(`[${cur}]${vx.chain}[vf]`); cur = 'vf'; }
  if (o.font && lines.length && o.subs !== false) {
    const fs0 = Math.round(H * (H > W ? 0.034 : 0.05)), per = Math.max(14, Math.floor(W / (fs0 * 0.56))), parts = [];
    lines.forEach((l, k) => { const tf = path.join(work, `sub_${i}_${k}.txt`); fs.writeFileSync(tf, wrap(l.text, per)); l.tf = tf; parts.push(`drawtext=fontfile='${esc(o.font)}':textfile='${esc(tf)}':fontsize=${fs0}:fontcolor=white:borderw=3:bordercolor=black@0.9:line_spacing=6:x=(w-text_w)/2:y=h-${Math.round(H * 0.09)}-text_h:enable='between(t,${f2(l.a)},${f2(l.b)})'`); });
    fc.push(`[${cur}]${parts.join(',')}[vs]`); cur = 'vs';
  }
  fc.push(`[${cur}]format=yuv420p[vout]`);
  // audio: silence as the base, then each voice line and sound effect at its time
  inputs.push('-f', 'lavfi', '-t', f2(dur), '-i', 'anullsrc=r=44100:cl=stereo'); let ai = 1; const al = ['[1:a]'];
  for (const vo of voices) { inputs.push('-i', vo.file); fc.push(`[${++ai}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${Math.round(vo.at * 1000)}|${Math.round(vo.at * 1000)},volume=1.15[a${ai}]`); al.push(`[a${ai}]`); }
  for (const [k, s] of (sh.sfx || []).slice(0, 4).entries()) {
    const kind = String(typeof s === 'string' ? s : s.kind || '').toLowerCase(), at = typeof s === 'object' && +s.at > 0 ? +s.at : 0, f = path.join(work, `sfx_${i}_${k}.wav`);
    try { if (await sfxFile(o, kind, SFX_LONG.has(kind) ? dur : 1, f)) { inputs.push('-i', f); fc.push(`[${++ai}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${Math.round(at * 1000)}|${Math.round(at * 1000)},volume=${SFX_LONG.has(kind) ? 0.35 : 0.55}[a${ai}]`); al.push(`[a${ai}]`); } } catch {}
  }
  fc.push(`${al.join('')}amix=inputs=${al.length}:duration=first:dropout_transition=0,volume=${al.length}[aout]`);
  const out = path.join(work, `shot_${String(i).padStart(3, '0')}.mp4`);
  await ff(o, [...inputs, '-filter_complex', fc.join(';'), '-map', '[vout]', '-map', '[aout]', '-t', f2(dur), '-r', String(fps), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '160k', '-movflags', '+faststart', out]);
  return { file: out, dur, lines: lines.map(l => ({ a: l.a, b: l.b, text: l.text })) };
}
// a title or end card
async function card(o, text, sub, sec, W, H, fps, work, name) {
  const out = path.join(work, name + '.mp4'), parts = [];
  if (o.font) {
    const big = Math.round(H * (H > W ? 0.05 : 0.09)), small = Math.round(big * 0.42), tf = path.join(work, name + '_t.txt'), sf = path.join(work, name + '_s.txt'), per = Math.max(10, Math.floor(W / (big * 0.58)));
    fs.writeFileSync(tf, wrap(text, per)); parts.push(`drawtext=fontfile='${esc(o.font)}':textfile='${esc(tf)}':fontsize=${big}:fontcolor=white:line_spacing=10:x=(w-text_w)/2:y=(h-text_h)/2-${Math.round(small * (sub ? 1.2 : 0))}`);
    if (sub) { fs.writeFileSync(sf, wrap(sub, Math.floor(W / (small * 0.58)))); parts.push(`drawtext=fontfile='${esc(o.font)}':textfile='${esc(sf)}':fontsize=${small}:fontcolor=0xd8c9ff:x=(w-text_w)/2:y=(h/2)+${Math.round(big * 0.7)}`); }
  }
  const vf = [...parts, `fade=t=in:st=0:d=0.8`, `fade=t=out:st=${f2(Math.max(0.1, sec - 0.8))}:d=0.8`, 'format=yuv420p'].join(',');
  await ff(o, ['-f', 'lavfi', '-t', f2(sec), '-i', `color=c=0x0d0b18:s=${W}x${H}:r=${fps}`, '-f', 'lavfi', '-t', f2(sec), '-i', 'anullsrc=r=44100:cl=stereo', '-vf', vf, '-r', String(fps), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '160k', out]);
  return out;
}

// edl: { w, h, fps, title:{text,sub,sec}, end:{text,sub,sec}, subs, music:{file,vol}|null, synthMusic:'calm'|..., shots:[{clip,still,move,sec,voice:[{file,line}],sfx:[],vfx:[]}] }
// opts: { dir (where the files named in the edl are), out (result .mp4), ffmpeg, font, log }
async function assemble(edl, o) {
  const W = Math.round((+edl.w || 1280) / 2) * 2, H = Math.round((+edl.h || 720) / 2) * 2, fps = Math.min(30, Math.max(12, +edl.fps || 24)), log = o.log || (() => {});
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-asm-')); o.subs = edl.subs !== false;
  try {
    if (!o.font) log('No font found: subtitles and titles are skipped.');
    const files = [], srt = []; let clock = 0, n = 0;
    if (edl.title && edl.title.text) { const sec = Math.min(8, Math.max(1.5, +edl.title.sec || 3)); files.push(await card(o, edl.title.text, edl.title.sub, sec, W, H, fps, work, 'title')); clock += sec; }
    for (let i = 0; i < edl.shots.length; i++) {
      log(`Finishing shot ${i + 1} of ${edl.shots.length}…`);
      const r = await buildShot(o, edl.shots[i], i, W, H, fps, work); files.push(r.file);
      for (const l of r.lines) srt.push(`${++n}\n${stamp(clock + l.a)} --> ${stamp(clock + l.b)}\n${wrap(l.text, 42)}\n`);
      clock += r.dur;
    }
    if (edl.end && edl.end.text) { const sec = Math.min(8, Math.max(1.5, +edl.end.sec || 3)); files.push(await card(o, edl.end.text, edl.end.sub, sec, W, H, fps, work, 'end')); clock += sec; }
    log('Joining the shots…');
    const list = path.join(work, 'list.txt'), raw = path.join(work, 'raw.mp4'); fs.writeFileSync(list, files.map(f => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
    await ff(o, ['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', raw], 600000);
    let music = edl.music && edl.music.file ? (path.isAbsolute(edl.music.file) ? edl.music.file : path.join(o.dir, edl.music.file)) : '';
    if ((!music || !fs.existsSync(music)) && edl.synthMusic) { music = path.join(work, 'pad.wav'); log('Making a background music bed…'); await padMusic(o, edl.synthMusic, clock, music); }
    if (music && fs.existsSync(music)) {
      log('Mixing the music under the voices…'); const vol = Math.min(1, Math.max(0.05, +(edl.music && edl.music.vol) || 0.35));
      await ff(o, ['-i', raw, '-stream_loop', '-1', '-i', music, '-t', f2(clock), '-filter_complex', `[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=${vol},afade=t=in:d=2,afade=t=out:st=${f2(Math.max(0, clock - 3))}:d=3[m];[m][0:a]sidechaincompress=threshold=0.03:ratio=8:attack=30:release=600[duck];[0:a][duck]amix=inputs=2:duration=first:dropout_transition=0,volume=2[aout]`, '-map', '0:v', '-map', '[aout]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', o.out], 600000);
    } else fs.copyFileSync(raw, o.out);
    return { duration: clock, srt: srt.join('\n') };
  } finally { try { fs.rmSync(work, { recursive: true, force: true }); } catch {} }
}
module.exports = { assemble, duration, run, sfxFile, padMusic };
