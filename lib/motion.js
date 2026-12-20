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
  const o = { style: STYLES[b.style] ? b.style : 'neon-tech', format: SIZES[b.format] ? b.format : '9:16', duration: [15, 20, 30].includes(+b.duration) ? +b.duration : 20, audioId: clean(b.audioId, 30), brand: clean(b.brand, 40), url: clean(b.url, 60), phone: clean(b.phone, 30), cta: clean(b.cta, 30), priceLabel: clean(b.priceLabel, 14), lang: clean(b.lang, 30) || 'English' };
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
async function makeOne(p) {
  const dir = path.join(DIR(), p.id); fs.mkdirSync(dir, { recursive: true }); const say = m => { p.msg = m; store.save(); };
  if (!gj().can('motion')) throw new Error('Your PC worker is not connected or cannot draw motion graphics yet (see tools/gpu-worker/README.txt: install Playwright).');
  say('Getting the product picture…'); let imageFile = '';
  if (p.image) { try { const r = await fetch(p.image, { headers: { 'User-Agent': 'Mozilla/5.0 (WhatsApp Desk)' }, signal: AbortSignal.timeout(30000) }); const b = Buffer.from(await r.arrayBuffer()); if (r.ok && b.length > 1500 && b.length < 15e6) { imageFile = 'product.' + (/png/i.test(r.headers.get('content-type') || '') ? 'png' : 'jpg'); fs.writeFileSync(path.join(dir, imageFile), b); } } catch {} }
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
module.exports = { status, create, remove, retry, filePath, STYLES };
