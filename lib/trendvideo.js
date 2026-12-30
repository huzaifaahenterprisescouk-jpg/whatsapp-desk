// Trending videos: the person picks country + city ONCE. Every day the desk reads what is trending there (Google Trends, free),
// asks Claude / Gemini (the AI key already in Settings) for a short script, renders a vertical video with ffmpeg
// (animated colour scenes, big text, the SAME audio track in every video) and posts it to the platforms that are connected.
// Daily cap = "videos per day" and the AI is called once per video, so a free AI tier is not used up. No trending SOUND is copied
// (platforms do not give those out and they are copyrighted): the audio is your own uploaded track or a soft beat made right here.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { spawn } = require('child_process');
const store = require('./store'), cfgFile = require('./config');

const DEF = { on: false, country: '', city: '', language: 'English', style: 'bold', format: 'story', storyLook: '2d-anime', storyShots: 6, storyEngine: 'art', storyCloud: '', storyFalCap: 40, series: null, reviewFirst: true, productStyle: 'neon-tech', productEngine: 'ae', aiImage: false, model3d: false, creative: '', brand: '', phone: '', url: '', cta: '', usedProducts: [], perDay: 2, times: ['11:00', '19:00'], platforms: [], audioId: '', provider: '', carrier: 0, extra: '',
  doneDay: { day: '', n: 0, slots: [] }, used: [], log: [], lastError: '', retryAt: 0 };
