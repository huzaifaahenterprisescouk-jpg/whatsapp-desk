// Product motion-graphics videos: pick one or more shop products, pick a style, get a beat-synced promo film.
// The desk writes the storyboard (AI copy + shot recipes) and queues a "motion" job; the PC worker (tools/gpu-worker, needs Playwright) draws every
// frame in headless Chrome, finds the beat of the music, cuts on the beat and uploads the MP4. Only product data you already have is used on screen.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const store = require('./store'), tv = require('./trendvideo');
const social = () => require('./social'), gj = () => require('./gpujobs');
const clean = (t, n) => String(t == null ? '' : t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&#8377;|&amp;/g, m => (m === '&amp;' ? '&' : '')).replace(/\s+/g, ' ').trim();
const S = () => { const s = (store.db.motion = store.db.motion || { projects: [] }); if (!Array.isArray(s.projects)) s.projects = []; return s; };
const DIR = () => path.join(tv.DIR(), 'motion');
const find = id => S().projects.find(p => p.id === id);
const running = new Set(); let queueOn = false;

// the looks: palette + background pattern + cut style + which shot recipes, in order
const STYLES = {
  'neon-tech': { label: 'Neon tech', note: 'Dark, glowing cyan and magenta, grid floor', pattern: 'grid', transition: 'wipe', glow: true, grain: true, vignette: .5, palette: { bg1: '#0a0f1f', bg2: '#1b0f3a', acc: '#22d3ee', acc2: '#f0abfc', text: '#ffffff', card: '#ffffff' }, recipes: ['title', 'orbit', 'features', 'kinetic', 'price', 'pop', 'cta'] },
  'clean-studio': { label: 'Clean studio', note: 'Bright, soft, calm product showcase', pattern: 'dots', transition: 'wipe', glow: false, grain: false, vignette: .12, palette: { bg1: '#f7f4ef', bg2: '#e4ded3', acc: '#e5484d', acc2: '#f59e0b', text: '#1d1d1f', card: '#ffffff' }, recipes: ['title', 'pop', 'features', 'price', 'kinetic', 'cta'] },
  'luxury-gold': { label: 'Luxury gold', note: 'Black and gold, spotlight reveal, slow and rich', pattern: 'rays', transition: 'flash', glow: true, grain: true, vignette: .62, palette: { bg1: '#0b0b0b', bg2: '#1f1808', acc: '#d4af37', acc2: '#f5e6a8', text: '#fff8e6', card: '#ffffff' }, recipes: ['title', 'spot', 'orbit', 'features', 'price', 'cta'] },
  'bold-pop': { label: 'Bold pop', note: 'Loud colours, punchy words, sale energy', pattern: 'dots', transition: 'wipe', glow: false, grain: false, vignette: .25, palette: { bg1: '#ff4d6d', bg2: '#7b2cbf', acc: '#ffd60a', acc2: '#00f5d4', text: '#ffffff', card: '#ffffff' }, recipes: ['title', 'kinetic', 'pop', 'price', 'features', 'cta'] },
  'sunset-warm': { label: 'Sunset warm', note: 'Warm orange to plum, friendly and lifestyle', pattern: 'rays', transition: 'wipe', glow: true, grain: true, vignette: .4, palette: { bg1: '#ff7e5f', bg2: '#4a1942', acc: '#ffd166', acc2: '#ffffff', text: '#ffffff', card: '#ffffff' }, recipes: ['title', 'pop', 'orbit', 'features', 'price', 'cta'] },
  'ocean-fresh': { label: 'Ocean fresh', note: 'Deep blue and aqua, clean and trustworthy', pattern: 'grid', transition: 'wipe', glow: true, grain: false, vignette: .4, palette: { bg1: '#052e4a', bg2: '#0e7490', acc: '#67e8f9', acc2: '#a7f3d0', text: '#ffffff', card: '#ffffff' }, recipes: ['title', 'orbit', 'features', 'pop', 'price', 'cta'] },
  'brand-auto': { label: 'Match the product', note: 'Dark stage that picks its accent colour from the product picture', pattern: 'rays', transition: 'wipe', glow: true, grain: true, vignette: .5, brandColor: true, palette: { bg1: '#0d0d12', bg2: '#1a1a26', acc: '#ffb703', acc2: '#ffffff', text: '#ffffff', card: '#ffffff' }, recipes: ['title', 'pop', 'orbit', 'features', 'kinetic', 'price', 'cta'] },
};
const NOMINAL = { title: 4, orbit: 4, pop: 3.5, features: 4.5, kinetic: 3, price: 3.5, spot: 3.5, cta: 4 };
const SIZES = { '9:16': [720, 1280], '16:9': [1280, 720], '1:1': [900, 900] };

function view(p) { const st = ['queued', 'working'].includes(p.status) && !running.has(p.id) && !queueOn ? 'error' : p.status; return { ...p, status: st, error: st !== p.status ? 'Interrupted (the desk was restarted). Press Try again.' : p.error }; }
function status() {
  const g = gj().status();
  return { projects: S().projects.map(view), gpu: g, canMotion: gj().can('motion'), styles: Object.entries(STYLES).map(([k, v]) => ({ key: k, label: v.label, note: v.note, palette: v.palette })), audio: tv.audioList(), aiReady: require('./ai').available(), sizes: Object.keys(SIZES) };
}
function create(b = {}) {
  const ids = (Array.isArray(b.productIds) ? b.productIds : []).map(String).slice(0, 10); if (!ids.length) throw new Error('Select at least one product.');
  const all = new Map(social()._products().map(p => [String(p.id), p])), wimg = social().storeImages ? social().storeImages() : new Map();
  const o = { style: STYLES[b.style] ? b.style : 'neon-tech', format: SIZES[b.format] ? b.format : '9:16', duration: [10, 15, 20, 30, 45, 60].includes(+b.duration) ? +b.duration : 20, audioId: clean(b.audioId, 30), brand: clean(b.brand, 40), url: clean(b.url, 60), phone: clean(b.phone, 30), cta: clean(b.cta, 30), priceLabel: clean(b.priceLabel, 14), lang: clean(b.lang, 30) || 'English', engine: ['blender', 'cinematic'].includes(b.engine) ? 'blender' : 'ae', cinematic: b.engine === 'cinematic', aiImage: !!b.aiImage || !!b.model3d, model3d: !!b.model3d };
  if (o.audioId && !tv.audioList().some(a => a.id === o.audioId)) o.audioId = '';
  const made = [];
  for (const id of ids) {
    const prod = all.get(id); if (!prod) continue;
    const p = { id: crypto.randomBytes(5).toString('hex'), createdAt: Date.now(), status: 'queued', msg: 'Waiting in line…', productId: id, name: clean(prod.name, 120), image: prod.image || wimg.get && wimg.get(prod.id) || '', priceText: social().pkrText ? social().pkrText(prod) : '', cats: (prod.cats || []).slice(0, 3), seoTitle: clean((prod.seo || {}).title, 120), stock: prod.stock || '', ...o, file: '' };
    S().projects.unshift(p); made.push(p.id);
  }
  if (!made.length) throw new Error('Those products were not found. Press “Sync now” in Social posting first.');
  store.save(); kick(); return { ids: made, ...status() };
}
function remove(id) { const p = find(id); if (!p) throw new Error('Not found'); if (running.has(id)) throw new Error('This video is being made right now.'); S().projects = S().projects.filter(x => x !== p); try { fs.rmSync(path.join(DIR(), id), { recursive: true, force: true }); } catch {} store.save(); return { ok: true }; }
function retry(id) { const p = find(id); if (!p) throw new Error('Not found'); if (running.has(id)) throw new Error('Already working.'); p.status = 'queued'; p.error = ''; p.msg = 'Waiting in line…'; store.save(); kick(); return view(p); }
function filePath(id, name) { const p = find(id); if (!p || !/^[\w.-]{1,80}$/.test(String(name || ''))) return ''; const f = path.join(DIR(), id, name); return fs.existsSync(f) ? f : ''; }

// ---------- the storyboard ----------
async function copyFor(p) {
  const lines = [], words = p.name.split(/\s+/); let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > 16 && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); } if (cur) lines.push(cur);
  const fb = { lines: lines.slice(0, 3), tag: p.cats[0] || 'Now available', items: [p.stock && /instock/i.test(p.stock) ? 'In stock now' : '', p.phone ? 'Order on WhatsApp' : '', p.url ? 'Order online' : '', p.cats[0] || ''].filter(Boolean).slice(0, 3), words: [], sub: '', cta: p.cta || 'Order today', button: 'Shop now' };
  if (!fb.items.length) fb.items = ['Order today']; fb.words = (fb.tag + ' ' + (lines[0] || '')).split(/\s+/).filter(Boolean).slice(0, 4);
  if (!require('./ai').available()) return fb;
  try {
    const sys = 'You write the on-screen text of a short product motion-graphics video. Reply with ONE JSON object only: lines (1-3 short lines that spell the product name, max 18 characters per line), tag (max 5 words), items (exactly 3 short benefit lines, max 28 characters each), words (4 short punchy words for a rhythmic cut), sub (max 4 words, or an empty string), cta (max 4 words), button (max 2 words). Use ONLY facts in the data given. Never invent discounts, warranties, materials, sizes, numbers or awards: if the data has few facts, use honest generic lines such as "Order today" or "Available now".';
    const usr = `Language: ${p.lang}\nProduct: ${p.name}\nCategories: ${p.cats.join(', ') || '-'}\nSEO title: ${p.seoTitle || '-'}\nPrice: ${p.priceText || '-'}\nIn stock: ${/instock/i.test(p.stock) ? 'yes' : 'unknown'}\nCustom call to action: ${p.cta || '-'}`;
    const t = await require('./freebudget').text(sys, usr, { maxTokens: 700, timeout: 60000 }), m = /\{[\s\S]*\}/.exec(t || ''); if (!m) return fb; const j = JSON.parse(m[0]), arr = (x, n, k) => (Array.isArray(x) ? x : []).map(v => clean(v, k)).filter(Boolean).slice(0, n);
    return { lines: arr(j.lines, 3, 20).length ? arr(j.lines, 3, 20) : fb.lines, tag: clean(j.tag, 40) || fb.tag, items: arr(j.items, 3, 32).length ? arr(j.items, 3, 32) : fb.items, words: arr(j.words, 4, 14).length >= 2 ? arr(j.words, 4, 14) : fb.words, sub: clean(j.sub, 30), cta: p.cta || clean(j.cta, 30) || fb.cta, button: clean(j.button, 16) || fb.button };
  } catch { return fb; }
}
async function storyboard(p) {
  const st = STYLES[p.style], c = await copyFor(p), [w, h] = SIZES[p.format], hasPrice = !!p.priceText;
  const rec = st.recipes.filter(r => r !== 'price' || hasPrice);
  return { w, h, fps: 30, name: p.name, brand: p.brand, cats: p.cats.join(' · '), tag: c.tag, lines: c.lines, items: c.items, words: c.words, sub: c.sub, price: p.priceText, priceLabel: p.priceLabel || 'ONLY', cta: c.cta, button: c.button, url: p.url, phone: p.phone,
    pattern: st.pattern, transition: st.transition, glow: st.glow, grain: st.grain, vignette: st.vignette, brandColor: !!st.brandColor, palette: st.palette, shots: rec.map(r => ({ recipe: r, sec: NOMINAL[r] || 3.5 })) };
}
const ffbin = () => process.env.FFMPEG || 'ffmpeg';
function runFf(args) { return new Promise((ok, no) => { const c = require('child_process').spawn(ffbin(), ['-y', '-v', 'error', ...args]); let e = ''; c.stderr.on('data', d => { e += d; }); c.on('error', no); c.on('close', code => (code === 0 ? ok() : no(new Error('ffmpeg: ' + e.trim().split('\n').pop())))); }); }
// Blender 3D commercial: the PC renders the silent film, the desk adds the music (your track, or a soft beat made here)
// Claude (or Gemini) LOOKS at the product picture and describes its 3D shape as plain numbers (no code is ever run from the AI): Blender builds it.
const num = (v, lo, hi, d) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
const rgb = (c, d) => (Array.isArray(c) && c.length >= 3 ? c.slice(0, 3).map(x => Math.round(num(x, 0, 255, 128))) : d);
function cleanShape(j) {
  if (!j || j.fits === false) return null;
  const o = { kind: j.kind === 'box' ? 'box' : 'revolve', text: clean(j.text, 24), textZ: num(j.textZ, 0.1, 0.95, 0.45), textSize: num(j.textSize, 0.4, 2, 1), textColor: rgb(j.textColor, [20, 20, 20]) };
  if (o.kind === 'box') { Object.assign(o, { w: num(j.w, 0.1, 2, 0.6), d: num(j.d, 0.05, 2, 0.3), h: num(j.h, 0.2, 2, 1), bevel: num(j.bevel, 0, 0.2, 0.04), color: rgb(j.color, [200, 200, 200]), rough: num(j.rough, 0, 1, 0.35), metal: num(j.metal, 0, 1, 0), bands: (Array.isArray(j.bands) ? j.bands : []).slice(0, 3).map(b => ({ z: num(b.z, 0, 1, 0.5), h: num(b.h, 0.02, 1, 0.2), color: rgb(b.color, [255, 255, 255]) })) }); return o; }
  o.parts = (Array.isArray(j.parts) ? j.parts : []).slice(0, 4).map(pt => ({ profile: (Array.isArray(pt.profile) ? pt.profile : []).slice(0, 30).map(q => [num(q[0], 0, 0.9, 0), num(q[1], 0, 1.2, 0)]), color: rgb(pt.color, [200, 200, 200]), rough: num(pt.rough, 0, 1, 0.35), metal: num(pt.metal, 0, 1, 0), glass: !!pt.glass })).filter(pt => pt.profile.length >= 2);
  if (!o.parts.length) return null; if (j.label && num(j.label.z1, 0, 1.2, 0) > num(j.label.z0, 0, 1.2, 0)) o.label = { z0: num(j.label.z0, 0, 1.2, 0), z1: num(j.label.z1, 0, 1.2, 0.5), color: rgb(j.label.color, [255, 255, 255]) };
  return o;
}
async function aiShape(dir, imageFile, name) {
  const gk = require('./ai').keyFor('gemini').key, ck = require('./ai').keyFor('anthropic').key; if (!gk && !ck) return null;
  const b64 = fs.readFileSync(path.join(dir, imageFile)).toString('base64'), mime = /png$/i.test(imageFile) ? 'image/png' : 'image/jpeg';
  const q = `Look at this product picture (${name}). Describe a simple 3D model of it as JSON only. If it is a bottle, can, cup, jar, tube, tin, vase or any round object use "kind":"revolve" with "parts": each part is a profile of [radius, height] points from bottom to top, height 0..1 for the whole product, radius relative to that height (a 1-tall bottle is about 0.15-0.35 wide); the first part is the body, extra parts are cap/neck/handle. If it is a box, phone, book, carton or similar use "kind":"box" with w,d,h (h about 1) and optional "bands" [{z,h,color}]. Colours are [r,g,b] 0-255 copied from the picture; also give rough 0-1, metal 0-1, glass true/false per part. Optional "label":{"z0","z1","color"} band on the body and short "text" (the brand/product word on it) with "textZ" height and "textColor". If the product is NOT something these shapes can describe well (clothes, bags, toys, irregular shapes) answer {"fits":false}. Reply with ONLY the JSON.`;
  try {
    require('./freebudget').spend('text'); let t = '';
    if (ck) { const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': ck, 'anthropic-version': '2023-06-01' }, body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 1500, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: mime, data: b64 } }, { type: 'text', text: q }] }] }), signal: AbortSignal.timeout(90000) }); const j = await r.json(); t = ((j.content || [])[0] || {}).text || ''; }
    else { const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${encodeURIComponent(gk)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: q }, { inline_data: { mime_type: mime, data: b64 } }] }] }), signal: AbortSignal.timeout(90000) }); const j = await r.json(); t = (((j.candidates || [])[0] || {}).content || { parts: [] }).parts.map(x => x.text || '').join(''); }
    const m = /\{[\s\S]*\}/.exec(t); return m ? cleanShape(JSON.parse(m[0])) : null;
  } catch { return null; }
}
const modelPart = dir => { const f = path.join(dir, 'product.glb'); if (fs.existsSync(f)) return { modelB64: fs.readFileSync(f).toString('base64'), modelExt: 'glb' }; try { return { shape: JSON.parse(fs.readFileSync(path.join(dir, 'shape.json'), 'utf8')) }; } catch { return {}; } };
async function makeBlender(p, dir, imageFile, say) {
  if (!gj().can('anim3d')) throw new Error('Your PC worker cannot render Blender yet: install Blender (blender.org, free) on the PC and restart the worker.');
  const st = STYLES[p.style], c = await copyFor(p), [w, h] = SIZES[p.format], sec = Math.max(8, Math.min(30, +p.duration || 10)), seed = parseInt(String(p.id).slice(0, 6), 16) || 1;
  const spec = { scene: 'product', w: Math.round(w / 2) * 2 > 1080 ? 1080 : Math.round(w / 2) * 2, h: h > 1920 ? 1920 : h, fps: 30, sec, name: p.name, lines: c.lines, tag: c.tag, price: p.priceText, priceLabel: p.priceLabel || 'ONLY', cta: c.cta, phone: p.phone, url: p.url, brand: p.brand, palette: st.palette, seed, imageB64: imageFile ? fs.readFileSync(path.join(dir, imageFile)).toString('base64') : '', imageExt: imageFile ? path.extname(imageFile).slice(1) : '', ...modelPart(dir) };
  say(`Your PC is rendering the 3D commercial in Blender (${sec} s; the first frames can take a minute)…`);
  const silent = await gj().enqueue({ kind: 'anim3d', spec }, { wait: 90 * 60000 }); fs.writeFileSync(path.join(dir, 'silent.mp4'), silent);
  let audio = ''; if (p.audioId) { const f = tv.audioPath(p.audioId); if (f) { audio = 'audio.mp3'; fs.copyFileSync(f, path.join(dir, audio)); } }
  const out = path.join(dir, 'final.mp4');
  try {
    say('Adding music…'); const beat = `aevalsrc='0.55*sin(2*PI*(52+90*exp(-30*mod(t,0.5454)))*mod(t,0.5454))*exp(-7*mod(t,0.5454))+0.07*sin(2*PI*220*t)*sin(2*PI*0.25*t)':s=44100:d=${sec}`;
    await runFf(['-i', path.join(dir, 'silent.mp4'), ...(audio ? ['-i', path.join(dir, audio)] : ['-f', 'lavfi', '-i', beat]), '-filter_complex', `[1:a]atrim=0:${sec},afade=t=out:st=${Math.max(0, sec - 1.2)}:d=1.2,volume=0.9[a]`, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', out]);
  } catch (e) { fs.copyFileSync(path.join(dir, 'silent.mp4'), out); }
  p.file = 'final.mp4'; p.finishedAt = Date.now();
}

// ---------- CINEMATIC product film: an AI director writes a shot list, AI makes extra product pictures, Blender renders each shot (own camera move), the edit joins them with crossfades, colour grade and music ----------
const MOVES = ['orbit', 'pushin', 'pullout', 'low', 'crane', 'macro'], SHOWS = ['tag', 'lines', 'price', 'cta', 'brand'];
async function directorPlan(p, n, c) {
  const fb = [['macro', ['tag'], 'macro close-up of the product details, dramatic rim light on a dark background'], ['low', ['lines'], 'heroic low-angle product shot, moody dark studio, light streaks'], ['orbit', ['lines'], 'the product turning slowly, glossy reflections on a dark floor'], ['crane', [], 'the product in a stylish lifestyle setting, shallow depth of field'], ['pushin', ['price'], 'powerful push-in on the product with glowing particles'], ['pullout', ['cta', 'brand'], 'final hero shot, product centred, brand reveal']];
  const mid = Array.from({ length: Math.max(0, n - 2) }, (_, i) => fb[i % 4]), seq = [...mid, fb[4], fb[5]].slice(-n);                      // hook, features…, price shot, final brand shot
  let plan = seq.map(([move, show, img]) => ({ move, show, img, line: '' }));
  try {
    const sys = 'You are a film director for professional product commercials (like top After Effects / Blender editors). Reply ONLY with JSON: {"shots":[{"move":"orbit|pushin|pullout|low|crane|macro","show":["tag","lines","price","cta","brand"],"img":"a vivid picture prompt of the SAME product in this shot (angle, light, setting, mood), no people, no text"}]}. First shot is a hook (macro or low), the middle shots show features, the second to last shows the price, the last shows cta+brand. Never use existing characters or brands other than the given one.';
    const t = await require('./freebudget').text(sys, `Product: ${p.name}\nCategories: ${(p.cats || []).join(', ')}\nStyle palette: ${p.style}\nShots: exactly ${n}\nHas price: ${p.priceText ? 'yes' : 'no'}`, { maxTokens: 1500, timeout: 60000 }), m = /\{[\s\S]*\}/.exec(t || '');
    const j = JSON.parse(m[0]); const sh = (j.shots || []).slice(0, n).map(x => ({ move: MOVES.includes(x.move) ? x.move : 'orbit', show: (Array.isArray(x.show) ? x.show : []).filter(k => SHOWS.includes(k)), img: clean(x.img, 300), line: '' }));
    if (sh.length >= Math.min(n, 3)) { while (sh.length < n) sh.push({ ...plan[sh.length] }); plan = sh; }
  } catch {}
  plan.forEach((s, i) => { if (!p.priceText) s.show = s.show.filter(k => k !== 'price'); s.show = s.show.filter(k => k !== 'cta' && k !== 'brand' || i === n - 1); if (i === n - 1) { s.show = [...new Set([...s.show, 'cta', 'brand'])]; } if (s.show.includes('price') || s.show.includes('cta')) s.show = s.show.filter(k => k !== 'lines'); if (i === 0 && !s.show.length) s.show = ['tag']; });
  return plan;
}
async function makeCinematic(p, dir, imageFile, say) {
  if (!gj().can('anim3d')) throw new Error('Your PC worker cannot render Blender yet: open the desktop app, "PC worker", and press "Install Blender now".');
  const st = STYLES[p.style], c = await copyFor(p), [w, h] = SIZES[p.format], total = Math.max(10, Math.min(60, +p.duration || 15)), SH = 3.2, XF = 0.35, n = Math.max(4, Math.min(14, Math.round((total + XF) / (SH - XF))));
  say('The AI director is planning ' + n + ' shots…'); const plan = await directorPlan(p, n, c);
  const orig = imageFile ? fs.readFileSync(path.join(dir, imageFile)) : null, ext = imageFile ? path.extname(imageFile).slice(1) : '', pics = [];
  const key = require('./ai').keyFor('gemini').key, fb = require('./freebudget'), ref = orig ? [orig.toString('base64')] : [];
  for (let i = 0; i < n; i++) {                                                                   // extra AI product pictures (a few distinct ones, reused by the other shots); failures keep the original picture
    let f = '';
    if (p.aiImage && key && orig && i < 4 && plan[i].img) { try { if (fb.status().blocked) throw new Error('limit'); fb.spend('image'); say(`AI is making product picture ${i + 1} for the edit…`); const out = path.join(dir, `shot-pic${i}.png`); await require('./animeseries').geminiImage(`Professional product photograph of exactly this product (same design, colours, shape): ${plan[i].img}. Product centred, plain light-coloured seamless background so it can be cut out, sharp, no text, no watermark.`, key, out, ref); f = out; } catch {} }
    pics.push(f);
  }
  const have = pics.filter(Boolean); const clips = [];
  for (let i = 0; i < n; i++) {
    const pf = pics[i] || (have.length ? have[i % have.length] : ''), buf = pf ? fs.readFileSync(pf) : orig, pe = pf ? 'png' : ext, last = i === n - 1;
    const spec = { scene: 'product', shot: true, move: plan[i].move, show: plan[i].show, w: Math.round(w / 2) * 2 > 1080 ? 1080 : Math.round(w / 2) * 2, h: h > 1920 ? 1920 : h, fps: 30, sec: SH, name: p.name, lines: i === 0 ? c.lines.slice(0, 1) : c.lines.slice(0, 2), tag: c.tag, price: p.priceText, priceLabel: p.priceLabel || 'ONLY', cta: c.cta, phone: p.phone, url: p.url, brand: p.brand, palette: st.palette, seed: (parseInt(String(p.id).slice(0, 6), 16) || 1) + i, imageB64: buf ? buf.toString('base64') : '', imageExt: pe || '', ...modelPart(dir) };
    say(`Your PC is rendering shot ${i + 1} of ${n} in Blender (${plan[i].move})…`); p.pct = Math.round(100 * i / n); store.save();
    const name = `shot${i}.mp4`; fs.writeFileSync(path.join(dir, name), await gj().enqueue({ kind: 'anim3d', spec }, { wait: 90 * 60000 })); clips.push(name);
  }
  say('Editing: crossfades, colour grade and music…');
  const len = n * SH - (n - 1) * XF, inp = clips.flatMap(f => ['-i', path.join(dir, f)]); let fc = '', prev = '[0:v]';
  for (let i = 1; i < n; i++) { const o = i === n - 1 ? '[vx]' : `[x${i}]`; fc += `${prev}[${i}:v]xfade=transition=${['fade', 'smoothleft', 'fadeblack', 'zoomin', 'fade', 'smoothright'][i % 6]}:duration=${XF}:offset=${(i * (SH - XF)).toFixed(3)}${o};`; prev = o; }
  fc += `[vx]eq=contrast=1.08:saturation=1.12,vignette=PI/5,fade=t=in:st=0:d=0.4,fade=t=out:st=${(len - 0.6).toFixed(2)}:d=0.6[v]`;
  let audio = ''; if (p.audioId) { const f = tv.audioPath(p.audioId); if (f) { audio = path.join(dir, 'audio.mp3'); fs.copyFileSync(f, audio); } }
  const beat = `aevalsrc='0.55*sin(2*PI*(52+90*exp(-30*mod(t,0.5454)))*mod(t,0.5454))*exp(-7*mod(t,0.5454))+0.07*sin(2*PI*220*t)*sin(2*PI*0.25*t)':s=44100:d=${len.toFixed(2)}`;
  const out = path.join(dir, 'final.mp4');
  await runFf([...inp, ...(audio ? ['-i', audio] : ['-f', 'lavfi', '-i', beat]), '-filter_complex', fc + `;[${n}:a]atrim=0:${len.toFixed(2)},afade=t=out:st=${(len - 1.2).toFixed(2)}:d=1.2,volume=0.9[a]`, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', out]);
  for (const f of clips) { try { fs.unlinkSync(path.join(dir, f)); } catch {} }
  p.file = 'final.mp4'; p.finishedAt = Date.now(); p.pct = 100;
}
async function makeOne(p) {
  const dir = path.join(DIR(), p.id); fs.mkdirSync(dir, { recursive: true }); const say = m => { p.msg = m; store.save(); };
  if (!gj().can('motion')) throw new Error('Your PC worker is not connected or cannot draw motion graphics yet (see tools/gpu-worker/README.txt: install Playwright).');
  say('Getting the product picture…'); let imageFile = '';
  if (p.image) { try { const r = await fetch(p.image, { headers: { 'User-Agent': 'Mozilla/5.0 (WhatsApp Desk)' }, signal: AbortSignal.timeout(30000) }); const b = Buffer.from(await r.arrayBuffer()); if (r.ok && b.length > 1500 && b.length < 15e6) { imageFile = 'product.' + (/png/i.test(r.headers.get('content-type') || '') ? 'png' : 'jpg'); fs.writeFileSync(path.join(dir, imageFile), b); } } catch {} }
  if (p.aiImage) {                                                                                  // AI makes a clean studio picture of the same product (white seamless background) from the shop photo
    try {
      const key = require('./ai').keyFor('gemini').key; if (!key) throw new Error('no Gemini key'); const fb = require('./freebudget'); if (fb.status().blocked) throw new Error('free picture limit reached');
      const ref = imageFile ? [fs.readFileSync(path.join(dir, imageFile)).toString('base64')] : []; fb.spend('image'); say('AI is making a clean studio picture of the product…');
      await require('./animeseries').geminiImage('Professional e-commerce product photograph of exactly this product, centred, front view, pure white seamless background, soft even studio light, sharp details, no text, no watermark, no props. Keep the product design, colours and shape identical.', key, path.join(dir, 'product-ai.png'), ref); imageFile = 'product-ai.png';
    } catch (e) { say('AI picture skipped (' + String(e.message).slice(0, 80) + '), using the shop photo…'); }
  }
  if (p.model3d && (p.engine === 'blender' || p.cinematic)) {                                       // a 3D model of the product: Claude/Gemini describe it from the picture, or the TripoSR add-on on the PC builds a mesh
    if (!imageFile) say('No product picture, so no 3D model can be made.');
    else {
      say('Claude is looking at the product to build its 3D shape…'); const shp = await aiShape(dir, imageFile, p.name);
      if (shp) { fs.writeFileSync(path.join(dir, 'shape.json'), JSON.stringify(shp)); p.hasModel = 'ai-shape'; say('3D shape ready (' + (shp.kind === 'box' ? 'box' : 'round object') + '). Blender builds it.'); }
      else if (gj().can('model3d')) { try { say('Your PC is building a 3D model from the picture (TripoSR, a few minutes)…'); const glb = await gj().enqueue({ kind: 'model3d', image: fs.readFileSync(path.join(dir, imageFile)).toString('base64'), seed: 7 }, { wait: 40 * 60000 }); if (glb.length < 2000) throw new Error('empty model'); fs.writeFileSync(path.join(dir, 'product.glb'), glb); p.hasModel = 'mesh'; } catch (e) { say('3D model failed (' + String(e.message).slice(0, 90) + '), using the picture card.'); } }
      else say('No 3D shape could be made (needs a Claude or Gemini key, and the product must be a bottle, can, jar, cup or box). Using the picture card.');
    }
  }
  if (p.cinematic) return makeCinematic(p, dir, imageFile, say);
  if (p.engine === 'blender') return makeBlender(p, dir, imageFile, say);
  let audio = ''; if (p.audioId) { const f = tv.audioPath(p.audioId); if (f) { audio = 'audio.mp3'; fs.copyFileSync(f, path.join(dir, audio)); } }
  say('Writing the on-screen text…'); const sb = await storyboard(p); const files = [imageFile, audio].filter(Boolean);
  say('Your PC is drawing the film (about a minute per 10 seconds of video)…');
  const buf = await gj().enqueue({ kind: 'motion', project: p.id, storyboard: sb, files, imageFile, audio, duration: p.duration, bpm: 110 }, { wait: 40 * 60000 });
  fs.writeFileSync(path.join(dir, 'final.mp4'), buf); p.file = 'final.mp4'; p.finishedAt = Date.now();
}
function kick() {
  if (queueOn) return; queueOn = true;
  (async () => {
    try {
      for (;;) {
        const p = S().projects.slice().reverse().find(x => x.status === 'queued'); if (!p) break;
        running.add(p.id); p.status = 'working'; p.error = ''; store.save();
        try { await makeOne(p); p.status = 'done'; p.msg = 'Ready.'; } catch (e) { p.status = 'error'; p.error = e.message; p.msg = ''; }
        running.delete(p.id); store.save();
      }
    } finally { queueOn = false; }
  })();
}
module.exports = { get: id => { const p = find(id); if (!p) throw new Error('Not found'); return view(p); }, status, create, remove, retry, filePath, STYLES };
