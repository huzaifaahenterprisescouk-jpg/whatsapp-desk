// Anime Studio: a story goes in, a finished anime episode comes out, made on YOUR PC's graphics card.
// Same stages as the "make-an-anime" plugin (plan -> character & location sheets -> camera-directed keyframes -> animated shots ->
// voices -> music -> titles, subtitles, sound effects, finishing effects), but every paid Fal call is replaced by the PC worker
// (tools/gpu-worker: ComfyUI for pictures + video, any text-to-speech / music command) and the free Gemini key.
// The desk only plans, queues jobs and keeps the files; the PC does the heavy work and uploads the results.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const store = require('./store'), tv = require('./trendvideo');
const ai = () => require('./ai'), gj = () => require('./gpujobs'), an = () => require('./animeseries'), asm = () => require('./assemble');
const clean = (t, n) => String(t == null ? '' : t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
const S = () => { const s = (store.db.studio = store.db.studio || { projects: [] }); if (!Array.isArray(s.projects)) s.projects = []; return s; };
const DIR = () => path.join(tv.DIR(), 'studio');
const pdir = p => { const d = path.join(DIR(), p.id); fs.mkdirSync(d, { recursive: true }); return d; };
const find = id => S().projects.find(p => p.id === id);
const slug = t => String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 14) || 'x';
const pad = n => String(n + 1).padStart(2, '0');
const nm = (pre, i, ext) => pre + pad(i) + '_' + crypto.randomBytes(2).toString('hex') + ext;        // every made file has its own name, so shots can be moved around safely
const hash = t => crypto.createHash('md5').update(String(t)).digest('hex').slice(0, 8);
function orphan(p, name) {                                                                          // delete an old file nothing refers to any more
  if (!name) return; const used = new Set(); for (const f of p.files.shots) { if (!f) continue; [f.key, f.clip, f.prev, ...(f.cands || []), ...(f.takes || []), ...(f.voice || [])].forEach(x => x && used.add(x)); }
  if (!used.has(name)) { try { fs.unlinkSync(path.join(DIR(), p.id, name)); } catch {} }
}
const busy = new Map();                                                          // project id -> { stop }
const SFX = ['whoosh', 'impact', 'ding', 'sting', 'rain', 'wind'], VFX = ['vignette', 'grain', 'glow', 'shake', 'flash', 'bw', 'warm'];
const SIZES = { '16:9': { img: [1024, 576], clip: [832, 480], hd: [1280, 720], fhd: [1920, 1080], sd: [854, 480], word: 'widescreen 16:9 cinematic frame' }, '9:16': { img: [576, 1024], clip: [480, 832], hd: [720, 1280], fhd: [1080, 1920], sd: [480, 854], word: 'vertical 9:16 frame' } };
const NEG = 'text, letters, watermark, logo, signature, blurry, low quality, deformed hands, extra fingers, bad anatomy, cropped';

// ---------- projects ----------
function defaults() { return { title: '', story: '', look: '2d-anime', aspect: '16:9', lang: 'English', shots: 8, images: 'auto', motion: 'key', voices: true, music: 'auto', finish: 'auto', quality: 'hd', subs: true, titleCards: true, endText: 'To be continued…', minutes: 0, mode: 'story', product: null, promo: { brand: '', phone: '', url: '', cta: '' }, auto: { on: false, finishDay: 6 }, engine: 'art', pro: false, cloud: '', falCap: 40, falUsed: 0 }; }
function create(b = {}) {
  require('./famous').check(`${b.story || ''} ${b.title || ''}`, 'in the story');
  const prod = b.productId ? productOf(b.productId) : null, mode = prod && b.mode === 'product' ? 'product' : 'story';
  let story = clean(b.story, 12000); if (mode === 'product' && story.length < 20) story = 'Product film for ' + prod.name + '.'; if (story.length < 20) throw new Error('Write the story first (at least a few sentences).');
  const d = defaults(), p = { id: crypto.randomBytes(5).toString('hex'), createdAt: Date.now(), status: 'draft', step: '', msg: '', pct: 0, plan: null, files: { cast: {}, locs: {}, shots: [], music: '', final: '', srt: '' }, log: [], ...d };
  applyCfg(p, b); p.story = story; p.mode = mode; p.product = prod; if (mode === 'product') { p.title = clean(b.title, 80) || 'Product film: ' + prod.name; p.aspect = b.aspect === '9:16' ? '9:16' : p.aspect; p.titleCards = false; } else p.title = clean(b.title, 80) || 'Untitled episode'; S().projects.unshift(p); store.save(); return view(p);
}
function applyCfg(p, b) {
  const pick = (v, list, d) => (list.includes(v) ? v : d);
  if (b.title !== undefined) p.title = clean(b.title, 80) || p.title; if (b.story !== undefined && clean(b.story, 12000).length >= 20) p.story = clean(b.story, 12000);
  if (b.look !== undefined) p.look = an().LOOKS[b.look] ? b.look : '2d-anime'; if (b.aspect !== undefined) p.aspect = pick(b.aspect, ['16:9', '9:16'], '16:9');
  if (b.lang !== undefined) p.lang = clean(b.lang, 30) || 'English'; if (b.shots !== undefined) p.shots = Math.min(400, Math.max(3, +b.shots || 8)); if (b.minutes !== undefined) { p.minutes = Math.min(40, Math.max(0, Math.round(+b.minutes || 0))); if (p.minutes) p.shots = Math.min(400, Math.max(12, Math.round(p.minutes * 60 / 7))); }
  if (b.engine !== undefined) p.engine = pick(b.engine, ['art', '2d', '3d'], 'art');
  if (b.auto && typeof b.auto === 'object') p.auto = { ...(p.auto || {}), on: !!b.auto.on, finishDay: Math.min(7, Math.max(1, Math.round(+b.auto.finishDay) || 6)), pausedUntil: 0, idle: false };
  if (b.promo && typeof b.promo === 'object') p.promo = { brand: clean(b.promo.brand, 40), phone: clean(b.promo.phone, 30), url: clean(b.promo.url, 60), cta: clean(b.promo.cta, 40) };
  if (b.images !== undefined) p.images = pick(b.images, ['auto', 'pc', 'gemini'], 'auto'); if (b.motion !== undefined) p.motion = pick(b.motion, ['auto', 'pc', 'key', 'stills'], 'auto');
  if (b.voices !== undefined) p.voices = !!b.voices; if (b.music !== undefined) p.music = pick(b.music, ['auto', 'pc', 'synth', 'none'], 'auto');
  if (b.finish !== undefined) p.finish = pick(b.finish, ['auto', 'pc', 'server'], 'auto'); if (b.quality !== undefined) p.quality = pick(b.quality, ['hd', 'sd'], 'hd');
  if (b.pro !== undefined) p.pro = !!b.pro;
  if (b.cloud !== undefined) p.cloud = b.cloud === 'fal' ? 'fal' : '';
  if (b.falCap !== undefined) p.falCap = Math.min(500, Math.max(2, Math.round(+b.falCap) || 40));
  if (b.falKey) { const a = (store.db.animeSeries = store.db.animeSeries || {}); a.falKey = clean(b.falKey, 200); }
  if (b.commercial !== undefined) p.commercial = !!b.commercial; if (b.subs !== undefined) p.subs = !!b.subs; if (b.titleCards !== undefined) p.titleCards = !!b.titleCards; if (b.endText !== undefined) p.endText = clean(b.endText, 60);
}
function view(p) { const st = busy.has(p.id) ? p.status : (p.status === 'working' ? 'stopped' : p.status); return { ...p, status: st, log: p.log.slice(-60), working: busy.has(p.id), autoView: autoView(p) }; }
function list() { return S().projects.map(p => { const v = view(p); return { id: p.id, title: p.title, status: v.status, step: p.step, pct: p.pct, createdAt: p.createdAt, shots: p.plan ? p.plan.shots.length : 0, final: !!p.files.final, look: p.look, auto: !!(p.auto && p.auto.on), minutes: p.minutes || 0 }; }); }
function get(id) { const p = find(id); if (!p) throw new Error('Project not found'); return view(p); }
function update(id, b = {}) {
  const p = find(id); if (!p) throw new Error('Project not found'); if (busy.has(id)) throw new Error('Wait until the running step is finished (or press Stop).');
  applyCfg(p, b); if (b.plan) p.plan = cleanPlan(b.plan, p);
  if (Array.isArray(b.fileShots)) { const ok = n => (typeof n === 'string' && /^[\w.-]{1,80}$/.test(n) && fs.existsSync(path.join(DIR(), p.id, n)) ? n : ''); p.files.shots = b.fileShots.slice(0, 400).map(x => { x = x || {}; const o = { key: ok(x.key), clip: ok(x.clip), prev: ok(x.prev), prevAt: +x.prevAt || 0, ok: x.ok === true, voice: (Array.isArray(x.voice) ? x.voice : []).map(ok), kh: clean(x.kh, 12), ch: clean(x.ch, 12), vt: (Array.isArray(x.vt) ? x.vt : []).map(t => clean(t, 220)) }; return o; }); }
  store.save(); return view(p);
}
function remove(id) { const p = find(id); if (!p) throw new Error('Project not found'); if (busy.has(id)) throw new Error('Press Stop first.'); S().projects = S().projects.filter(x => x !== p); try { fs.rmSync(path.join(DIR(), p.id), { recursive: true, force: true }); } catch {} store.save(); return { ok: true }; }
function filePath(id, name) { const p = find(id); if (!p || !/^[\w.-]{1,80}$/.test(String(name || ''))) return ''; const f = path.join(DIR(), p.id, name); return fs.existsSync(f) ? f : ''; }
const note = (p, m) => { p.msg = m; p.log.push(new Date().toISOString().slice(11, 19) + ' ' + m); if (p.log.length > 200) p.log.splice(0, 100); store.save(); };