const T = () => { const s = (store.db.trendVideo = store.db.trendVideo || {}); for (const k of Object.keys(DEF)) if (s[k] === undefined) s[k] = JSON.parse(JSON.stringify(DEF[k])); return s; };
const social = () => require('./social'), ai = () => require('./ai');
const DIR = () => path.join(path.dirname(cfgFile.dataFile), 'trendvideo');
const COUNTRIES = { PK: 'Pakistan', IN: 'India', AE: 'United Arab Emirates', SA: 'Saudi Arabia', US: 'United States', GB: 'United Kingdom', CA: 'Canada', AU: 'Australia', BD: 'Bangladesh', TR: 'Turkey', EG: 'Egypt', ID: 'Indonesia', MY: 'Malaysia', PH: 'Philippines', NG: 'Nigeria', ZA: 'South Africa', DE: 'Germany', FR: 'France', IT: 'Italy', ES: 'Spain', BR: 'Brazil', MX: 'Mexico', JP: 'Japan', KR: 'South Korea', SG: 'Singapore', QA: 'Qatar', KW: 'Kuwait', OM: 'Oman', BH: 'Bahrain', LK: 'Sri Lanka', NP: 'Nepal', KE: 'Kenya', TH: 'Thailand', VN: 'Vietnam', NL: 'Netherlands', PL: 'Poland', RU: 'Russia', AR: 'Argentina', CO: 'Colombia' };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const clean = (t, n) => String(t || '').replace(/[\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

// ---------- settings ----------
function status() {
  const s = T(), sc = social(), st = sc.publicStatus();
  return { free: require('./freebudget').status(), ...s, used: undefined, countries: COUNTRIES, ffmpeg: require('./media').hasFfmpeg(), aiReady: ai().available(), shop: st.connected,
    audio: audioList(), audioPlays: !!s.audioId, connected: connectedPlatforms().map(p => ({ key: p.key, label: p.label })), allPlatforms: st.platforms.map(p => ({ key: p.key, label: p.label, mode: p.mode })),
    today: s.doneDay.day === today() ? s.doneDay.n : 0, making: busy, keys: ai().keyStatus(), seriesInfo: s.series ? { name: s.series.name, eps: s.series.eps, cast: s.series.cast.map(c => c.name) } : null, products: sc._products().length };
}
function setConfig(b = {}) {
  const s = T();
  if (b.on !== undefined) s.on = !!b.on;
  if (b.country !== undefined) { const c = String(b.country || '').toUpperCase(); if (c && !COUNTRIES[c]) throw new Error('Choose a country from the list.'); s.country = c; }
  if (b.city !== undefined) s.city = clean(b.city, 60);
  if (b.language !== undefined) s.language = clean(b.language, 30) || 'English';
  if (b.style !== undefined) s.style = ['bold', 'calm', 'neon'].includes(b.style) ? b.style : 'bold';
  if (b.newSeries) s.series = null;
  if (b.reviewFirst !== undefined) s.reviewFirst = !!b.reviewFirst;
  if (b.promoVoice !== undefined) s.promoVoice = !!b.promoVoice; if (b.promoLength !== undefined) s.promoLength = [15, 20, 30, 45, 60].includes(+b.promoLength) ? +b.promoLength : 30; if (b.promoStyle !== undefined) s.promoStyle = b.promoStyle === 'editor' ? 'editor' : 'clean';
  if (b.format !== undefined) s.format = ['cards', 'story', 'product', 'commercial', 'promo'].includes(b.format) ? b.format : 'story';
  if (b.productEngine !== undefined) s.productEngine = ['blender', 'cinematic'].includes(b.productEngine) ? b.productEngine : 'ae';
  if (b.aiImage !== undefined) s.aiImage = !!b.aiImage; if (b.model3d !== undefined) s.model3d = !!b.model3d;
  if (b.creative !== undefined) { require('./famous').check(b.creative, 'in the creative direction'); s.creative = clean(b.creative, 300); }
  if (b.productStyle !== undefined) s.productStyle = require('./motion').STYLES[b.productStyle] ? b.productStyle : 'neon-tech';
  for (const k of ['brand', 'phone', 'url', 'cta']) if (b[k] !== undefined) s[k] = clean(b[k], 60);
  if (b.storyLook !== undefined) s.storyLook = require('./animeseries').LOOKS[b.storyLook] ? b.storyLook : '2d-anime';
  if (b.storyShots !== undefined) s.storyShots = Math.min(12, Math.max(4, Math.round(+b.storyShots) || 6));
  if (b.storyCloud !== undefined) s.storyCloud = b.storyCloud === 'fal' ? 'fal' : ''; if (b.storyFalCap !== undefined) s.storyFalCap = Math.min(500, Math.max(2, Math.round(+b.storyFalCap) || 40));
  if (b.storyEngine !== undefined) s.storyEngine = ['art', '2d', '3d'].includes(b.storyEngine) ? b.storyEngine : 'art';
  if (b.perDay !== undefined) s.perDay = Math.min(6, Math.max(1, +b.perDay || 2));
  if (Array.isArray(b.times)) { const t = [...new Set(b.times.map(String).filter(x => /^([01]\d|2[0-3]):[0-5]\d$/.test(x)))].sort(); if (t.length) s.times = t.slice(0, 6); }
  if (Array.isArray(b.platforms)) s.platforms = b.platforms.map(String).slice(0, 20);
  if (b.audioId !== undefined) { if (b.audioId && !audioList().some(a => a.id === b.audioId)) throw new Error('That audio file is not in the library.'); s.audioId = b.audioId || ''; }
  if (b.provider !== undefined) s.provider = ['', 'gemini', 'anthropic'].includes(b.provider) ? b.provider : '';
  if (b.carrier !== undefined) s.carrier = +b.carrier || 0;
  if (b.extra !== undefined) { require('./famous').check(b.extra, 'in the extra instruction'); s.extra = clean(b.extra, 300); }
  store.save(); return status();
}
// ---------- audio library (the same track is used in every video) ----------
function audioList() { try { return JSON.parse(fs.readFileSync(path.join(DIR(), 'audio.json'), 'utf8')); } catch { return []; } }
function audioSave(buf, name) {
  if (!buf.length || buf.length > 25e6) throw new Error('The audio file must be under 25 MB.');
  fs.mkdirSync(DIR(), { recursive: true }); const id = 'a' + crypto.randomBytes(5).toString('hex'), list = audioList();
  fs.writeFileSync(path.join(DIR(), id), buf); list.push({ id, name: clean(name, 80).replace(/\.[a-z0-9]{2,4}$/i, '') || 'Audio', size: buf.length, at: Date.now() });
  fs.writeFileSync(path.join(DIR(), 'audio.json'), JSON.stringify(list)); const s = T(); if (!s.audioId) { s.audioId = id; store.save(); } return status();
}
function audioDelete(id) {
  const list = audioList().filter(a => a.id !== id); try { fs.unlinkSync(path.join(DIR(), String(id).replace(/[^a-z0-9]/g, ''))); } catch {}
  fs.mkdirSync(DIR(), { recursive: true }); fs.writeFileSync(path.join(DIR(), 'audio.json'), JSON.stringify(list)); const s = T(); if (s.audioId === id) { s.audioId = ''; store.save(); } return status();
}
// ---------- what is trending ----------
const decode = t => String(t || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").trim();
function parseRss(xml) {
  const out = [];
  for (const m of String(xml).matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const b = m[1], g = re => { const x = re.exec(b); return x ? decode(x[1]) : ''; };
    const title = g(/<title>([\s\S]*?)<\/title>/); if (!title) continue;
    out.push({ title: clean(title, 90), traffic: g(/<ht:approx_traffic>([\s\S]*?)<\/ht:approx_traffic>/), news: clean(g(/<ht:news_item_title>([\s\S]*?)<\/ht:news_item_title>/), 140) });
  }
  return out;
}
async function trends(country) {
  const geo = String(country || T().country).toUpperCase(); if (!COUNTRIES[geo]) throw new Error('Choose your country first.');
  let last = '';
  for (const u of [`https://trends.google.com/trending/rss?geo=${geo}`, `https://trends.google.com/trends/trendingsearches/daily/rss?geo=${geo}`]) {
    try { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (WhatsApp Desk)' }, signal: AbortSignal.timeout(25000) }); if (!r.ok) { last = 'Google Trends answered ' + r.status; continue; } const t = parseRss(await r.text()); if (t.length) return t; last = 'Google Trends returned no topics.'; } catch (e) { last = e.message; }
  }
  throw new Error('Could not read the trending topics for ' + COUNTRIES[geo] + ' (' + last + ').');
}
// ---------- the script (one AI call per video) ----------
const quotaErr = e => !!(e && e.budget) || /quota|rate.?limit|429|exhaust|resource_exhausted|credit|billing|overload/i.test(String((e && e.message) || e));
async function script(topic, s) {
  const where = [s.city, COUNTRIES[s.country]].filter(Boolean).join(', ');
  const sys = 'You write very short vertical social videos (Reels / Shorts / TikTok). Reply with ONE JSON object only, no markdown. Keys: hook (max 7 words, grabs attention), scenes (array of 4 to 5 short lines, max 9 words each, one idea per line, the last line is a call to follow or comment), caption (max 200 characters, friendly, no false claims), hashtags (array of 6 to 10, no # sign, mix of broad and local). Never invent facts, quotes, prices or statistics. Never claim the video is official news. If the topic is sad or sensitive (death, violence, disaster), keep the tone respectful.';
  const usr = `Trending topic: "${topic.title}"${topic.news ? ` (news headline: ${topic.news})` : ''}\nAudience: people in ${where || 'the country'}. Mention the city or local flavour naturally where it fits.\nLanguage: ${s.language}. Write it in simple Roman script / the normal script of that language.\n${s.extra ? 'Extra instruction from the owner: ' + s.extra + '\n' : ''}Make it attractive and quick to read.`;
  const t = await require('./freebudget').text(sys, usr, { provider: s.provider || undefined, maxTokens: 600, timeout: 45000 });
  if (!t) throw new Error('No AI key is set (Settings → AI assistant). Add a Gemini (free) or Claude key.');
  const m = /\{[\s\S]*\}/.exec(t); if (!m) throw new Error('The AI did not return a usable script.');
  let j; try { j = JSON.parse(m[0]); } catch { throw new Error('The AI did not return a usable script.'); }
  const scenes = (Array.isArray(j.scenes) ? j.scenes : []).map(x => clean(x, 70)).filter(Boolean).slice(0, 5); if (scenes.length < 2) throw new Error('The AI script was too short.');
  const tags = (Array.isArray(j.hashtags) ? j.hashtags : []).map(x => '#' + String(x).replace(/[^\p{L}\p{N}_]/gu, '')).filter(x => x.length > 1).slice(0, 10);
  return { hook: clean(j.hook, 60) || topic.title, scenes, caption: clean(j.caption, 220), tags };
}
// ---------- the video ----------
const STYLES = { bold: [['0x7c3aed', '0xdb2777'], ['0x0ea5e9', '0x6366f1'], ['0xf97316', '0xe11d48'], ['0x10b981', '0x0891b2']], calm: [['0x1e3a5f', '0x3b6ea5'], ['0x234e52', '0x2c7a7b'], ['0x44337a', '0x6b46c1'], ['0x2d3748', '0x4a5568']], neon: [['0x0f0c29', '0xff00cc'], ['0x000428', '0x00e5ff'], ['0x1a0033', '0x39ff14'], ['0x200122', '0xff5f6d']] };
function fontFile() {
  for (const f of ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', '/usr/share/fonts/TTF/DejaVuSans-Bold.ttf', '/Library/Fonts/Arial Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf', '/usr/share/fonts/noto/NotoSans-Bold.ttf'])
    if (fs.existsSync(f)) return f;
  return '';
}
const ff = (args, ms = 240000) => new Promise((ok, no) => { const p = spawn('ffmpeg', ['-y', '-v', 'error', ...args]); let err = ''; p.stderr.on('data', d => { err += d; }); const t = setTimeout(() => { p.kill('SIGKILL'); no(new Error('ffmpeg took too long')); }, ms); p.on('error', e => { clearTimeout(t); no(e); }); p.on('close', c => { clearTimeout(t); c === 0 ? ok() : no(new Error('ffmpeg: ' + err.slice(-300))); }); });
// wrap a line to a width in characters (drawtext does not wrap)
const wrap = (t, n) => { const w = t.split(' '), o = []; let c = ''; for (const x of w) { if ((c + ' ' + x).trim().length > n && c) { o.push(c); c = x; } else c = (c + ' ' + x).trim(); } if (c) o.push(c); return o.join('\n'); };
async function render(sc, s, dir) {
  const W = 720, H = 1280, SEC = 3.4, lines = [sc.hook, ...sc.scenes], pal = STYLES[s.style] || STYLES.bold, font = fontFile(); if (!font) throw new Error('No font found on this server for the video text (install fonts-dejavu-core).');
  const args = [], parts = []; const dur = lines.length * SEC;
  lines.forEach((ln, i) => {
    const [c1, c2] = pal[i % pal.length], tf = path.join(dir, `t${i}.txt`), big = i === 0;
    fs.writeFileSync(tf, wrap(ln.toUpperCase().length < 40 || big ? ln : ln, big ? 16 : 20));
    args.push('-f', 'lavfi', '-t', String(SEC), '-i', `gradients=s=${W}x${H}:c0=${c1}:c1=${c2}:x0=0:y0=0:x1=${W}:y1=${H}:speed=0.02:rate=25`);
    parts.push(`[${i}:v]format=yuv420p,drawbox=x=0:y=${H - 150}:w=${W}:h=150:color=black@0.28:t=fill,` +
      `drawtext=fontfile='${font.replace(/\\/g, '/').replace(/:/g, '\\:')}':textfile='${tf.replace(/\\/g, '/').replace(/:/g, '\\:')}':fontcolor=white:fontsize=${big ? 70 : 56}:line_spacing=14:borderw=3:bordercolor=black@0.45:x=(w-text_w)/2:y=(h-text_h)/2+'sin(t*2)*6':alpha='min(1,t*3)',` +
      `drawtext=fontfile='${font.replace(/\\/g, '/').replace(/:/g, '\\:')}':text='${s.city ? clean(s.city, 30).replace(/[':\\%]/g, '') : 'Trending now'}':fontcolor=white@0.9:fontsize=34:x=(w-text_w)/2:y=h-90,` +
      `fade=t=in:st=0:d=0.3,fade=t=out:st=${SEC - 0.3}:d=0.3,fps=25,setsar=1[v${i}]`);
  });
  const filt = parts.join(';') + ';' + lines.map((_, i) => `[v${i}]`).join('') + `concat=n=${lines.length}:v=1:a=0[v]`;
  const out = path.join(dir, 'out.mp4'), track = s.audioId && fs.existsSync(path.join(DIR(), s.audioId)) ? path.join(DIR(), s.audioId) : '';
  if (track) args.push('-stream_loop', '-1', '-i', track); else args.push('-f', 'lavfi', '-t', String(dur), '-i', 'aevalsrc=0.18*sin(2*PI*110*t)*(0.5+0.5*sin(2*PI*2*t))+0.10*sin(2*PI*165*t)*(0.5+0.5*sin(2*PI*1*t))+0.08*sin(2*PI*220*t):s=44100:c=stereo');
  const ai_ = lines.length;
  try {
    await ff([...args, '-filter_complex', filt + `;[${ai_}:a]atrim=0:${dur},afade=t=in:d=0.5,afade=t=out:st=${dur - 1}:d=1,volume=0.9[a]`, '-map', '[v]', '-map', '[a]', '-t', String(dur), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out]);
  } catch (e) { // some ffmpeg builds have no "gradients": plain colour scenes instead
    if (!/gradients|No such filter/i.test(e.message)) throw e;
    const a2 = [], p2 = []; lines.forEach((ln, i) => { a2.push('-f', 'lavfi', '-t', String(SEC), '-i', `color=c=${pal[i % pal.length][0]}:s=${W}x${H}:r=25`); p2.push(parts[i].replace(/^\[\d+:v\]/, `[${i}:v]`)); });
    if (track) a2.push('-stream_loop', '-1', '-i', track); else a2.push('-f', 'lavfi', '-t', String(dur), '-i', 'sine=frequency=220:sample_rate=44100');
    await ff([...a2, '-filter_complex', p2.join(';') + ';' + lines.map((_, i) => `[v${i}]`).join('') + `concat=n=${lines.length}:v=1:a=0[v];[${ai_}:a]atrim=0:${dur},afade=t=out:st=${dur - 1}:d=1[a]`, '-map', '[v]', '-map', '[a]', '-t', String(dur), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-movflags', '+faststart', out]);
  }
  return fs.readFileSync(out);
}
// ---------- which platforms are connected ----------
function connectedPlatforms() {
  const sc = social(), st = sc.publicStatus(), pp = st.pluginPlatforms || {};
  return st.platforms.filter(p => p.on && ({ api: p.key === 'tiktok' ? st.tiktok.connected : true, plugin: !!(pp[p.key] && pp[p.key].connected), webhook: !!p.webhook }[p.mode] || false) && !['whatsapp', 'whatsapp_channel'].includes(p.key));
}
// ---------- anime story video: the AI writes a short story, draws the characters and the scenes (Anime Studio does the work) ----------
async function makeStory(topic, s) {
  topic = { ...topic, title: require('./famous').scrub(topic.title), news: require('./famous').scrub(topic.news) };   // a trend may name an existing character: keep only the situation
  const st = require('./studio'), where = [s.city, COUNTRIES[s.country]].filter(Boolean).join(', '), sr = s.series, ep = sr ? sr.eps + 1 : 1, sdir = id => path.join(DIR(), 'studio', id);
  const rules = `Pure anime storytelling with characters: NO products, NO advertising, NO shop, NO text-card slides. Original characters only (never existing anime or game characters). Family friendly, no false claims. Language of speech and subtitles: ${s.language}. Vertical shots, about ${Math.round(s.storyShots * 5)} seconds, ${s.storyShots} shots.${s.extra ? ' Owner instruction: ' + s.extra : ''}`;
  const brief = !sr
    ? `EPISODE 1 of a NEW ongoing anime series. Invent the series: 2 or 3 recurring original characters (each with a strong, detailed look: hair, eyes, clothes, age), a setting${where ? ' that feels like ' + where : ''} and a mystery or goal that can continue for many episodes. Tell episode 1 with a hook in the first shot, a small twist, and a cliffhanger in the last shot. The trending topic of today ("${require('./famous').scrub(topic.title)}"${topic.news ? `, news: ${require('./famous').scrub(topic.news)}` : ''}) is only the situation or theme that shows up in the story. ${rules}`
    : `EPISODE ${ep} of the ongoing anime series "${sr.name}". Series premise: ${sr.premise}. Recurring characters, use EXACTLY these names and looks: ${sr.cast.map(c => `${c.name} (${c.age || 'age unknown'}; ${c.look})`).join(' | ')}. Previously: ${sr.recap}. Continue the story from there. Today's trending topic ("${topic.title}"${topic.news ? `, news: ${topic.news}` : ''}) is only the situation or theme of this episode; the characters stay the same and the plot moves forward. Start with a quick hook, end with a small cliffhanger and the line asking viewers to follow for the next episode. ${rules}`;
  const pr = st.create({ story: brief, title: `Trend: ${sr ? sr.name : 'New series'} Ep ${ep}`, aspect: '9:16', shots: s.storyShots, quality: 'sd', look: s.storyLook, engine: s.storyEngine, cloud: s.storyCloud, falCap: s.storyFalCap, images: 'auto', motion: 'key', voices: true, music: 'synth', titleCards: false, subs: true, endText: 'Follow for the next episode' });
  const id = pr.id; let p = await st.makePlan(id); if (!p.plan) throw new Error('The AI could not plan the story' + (p.log && p.log.length ? ': ' + JSON.stringify(p.log[p.log.length - 1]).slice(0, 120) : '') + '.');
  if (sr && sr.projectId) {                                                                                  // keep the SAME characters: same looks, voices and the same face pictures as in the last episode
    try {
      const plan = JSON.parse(JSON.stringify(p.plan)), old = st.get(sr.projectId), keep = {};
      for (const c of plan.cast) { const o = sr.cast.find(x => x.name.toLowerCase() === c.name.toLowerCase()); if (o) { Object.assign(c, { age: o.age, look: o.look, voice: o.voice, design: o.design, locked: true }); keep[c.name] = o.name; } }
      st.update(id, { plan }); const np = st.get(id);
      for (const [nn, on] of Object.entries(keep)) for (const [map, fl] of [['cast', old.files.cast], ['models', old.files.models]]) { const f = fl && fl[on]; if (f && fs.existsSync(path.join(sdir(sr.projectId), f))) { fs.mkdirSync(sdir(id), { recursive: true }); fs.copyFileSync(path.join(sdir(sr.projectId), f), path.join(sdir(id), f)); np.files[map] = np.files[map] || {}; np.files[map][nn] = f; } }
      store.save();
    } catch (e) { console.error('Series cast carry-over failed:', e.message); }
  }
  st.run(id); await new Promise(r => setTimeout(r, 3000));
  for (let i = 0; i < 480; i++) { p = st.get(id); if (!p.working) break; await new Promise(r => setTimeout(r, 5000)); }       // up to 40 minutes
  p = st.get(id); const last = (p.log && p.log.length ? p.log[p.log.length - 1] : '') || 'unknown reason', sh = (p.plan && p.plan.shots) || [];
  if (!p.files || !p.files.final) throw new Error('The anime video was not finished (' + (last.msg || String(last)).slice(0, 160) + '). Open Anime Studio to see the project "' + p.title + '".');
  const miss = sh.filter((_, i) => !((p.files.shots || [])[i] || {}).key).length;
  if (miss) throw new Error(`Only ${sh.length - miss} of ${sh.length} anime pictures could be drawn (picture quota / limit reached), so this episode was not posted. The desk will try again after the free limit resets.`);
  const buf = fs.readFileSync(st.filePath(id, p.files.final)), plan = p.plan || {};
  try { const old = st.list().filter(x => /^Trend: /.test(x.title) && x.id !== id && !(sr && x.id === sr.projectId)).sort((a, b) => b.createdAt - a.createdAt).slice(8); for (const o of old) { try { st.remove(o.id); } catch {} } } catch {}   // keep the last few only
  const name = sr ? sr.name : clean(String(plan.title || 'Anime series').replace(/^Trend: .*? Ep \d+:?\s*/, ''), 40) || 'Anime series';
  s.series = { name, premise: sr ? sr.premise : clean(plan.logline || name, 300), cast: (plan.cast || []).map(c => ({ name: c.name, age: c.age, look: c.look, voice: c.voice, design: c.design })), eps: ep, recap: clean(plan.logline || '', 300) || (sr ? sr.recap : ''), projectId: id }; store.save();
  return { buf, hook: `${name} · Episode ${ep}`, caption: clean(plan.logline || `Episode ${ep}: ${topic.title}`, 220), tags: ['#anime', '#animeseries', '#episode' + ep, '#shorts'], projectId: id };
}
// ---------- 10-second product motion-graphics video: the AI picks a product that fits the trend, the desk takes its picture from the shop ----------
async function pickProduct(topic, s) {
  topic = { ...topic, title: require('./famous').scrub(topic.title), news: require('./famous').scrub(topic.news) };   // a trend may name an existing character: keep only the situation
  const sc = social(), all = sc._products().filter(p => p.image && p.stock !== 'outofstock' && !sc.isPrivate(p)), cut = Date.now() - 14 * 864e5, used = new Map((s.usedProducts || []).map(u => [String(u.id), u.at]));
  let pool = all.filter(p => (used.get(String(p.id)) || 0) < cut); if (!pool.length) pool = all; if (!pool.length) throw new Error('No product with a picture in stock. Press “Sync now” in Social posting first.');
  let pick = pool[Math.floor(Math.random() * pool.length)], copy = null;
  if (ai().available()) {
    try {
      const list = pool.slice().sort(() => Math.random() - .5).slice(0, 40).map(p => ({ id: String(p.id), name: String(p.name).slice(0, 70), cats: (p.cats || []).slice(0, 2) }));
      const t = await require('./freebudget').text('You choose which shop product fits a trending topic best for a 10-second promo video, and write its post. Reply with ONE JSON object only: id (from the list), hook (max 7 words), caption (max 200 characters, honest, no false claims), hashtags (array of 6 to 8 without #).',
        `Trending topic: "${topic.title}"${topic.news ? ` (news: ${topic.news})` : ''}\nAudience: ${[s.city, COUNTRIES[s.country]].filter(Boolean).join(', ') || 'the country'}\nLanguage: ${s.language}\nProducts: ${JSON.stringify(list)}`, { provider: s.provider || undefined, maxTokens: 500, timeout: 45000 });
      const m = t && /\{[\s\S]*\}/.exec(t); if (m) { const j = JSON.parse(m[0]); const f = pool.find(p => String(p.id) === String(j.id)); if (f) pick = f; copy = j; }
    } catch (e) { if (quotaErr(e)) throw e; }
  }
  return { pick, copy };
}
async function makeProduct(topic, s) {
  const mo = require('./motion'), { pick, copy } = await pickProduct(topic, s);
  const r = mo.create({ productIds: [String(pick.id)], style: s.productStyle, format: '9:16', duration: s.productEngine === 'cinematic' ? 20 : 10, brand: s.brand, url: s.url, phone: s.phone, cta: s.cta, lang: s.language, audioId: s.audioId, engine: s.productEngine, aiImage: s.aiImage, model3d: s.model3d });
  const id = r.ids[0]; let p;
  for (let i = 0; i < 360; i++) { await new Promise(x => setTimeout(x, 5000)); p = mo.get(id); if (p.status === 'done' || p.status === 'error') break; }       // up to 30 minutes
  if (!p || p.status !== 'done') throw new Error('The product video was not made' + (p && p.error ? ': ' + p.error : '') + '.');
  const f = mo.filePath(id, p.file); if (!f) throw new Error('The product video file is missing.');
  s.usedProducts = [{ id: String(pick.id), at: Date.now() }, ...(s.usedProducts || [])].slice(0, 60);
  const tags = ((copy && Array.isArray(copy.hashtags) ? copy.hashtags : []).map(x => '#' + String(x).replace(/[^\p{L}\p{N}_]/gu, '')).filter(x => x.length > 1)).slice(0, 8);
  return { buf: fs.readFileSync(f), hook: clean((copy && copy.hook) || pick.name, 60), caption: clean((copy && copy.caption) || `${pick.name} - order today.`, 220), tags: tags.length ? tags : ['#shopping', '#new'], projectId: id, kind: 'product' };
}
// ---------- animated commercial: an ORIGINAL hero character sells the real product (made by Anime Studio, a one-off ad, not a series) ----------
async function makeCommercial(topic, s) {
  topic = { ...topic, title: require('./famous').scrub(topic.title), news: require('./famous').scrub(topic.news) };   // a trend may name an existing character: keep only the situation
  const st = require('./studio'), { pick, copy } = await pickProduct(topic, s), where = [s.city, COUNTRIES[s.country]].filter(Boolean).join(', ');
  require('./famous').check(s.creative, 'in the creative direction');
  const brief = `Write and plan a ${Math.round(s.storyShots * 5)}-second vertical animated COMMERCIAL for the product "${pick.name}". Inspiration from today's trend: "${require('./famous').scrub(topic.title)}"${where ? ` (audience in ${where})` : ''}. ${s.creative ? 'Creative direction from the owner: ' + s.creative + '. ' : 'Invent one original hero character with a strong, memorable look. '}Hero character, action and product star together; powerful, professional, cinematic. Language of speech and subtitles: ${s.language}. Original characters only, family friendly.${s.extra ? ' Owner instruction: ' + s.extra : ''}`;
  const pr = st.create({ story: brief, title: 'Trend: Commercial - ' + clean(pick.name, 40), aspect: '9:16', shots: Math.max(4, Math.min(8, s.storyShots)), quality: 'sd', look: s.storyLook, engine: s.storyEngine, cloud: s.storyCloud, falCap: s.storyFalCap, images: 'auto', motion: 'key', voices: true, music: 'synth', titleCards: false, subs: true, endText: s.brand || 'Order today', productId: String(pick.id), commercial: true, promo: { brand: s.brand, phone: s.phone, url: s.url, cta: s.cta } });
  const id = pr.id; let p = await st.makePlan(id); if (!p.plan) throw new Error('The AI could not plan the commercial.');
  st.run(id); await new Promise(r => setTimeout(r, 3000));
  for (let i = 0; i < 480; i++) { p = st.get(id); if (!p.working) break; await new Promise(r => setTimeout(r, 5000)); }
  p = st.get(id); const sh = (p.plan && p.plan.shots) || [], last = (p.log && p.log.length ? p.log[p.log.length - 1] : '') || 'unknown reason';
  if (!p.files || !p.files.final) throw new Error('The commercial was not finished (' + (last.msg || String(last)).slice(0, 160) + '). Open Anime Studio to see "' + p.title + '".');
  const miss = sh.filter((_, i) => !((p.files.shots || [])[i] || {}).key && !((p.files.shots || [])[i] || {}).clip).length;
  if (miss) throw new Error(`Only ${sh.length - miss} of ${sh.length} scenes could be drawn (picture limit reached), so the commercial was not posted. The desk will try again after the free limit resets.`);
  s.usedProducts = [{ id: String(pick.id), at: Date.now() }, ...(s.usedProducts || [])].slice(0, 60); store.save();
  const tags = ((copy && Array.isArray(copy.hashtags) ? copy.hashtags : []).map(x => '#' + String(x).replace(/[^\p{L}\p{N}_]/gu, '')).filter(x => x.length > 1)).slice(0, 8);
  return { buf: fs.readFileSync(st.filePath(id, p.files.final)), hook: clean((copy && copy.hook) || pick.name, 60), caption: clean((copy && copy.caption) || (p.plan && p.plan.logline) || `${pick.name} - order today.`, 220), tags: tags.length ? tags : ['#commercial', '#animation'], projectId: id, kind: 'commercial' };
}
// ---------- AI promo: the "promo from code" method, fully automatic (script → fact check → HTML page → PC draws it → final MP4 with voice-over) ----------
async function makePromo(topic, s) {
  const { pick, copy } = await pickProduct(topic, s), pr = require('./promo');
  const r = await pr.autoRun({ productId: pick.id, length: s.promoLength || 30, voice: !!s.promoVoice, lang: s.language, style: s.promoStyle || 'clean' });
  s.usedProducts = [{ id: String(pick.id), at: Date.now() }, ...(s.usedProducts || [])].slice(0, 60); store.save();
  const tags = ((copy && Array.isArray(copy.hashtags) ? copy.hashtags : []).map(x => '#' + String(x).replace(/[^\p{L}\p{N}_]/gu, '')).filter(x => x.length > 1)).slice(0, 8);
  return { buf: r.buf, hook: clean((copy && copy.hook) || pick.name, 60), caption: clean((copy && copy.caption) || `${pick.name} - order today.`, 220), tags: tags.length ? tags : ['#shopping', '#new'], projectId: r.projectId, kind: 'promo' };
}
// ---------- make + post one video ----------
let busy = false;
async function makeOne({ dryRun = false, topicTitle } = {}) {
  const s = T(); if (s.format === 'cards' && !require('./media').hasFfmpeg()) throw new Error('This server has no ffmpeg, so videos cannot be made. Install ffmpeg (the Docker image already has it).');
  if (!s.country) throw new Error('Choose your country first.');
  const list = topicTitle ? [] : await trends(s.country), recent = new Set(s.used.filter(u => Date.now() - u.at < 3 * 864e5).map(u => u.t.toLowerCase()));
  const topic = topicTitle ? { title: clean(topicTitle, 90), news: '' } : (list.find(x => !recent.has(x.title.toLowerCase())) || list[0]);
  const story = s.format !== 'cards', sc = s.format === 'story' ? await makeStory(topic, s) : s.format === 'product' ? await makeProduct(topic, s) : s.format === 'commercial' ? await makeCommercial(topic, s) : s.format === 'promo' ? await makePromo(topic, s) : await script(topic, s), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-tv-'));
  try {
    const buf = story ? sc.buf : await render(sc, s, dir), rec = { id: 'v_' + crypto.randomBytes(4).toString('hex'), at: Date.now(), topic: topic.title, hook: sc.hook, results: [], size: buf.length };
    const tags = [...new Set([...sc.tags, '#' + topic.title.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 30), ...(s.city ? ['#' + s.city.replace(/[^\p{L}\p{N}]/gu, '')] : [])])].filter(x => x.length > 1).join(' ');
    const text = `${sc.hook}\n\n${sc.caption}\n\n${tags}`.trim();
    if (dryRun) { rec.preview = text; rec.video = buf; return rec; }
    if (story && s.reviewFirst) {                                                                     // wait for the owner: watch, preview, direct in Anime Studio, then press "Post it"
      rec.waiting = true; rec.kind = sc.kind || 'story'; rec.projectId = sc.projectId; rec.text = text; rec.title = sc.hook; s.used.unshift({ t: topic.title, at: Date.now() }); s.used = s.used.slice(0, 60); s.log.unshift(rec); s.log = s.log.slice(0, 60); store.save(); return rec;
    }
    await publish(s, rec, buf, sc.hook, text, topic.title); return rec;
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} }
}
async function publish(s, rec, buf, hook, text, topicTitle) {
  const up = await social().uploadMedia(buf, 'video/mp4', `trend-${rec.id}.mp4`); if (!up || !up.url) throw new Error('The shop did not accept the video upload.');
  const conn = connectedPlatforms().map(p => p.key), keys = (s.platforms.length ? s.platforms : conn).filter(k => conn.includes(k)); if (!keys.length) throw new Error('No connected platform to post to (Social posting → Platforms).');
  const sp = social()._products(), car = sp.find(p => p.id === s.carrier) || sp.find(p => p.stock !== 'outofstock' && p.image && !social().isPrivate(p)) || sp[0]; if (!car) throw new Error('Press “Sync now” in Social posting once: the shop needs one product as the carrier of the post.');
  rec.results = await social().post(car.id, keys.map(k => ({ platform: k, title: hook, text })), { source: 'trend video', media: { images: [], video: up.url, waSlide: false, formats: { facebook: ['reel'], instagram: ['reel'] } } });
  rec.url = up.url; if (topicTitle) { s.used.unshift({ t: topicTitle, at: Date.now() }); s.used = s.used.slice(0, 60); }
  rec.ok = rec.results.some(r => ['posted', 'queued'].includes(r.status)); if (!s.log.includes(rec)) s.log.unshift(rec); s.log = s.log.slice(0, 60); store.save();
}
// post an episode that was waiting for approval (after the owner watched / changed it in Anime Studio)
async function postWaiting(id) {
  const s = T(), rec = s.log.find(r => r.id === id && r.waiting); if (!rec) throw new Error('That episode is not waiting for approval.');
  let f = ''; if (rec.kind === 'promo') { f = require('./promo').filePath(rec.projectId, 'final.mp4'); } else if (rec.kind === 'product') { const mo = require('./motion'), p = mo.get(rec.projectId); f = p.file && mo.filePath(rec.projectId, p.file); } else { const st = require('./studio'), p = st.get(rec.projectId); f = p.files && p.files.final && st.filePath(rec.projectId, p.files.final); }
  if (!f) throw new Error('The film is not finished yet. Open it, finish it, then press Post again.');
  const buf = fs.readFileSync(f); await publish(s, rec, buf, rec.title || rec.hook, rec.text || rec.hook, ''); rec.waiting = false; rec.size = buf.length; store.save(); return rec;
}
function discardWaiting(id) { const s = T(), r = s.log.find(x => x.id === id && x.waiting); if (!r) throw new Error('Not found.'); r.waiting = false; r.discarded = true; store.save(); }
const logRow = r => { const { video, ...x } = r; return x; };
async function runNow(n = 1) {
  if (busy) throw new Error('A video is already being made. Wait a minute.');
  if (T().format !== 'cards') {                                                                          // an anime story takes many minutes: run it in the background, the tab shows the result when it is ready
    busy = true; const s = T(); s.lastError = '';
    (async () => { try { await makeOne(); countDone(); } catch (e) { s.lastError = e.message; s.log.unshift({ id: 'v_' + crypto.randomBytes(4).toString('hex'), at: Date.now(), topic: '(story failed)', hook: '', results: [{ platform: '-', label: '-', status: 'failed', message: e.message }] }); s.log = s.log.slice(0, 60); } finally { busy = false; store.save(); } })();
    return [];
  }
  busy = true; const out = [];
  try { for (let i = 0; i < n; i++) { const r = await makeOne(); out.push(logRow(r)); countDone(); } } finally { busy = false; }
  return out;
}
function countDone() { const s = T(), d = today(); if (s.doneDay.day !== d) s.doneDay = { day: d, n: 0, slots: [] }; s.doneDay.n++; store.save(); }
// ---------- the daily scheduler ----------
async function tick() {
  const s = T(); if (!s.on || busy || Date.now() < s.retryAt) return;
  const d = today(), now = new Date(), nowM = now.getHours() * 60 + now.getMinutes(), mins = t => +t.slice(0, 2) * 60 + +t.slice(3, 5);
  if (s.doneDay.day !== d) { s.doneDay = { day: d, n: 0, slots: [] }; store.save(); }
  for (const t of s.times.slice(0, s.perDay)) {
    if (s.doneDay.slots.includes(t) || mins(t) > nowM) continue;
    if (s.doneDay.n >= s.perDay) return;
    s.doneDay.slots.push(t); store.save();                                                   // each time is tried once a day
    if (nowM - mins(t) > 360) continue;                                                      // desk was off for 6+ hours: skip, never post late
    busy = true;
    try { const r = await makeOne(); countDone(); s.lastError = ''; store.save(); void r; }
    catch (e) { s.lastError = e.message; if (quotaErr(e)) { s.retryAt = require('./freebudget').nextReset(); s.lastError = 'The free AI limit for today is used up (' + e.message.slice(0, 100) + '). Waiting until ' + new Date(s.retryAt).toLocaleString() + '.'; s.doneDay.slots = s.doneDay.slots.filter(x => x !== t); } s.log.unshift({ id: 'v_' + crypto.randomBytes(4).toString('hex'), at: Date.now(), topic: '-', hook: '', ok: false, results: [{ platform: '-', label: '-', status: 'failed', message: e.message }] }); s.log = s.log.slice(0, 60); store.save(); }
    finally { busy = false; }
    return;                                                                                  // one video per tick keeps the server calm
  }
}
let timer = null;
function start() { clearInterval(timer); timer = setInterval(() => tick().catch(e => console.error('Trend video tick failed:', e.message)), 60000); }
function audioPath(id) { id = String(id || '').replace(/[^a-z0-9]/g, ''); const f = path.join(DIR(), id); return id && audioList().some(a => a.id === id) && fs.existsSync(f) ? f : ''; }
module.exports = { postWaiting, discardWaiting, ff, fontFile, wrap, audioList, connectedPlatforms, clean, today, quotaErr, DIR, status, setConfig, audioSave, audioDelete, audioPath, trends, parseRss, runNow, makeOne, tick, start, render, script, COUNTRIES, logRow, history: () => T().log.map(logRow) };