// ---------- the product that is promoted (its real photo is shown and animated; nothing about it is invented) ----------
function productOf(id) {
  const sp = require('./social'), pr = sp._products().find(x => String(x.id) === String(id)); if (!pr) throw new Error('That product was not found. Press Sync now in Social posting → Connection.');
  return { id: String(pr.id), name: clean(pr.name, 120), image: pr.image || sp.storeImages().get(pr.id) || '', price: sp.pkrText(pr), url: pr.url || '', cats: (pr.cats || []).slice(0, 3).map(c => clean(c, 40)) };
}
async function productSrc(p) {
  const f = path.join(pdir(p), 'product.src'); if (fs.existsSync(f)) return f; if (!p.product || !p.product.image) throw new Error('This product has no picture in the shop.');
  const r = await fetch(p.product.image, { headers: { 'User-Agent': 'Mozilla/5.0 (WhatsApp Desk)' }, signal: AbortSignal.timeout(30000) }); const b = Buffer.from(await r.arrayBuffer());
  if (!r.ok || b.length < 1500 || b.length > 15e6) throw new Error('The product picture could not be downloaded.'); fs.writeFileSync(f, b); return f;
}
function composeProduct(src, out, w, h) {      // the photo centred on a blurred copy of itself, in the film's shape (so nothing is cropped away)
  if (!require('./media').hasFfmpeg()) { fs.copyFileSync(src, out); return; }
  const r = require('child_process').spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-filter_complex', `[0:v]split[a][b];[a]scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},boxblur=28:4,eq=brightness=-0.12[bg];[b]scale=${Math.round(w * .82)}:${Math.round(h * .82)}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2`, '-frames:v', '1', out]);
  if (r.status !== 0 || !fs.existsSync(out)) fs.copyFileSync(src, out);
}
function outroShots(p) {
  const pr = p.product, pm = p.promo || {}; if (!pr) return [];
  const sh = (cam, nar, sec, mp, vfx, sfx) => ({ location: '', cast: [], camera: cam, motion: 'static', sec, image: 'The real product, centred: ' + pr.name, motionPrompt: mp, dialogue: [], narration: nar, sfx: sfx || [], vfx: vfx || [], product: true });
  const how = [pm.phone ? 'on WhatsApp ' + pm.phone : '', pm.url ? 'at ' + pm.url : ''].filter(Boolean).join(' or ');
  return [sh('slow push-in, hero shot', pr.name + '.', 4, 'soft studio light sweeps across the product, gentle push-in', ['glow'], ['sting']),
    sh('slow pan right', 'Now available' + (pr.price ? ' for ' + pr.price : '') + '.', 4, 'slow camera drift, light reflections move across the surface', ['glow'], []),
    sh('slow pull-out', (pm.cta || 'Order today') + (how ? ' ' + how : '') + '.', 5, 'slow pull-out reveal, subtle light flare', ['vignette'], ['ding'])];
}
function productPlan(p) {
  const pr = p.product, cams = [['slow push-in, hero shot', 'the product on a reflective surface, soft studio light sweeps across it, gentle push-in'], ['slow orbit to the right', 'the camera slowly orbits around the product, light glides over its surface'], ['macro detail, slow pan right', 'extreme close-up, shallow depth of field, light glints along the edge'], ['slow pull-out reveal', 'camera pulls back to reveal the whole product, soft particles drift in the air'], ['low angle, slow tilt up', 'dramatic low angle, a beam of light passes over the product'], ['slow pan left', 'slow lateral camera move, gentle reflections']];
  const shots = cams.map(([camera, mp], i) => ({ location: '', cast: [], camera, motion: 'static', sec: 4, image: 'The real product photographed on a clean stage: ' + pr.name, motionPrompt: mp, dialogue: [], narration: '', sfx: i === 0 ? ['whoosh'] : [], vfx: i === 0 ? ['glow'] : i === 4 ? ['flash'] : [], product: true }));
  return { title: p.title, logline: pr.cats[0] || '', style: 'photorealistic product commercial, soft studio light, clean reflective surface', cast: [], locations: [], shots: [...shots, ...outroShots(p)], music: { mood: 'bright', prompt: 'modern upbeat commercial score, clean synth and drums, no vocals' } };
}


// ---------- characters, places and acting for the 2D / 3D animation engines ----------
const NAMED = { black: '#1d1b24', brown: '#5b3a24', blonde: '#e6c36a', blond: '#e6c36a', yellow: '#f2d04a', red: '#c0392b', crimson: '#b02a37', blue: '#2f6fd0', navy: '#1f2f5c', pink: '#f08cb4', white: '#f2f2f2', silver: '#c9d1d9', grey: '#8a919b', gray: '#8a919b', green: '#2e9e5b', purple: '#7a4bc2', violet: '#7a4bc2', orange: '#ee8a2b', teal: '#1f9e9a', cyan: '#35b8d8', golden: '#d9a82e', gold: '#d9a82e', cream: '#f1e6c8', maroon: '#7a2430', lavender: '#b9a6e8', turquoise: '#2bbfb0' };
const HEX = /^#[0-9a-f]{6}$/i, ACTS = ['idle', 'walk', 'run', 'wave', 'jump', 'point', 'sit', 'cheer', 'nod'], EMOS = ['neutral', 'happy', 'sad', 'angry', 'surprised', 'scared', 'thinking', 'shy'], ENVT = ['room', 'street', 'field', 'forest', 'beach', 'city', 'station', 'school'], HAIRS = ['short', 'long', 'spiky', 'ponytail', 'bun', 'twin', 'bob'], ACCS = ['none', 'glasses', 'scarf', 'hat', 'headphones', 'ribbon'];
const hcol = (v, d) => (HEX.test(String(v || '')) ? String(v).toLowerCase() : NAMED[String(v || '').toLowerCase().trim()] || d);
const seedOf = t => parseInt(hash(t), 16) || 1;
const colorNear = (text, re, d) => { const m = new RegExp('([a-z]+)[ -](?:colou?red )?(?:' + re + ')', 'i').exec(text || ''); return m && NAMED[m[1].toLowerCase()] ? NAMED[m[1].toLowerCase()] : d; };
function designOf(c) {
  const t = (c.look || '') + ' ' + (c.age || ''), d = c.design || {}, sd = seedOf(c.name || 'x'), pal = Object.values(NAMED);
  const age = parseInt(c.age, 10) || 0, hs = HAIRS.find(h => new RegExp(h === 'twin' ? 'twin|pigtail' : h, 'i').test(t)) || (/long/i.test(t) ? 'long' : 'short');
  return { skin: hcol(d.skin, /dark|brown skin|tan/i.test(t) ? '#b9805a' : /pale|fair/i.test(t) ? '#f6dcc8' : '#f0c7a3'), hair: hcol(d.hair, colorNear(t, 'hair', pal[sd % pal.length])), hairStyle: HAIRS.includes(d.hairStyle) ? d.hairStyle : hs,
    outfit: hcol(d.outfit, colorNear(t, 'jacket|hoodie|shirt|dress|coat|uniform|sweater|kimono|top|jersey', pal[(sd >> 3) % pal.length])), outfit2: hcol(d.outfit2, colorNear(t, 'skirt|pants|trousers|jeans|shorts|scarf|bottoms', '#2b2f45')), eyes: hcol(d.eyes, colorNear(t, 'eyes?', '#3b6fd0')),
    accessory: ACCS.includes(d.accessory) ? d.accessory : (ACCS.find(a => a !== 'none' && new RegExp(a === 'headphones' ? 'headphone' : a, 'i').test(t)) || 'none'), height: Math.min(1.15, Math.max(.7, +d.height || (age && age < 13 ? .78 : /tall/i.test(t) ? 1.08 : 1))) };
}
function envOf(l) {
  const t = (l.name || '') + ' ' + (l.look || ''), e = l.env || {}, type = ENVT.includes(e.type) ? e.type : (ENVT.find(x => new RegExp(x === 'field' ? 'field|meadow|farm|hill|rice|grass' : x === 'room' ? 'room|house|kitchen|bedroom|office|shop|cafe|home|indoor|inside' : x === 'street' ? 'street|road|alley|bridge' : x === 'station' ? 'station|train|platform|rail' : x === 'city' ? 'city|rooftop|town|skyscraper' : x === 'forest' ? 'forest|wood|jungle|garden|park' : x, 'i').test(t)) || 'field');
  const time = ['day', 'sunset', 'night'].includes(e.time) ? e.time : /night|midnight|moon|dark|star/i.test(t) ? 'night' : /sunset|dusk|evening|golden hour|dawn|sunrise/i.test(t) ? 'sunset' : 'day';
  const sky = { day: '#7cc4f0', sunset: '#f29a6b', night: '#141a3a' }[time], gr = { field: '#5fae52', forest: '#3f8a4a', beach: '#e8d29a', street: '#4a4e5a', city: '#3d4150', station: '#5a5d68', room: '#b98a5e', school: '#8bb871' }[type];
  return { type, time, sky: hcol(e.sky, sky), ground: hcol(e.ground, gr) };
}
function actorsOf(s, cast) {
  const names = (s.cast || []).slice(0, 3), txt = (s.image || '') + ' ' + (s.motionPrompt || '') + ' ' + (s.camera || ''), guess = /\brun|dash|sprint|chase/i.test(txt) ? 'run' : /walk|stroll|step|follow/i.test(txt) ? 'walk' : /wave|greet|hello/i.test(txt) ? 'wave' : /jump|leap/i.test(txt) ? 'jump' : /point/i.test(txt) ? 'point' : /sit|seated|bench/i.test(txt) ? 'sit' : /cheer|celebrat|victory/i.test(txt) ? 'cheer' : 'idle';
  const emo = /laugh|smil|happy|joy|delight|excit/i.test(txt) ? 'happy' : /sad|cry|tear|lonely|sorrow/i.test(txt) ? 'sad' : /angry|furious|shout|glare/i.test(txt) ? 'angry' : /surpris|shock|gasp|amaz|wonder/i.test(txt) ? 'surprised' : /scared|afraid|fear|terrif/i.test(txt) ? 'scared' : /think|wonder|ponder|curious|puzzl/i.test(txt) ? 'thinking' : /shy|blush|nervous/i.test(txt) ? 'shy' : 'neutral';
  const given = (Array.isArray(s.actors) ? s.actors : []).filter(a => a && names.some(n => n.toLowerCase() === String(a.name || '').toLowerCase()));
  const POS = { 1: ['center'], 2: ['left', 'right'], 3: ['left', 'center', 'right'] }[names.length] || [];
  return names.map((n, i) => { const g = given.find(a => String(a.name).toLowerCase() === n.toLowerCase()) || {}; return { name: n, pos: ['left', 'center', 'right'].includes(g.pos) ? g.pos : POS[i], action: ACTS.includes(g.action) ? g.action : guess, emotion: EMOS.includes(g.emotion) ? g.emotion : emo }; });
}
const wavSec = f => { try { const b = fs.readFileSync(f); if (b.toString('ascii', 0, 4) !== 'RIFF') return 0; let o = 12, rate = 0, ch = 1, bits = 16; while (o + 8 <= b.length) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4); if (id === 'fmt ') { ch = b.readUInt16LE(o + 10); rate = b.readUInt32LE(o + 12); bits = b.readUInt16LE(o + 22); } if (id === 'data') return rate ? Math.min(n, b.length - o - 8) / (rate * ch * bits / 8) : 0; o += 8 + n + (n & 1); } } catch {} return 0; };
const dnote = (p, i) => { const n = [p.directorNote, ((p.notes || {})[i] || {}).text].filter(Boolean).join(' · '); return n ? ` DIRECTOR'S NOTE (must be followed): ${n}.` : ''; };
function animSpec(p, i) {          // everything the PC needs to draw one shot: place, characters, acting, camera and when each person talks
  const pl = p.plan, s = pl.shots[i], fl = p.files.shots[i] || {}, sz = SIZES[p.aspect][p.quality === 'sd' ? 'sd' : 'hd'], dir = pdir(p), loc = locOf(pl, s.location) || { name: '', look: '' };
  const lines = [...s.dialogue.map(d => ({ who: d.who, line: d.line })), ...(s.narration ? [{ who: '', line: s.narration }] : [])], talk = []; let t = 0.35;
  lines.forEach((l, k) => { const f = (fl.voice || [])[k], fp = f && path.join(dir, f), d = (fp && fs.existsSync(fp) && wavSec(fp)) || (fp && fs.existsSync(fp) ? 2 : Math.max(1.6, Math.min(6, String(l.line).length / 14))); if (l.who) talk.push({ who: l.who, a: +t.toFixed(2), b: +(t + d).toFixed(2) }); t += d + 0.3; });
  const mv = moveOf(s.camera), cam = /orbit|circle|around/i.test(s.camera) ? 'orbit' : mv === 'none' ? 'none' : mv;
  return { w: sz[0], h: sz[1], fps: 24, sec: +Math.max(+s.sec || 4, t + 0.3).toFixed(2), camera: cam, look: p.look,
    location: { name: loc.name, ...envOf(loc) }, cast: pl.cast.filter(c => (s.cast || []).some(n => n.toLowerCase() === c.name.toLowerCase())).map(c => ({ name: c.name, voice: c.voice.gender, design: designOf(c) })), actors: actorsOf(s, pl.cast), talk, seed: seedOf(p.id + i) };
}
const engineNote = p => (p.engine === '2d' || p.engine === '3d' ? ` The episode is ANIMATED BY A ${p.engine === '3d' ? '3D CARTOON' : '2D CUTOUT'} ENGINE, so also give: every cast object a design {skin, hair, outfit, outfit2, eyes (hex colours like "#e6c36a"), hairStyle (${HAIRS.join('|')}), accessory (${ACCS.join('|')}), height (0.75-1.1)}; every location an env {type (${ENVT.join('|')}), time (day|sunset|night), sky (hex), ground (hex)}; every shot an actors list (objects {name, pos (left|center|right), action (${ACTS.join('|')}), emotion (${EMOS.join('|')})}). At most 3 characters per shot.` : '');

// ---------- the plan (story -> style bible, cast, locations, camera-directed shots) ----------
function cleanPlan(j, p) {
  const arr = x => (Array.isArray(x) ? x : []), names = new Set();
  const cast = arr(j.cast).slice(0, 8).map(c => ({ name: clean(c.name, 30), age: clean(c.age, 12), look: clean(c.look, 260), voice: { gender: /^f/i.test((c.voice || {}).gender) ? 'female' : 'male', tone: clean((c.voice || {}).tone, 60), name: clean((c.voice || {}).name, 60) }, design: c.design, locked: c.locked === true })).filter(c => c.name && c.look); cast.forEach(c => { c.design = designOf(c); });
  cast.forEach(c => names.add(c.name.toLowerCase()));
  const locs = arr(j.locations).slice(0, 8).map(l => ({ name: clean(l.name, 40), look: clean(l.look, 260), env: l.env })).filter(l => l.name && l.look); locs.forEach(l => { l.env = envOf(l); });
  const shots = arr(j.shots).slice(0, 400).map(s => ({ product: s.product === true, actors: arr(s.actors).slice(0, 3).map(a => ({ name: clean(a && a.name, 30), pos: clean(a && a.pos, 8), action: clean(a && a.action, 10), emotion: clean(a && a.emotion, 10) })),
    location: clean(s.location, 40), cast: arr(s.cast).map(x => clean(x, 30)).filter(x => names.has(x.toLowerCase())).slice(0, 3), camera: clean(s.camera, 160) || 'slow push-in, eye level',
    motion: s.motion === 'action' ? 'action' : 'static', sec: Math.min(10, Math.max(2, +s.sec || 4)), image: clean(s.image, 420), motionPrompt: clean(s.motionPrompt, 360),
    dialogue: arr(s.dialogue).slice(0, 3).map(d => ({ who: clean(d.who, 30), line: clean(d.line, 200) })).filter(d => d.line), narration: clean(s.narration, 240),
    sfx: arr(s.sfx).map(x => clean(typeof x === 'string' ? x : x && x.kind, 12).toLowerCase()).filter(x => SFX.includes(x)).slice(0, 3), vfx: arr(s.vfx).map(x => clean(x, 12).toLowerCase()).filter(x => VFX.includes(x)).slice(0, 3),
  })).filter(s => s.image);
  shots.forEach(s => { s.actors = actorsOf(s); });
  if (!shots.length) throw new Error('The plan needs at least one shot with a picture description.');
  const mu = j.music || {};
  return { title: clean(j.title, 80) || (p && p.title) || 'Untitled episode', logline: clean(j.logline, 240), style: clean(j.style, 300), cast, locations: locs, shots, music: { mood: ['calm', 'tense', 'bright'].includes(mu.mood) ? mu.mood : 'calm', prompt: clean(mu.prompt, 240) } };
}
function simplePlan(p) {                                                       // no AI key: cut the story into shots by sentences, the user edits the rest
  const sents = p.story.replace(/\s+/g, ' ').match(/[^.!?。]+[.!?。]*/g) || [p.story], per = Math.max(1, Math.ceil(sents.length / p.shots)), shots = [], cams = ['slow push-in, eye level', 'slow pan right, wide shot', 'static close-up, shallow depth of field', 'slow pull-out, low angle'];
  for (let i = 0; i < sents.length; i += per) { const t = sents.slice(i, i + per).join(' ').trim(); if (t) shots.push({ location: '', cast: [], camera: cams[shots.length % cams.length], motion: 'static', sec: 5, image: t.slice(0, 400), motionPrompt: '', dialogue: [], narration: t.slice(0, 240), sfx: [], vfx: shots.length ? [] : ['vignette'] }); }
  return { title: p.title, logline: '', style: an().LOOKS[p.look].dir, cast: [], locations: [], shots, music: { mood: 'calm', prompt: '' } };
}
// The production directive used by the make-an-anime plugin: every picture is briefed as a broadcast-quality anime frame.
const DIRECTIVE = 'High-quality anime production with television-broadcast polish: on-model characters, clean expressive acting, deliberate composition, purposeful camera work, richly painted detailed backgrounds, soft cinematic lighting; every frame worth pausing on.';
const SHOTKEYS = `location (a location name), cast (character names visible), camera (cinematography: shot size, angle, movement, e.g. "slow push-in, low angle"), motion ("static" for talking in place, "action" for big movement), sec (5-9), image (the FIRST FRAME as a director: shot size and lens feel, angle, where each subject sits in the frame in percent and which way they face, the pose, expression and hands, the set and props, light direction and colour, time of day, something soft and out of focus in the foreground; no text), motionPrompt (two or three timed acting beats like '0-1 s: ...; 1-3 s: ...', what must stay unchanged: faces, outfit, background; the camera move from framing A to framing B with speed and easing), dialogue (max 2 objects {who, line}; short natural lines), narration (optional, 1 sentence), sfx (from ${SFX.join(', ')}), vfx (from ${VFX.join(', ')}, sparingly), product (true ONLY for a shot that shows the promoted product)`;
const commercialNote = p => ` This is a COMMERCIAL AD, not a series episode: a self-contained, polished animated ad with ONE original hero character (a strong, memorable, detailed design that is NOT any existing character) and the real product "${p.product.name}"${p.product.cats.length ? ' (' + p.product.cats.join(', ') + ')' : ''} as the star. Structure: a dramatic hook, a moment of need or challenge, the hero uses or presents the product (those shots are marked product:true; its REAL photo is shown, so describe the action around it), spectacular energetic action and camera work, a satisfying payoff and one short slogan. No cliffhanger, no 'next episode'. Never claim features, materials, prices, discounts or awards that are not given here.`;
const prodNote = p => (p.product && p.commercial ? commercialNote(p) : p.product ? ` The story also quietly promotes this real product: "${p.product.name}"${p.product.cats.length ? ' (' + p.product.cats.join(', ') + ')' : ''}. Where told, a shot shows the product as a natural close-up insert (someone notices, uses or holds it) and is marked product:true: its REAL photo will be shown, so describe the action around it, not its looks. Never claim features, materials, prices, discounts or awards that are not given here.` : '');
async function aiJson(sys, usr, maxTokens) {
  const fb = require('./freebudget');
  for (let k = 0; k < 2; k++) { const t = await fb.text(sys, usr, { maxTokens, timeout: 150000 }); if (!t) throw new Error('No AI answer. Check the key in Settings → AI assistant.'); const m = /\{[\s\S]*\}/.exec(t); if (m) { try { return JSON.parse(m[0]); } catch {} } }
  throw new Error('The AI answer was cut off or broken. Press "Make the plan" again: finished chapters are kept.');
}
async function longPlan(p, L) {         // 12-400 shots: an outline first, then the shots chapter by chapter (a failed run resumes where it stopped)
  const N = Math.ceil(p.shots / 16), key = hash(p.story + '|' + p.shots + '|' + p.look + '|' + p.lang + '|' + (p.product ? p.product.id : '')), min = p.minutes ? `about ${p.minutes} minutes` : 'several minutes';
  if (!p.draft || p.draft.key !== key) p.draft = { key, outline: null, chapters: [] };
  const d = p.draft;
  if (!d.outline) {
    note(p, `Planning the story outline (${N} chapters, ${min})…`);
    const sys = `You are the showrunner of an anime studio. Turn the story into the outline of ONE long episode (${min}) told in exactly ${N} chapters. Reply with ONE JSON object only. Keys: title, logline, style (the STYLE BIBLE in 60 words, reused in every picture: medium e.g. painted-background TV anime, line weight, shading tones, eye and face proportions, colour anchors with hex for each recurring light such as golden hour, lamp or moonlight, richly painted detailed backgrounds, soft cinematic lighting), cast (objects: name, age, look (fixed visual description for illustrators, 30 words max), voice {gender: "female"|"male", tone}), locations (objects: name, look), chapters (exactly ${N} objects: title, summary (what happens, 40 words, each chapter moves the plot on and ends on a small hook)), music (mood: calm|tense|bright, prompt). Everything ORIGINAL: no existing anime, game or film characters, names or catchphrases. Family friendly.${prodNote(p)}${engineNote(p)}`;
    const j = await aiJson(sys, `Visual look: ${L.dir}. Voices in: ${p.lang}.\n\nSTORY:\n${p.story}`, 5000); const ch = (Array.isArray(j.chapters) ? j.chapters : []).slice(0, N);
    if (!ch.length) throw new Error('The AI outline had no chapters. Press "Make the plan" again.'); d.outline = { ...j, chapters: ch }; store.save();
  }
  const o = d.outline, per = Math.ceil(p.shots / o.chapters.length), cast = (Array.isArray(o.cast) ? o.cast : []).slice(0, 8), locs = (Array.isArray(o.locations) ? o.locations : []).slice(0, 8);
  const place = p.product ? Math.max(2, Math.round((p.minutes || p.shots * 7 / 60) / 6)) : 0;       // product moments across the whole episode
  for (let c = d.chapters.length; c < o.chapters.length; c++) {
    if (busy.get(p.id) && busy.get(p.id).stopped) throw new Error('Stopped.');
    const ch = o.chapters[c], want = c === o.chapters.length - 1 ? Math.max(4, p.shots - per * c) : per, ins = p.product ? (Math.floor(place * (c + 1) / o.chapters.length) - Math.floor(place * c / o.chapters.length)) : 0;
    note(p, `Writing the shots of chapter ${c + 1} of ${o.chapters.length}: ${clean(ch.title, 60)}…`);
    const sys = `You are the director of an anime studio. Write the shots of chapter ${c + 1} of ${o.chapters.length}. Reply with ONE JSON object only: {"shots": [...]} with exactly ${want} shots in order; each shot has: ${SHOTKEYS}. Dialogue in ${p.lang}. Use ONLY these characters and locations (exact names). Open each chapter with a clear establishing shot, hold on faces, vary the camera, keep dialogue short and natural. ${ins ? `Mark exactly ${ins} shot(s) as product:true (the product close-up insert).` : 'No shot shows the product in this chapter (product:false).'}${prodNote(p)} Everything ORIGINAL. Family friendly.${p.engine !== 'art' ? ' Every shot also has actors (objects {name, pos (left|center|right), action (' + ACTS.join('|') + '), emotion (' + EMOS.join('|') + ')}), at most 3 characters.' : ''}`;
    const usr = `Look: ${L.dir}. Style: ${o.style || ''}\nCharacters: ${cast.map(x => `${x.name}: ${clean(x.look, 120)}`).join(' | ')}\nLocations: ${locs.map(x => x.name).join(', ')}\nEpisode: ${clean(o.logline, 200)}\nPreviously: ${o.chapters.slice(Math.max(0, c - 1), c).map(x => clean(x.summary, 200)).join(' ') || '(start of the episode)'}\nThis chapter "${clean(ch.title, 60)}": ${clean(ch.summary, 400)}\nNext: ${o.chapters[c + 1] ? clean(o.chapters[c + 1].summary, 200) : '(end of the episode)'}`;
    const j = await aiJson(sys, usr, 7000); const sh = Array.isArray(j.shots) ? j.shots : []; if (!sh.length) throw new Error('Chapter ' + (c + 1) + ' came back empty. Press "Make the plan" again: finished chapters are kept.');
    d.chapters.push(sh.slice(0, want + 4)); store.save();
  }
  return { title: o.title, logline: o.logline, style: o.style, cast, locations: locs, shots: d.chapters.flat(), music: o.music };
}
async function makePlan(id) {
  const p = find(id); if (!p) throw new Error('Project not found'); if (busy.has(id)) throw new Error('Wait until the running step is finished.');
  const L = an().LOOKS[p.look] || an().LOOKS['2d-anime'], reset = () => { p.files = { cast: {}, locs: {}, shots: [], music: '', final: '', srt: '' }; };
  if (p.mode === 'product') { p.plan = cleanPlan(productPlan(p), p); p.title = p.plan.title; reset(); p.status = 'planned'; note(p, `Product film planned: ${p.plan.shots.length} shots from the real photo. Edit anything, then press Make the whole episode.`); store.save(); return view(p); }
  if (!ai().available()) { p.plan = cleanPlan(simplePlan(p), p); if (p.product) p.plan.shots.push(...cleanPlan({ shots: outroShots(p) }, p).shots); note(p, 'No AI key: a simple plan was made from your sentences. Add a free Gemini key (Settings → AI assistant) for a full cast, camera directions and dialogue, or edit the plan yourself.'); p.status = 'planned'; store.save(); return view(p); }
  note(p, 'Planning with the AI…'); p.status = 'working'; p.step = 'plan'; store.save(); busy.set(id, { stopped: false });
  try {
    let j;
    if (p.shots > 24) j = await longPlan(p, L);
    else {
  const sys = `You are the director of an anime studio. Turn the story into a production plan for ONE short episode. Reply with ONE JSON object only. Keys: title, logline, style (the STYLE BIBLE in 60 words, reused in every picture: medium e.g. painted-background TV anime, line weight, shading tones, eye and face proportions, colour anchors with hex for each recurring light such as golden hour, lamp or moonlight, richly painted detailed backgrounds, soft cinematic lighting), cast (objects: name, age, look (fixed visual description for illustrators: hair, eyes, outfit, colours, one signature item, 30 words max), voice {gender: "female"|"male", tone (e.g. warm, deadpan, energetic)}), locations (objects: name, look), shots (exactly ${p.shots}; objects: product (true only for a shot that shows the promoted product), location (a location name), cast (character names visible), camera (cinematography: shot size, angle, movement, e.g. "slow push-in, low angle"), motion ("static" for talking in place, "action" for big movement), sec (3-6), image (the FIRST FRAME as a director: shot size and lens feel, angle, where each subject sits in the frame in percent and which way they face, the pose, expression and hands, the set and props, light direction and colour, time of day, something soft and out of focus in the foreground; no text), motionPrompt (two or three timed acting beats like '0-1 s: ...; 1-3 s: ...', what must stay unchanged: faces, outfit, background; the camera move from framing A to framing B with speed and easing), dialogue (max 2 objects {who, line}; short natural lines in ${p.lang}), narration (optional, 1 sentence), sfx (from ${SFX.join(', ')}), vfx (from ${VFX.join(', ')}, sparingly)), music (mood: calm|tense|bright, prompt: one sentence describing the score). Open with a hook, hold on faces, keep restraint with a moment of energy. Everything ORIGINAL: no existing anime, game or film characters, names or catchphrases. Family friendly.${prodNote(p)}${engineNote(p)}${p.product ? ' Mark 1 or 2 shots as product:true.' : ''}`;
      j = await aiJson(sys, `Visual look: ${L.dir}. Aspect ${p.aspect}. Language of dialogue: ${p.lang}.\n\nSTORY:\n${p.story}`, 7000);
    }
    p.plan = cleanPlan(j, p); if (p.product) p.plan.shots.push(...cleanPlan({ shots: outroShots(p) }, p).shots); p.title = p.plan.title; reset(); delete p.draft; p.status = 'planned';
    note(p, `Plan ready: ${p.plan.cast.length} characters, ${p.plan.shots.length} shots (about ${Math.round(p.plan.shots.reduce((a, s) => a + s.sec, 0) / 60)} minutes). Check it, edit anything, then press Make the whole episode.`);
  } catch (e) { p.status = 'error'; note(p, 'Plan failed: ' + e.message); throw e; } finally { busy.delete(id); p.step = ''; store.save(); }
  return view(p);
}

// ---------- the pictures ----------
const castLooks = (pl, names) => (names || []).map(n => pl.cast.find(c => c.name.toLowerCase() === n.toLowerCase())).filter(Boolean).map(c => `${c.name}: ${c.look}`).join('. ');
const locOf = (pl, name) => pl.locations.find(l => l.name.toLowerCase() === String(name).toLowerCase());
const b64 = f => fs.readFileSync(f).toString('base64');
// ---------- CLOUD best-quality engine (PAID, your own Fal account): GPT Image 2.6 pictures + Happy WAN video, the same models as the make-an-anime example films ----------
const falKey = () => ((store.db.animeSeries || {}).falKey || '');
function falSpend(p, n) { p.falUsed = (p.falUsed || 0) + n; if (p.falUsed > (p.falCap || 40)) { p.falUsed -= n; throw new Error(`Cloud limit reached: ${p.falCap || 40} Fal calls for this project. Raise "Fal call limit" in the project settings to go on (each call is charged by Fal).`); } store.save(); }
async function falPicture(p, prompt, w, h, refs, file, nChar) {
  const fal = require('./fal'), key = falKey(); if (!key) throw new Error('No Fal key saved (Studio settings → Cloud engine).'); falSpend(p, 1 + (refs.length ? 1 : 0));
  const r16 = n => Math.max(512, Math.round(n / 16) * 16), landscape = w >= h, size = landscape ? { width: 1920, height: 1088 } : { width: 1088, height: 1920 }, use = (nChar === undefined ? refs : refs.slice(0, nChar)).slice(0, 8);
  const urls = []; for (const f of use) urls.push(await fal.upload(key, fs.readFileSync(f), 'image/png', path.basename(f)));
  const input = { prompt: (prompt + ' No text, no letters, no watermark.').slice(0, 4000), image_size: size, quality: 'high', reasoning_effort: 'high', output_format: 'png', num_images: 1, ...(urls.length ? { image_urls: urls } : {}) };
  const out = await fal.run(key, urls.length ? 'openai/gpt-image-2.6/sunburst/edit' : 'openai/gpt-image-2.6/sunburst/text-to-image', input, { timeout: 600000 }), u = out && out.images && out.images[0] && out.images[0].url; if (!u) throw new Error('Fal returned no picture.');
  fs.writeFileSync(file, await fal.download(u)); return 'fal';
}
async function falClipBuf(p, job) {
  const fal = require('./fal'), key = falKey(); if (!key) throw new Error('No Fal key saved (Studio settings → Cloud engine).'); if (!job.image) throw new Error('This shot has no key picture to animate yet.'); falSpend(p, 2);
  const iu = await fal.upload(key, Buffer.from(job.image, 'base64'), 'image/png', 'key.png');
  const out = await fal.run(key, fal.EP.happy, { prompt: String(job.prompt).slice(0, 2000), start_image_url: iu, resolution: p.falRes || '720p', aspect_ratio: p.aspect === 'v' || p.aspect === '9:16' ? '9:16' : '16:9', duration: Math.max(2, Math.min(10, Math.ceil(job.seconds))), audio: false, enable_safety_checker: true }, { timeout: 1200000 }), u = out && out.video && out.video.url; if (!u) throw new Error('Fal returned no video.');
  return fal.download(u);
}
async function makeImage(p, prompt, w, h, refs, file, nChar, up) {
  if (p.cloud === 'fal') return falPicture(p, prompt, w, h, refs, file, nChar);
  const g = gj(), pc = p.images === 'pc' || (p.images === 'auto' && g.can('image')), key = ai().keyFor('gemini').key;
  if (pc) { if (!g.can('image')) throw new Error('Your PC worker is not connected or has no picture workflow (tools/gpu-worker: set "imageWorkflow").'); const buf = await g.enqueue({ kind: 'image', prompt, negative: NEG, width: w, height: h, seed: crypto.randomInt(1e9), ...(up ? { upscale: true } : {}), refs: (nChar === undefined ? refs : refs.slice(0, nChar)).map(b64) }, { wait: 12 * 60000 }); fs.writeFileSync(file, buf); return 'pc'; }
  if (!key) throw new Error('No picture engine: start the PC worker (pictures) or add a free Gemini key in Settings → AI assistant.');
  require('./freebudget').spend('image'); await an().geminiImage(prompt + ' No text, no letters, no watermark.', key, file, refs.map(b64)); return 'gemini';
}
async function stepSheets(p, o) {
  if (p.engine !== 'art') return;                    // 2D / 3D animation draws its own characters from the design colours: no reference pictures needed
  const pl = p.plan, L = an().LOOKS[p.look], sz = SIZES[p.aspect], jobs = [];
  for (const c of pl.cast) jobs.push({ key: c.name, file: 'c_' + slug(c.name) + '.png', map: 'cast', w: sz.img[0], h: sz.img[1], prompt: `${L.img}, character design reference of ${c.name}, ${c.age ? 'age ' + c.age + ', ' : ''}full body, three-quarter view, neutral pose, plain light background. ${c.look}. Art direction: ${pl.style}` });
  for (const l of pl.locations) jobs.push({ key: l.name, file: 'l_' + slug(l.name) + '.png', map: 'locs', w: sz.img[0], h: sz.img[1], prompt: `${L.img}, ${sz.word}, empty location, no people. ${l.name}: ${l.look}. Art direction: ${pl.style}` });
  let i = 0; for (const j of jobs) {
    if (o.stop()) return; p.pct = Math.round(100 * i++ / Math.max(1, jobs.length)); const f = path.join(pdir(p), j.file);
    const lockedC = j.map === 'cast' && (pl.cast.find(c => c.name === j.key) || {}).locked; if (p.files[j.map][j.key] && fs.existsSync(f) && (!o.force.has('sheets') || lockedC)) continue;
    note(p, `Drawing the ${j.map === 'cast' ? 'character sheet' : 'location'} "${j.key}" (${i} of ${jobs.length})…`);
    try { await makeImage(p, j.prompt, j.w, j.h, [], f); p.files[j.map][j.key] = j.file; } catch (e) { note(p, `"${j.key}" failed: ${e.message}`); if (/No picture engine|not connected|allowance/.test(e.message)) throw e; }
    store.save();
  }
  // the model sheet: front / side / back and the faces, for you to look at and judge (the single picture above is what keeps the face the same in every shot)
  p.files.models = p.files.models || {}; const wide = SIZES['16:9'].img;
  for (const c of pl.cast) {
    if (o.stop()) return; const f = path.join(pdir(p), 'm_' + slug(c.name) + '.png'); if (p.files.models[c.name] && fs.existsSync(f) && (!o.force.has('sheets') || c.locked)) continue;
    const ref = p.files.cast[c.name] && path.join(pdir(p), p.files.cast[c.name]); note(p, `Drawing the model sheet of "${c.name}"…`);
    try { await makeImage(p, `${L.img}, character model sheet of ${c.name}, turnaround: full body front view, side view and back view side by side, and below them a row of five face close-ups with expressions: happy, angry, sad, surprised, calm. Plain white background, same character in every view. ${c.look}. Art direction: ${pl.style}`.slice(0, 1800), wide[0], wide[1], ref && fs.existsSync(ref) ? [ref] : [], f, 1); p.files.models[c.name] = 'm_' + slug(c.name) + '.png'; }
    catch (e) { note(p, `Model sheet of "${c.name}" failed: ${e.message}`); if (/No picture engine|not connected|allowance/.test(e.message)) throw e; }
    store.save();
  }
}
// ---------- STUDIO QUALITY mode (p.pro): several tries per picture, an AI picks the best, every shot is animated, 1080p; you only approve each stage ----------
const PRO_TRIES = 4, PRO_TAKES = 2;
function upscale(file) {   // 1.5x with a Lanczos resize + gentle sharpening (needs ffmpeg on the server; skipped quietly when there is none)
  try { if (!require('./media').hasFfmpeg()) return; const tmp = file + '.up.png', r = require('child_process').spawnSync(process.env.FFMPEG || 'ffmpeg', ['-y', '-v', 'error', '-i', file, '-vf', 'scale=iw*1.5:ih*1.5:flags=lanczos,unsharp=5:5:0.6:5:5:0.0', tmp], { timeout: 120000 }); if (r.status === 0 && fs.existsSync(tmp)) fs.renameSync(tmp, file); else { try { fs.unlinkSync(tmp); } catch {} } } catch {}
}
async function pickBest(files, brief) {   // Gemini (or Claude) looks at the candidates and answers with the number of the best one; any failure -> the first one
  const imgs = files.map(f => fs.readFileSync(f).toString('base64')), q = `These ${files.length} pictures were drawn for this anime shot: "${String(brief).slice(0, 500)}". Pick the BEST one: correct anatomy and hands, a clean face with the same character design, no garbled text, a strong composition. Answer with ONLY the number (1-${files.length}).`;
  try {
    const gk = ai().keyFor('gemini').key, ck = ai().keyFor('anthropic').key; let t = '';
    if (gk) { require('./freebudget').spend('text'); const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${encodeURIComponent(gk)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: q }, ...imgs.map(d => ({ inline_data: { mime_type: 'image/png', data: d } }))] }] }) }); const j = await r.json(); t = (((j.candidates || [])[0] || {}).content || { parts: [] }).parts.map(x => x.text || '').join(''); }
    else if (ck) { const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': ck, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 10, messages: [{ role: 'user', content: [...imgs.map(d => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: d } })), { type: 'text', text: q }] }] }) }); const j = await r.json(); t = ((j.content || [])[0] || {}).text || ''; }
    const n = parseInt((/\d+/.exec(t) || [])[0], 10); return n >= 1 && n <= files.length ? n - 1 : 0;
  } catch { return 0; }
}
function pick(id, i, name) {   // the producer chooses another try (picture) or take (video) for one shot
  const p = find(id), fl = p && p.files.shots[+i]; if (!fl) throw new Error('Shot not found');
  if ((fl.cands || []).includes(name)) fl.key = name; else if ((fl.takes || []).includes(name)) fl.clip = name; else throw new Error('That file is not one of this shot\'s tries.');
  store.save(); return view(p);
}

// The AI writes the story: from a few words (or nothing) to a full anime story with named characters, a clear arc and a place for the product.
async function writeStory(b = {}) {
  const idea = clean(b.idea, 1500), lang = clean(b.lang, 30) || 'English', min = Math.min(40, Math.max(0, Math.round(+b.minutes || 0))), prod = b.productId ? productOf(b.productId) : null, brand = clean(b.brand, 40);
  const sys = 'You are a head writer for anime. Write an ORIGINAL story (never use existing characters, names or franchises) with 3-6 named characters, each with a clear look, a goal, a turning point and an ending. Plain prose in ' + lang + ', no headings, no markdown, at most 3500 characters.';
  const usr = `Idea: ${idea || 'surprise me with a warm, exciting story'}\nLength: ${min ? 'about ' + min + ' minutes' : 'a short episode'}\n${prod ? `Naturally feature this real product in the story (as part of the plot, never as a boring advert): ${prod.name}${brand ? ', brand ' + brand : ''}.` : ''}`;
  const t = await require('./freebudget').text(sys, usr, { maxTokens: 2500, timeout: 90000 }); if (!t) throw new Error('No AI key is set (Settings → AI assistant). Add a Gemini (free) or Claude key.');
  return { story: require('./famous').scrub(clean(t, 12000)) };
}
// ---------- AI PRODUCER (autopilot): one sentence in -> story, cast, plan, pictures, animation, voices, music, edit; you only approve the stages ----------
async function autopilot(b = {}) {
  const kind = b.kind === 'commercial' ? 'commercial' : 'episode', idea = clean(b.idea, 1500); if (idea.length < 5) throw new Error('Tell the AI what you want, in a few words.');
  require('./famous').check(idea, 'in your idea');
  let story = idea; try { story = (await writeStory({ idea, lang: b.lang, minutes: +b.minutes || 0, productId: b.productId, brand: b.brand })).story; } catch (e) { if (idea.length < 20) throw e; }
  const v = create({ story, title: clean(b.title, 80) || idea.slice(0, 50), aspect: b.aspect === '9:16' ? '9:16' : '16:9', lang: clean(b.lang, 30) || 'English', shots: Math.max(4, Math.min(24, Math.round(+b.shots) || 10)), look: b.look || '2d-anime', engine: 'art', images: 'auto', motion: 'key', voices: true, music: 'auto', pro: b.pro !== false, commercial: kind === 'commercial' && !!b.productId, productId: b.productId || undefined, cloud: b.cloud === 'fal' ? 'fal' : '', falCap: b.falCap }), id = v.id;
  (async () => { try { await makePlan(id); const p = find(id); if (p && p.plan) run(id, ['sheets', 'keys', 'clips', 'voices', 'music', 'finish']); } catch (e) { const p = find(id); if (p) { p.status = 'error'; p.msg = e.message; note(p, 'The AI producer stopped: ' + e.message); store.save(); } } })();
  return v;
}
async function stepKeys(p, o) {
  const pl = p.plan, L = an().LOOKS[p.look], sz = SIZES[p.aspect], dir = pdir(p);
  for (let i = 0; i < pl.shots.length; i++) {
    if (o.stop()) return; if (o.only !== undefined && o.only !== i) continue; const s = pl.shots[i], fl = (p.files.shots[i] = p.files.shots[i] || {}); p.pct = Math.round(100 * i / pl.shots.length);
    if (p.engine !== 'art' && !s.product) continue;
    const loc = locOf(pl, s.location), refs = [...s.cast.map(n => p.files.cast[(pl.cast.find(c => c.name.toLowerCase() === n.toLowerCase()) || {}).name]), loc && p.files.locs[loc.name]].filter(Boolean).map(n => path.join(dir, n)).filter(x => fs.existsSync(x)).slice(0, 3);
    const prompt = `${DIRECTIVE} ${L.img}, ${sz.word}, no text. ${s.image}.${dnote(p, i)}${castLooks(pl, s.cast) ? ' Characters (keep exactly this design): ' + castLooks(pl, s.cast) + '.' : ''}${loc ? ' Setting: ' + loc.look + '.' : ''} Camera: ${s.camera}. Art direction: ${pl.style}`.slice(0, 1800);
    if (s.product && p.product) {
      const kh = hash('product|' + p.product.image + '|' + p.aspect); if (fl.key && fs.existsSync(path.join(dir, fl.key)) && (!o.force.has('keys') || (fl.ok && o.only === undefined)) && fl.kh === kh) continue;
      note(p, `Product picture for shot ${i + 1} of ${pl.shots.length}…`); const name = nm('k', i, '.png'), old = fl.key;
      try { composeProduct(await productSrc(p), path.join(dir, name), sz.img[0], sz.img[1]); fl.key = name; fl.kh = kh; delete fl.keyErr; orphan(p, old); } catch (e) { fl.keyErr = e.message; note(p, `Product picture failed: ${e.message}`); } store.save(); continue;
    }
    const kh = hash(prompt); if (fl.key && fs.existsSync(path.join(dir, fl.key)) && (!o.force.has('keys') || (fl.ok && o.only === undefined)) && fl.kh === kh) continue;
    note(p, `Keyframe picture ${i + 1} of ${pl.shots.length}…`); const name = nm('k', i, '.png'), f = path.join(dir, name), old = fl.key;
    const nCh = Math.min(2, refs.length - (loc && p.files.locs[loc.name] && fs.existsSync(path.join(dir, p.files.locs[loc.name])) ? 1 : 0));
    if (p.pro) {
      try {
        const oldC = [...(fl.cands || []), old].filter(Boolean), names = [];
        for (let k = 0; k < PRO_TRIES; k++) { if (o.stop()) return; note(p, `Studio quality: try ${k + 1} of ${PRO_TRIES} for picture ${i + 1} of ${pl.shots.length}…`); const cn = nm('kc', i, '.png'), cf = path.join(dir, cn); try { if ((await makeImage(p, prompt, sz.img[0], sz.img[1], refs, cf, nCh, true)) !== 'pc') upscale(cf); names.push(cn); } catch (e) { if (/No picture engine|not connected|allowance/.test(e.message) || !names.length && k === PRO_TRIES - 1) throw e; } }
        const best = names.length > 1 ? await pickBest(names.map(n => path.join(dir, n)), s.image) : 0; fl.cands = names; fl.key = names[best]; fl.kh = kh; delete fl.keyErr; fl.pickedBy = names.length > 1 ? 'AI' : ''; for (const x of oldC) if (!names.includes(x)) orphan(p, x);
      } catch (e) { fl.keyErr = e.message; note(p, `Picture ${i + 1} failed: ${e.message}`); if (/No picture engine|not connected|allowance/.test(e.message)) throw e; }
      store.save(); continue;
    }
    try { await makeImage(p, prompt, sz.img[0], sz.img[1], refs, f, nCh); fl.key = name; fl.kh = kh; delete fl.keyErr; orphan(p, old); } catch (e) { fl.keyErr = e.message; note(p, `Picture ${i + 1} failed: ${e.message}`); if (/No picture engine|not connected|allowance/.test(e.message)) throw e; }
    store.save();
  }
}
// ---------- the animation ----------
async function stepClips(p, o) {
  const pl = p.plan, L = an().LOOKS[p.look], sz = SIZES[p.aspect], dir = pdir(p), g = gj();
  const pc = p.cloud === 'fal' || p.motion === 'pc' || p.motion === 'key' || (p.motion === 'auto' && g.can('clip')); if (!pc) { note(p, 'Animated shots skipped: the pictures get slow camera moves instead (no PC worker for video).'); return; }
  if (p.cloud !== 'fal' && !g.can('clip')) { if (p.motion === 'key') { note(p, 'No PC video worker is connected: the key shots use camera moves on the pictures instead.'); return; } throw new Error('Your PC worker is not connected (animated shots need ComfyUI video on the PC).'); }
  for (let i = 0; i < pl.shots.length; i++) {
    if (o.stop()) return; if (o.only !== undefined && o.only !== i) continue; const s = pl.shots[i], fl = (p.files.shots[i] = p.files.shots[i] || {}); p.pct = Math.round(100 * i / pl.shots.length);
    if (p.engine !== 'art' && !s.product) continue; if (p.motion === 'key' && s.motion !== 'action' && !s.product && !p.pro) continue; const key = fl.key && path.join(dir, fl.key); const prompt = `${s.product ? 'photorealistic cinematic product commercial' : L.motion + ' style'}, ${sz.word}, smooth natural motion. ${s.motionPrompt || s.image}.${dnote(p, i)} Camera: ${s.camera}.${castLooks(pl, s.cast) ? ' ' + castLooks(pl, s.cast) + '.' : ''} ${pl.style}`.slice(0, 1200);
    const ch = hash(prompt + '|' + (fl.key || '') + '|' + s.sec); if (fl.clip && fs.existsSync(path.join(dir, fl.clip)) && (!o.force.has('clips') || (fl.ok && o.only === undefined)) && fl.ch === ch) continue;
    note(p, `Animating shot ${i + 1} of ${pl.shots.length} ${p.cloud === 'fal' ? 'in the cloud (Fal, paid)' : 'on your graphics card (a few minutes each)'}…`); const name = nm('c', i, '.mp4'), f = path.join(dir, name), old = fl.clip;
    try {
      const job = () => ({ kind: 'clip', prompt, seconds: Math.max(2, Math.min(8, Math.ceil(s.sec))), aspect: p.aspect, width: sz.clip[0], height: sz.clip[1], seed: crypto.randomInt(1e9), motion: s.motion, ...(key && fs.existsSync(key) ? { image: b64(key) } : {}) });
      if (p.pro && !s.product) { const oldT = [...(fl.takes || []), old].filter(Boolean), names = []; for (let k = 0; k < PRO_TAKES; k++) { if (o.stop()) return; note(p, `Studio quality: take ${k + 1} of ${PRO_TAKES} for shot ${i + 1}…`); const tn = nm('ct', i, '.mp4'); try { fs.writeFileSync(path.join(dir, tn), await (p.cloud === 'fal' ? falClipBuf(p, job()) : g.enqueue(job(), { wait: 45 * 60000 }))); names.push(tn); } catch (e) { if (!names.length && k === PRO_TAKES - 1) throw e; } } fl.takes = names; fl.clip = names[0]; fl.ch = ch; delete fl.clipErr; for (const x of oldT) if (!names.includes(x)) orphan(p, x); const op = fl.prev; delete fl.prev; orphan(p, op); }
      else { const buf = await (p.cloud === 'fal' ? falClipBuf(p, job()) : g.enqueue(job(), { wait: 30 * 60000 })); fs.writeFileSync(f, buf); fl.clip = name; fl.ch = ch; delete fl.clipErr; orphan(p, old); const op = fl.prev; delete fl.prev; orphan(p, op); }
    }
    catch (e) { fl.clipErr = e.message; note(p, `Shot ${i + 1} could not be animated (${e.message}). It will use a camera move on the picture.`); }
    store.save();
  }
}

// ---------- 2D cutout / 3D cartoon animation, drawn on the PC (Chrome for 2D, Blender for 3D) ----------
async function stepAnim(p, o) {
  if (p.engine === 'art') return; const pl = p.plan, g = gj(), dir = pdir(p), kind = p.engine === '3d' ? 'anim3d' : 'anim2d', todo = pl.shots.map((s, i) => i).filter(i => !pl.shots[i].product);
  if (!todo.length) return;
  if (!g.can(kind)) throw new Error(p.engine === '3d' ? 'Your PC worker cannot make 3D animation yet: install Blender (blender.org, free) on the PC and restart the worker (see its README).' : 'Your PC worker cannot make 2D animation yet: it needs Google Chrome or Edge on the PC (the worker program tells you what is missing).');
  let n = 0;
  for (const i of todo) {
    if (o.stop()) return; if (o.only !== undefined && o.only !== i) continue; const fl = (p.files.shots[i] = p.files.shots[i] || {}); p.pct = Math.round(100 * n++ / todo.length);
    if (o.preview) {                                                                       // a quick, small test render of ONE shot to look at before the real one: low size, 12 frames/s, at most 3 seconds
      const sp = animSpec(p, i), k = Math.min(1, 360 / Math.min(sp.w, sp.h)), pv = { ...sp, w: Math.round(sp.w * k / 2) * 2, h: Math.round(sp.h * k / 2) * 2, fps: 12, sec: Math.min(3, sp.sec), preview: true };
      note(p, `Preview of shot ${i + 1} (${p.engine === '3d' ? 'Blender' : '2D'})…`); const nm2 = nm('pv', i, '.mp4'), old2 = fl.prev;
      try { fs.writeFileSync(path.join(dir, nm2), await g.enqueue({ kind, spec: pv }, { wait: 30 * 60000 })); fl.prev = nm2; fl.prevAt = Date.now(); delete fl.clipErr; orphan(p, old2); } catch (e) { fl.clipErr = e.message; note(p, `Preview failed: ${e.message}`); throw e; }
      store.save(); continue;
    }
    const spec = animSpec(p, i), ch = hash(JSON.stringify(spec) + kind); if (fl.clip && fs.existsSync(path.join(dir, fl.clip)) && (!o.force.has('clips') || (fl.ok && o.only === undefined)) && fl.ch === ch) continue;
    note(p, `${p.engine === '3d' ? '3D' : '2D'} animation of shot ${i + 1} of ${pl.shots.length}…`); const name = nm('c', i, '.mp4'), old = fl.clip;
    try { const buf = await g.enqueue({ kind, spec }, { wait: 60 * 60000 }); fs.writeFileSync(path.join(dir, name), buf); fl.clip = name; fl.ch = ch; delete fl.clipErr; orphan(p, old); }
    catch (e) { fl.clipErr = e.message; note(p, `Shot ${i + 1} could not be animated: ${e.message}`); if (/not connected|cannot make|offline|allowance/.test(e.message)) throw e; }
    store.save();
  }
}
// ---------- voices and music ----------
async function stepVoices(p, o) {
  const pl = p.plan, g = gj(), dir = pdir(p); if (!p.voices) return;
  if (!(p.voices && (g.can('voice')))) { note(p, 'Voices skipped: your PC worker has no voice command (see tools/gpu-worker/README.txt). Subtitles are still added.'); return; }
  for (let i = 0; i < pl.shots.length; i++) {
    if (o.stop()) return; if (o.only !== undefined && o.only !== i) continue; const s = pl.shots[i], fl = (p.files.shots[i] = p.files.shots[i] || {}); p.pct = Math.round(100 * i / pl.shots.length);
    const lines = [...s.dialogue.map(d => ({ who: d.who, line: d.line })), ...(s.narration ? [{ who: '', line: s.narration }] : [])]; fl.voice = fl.voice || []; fl.voice.length = lines.length;
    for (let k = 0; k < lines.length; k++) {
      fl.vt = fl.vt || []; const vt = hash(lines[k].line + '|' + lines[k].who); if (fl.voice[k] && fs.existsSync(path.join(dir, fl.voice[k])) && !o.force.has('voices') && fl.vt[k] === vt) continue;
      const name = nm('v', i, `_${k + 1}.wav`), f = path.join(dir, name), old = fl.voice[k]; const c = pl.cast.find(x => x.name.toLowerCase() === String(lines[k].who).toLowerCase()), v = c ? c.voice : { gender: 'male', tone: 'calm narrator', name: '' };
      note(p, `Voice for shot ${i + 1}, line ${k + 1}…`);
      try { const buf = await g.enqueue({ kind: 'voice', text: lines[k].line, voice: { name: v.name || '', gender: v.gender, tone: v.tone || '' }, lang: p.lang, seed: crypto.randomInt(1e9) }, { wait: 6 * 60000 }); fs.writeFileSync(f, buf); fl.voice[k] = name; fl.vt[k] = vt; orphan(p, old); }
      catch (e) { fl.voice[k] = ''; note(p, `Voice failed (${e.message}); the line is subtitle only.`); }
    }
    store.save();
  }
}
async function stepMusic(p, o) {
  const pl = p.plan, g = gj(), dir = pdir(p), f = path.join(dir, 'music.wav');
  if (p.music === 'none' || p.music === 'synth') return; if (p.files.music && fs.existsSync(f) && !o.force.has('music')) return;
  if (!(p.music === 'pc' || g.can('music'))) { note(p, 'No music command on the PC worker: a simple background pad is added at the end.'); return; }
  note(p, 'Composing the music on your PC…'); const secs = Math.min(120, Math.max(20, Math.round(pl.shots.reduce((a, s) => a + s.sec, 0) + 6)));
  try { const buf = await g.enqueue({ kind: 'music', prompt: pl.music.prompt || `${pl.music.mood} cinematic anime score, soft piano and strings, no vocals`, seconds: secs, seed: crypto.randomInt(1e9) }, { wait: 20 * 60000 }); fs.writeFileSync(f, buf); p.files.music = 'music.wav'; }
  catch (e) { note(p, `Music failed (${e.message}); a simple background pad is used.`); }
  store.save();
}
// ---------- the finished film ----------
const moveOf = cam => (/pull|zoom out|wide reveal|back/i.test(cam) ? 'pull' : /pan left|track left|left/i.test(cam) ? 'left' : /pan right|track right|right/i.test(cam) ? 'right' : /static|locked|still|hold/i.test(cam) ? 'none' : 'push');
function buildEdl(p) {
  const pl = p.plan, sz = SIZES[p.aspect][p.pro ? 'fhd' : p.quality], e = { w: sz[0], h: sz[1], fps: 24, subs: p.subs, shots: [] };
  if (p.titleCards) { e.title = { text: pl.title, sub: pl.logline ? pl.logline.slice(0, 90) : '', sec: 3.2 }; if (p.endText) e.end = { text: p.endText, sec: 2.8 }; }
  if (p.product) { const pm = p.promo || {}; e.end = { text: pm.brand || p.product.name, sub: [pm.phone, pm.url].filter(Boolean).join('  ·  '), sec: 3.5 }; }
  pl.shots.forEach((s, i) => {
    const fl = p.files.shots[i] || {}, lines = [...s.dialogue.map(d => d.line), ...(s.narration ? [s.narration] : [])];
    e.shots.push({ clip: fl.clip || '', still: fl.key || '', move: moveOf(s.camera), sec: s.sec, voice: lines.map((l, k) => ({ file: (fl.voice || [])[k] || '', line: l })), sfx: s.sfx.map((k, n) => ({ kind: k, at: n * 1.2 })), vfx: s.vfx });
  });
  if (p.files.music && p.music !== 'none') e.music = { file: p.files.music, vol: 0.35 }; else if (p.music !== 'none') e.synthMusic = pl.music.mood;
  return e;
}
async function stepFinish(p, o) {
  const g = gj(), dir = pdir(p), edl = buildEdl(p), out = path.join(dir, 'final.mp4'), used = new Set();
  edl.shots.forEach(s => { [s.clip, s.still, ...s.voice.map(v => v.file)].filter(Boolean).forEach(f => used.add(f)); }); if (edl.music) used.add(edl.music.file);
  const files = [...used].filter(f => fs.existsSync(path.join(dir, f))), onPc = p.finish === 'pc' || (p.finish === 'auto' && g.can('assemble')), srvOk = require('./media').hasFfmpeg();
  if (!onPc && !srvOk) throw new Error('This server has no ffmpeg and the PC worker cannot finish the film. Install ffmpeg on the PC and restart the worker.');
  note(p, onPc ? 'Finishing the film on your PC (titles, subtitles, sound effects, music)…' : 'Finishing the film on the server…'); p.pct = 90; store.save(); let res;
  if (onPc) { const buf = await g.enqueue({ kind: 'assemble', project: p.id, edl, files }, { wait: 45 * 60000 }); fs.writeFileSync(out, buf); try { res = JSON.parse(Buffer.from(buf.meta || '', 'base64').toString('utf8')); } catch { res = {}; } }
  else res = await asm().assemble(edl, { dir, out, font: tv.fontFile(), log: m => note(p, m) });
  p.files.final = 'final.mp4'; p.files.srt = ''; if (res && res.srt) { fs.writeFileSync(path.join(dir, 'final.srt'), res.srt); p.files.srt = 'final.srt'; } p.finishedAt = Date.now(); p.pct = 100;
}

// ---------- the weekly engine: small parts every day on the FREE daily allowance, the whole film at the weekend ----------
// Planning (one AI call per chapter), pictures, voices and music are done a little at a time: whenever the free daily AI allowance is used up the engine waits
// for the reset (or for the PC), and every finished piece is kept. The final film is put together from the finish day (default Saturday) on, so a long
// episode is ready by the end of the weekend. Pictures/animation/voices/music made on YOUR PC cost no credit at all.
const WEEKDAY = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
const dayNum = () => WEEKDAY[new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Karachi', weekday: 'short' }).format(new Date())] || 1;
const dayStr = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date());
const sigOf = p => { const f = p.files || {}; return [Object.keys(f.cast || {}).length, Object.keys(f.locs || {}).length, (f.shots || []).reduce((a, x) => a + (x && x.key ? 1 : 0) + (x && x.clip ? 1 : 0) + ((x && x.voice) || []).filter(Boolean).length, 0), f.music ? 1 : 0, p.plan ? p.plan.shots.length : 0, p.draft ? p.draft.chapters.length : 0].join('/'); };
const complete = p => !!p.plan && p.plan.shots.every((s, i) => { const x = (p.files.shots || [])[i]; return x && (x.key || x.clip); });
function autoView(p) { const a = p.auto || {}; return { on: !!a.on, finishDay: a.finishDay || 6, pausedUntil: a.pausedUntil || 0, idle: !!a.idle, progress: sigOf(p) }; }
let autoBusy = false;
async function autoTick() {
  if (autoBusy) return; autoBusy = true;
  try {
    for (const p of S().projects.slice().reverse()) {
      const a = p.auto; if (!a || !a.on || p.status === 'done' || busy.has(p.id)) continue;
      if (a.sigBefore !== undefined) {                                           // the previous run just ended: did it achieve anything?
        const now = sigOf(p); a.idle = now === a.sigBefore && p.status !== 'error'; a.idleDay = dayStr(); delete a.sigBefore;
        if (p.status === 'error' && /allowance|limit|quota|free tier/i.test(p.msg || '')) a.pausedUntil = require('./freebudget').nextReset();
        else if (p.status === 'error') a.pausedUntil = Date.now() + 20 * 60000; store.save();
      }
      if (a.pausedUntil && Date.now() < a.pausedUntil) continue; if (a.idle && a.idleDay === dayStr() && !(dayNum() >= (a.finishDay || 6) && complete(p) && !p.files.final)) continue;
      try {
        if (!p.plan) { try { await makePlan(p.id); } catch (e) { a.pausedUntil = e.budget ? require('./freebudget').nextReset() : Date.now() + 20 * 60000; } store.save(); continue; }
        const dn = dayNum(), fin = dn >= (a.finishDay || 6) && (complete(p) || dn === 7), steps = ['sheets', 'keys', 'clips', 'voices', 'music'].concat(fin ? ['finish'] : []);
        a.sigBefore = sigOf(p); a.last = Date.now(); store.save(); run(p.id, steps, {});
      } catch (e) { a.pausedUntil = Date.now() + 20 * 60000; store.save(); }
      break;                                                                      // one project at a time
    }
  } finally { autoBusy = false; }
}
let autoTimer = null;
function startAuto() { if (autoTimer) return; autoTimer = setInterval(() => autoTick().catch(() => {}), 5 * 60000); setTimeout(() => autoTick().catch(() => {}), 20000); }
// ---------- the run ----------
const ORDER = ['sheets', 'keys', 'clips', 'voices', 'music', 'finish'], LABEL = { sheets: 'character & location sheets', keys: 'keyframes', clips: 'animation', voices: 'voices', music: 'music', finish: 'final film' };
function run(id, steps, { force = [], only, preview } = {}) {
  const p = find(id); if (!p) throw new Error('Project not found'); if (!p.plan) throw new Error('Make the plan first.'); if (busy.has(id)) throw new Error('This project is already working.');
  const want = (steps && steps.length ? steps : ORDER).filter(s => ORDER.includes(s)), o = { force: new Set(force), preview: !!preview, only: only === undefined ? undefined : +only, stop: () => busy.get(id) && busy.get(id).stopped };
  busy.set(id, { stopped: false }); p.status = 'working'; p.gate = ''; store.save();
  (async () => {
    try {
      const fn = { sheets: stepSheets, keys: stepKeys, clips: async (pp, oo) => { await stepAnim(pp, oo); await stepClips(pp, oo); }, voices: stepVoices, music: stepMusic, finish: stepFinish };
      for (const s of (p.engine === 'art' ? ORDER : ['sheets', 'keys', 'voices', 'clips', 'music', 'finish']).filter(x => want.includes(x))) { if (o.stop()) break; p.step = s; p.pct = 0; note(p, 'Step: ' + LABEL[s]); await fn[s](p, o);
        const nx = ORDER[ORDER.indexOf(s) + 1]; if (p.pro && o.only === undefined && !o.preview && want.length > 1 && ['sheets', 'keys', 'clips'].includes(s) && want.includes(nx) && !o.stop()) { p.gate = nx; note(p, `Stage finished: ${LABEL[s]}. Look at the results, fix what you do not like, then press Continue.`); break; } }
      p.status = o.stop() ? 'stopped' : (!p.gate && p.files.final && want.includes('finish') ? 'done' : 'planned'); p.step = ''; if (!p.gate) note(p, o.stop() ? 'Stopped.' : want.includes('finish') ? 'Done. Your episode is ready.' : 'Step finished.');
    } catch (e) { p.status = 'error'; p.step = ''; note(p, 'Stopped by an error: ' + e.message); }
    finally { busy.delete(id); store.save(); }
  })();
  return view(p);
}
// The director's comment on ONE shot ("she should look angry, camera from below"): the AI rewrites that shot, then it is drawn again (or only previewed).
async function direct(id, i, text, mode) {
  const p = find(id); if (!p || !p.plan || !p.plan.shots[+i]) throw new Error('Shot not found'); if (busy.has(id)) throw new Error('Wait until the running step is finished (or press Stop).');
  text = clean(text, 400); if (!text) throw new Error('Write what you want changed.'); i = +i; const pl = p.plan, sh = pl.shots[i];
  p.notes = p.notes || {}; p.notes[i] = { text, at: Date.now() };
  let revised = null;
  if (ai().available()) {
    try {
      const sys = 'You are the director of an anime studio. The producer gives a comment on ONE shot. Rewrite that shot so it follows the comment. Reply with ONE JSON object only (the same keys as the shot you get). Keep the characters, names and story consistent. Keep dialogue unless the comment is about it.';
      const t = await require('./freebudget').text(sys, `Characters: ${pl.cast.map(c => c.name + ' (' + c.look + ')').join('; ')}\nShot ${i + 1} JSON: ${JSON.stringify(sh)}\nProducer's comment: ${text}`, { maxTokens: 900, timeout: 60000 });
      const m = t && /\{[\s\S]*\}/.exec(t); if (m) revised = JSON.parse(m[0]);
    } catch {}
  }
  const plan = JSON.parse(JSON.stringify(pl));
  if (revised && typeof revised === 'object') Object.assign(plan.shots[i], revised, { location: revised.location || sh.location });
  else plan.shots[i].image = clean(sh.image + ' ' + text, 420);                                    // no AI: the comment is simply added to the picture text
  p.plan = cleanPlan(plan, p); store.save();
  const steps = p.engine === 'art' ? ['keys', 'clips'] : ['clips'];
  return run(id, p.engine === 'art' ? (mode === 'preview' ? ['keys'] : steps) : ['clips'], { force: mode === 'preview' && p.engine === 'art' ? ['keys'] : ['keys', 'clips'], only: i, preview: mode === 'preview' && p.engine !== 'art' });
}
function setDirector(id, text) { const p = find(id); if (!p) throw new Error('Project not found'); p.directorNote = clean(text, 500); store.save(); return view(p); }
function approve(id, i, ok) { const p = find(id); if (!p || !p.plan || !p.plan.shots[+i]) throw new Error('Shot not found'); const fl = (p.files.shots[+i] = p.files.shots[+i] || {}); fl.ok = !!ok; store.save(); return view(p); }
function lock(id, name, on) { const p = find(id); const c = p && p.plan && p.plan.cast.find(x => x.name === name); if (!c) throw new Error('Character not found'); c.locked = !!on; store.save(); return view(p); }
function stop(id) { const b = busy.get(id); if (b) b.stopped = true; const p = find(id); if (p) note(p, 'Stopping after the current job…'); return p ? view(p) : { ok: true }; }
function status() {
  const g = gj(); return { projects: list(), gpu: g.status(), ffmpeg: require('./media').hasFfmpeg(), aiReady: ai().available(), imageKeyReady: !!ai().keyFor('gemini').key, looks: Object.entries(an().LOOKS).map(([k, v]) => ({ key: k, label: v.label, note: v.note })), sfx: SFX, vfx: VFX, defaults: defaults() };
}
module.exports = { autopilot, writeStory, pick, direct, setDirector, approve, lock, startAuto, autoTick, status, create, get, update, remove, makePlan, run, stop, filePath, buildEdl, cleanPlan, ORDER };
