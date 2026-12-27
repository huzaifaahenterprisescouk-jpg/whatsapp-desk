// Anime series: Claude / Gemini invents an ORIGINAL anime cast and a running story (one episode a day) in which one of your products
// appears naturally. Each episode becomes a vertical "motion comic" video (anime-style pictures from Gemini image generation when
// available, slow camera moves, subtitles, the same audio track). The video is made once a day and posted to every connected platform
// at that platform's best time; platforms that are not connected show the time + caption + video for the admin to post by hand.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const store = require('./store');
const tv = require('./trendvideo'), ai = () => require('./ai'), social = () => require('./social');
const { ff, fontFile, wrap, clean, today, quotaErr } = tv;

// Visual looks: 2D and 3D, all ORIGINAL styles (no studio or franchise is imitated). `img` = picture prompt, `dir` = art direction stored in the series bible, `motion` = clip prompt.
const LOOKS = {
  '2d-anime': { label: '2D anime', note: 'Cel animation: ink outlines, flat shading, vivid colour', img: 'High quality 2D anime illustration, clean ink line art, flat cel shading, vivid colours, cinematic lighting', dir: '2D anime cel animation: clean ink outlines, flat cel shading with one soft shadow tone, vivid saturated palette, cinematic rim light, subtle film grain', motion: '2D anime cel animation' },
  '3d-cgi': { label: '3D animated film', note: 'Soft rounded CGI characters, filmic light', img: 'High quality 3D animated feature-film still, stylised CGI characters, soft subsurface skin, expressive eyes, global illumination, shallow depth of field, rich colour grade', dir: 'Stylised 3D CGI feature-film look: rounded character models, subsurface-scattered skin, global illumination, shallow depth of field, warm filmic colour grade', motion: '3D CGI animated film' },
  '3d-cel': { label: '3D anime (cel-shaded)', note: 'Game-cutscene look: toon shading + outlines', img: 'High quality 3D cel-shaded anime render, toon shading with ink outline pass, glowing rim light, dynamic camera angle, vivid colours', dir: '3D cel-shaded anime look like a modern game cutscene: toon shading with an ink outline pass, hard-edged shadows, glowing rim light, saturated colours', motion: '3D cel-shaded anime' },
  '2d-cartoon': { label: '2D cartoon', note: 'Bold outlines, bright flat colours, squash and stretch', img: 'High quality 2D cartoon illustration, thick bold outlines, flat bright colours, simple shapes, expressive poses, no gradients', dir: '2D western cartoon look: thick bold outlines, flat bright colours, simple geometric shapes, exaggerated squash-and-stretch poses', motion: '2D cartoon' },
  'chibi': { label: 'Cute chibi', note: 'Big heads, small bodies, pastel sparkle', img: 'High quality cute chibi illustration, big heads small bodies, pastel colours, soft shading, sparkles, clean line art', dir: 'Cute chibi look: big heads and small bodies, pastel palette, soft shading, sparkle highlights, rounded outlines', motion: 'cute chibi animation' },
  'storybook': { label: 'Storybook watercolour', note: 'Soft painted pages, gentle colours', img: 'High quality storybook watercolour illustration, soft paint on paper texture, gentle colours, hand-drawn outlines', dir: 'Storybook watercolour look: soft paint on visible paper texture, gentle muted colours, loose hand-drawn outlines, warm light', motion: 'storybook watercolour animation' },
};
const look = () => LOOKS[(T() || {}).look] || LOOKS['2d-anime'];
const DEF = { look: '2d-anime', on: false, genre: 'comedy adventure', language: 'English', country: '', buildAt: '06:00', platforms: [], times: {}, audioId: '', provider: '', extra: '', engine: 'image', gpuWait: 20, falKey: '', falRes: '480p', falCap: 12, falUse: { day: '', n: 0 }, voice: false, piperBin: '', piperModel: '', voiceLang: 'en', videoUrl: '', videoKey: '',
  bible: null, episodes: [], day: { day: '', ep: null }, usedProducts: [], lastError: '', retryAt: 0 };
const T = () => { const s = (store.db.animeSeries = store.db.animeSeries || {}); for (const k of Object.keys(DEF)) if (s[k] === undefined) s[k] = JSON.parse(JSON.stringify(DEF[k])); return s; };
const DIR = () => path.join(tv.DIR(), 'anime');
// General engagement patterns published for each platform (evenings, local time). They are NOT learned from your own audience: change any time in the table.
const BEST = { facebook: '19:00', instagram: '20:00', tiktok: '21:00', youtube: '17:00', snapchat: '22:00', pinterest: '21:00', whatsapp_status: '20:30', whatsapp_channel: '19:30' };
const bestFor = (s, k) => (s.times && /^\d\d:\d\d$/.test(s.times[k] || '') ? s.times[k] : BEST[k] || '19:00');

function status() {
  const s = T(), sp = social().publicStatus(), conn = new Set(tv.connectedPlatforms().map(p => p.key));
  const plats = sp.platforms.filter(p => p.on || p.key.startsWith('whatsapp')).filter(p => p.key !== 'whatsapp').map(p => ({ key: p.key, label: p.label, connected: conn.has(p.key), time: bestFor(s, p.key), on: !s.platforms.length || s.platforms.includes(p.key) }));
  return { free: require('./freebudget').status(), ...s, bible: s.bible, episodes: s.episodes.slice(-12).reverse(), usedProducts: undefined, platformsAll: plats, audio: tv.audioList(), ffmpeg: require('./media').hasFfmpeg(), aiReady: ai().available(), imageReady: !!ai().keyFor('gemini').key, keys: ai().keyStatus(), claudeReady: !!ai().keyFor('anthropic').key, rsvg: rasterizer() === 'rsvg', voiceEngine: require('./speech').engine(s), hasVideoKey: !!s.videoKey, videoKey: undefined, hasFalKey: !!s.falKey, looks: Object.entries(LOOKS).map(([k, v]) => ({ key: k, label: v.label, note: v.note })), look: LOOKS[s.look] ? s.look : '2d-anime', gpu: require('./gpujobs').status(), making: makingSince, slow: slowEngine(), falKey: undefined, falUse: s.falUse.day === today() ? s.falUse.n : 0, svgReady: !!rasterizer(),
    day: s.day.day === today() ? s.day.ep : null, products: social()._products().length };
}
function setConfig(b = {}) {
  const s = T();
  if (b.on !== undefined) s.on = !!b.on;
  if (b.genre !== undefined) s.genre = clean(b.genre, 80) || 'comedy adventure';
  if (b.language !== undefined) s.language = clean(b.language, 30) || 'English';
  if (b.country !== undefined) s.country = clean(b.country, 40);
  if (b.extra !== undefined) s.extra = clean(b.extra, 300);
  if (b.buildAt !== undefined && /^([01]\d|2[0-3]):[0-5]\d$/.test(b.buildAt)) s.buildAt = b.buildAt;
  if (Array.isArray(b.platforms)) s.platforms = b.platforms.map(String).slice(0, 20);
  if (b.times && typeof b.times === 'object') for (const [k, v] of Object.entries(b.times)) if (/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) s.times[String(k).slice(0, 24)] = v;
  if (b.audioId !== undefined) { if (b.audioId && !tv.audioList().some(a => a.id === b.audioId)) throw new Error('That audio file is not in the library.'); s.audioId = b.audioId || ''; }
  if (b.provider !== undefined) s.provider = ['', 'gemini', 'anthropic'].includes(b.provider) ? b.provider : '';
  if (b.voice !== undefined) s.voice = !!b.voice;
  for (const k of ['piperBin', 'piperModel']) if (b[k] !== undefined) s[k] = clean(b[k], 300);
  if (b.voiceLang !== undefined) s.voiceLang = clean(b.voiceLang, 12).replace(/[^a-z0-9+-]/gi, '') || 'en';
  if (b.videoUrl !== undefined) { const u = clean(b.videoUrl, 300); if (u && !/^https?:\/\//i.test(u)) throw new Error('The video generator address must start with http:// or https://'); s.videoUrl = u; }
  if (b.videoKey) s.videoKey = clean(b.videoKey, 200);
  if (b.look !== undefined && LOOKS[b.look]) { const ch = s.look !== b.look; s.look = b.look; if (ch && s.bible) s.bible.style = LOOKS[b.look].dir; }  // changing the look re-styles every new picture of the running series
  if (b.gpuWait !== undefined) s.gpuWait = Math.min(120, Math.max(3, Math.round(+b.gpuWait) || 20));
  if (b.falKey) s.falKey = clean(b.falKey, 200);
  if (b.falRes !== undefined) s.falRes = ['480p', '720p'].includes(b.falRes) ? b.falRes : '480p';
  if (b.falCap !== undefined) s.falCap = Math.min(60, Math.max(1, Math.round(+b.falCap) || 12));
  if (b.engine !== undefined) s.engine = ['cards', 'claude', 'puppet', 'external', 'fal', 'gpu'].includes(b.engine) ? b.engine : 'image';
  store.save(); return status();
}
const J = t => { const m = /\{[\s\S]*\}/.exec(t || ''); if (!m) throw new Error('The AI did not return usable JSON. Try again.'); try { return JSON.parse(m[0]); } catch { throw new Error('The AI did not return usable JSON. Try again.'); } };
const gen = async (sys, usr, s, n = 1400) => { const t = await require('./freebudget').text(sys, usr, { provider: s.provider || undefined, maxTokens: n, timeout: 60000 }); if (!t) throw new Error('No AI key is set (Settings → AI assistant). Add a Gemini (free) or Claude key.'); return t; };

// ---------- the series bible: title, world, ORIGINAL characters ----------
async function createSeries({ reset } = {}) {
  const s = T(); if (s.bible && !reset) return s.bible;
  const sys = 'You create original anime series for short vertical social videos. Everything must be ORIGINAL: never use existing anime, manga, game or film characters, names, worlds or catchphrases. Reply with ONE JSON object only. Keys: title, logline (1 sentence), world (2 sentences), tone, style (the art direction in 25 words: line, colour palette, lighting, film-grain or paper texture; reused in every picture), characters (array of 3 to 4 objects: name, role, personality (1 sentence), look (a fixed visual description for illustrators: hair, eyes, outfit, colours, one signature item; 25 words max)). Family friendly.';
  const j = J(await gen(sys, `Visual look (the art direction must follow it): ${look().dir}. Genre: ${s.genre}. Audience: ${s.country || 'general'}. Language of names/dialogue: ${s.language}.${s.extra ? ' Owner wishes: ' + s.extra : ''} The series will quietly feature the owner's shop products inside the story, so give the world a place where everyday products fit (a town, a school, a market, a travelling crew).`, s));
  const ch = (Array.isArray(j.characters) ? j.characters : []).slice(0, 4).map(c => ({ name: clean(c.name, 30), role: clean(c.role, 40), personality: clean(c.personality, 140), look: clean(c.look, 220) })).filter(c => c.name && c.look);
  if (ch.length < 2) throw new Error('The AI returned too few characters. Try again.');
  s.bible = { title: clean(j.title, 60) || 'Untitled series', logline: clean(j.logline, 200), world: clean(j.world, 300), tone: clean(j.tone, 80), style: clean(j.style, 220), characters: ch, at: Date.now() };
  if (reset) s.episodes = []; store.save(); return s.bible;
}
// ---------- product of the day ----------
function pickProduct(s) {
  const all = social()._products().filter(p => p.stock !== 'outofstock' && p.name && !social().isPrivate(p)); if (!all.length) throw new Error('No product to promote: press “Sync now” in Social posting first.');
  const seen = s.usedProducts; all.sort((a, b) => { const ia = seen.lastIndexOf(a.id), ib = seen.lastIndexOf(b.id); return ia - ib || (b.image ? 1 : 0) - (a.image ? 1 : 0); });
  return all[0];
}
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ').trim();
// ---------- the episode script ----------
async function writeEpisode(s, prod) {
  const b = s.bible, n = s.episodes.length + 1, last = s.episodes.slice(-6).map(e => `Ep ${e.n} "${e.title}": ${e.summary}`).join('\n') || 'This is episode 1: introduce the cast and the world.';
  const sys = 'You write one episode of an original anime series for a 25-second vertical video (6 scenes). Reply with ONE JSON object only. Keys: title (max 6 words), summary (1 sentence for the story memory), scenes (array of exactly 6 objects: speaker (a character name or "Narrator"), line (what is said or narrated, max 16 words), camera (the shot like a TV anime director: shot size close-up / medium / wide, angle, and ONE camera move such as slow push-in, pull-back, pan left, tilt up, handheld; hold on faces for dialogue and cut on the beat; max 12 words), art (an illustration prompt in English: the exact moment, background, light, mood, max 35 words; do not describe the characters\' faces or clothes, that is added separately; no text or letters in the picture)), caption (max 220 chars, a hook for the next episode), hashtags (6 to 9 words without #). Rules: continue the running story; a cliffhanger in scene 6 is NOT needed but a reason to watch tomorrow is; the product appears naturally in scenes 3 to 5 as something a character uses, finds or recommends, with one honest benefit taken ONLY from the product facts; never invent prices, discounts, awards or claims; keep it family friendly and positive.';
  const usr = `SERIES: ${b.title}. ${b.logline}\nWORLD: ${b.world}\nTONE: ${b.tone}\nCAST: ${b.characters.map(c => `${c.name} (${c.role}; ${c.personality})`).join('; ')}\nSTORY SO FAR:\n${last}\n\nWrite EPISODE ${n}. Language of the lines: ${s.language}.\nPRODUCT TO WORK INTO THE STORY: ${prod.name}${prod.priceText ? ', price ' + plain(prod.priceText) : ''}. Facts: ${clean(plain((prod.seo || {}).desc || prod.description || ''), 300) || 'none given, so say only what the name shows'}.${s.extra ? '\nOwner wishes: ' + s.extra : ''}`;
  const j = J(await gen(sys, usr, s, 1800));
  const scenes = (Array.isArray(j.scenes) ? j.scenes : []).slice(0, 6).map(x => ({ speaker: clean(x.speaker, 30) || 'Narrator', line: clean(x.line, 120), art: clean(x.art, 260), camera: clean(x.camera, 100) })).filter(x => x.line);
  if (scenes.length < 4) throw new Error('The AI episode was too short. Try again.');
  return { n, title: clean(j.title, 60) || 'Episode ' + n, summary: clean(j.summary, 220), scenes, caption: clean(j.caption, 240), tags: (Array.isArray(j.hashtags) ? j.hashtags : []).map(x => '#' + String(x).replace(/[^\p{L}\p{N}_]/gu, '')).filter(x => x.length > 1).slice(0, 9) };
}
// ---------- pictures ----------
let goodImg = '';
async function drawScene(sc, b, key, file) {
  const looks = b.characters.filter(c => new RegExp('\\b' + c.name.replace(/[^\p{L}\p{N} ]/gu, '') + '\\b', 'i').test(sc.speaker + ' ' + sc.art + ' ' + sc.line)).slice(0, 2);
  const cast = (looks.length ? looks : b.characters.slice(0, 1)).map(c => `${c.name}: ${c.look}`).join('. ');
  const prompt = `${look().img}, vertical 9:16, no text, no letters, no watermark. Scene: ${sc.art}${sc.camera ? '. Shot: ' + sc.camera : ''}. Characters (keep exactly this design): ${cast}. Setting: ${b.world}${b.style ? '. Art direction: ' + b.style : ''}`;
  await geminiImage(prompt, key, file);
}
// one picture from Gemini (refs = pictures of the characters, as base64 PNG/JPEG strings, to keep them on-model)
async function geminiImage(prompt, key, file, refs = []) {
  // Google renames / retires image models; try the current ones in turn and remember the one that works
  const names = [...new Set([goodImg, 'gemini-3.1-flash-image', 'gemini-3.1-flash-image-preview', 'gemini-2.5-flash-image'].filter(Boolean))]; let r, j, lastErr;
  for (const name of names) {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${name}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [...refs.slice(0, 3).map(b => ({ inlineData: { mimeType: b.startsWith('/9j/') ? 'image/jpeg' : 'image/png', data: b } })), { text: prompt }] }], generationConfig: { responseModalities: ['IMAGE'] } }), signal: AbortSignal.timeout(90000) });
    j = await r.json().catch(() => ({})); if (r.ok) { goodImg = name; break; }
    lastErr = (j.error && j.error.message) || 'Image error ' + r.status; if (!(r.status === 404 || /no longer available|not found|is not supported|deprecated|retired/i.test(lastErr))) throw new Error(lastErr);
  }
  if (!r.ok) throw new Error(lastErr);
  const part = (((j.candidates || [])[0] || {}).content || {}).parts; const img = (part || []).find(p => p.inlineData || p.inline_data); const d = img && (img.inlineData || img.inline_data);
  if (!d || !d.data) throw new Error('The image model returned no picture (it may have refused the prompt).');
  fs.writeFileSync(file, Buffer.from(d.data, 'base64'));
}
// ---------- Claude draws the scene itself as vector (SVG) anime art, then ffmpeg / rsvg turns it into a picture ----------
const { spawnSync } = require('child_process');
let rast;                                                                           // which tool can turn an SVG into a PNG on this server
function rasterizer() { if (rast !== undefined) return rast; rast = ''; try { if (spawnSync('rsvg-convert', ['--version'], { stdio: 'ignore' }).status === 0) rast = 'rsvg'; } catch {} if (!rast) { try { const o = spawnSync('ffmpeg', ['-hide_banner', '-decoders'], { encoding: 'utf8' }); if (/librsvg|\bsvg\b/.test(o.stdout || '')) rast = 'ffmpeg'; } catch {} } return rast; }
const safeSvg = t => { const m = /<svg[\s\S]*<\/svg>/i.exec(t || ''); if (!m) return ''; const x = m[0]; return /<script|<image|foreignObject|<iframe|<use[^>]+href\s*=\s*["']https?:|\son\w+\s*=|@import|url\(\s*["']?https?:|<!ENTITY/i.test(x) || x.length > 60000 ? '' : x; };
async function claudeScene(sc, b, file) {
  const tool = rasterizer(); if (!tool) throw new Error('This server cannot turn SVG into pictures (install librsvg2-bin).');
  const k = ai().keyFor('anthropic'); if (!k.key) throw new Error('Add a Claude key (Settings → AI assistant) for Claude to draw the scenes.');
  const looks = b.characters.filter(c => new RegExp('\\b' + c.name.replace(/[^\p{L}\p{N} ]/gu, '') + '\\b', 'i').test(sc.speaker + ' ' + sc.art + ' ' + sc.line)).slice(0, 2), cast = (looks.length ? looks : b.characters.slice(0, 1)).map(c => `${c.name}: ${c.look}`).join('. ');
  const sys = 'You are an anime background and character artist who draws with SVG code. Output ONLY one complete <svg> element, nothing else, no markdown. Use viewBox="0 0 720 1280" (vertical). Style: clean anime illustration, flat cel shading, soft gradients (linearGradient / radialGradient), bold outlines, big expressive eyes with highlights, detailed layered background (sky, buildings, trees, lights), warm cinematic lighting. Draw the characters with exactly the given hair, eyes and outfit. Leave the bottom 300 px calm (subtitles go there). Allowed: path, rect, circle, ellipse, polygon, g, defs, gradients, filter blur. Forbidden: text, script, image, external links, foreignObject.';
  const t = await ai().generate(sys, `Scene: ${sc.art}${sc.camera ? '\nShot: ' + sc.camera : ''}\nCharacters (keep this exact design): ${cast}\nWorld: ${b.world}\nMood: ${b.tone}${b.style ? '\nArt direction: ' + b.style : ''}`, { provider: 'anthropic', maxTokens: 6000, timeout: 120000 });
  const svg = safeSvg(t); if (!svg) throw new Error('Claude did not return a usable drawing.');
  const sf = file.replace(/\.png$/, '.svg'); fs.writeFileSync(sf, svg);
  if (tool === 'rsvg') { const r = spawnSync('rsvg-convert', ['-w', '720', '-h', '1280', '-b', 'white', '-o', file, sf], { timeout: 60000 }); if (r.status !== 0 || !fs.existsSync(file)) throw new Error('The drawing could not be rendered.'); }
  else await ff(['-i', sf, '-vf', 'scale=720:1280', '-frames:v', '1', file]);
}
// ---------- REAL character animation: "puppet" engine ----------
// Every character is drawn ONCE as a rig (separate SVG parts: body, head, hair, open / closed eyes, closed / open mouth). Each video frame is then
// composed with moving parts: breathing, swaying, blinking, mouth moving while the character speaks, a bounce on every line, sliding in from the side;
// the background gets a slow camera move. Frames are drawn with rsvg-convert and put together by ffmpeg. It is 2D puppet animation (like a
// simple web cartoon), not studio animation, and the mouth moves while the line is on screen (there is no voice to sync to).
const { spawn } = require('child_process');
const PARTS = ['hairBack', 'body', 'head', 'eyesOpen', 'eyesClosed', 'mouthClosed', 'mouthOpen', 'hairFront'], NEED = ['body', 'head', 'eyesOpen', 'eyesClosed', 'mouthClosed', 'mouthOpen'];
const frag = t => { const x = String(t || '').trim().replace(/^```\w*|```$/gm, '').trim(); return !x || x.length > 30000 || /<script|<image|foreignObject|<iframe|<svg|<\?xml|\son\w+\s*=|@import|https?:|<text|<!ENTITY/i.test(x) ? '' : x; };
const prefixIds = (x, pre) => x.replace(/\bid="([^"]+)"/g, `id="${pre}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${pre}$1)`).replace(/href="#([^"]+)"/g, `href="#${pre}$1"`);
async function makeRig(c, b, s) {
  const sys = `You are a 2D character rigger who draws with SVG code. Draw ONE anime character as separate parts for puppet animation. Output ONLY the parts below, each introduced by a line "=== name ===" and followed by SVG elements (no <svg> wrapper, no markdown, no text elements). All parts share ONE coordinate system 400 wide x 600 tall: the character stands facing the viewer, centred on x=200, feet at y=580, head centre about (200,190) and about 150 px wide, eyes around y=200 (left eye x~165, right x~235), mouth around (200,262), neck at y~300, body from y=295 to the feet with arms at the sides. Style: clean anime cel shading, bold dark outlines, flat colours with soft gradients, large expressive eyes with highlights, a friendly look. Parts, in this order: hairBack (hair behind the head, may be empty comment), body (neck, clothes, arms, legs, shoes), head (face skin, ears, nose, eyebrows; NO eyes and NO mouth), eyesOpen (both eyes open, with irises and highlights), eyesClosed (both eyes closed, simple curved lines, same positions), mouthClosed (a small smile), mouthOpen (open mouth speaking, with tongue), hairFront (fringe and side locks over the forehead). Use exactly the hair, eyes and outfit given. Forbidden: script, image, external links, text.`;
  const t = await require('./freebudget').text(sys, `Character: ${c.name}, ${c.role}. ${c.personality}\nLook (keep exactly): ${c.look}`, { provider: s.provider || 'anthropic', maxTokens: 7000, timeout: 150000 });
  const parts = {}; for (const m of String(t || '').matchAll(/===\s*(\w+)\s*===\s*([\s\S]*?)(?====\s*\w+\s*===|$)/g)) if (PARTS.includes(m[1])) { const f = frag(m[2]); if (f) parts[m[1]] = f; }
  const miss = NEED.filter(k => !parts[k]); if (miss.length) throw new Error(`The drawing of ${c.name} was incomplete (${miss.join(', ')}).`);
  return parts;
}
async function ensureRigs(s) { const b = s.bible; for (const c of b.characters) if (!c.rig) { c.rig = await makeRig(c, b, s); store.save(); } }
function charSvg(c, idx, st) { // st: { x, y, sc, flip, t, speaking, phase, enter }
  const r = c.rig, t = st.t, pre = 'c' + idx + '_', ease = Math.min(1, Math.max(0, t / 0.6)), e = 1 - Math.pow(1 - ease, 3);
  const bob = st.speaking ? Math.abs(Math.sin(t * 9 + st.phase)) * -10 : Math.sin(t * 2 + st.phase) * 3, sway = Math.sin(t * 1.4 + st.phase) * 1.3 + (st.speaking ? Math.sin(t * 6) * 1.2 : 0), sq = 1 + Math.sin(t * 2.2 + st.phase) * 0.008;
  const blink = ((t + st.phase) % 3.2) < 0.15, open = st.mouth !== undefined ? (st.speaking && !!st.mouth[Math.floor(t * 25)]) : st.speaking && t > 0.5 && Math.floor(t * 7 + st.phase * 3) % 3 !== 0, x = st.x + (1 - e) * st.enter;
  const g = k => r[k] ? `<g>${prefixIds(r[k], pre)}</g>` : '';
  return `<g transform="translate(${x.toFixed(1)},${(st.y + bob).toFixed(1)}) rotate(${sway.toFixed(2)}) scale(${(st.flip * st.sc).toFixed(3)},${(st.sc * sq).toFixed(3)}) translate(-200,-580)">${g('hairBack')}${g('body')}${g('head')}${g(blink ? 'eyesClosed' : 'eyesOpen')}${g(open ? 'mouthOpen' : 'mouthClosed')}${g('hairFront')}</g>`;
}
const rsvgPng = (svg, out) => new Promise((ok, no) => { const p = spawn('rsvg-convert', ['-w', '720', '-h', '1280', '-f', 'png', '-o', out]); let err = ''; p.stderr.on('data', d => { err += d; }); p.on('error', no); p.on('close', c => c === 0 ? ok() : no(new Error('rsvg: ' + err.slice(0, 120)))); p.stdin.end(svg); });
async function pool(n, items, fn) { let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } })); }
async function gradientBg(i, file) { const [c1, c2] = PAL[i % PAL.length]; await ff(['-f', 'lavfi', '-i', `gradients=s=720x1280:c0=${c1}:c1=${c2}:x0=0:y0=0:x1=720:y1=1280:rate=1`, '-frames:v', '1', file]); }
async function backgroundSvg(sc, b, file) { // Claude paints the background only (no characters)
  const k = ai().keyFor('anthropic'); if (!k.key) throw new Error('no Claude key');
  const sys = 'You are an anime background artist who draws with SVG code. Output ONLY one complete <svg> element, no markdown. viewBox="0 0 720 1280" vertical. Painted anime background: sky or room, layered scenery, soft gradients, warm cinematic light, NO characters, NO text. Keep the lower 300 px calm. Allowed: path, rect, circle, ellipse, polygon, g, defs, gradients, blur filter. Forbidden: text, script, image, external links.';
  const t = await ai().generate(sys, `Place and moment: ${sc.art}\nWorld: ${b.world}\nMood: ${b.tone}`, { provider: 'anthropic', maxTokens: 5000, timeout: 120000 });
  const svg = safeSvg(t); if (!svg) throw new Error('no usable background'); await rsvgPng(svg, file);
}
async function puppetClip(i, sc, ep, s, dir, SEC, notes, env) {
  const fb = require('./freebudget'), bg = path.join(dir, `bg${i}.png`); let ok = false;
  if (ai().keyFor('anthropic').key) { try { fb.spend('image'); await backgroundSvg(sc, s.bible, bg); ok = true; } catch (e) { notes.push(e.message.slice(0, 100)); } }
  if (!ok) await gradientBg(i, bg);
  const cs = s.bible.characters, by = n => cs.findIndex(c => c.name.toLowerCase() === String(n || '').toLowerCase());
  const sp = by(sc.speaker), text = `${sc.art} ${sc.line}`.toLowerCase(); let others = cs.map((c, k) => k).filter(k => k !== sp && text.includes(cs[k].name.toLowerCase()));
  const cast = []; if (sp >= 0) cast.push(sp); if (others.length && cast.length < 2) cast.push(others[0]); if (!cast.length) cast.push(others[0] !== undefined ? others[0] : 0);
  const two = cast.length === 2, N = Math.round(SEC * 25), fd = path.join(dir, `f${i}`); fs.mkdirSync(fd, { recursive: true });
  await pool(4, Array.from({ length: N }, (_, k) => k), async k => {
    const t = k / 25, parts = cast.map((ci, j) => charSvg(cs[ci], ci, { x: two ? (j === 0 ? 230 : 500) : 360, y: 1010, sc: two ? 1.2 : 1.45, flip: two && j === 1 ? -1 : 1, t, speaking: ci === sp, phase: ci * 1.7 + i, enter: two ? (j === 0 ? -420 : 420) : (i % 2 ? 420 : -420), mouth: env }));
    await rsvgPng(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="720" height="1280" viewBox="0 0 720 1280">${parts.join('')}</svg>`, path.join(fd, `c${String(k).padStart(3, '0')}.png`));
  });
  const clip = path.join(dir, `clip${i}.mp4`), zoom = i % 2 ? `z='1.10-0.0006*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'` : `z='min(zoom+0.0007,1.10)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
  await ff(['-i', bg, '-framerate', '25', '-i', path.join(fd, 'c%03d.png'), '-filter_complex', `[0:v]scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560,zoompan=${zoomS}:d=${N}:s=720x1280:fps=25[b];[b][1:v]overlay=0:0:shortest=1,format=yuv420p[v]`, '-map', '[v]', '-frames:v', String(N), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', clip], 300000);
  try { fs.rmSync(fd, { recursive: true, force: true }); } catch {}
  return clip;
}

// ---------- an external video generator you run yourself (ComfyUI / Replicate / Colab wrapper ...) ----------
// The desk sends POST { prompt, seconds, aspect: "9:16" } (+ "Authorization: Bearer <key>") and expects an MP4 back (video/mp4 body) or JSON { "url": "https://...mp4" }.
async function externalClip(i, sc, ep, s, dir, dur) {
  if (!s.videoUrl) throw new Error('No video generator address set.');
  const cs = s.bible.characters.filter(c => (sc.speaker + ' ' + sc.art + ' ' + sc.line).toLowerCase().includes(c.name.toLowerCase())).slice(0, 2).map(c => `${c.name}: ${c.look}`).join('. ');
  const prompt = `${look().motion} style, vertical 9:16, smooth character animation. ${sc.art}.${sc.camera ? ' Camera: ' + sc.camera + '.' : ''} ${cs}. ${s.bible.world}.${s.bible.style ? ' ' + s.bible.style : ''}`.slice(0, 1200);
  const r = await fetch(s.videoUrl, { method: 'POST', headers: { 'content-type': 'application/json', ...(s.videoKey ? { Authorization: 'Bearer ' + s.videoKey } : {}) }, body: JSON.stringify({ prompt, seconds: Math.round(dur), aspect: '9:16' }), signal: AbortSignal.timeout(900000) });
  if (!r.ok) throw new Error('The video generator answered ' + r.status);
  let buf; if (/video\//i.test(r.headers.get('content-type') || '')) buf = Buffer.from(await r.arrayBuffer()); else { const j = await r.json().catch(() => ({})); if (!j.url || !/^https?:\/\//i.test(j.url)) throw new Error('The video generator sent no video or url.'); const v = await fetch(j.url, { signal: AbortSignal.timeout(300000) }); if (!v.ok) throw new Error('Could not download the generated video.'); buf = Buffer.from(await v.arrayBuffer()); }
  if (buf.length < 2000 || buf.length > 200e6) throw new Error('The generated video was empty or too large.');
  const raw = path.join(dir, `x${i}.mp4`), clip = path.join(dir, `clip${i}.mp4`); fs.writeFileSync(raw, buf);
  await ff(['-stream_loop', '-1', '-i', raw, '-t', String(dur), '-vf', 'scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=25,format=yuv420p', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', clip], 300000);
  return clip;
}
// ---------- Fal (paid): GPT-class picture -> Happy WAN animation, the same two steps the make-an-anime plugin uses (see tools/make-an-anime) ----------
// One picture (nano-banana-2, 9:16) then one Happy WAN image-to-video clip per scene. Capped per day (falCap calls) so a bug can never run up a bill.
async function falClip(i, sc, ep, s, dir, dur, sp) {
  const fal = require('./fal'), u = s.falUse = s.falUse && s.falUse.day === today() ? s.falUse : { day: today(), n: 0 };
  if (u.n + 2 > s.falCap) throw new Error('Daily Fal limit reached (' + s.falCap + ' calls): the rest of the scenes use pictures.');
  const cs = s.bible.characters.filter(c => (sc.speaker + ' ' + sc.art + ' ' + sc.line).toLowerCase().includes(c.name.toLowerCase())).slice(0, 2), cast = (cs.length ? cs : s.bible.characters.slice(0, 1)).map(c => `${c.name}: ${c.look}`).join('. ');
  const style = s.bible.style ? ' ' + s.bible.style : '';
  u.n++; store.save();
  const img = await fal.run(s.falKey, fal.EP.image, { prompt: `${look().img}, vertical 9:16, no text, no letters, no watermark. Scene: ${sc.art}. Characters (keep exactly this design): ${cast}. Setting: ${s.bible.world}.${style}`.slice(0, 3000), aspect_ratio: '9:16', resolution: '1K', output_format: 'png', num_images: 1 }, { timeout: 300000 });
  const iu = img && img.images && img.images[0] && img.images[0].url; if (!iu) throw new Error('Fal returned no picture.');
  u.n++; store.save();
  const mp = `${sc.art}. ${sc.camera ? 'Camera: ' + sc.camera + '. ' : ''}Natural anime motion: blinking, breathing, hair and cloth moving, the camera travels slowly; the characters stay exactly on-model; no new characters, no text.`;
  const out = await fal.run(s.falKey, fal.EP.happy, { prompt: mp.slice(0, 2000), start_image_url: iu, resolution: s.falRes || '480p', aspect_ratio: '9:16', duration: Math.max(2, Math.min(8, Math.ceil(dur))), audio: false, enable_safety_checker: true }, { timeout: 900000 });
  const vu = out && out.video && out.video.url; if (!vu) throw new Error('Fal returned no video.');
  const raw = path.join(dir, `x${i}.mp4`), clip = path.join(dir, `clip${i}.mp4`); fs.writeFileSync(raw, await fal.download(vu));
  await ff(['-stream_loop', '-1', '-i', raw, '-t', String(dur), '-vf', 'scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=25,format=yuv420p', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', clip], 300000);
  return clip;
}
// ---------- the PC's own graphics card (the desk runs elsewhere, e.g. Hostinger; tools/gpu-worker runs on the PC and pulls these jobs) ----------
async function gpuClip(i, sc, ep, s, dir, dur) {
  const g = require('./gpujobs'), cs = s.bible.characters.filter(c => (sc.speaker + ' ' + sc.art + ' ' + sc.line).toLowerCase().includes(c.name.toLowerCase())).slice(0, 2).map(c => `${c.name}: ${c.look}`).join('. ');
  const prompt = `${look().motion} style, vertical 9:16, smooth character animation. ${sc.art}.${sc.camera ? ' Camera: ' + sc.camera + '.' : ''} ${cs}. ${s.bible.world}.${s.bible.style ? ' ' + s.bible.style : ''}`.slice(0, 1200);
  let image = ''; const key = ai().keyFor('gemini').key;                                  // a free Gemini picture as the first frame keeps the characters on-model; without a key the PC makes text-to-video
  if (key) { try { const f = path.join(dir, `g${i}.png`); require('./freebudget').spend('image'); await drawScene(sc, s.bible, key, f); image = fs.readFileSync(f).toString('base64'); } catch {} }
  const buf = await g.enqueue({ prompt, seconds: Math.max(2, Math.min(8, Math.ceil(dur))), aspect: '9:16', width: 480, height: 832, seed: Math.floor(Math.random() * 1e9), ...(image ? { image } : {}) }, { wait: (s.gpuWait || 20) * 60000 });
  const raw = path.join(dir, `x${i}.mp4`), clip = path.join(dir, `clip${i}.mp4`); fs.writeFileSync(raw, buf);
  await ff(['-stream_loop', '-1', '-i', raw, '-t', String(dur), '-vf', 'scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=25,format=yuv420p', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', clip], 300000);
  return clip;
}
const PAL = [['0x7c3aed', '0xdb2777'], ['0x0ea5e9', '0x6366f1'], ['0xf97316', '0xe11d48'], ['0x10b981', '0x0891b2'], ['0x1e3a5f', '0x7c3aed'], ['0xdb2777', '0xf59e0b']];
async function cardScene(i, sc, file, font) { // fallback picture: gradient + speaker name (no AI picture available)
  const tf = path.join(path.dirname(file), `n${i}.txt`); fs.writeFileSync(tf, sc.speaker);
  const q = x => x.replace(/\\/g, '/').replace(/:/g, '\\:'), [c1, c2] = PAL[i % PAL.length];
  await ff(['-f', 'lavfi', '-i', `gradients=s=720x1280:c0=${c1}:c1=${c2}:x0=0:y0=0:x1=720:y1=1280:rate=1,drawtext=fontfile='${q(font)}':textfile='${q(tf)}':fontcolor=white@0.85:fontsize=90:x=(w-text_w)/2:y=420`, '-frames:v', '1', file]);
}
async function fetchProductImage(prod, file) {
  if (!prod.image) return false; try { const r = await fetch(prod.image, { headers: { 'User-Agent': 'Mozilla/5.0 (WhatsApp Desk)' }, signal: AbortSignal.timeout(30000) }); if (!r.ok) return false; const b = Buffer.from(await r.arrayBuffer()); if (b.length < 2000 || b.length > 15e6) return false; fs.writeFileSync(file, b); return true; } catch { return false; }
}
// ---------- the video ----------
async function render(ep, s, prod, dir) {
  const font = fontFile(); if (!font) throw new Error('No font found on this server for the subtitles (install fonts-dejavu-core).');
  const fb = require('./freebudget'), key = s.engine === 'image' ? ai().keyFor('gemini').key : s.engine === 'claude' ? 'claude' : '', q = x => x.replace(/\\/g, '/').replace(/:/g, '\\:'), SEC = 4.2, notes = []; let imgFail = 0; const sp = require('./speech'), durs = ep.scenes.map(() => SEC), voices = [];
  if (s.engine === 'gpu' && !require('./gpujobs').online()) throw new Error('Your PC worker is not running, so the episode was not made (it will try again in 30 minutes). Start tools/gpu-worker on the PC with the graphics card.');
  const files = []; let isPuppet = s.engine === 'puppet';
  if (isPuppet) { if (rasterizer() !== 'rsvg') { notes.push('needs rsvg-convert'); isPuppet = false; } else { await ensureRigs(s); } }
  const veng = s.voice ? sp.engine(s) : ''; if (s.voice && !veng) notes.push('no voice program installed');
  if (veng) for (let i = 0; i < ep.scenes.length; i++) {      // the characters speak: one recording per line, the scene lasts as long as the line
    const sc = ep.scenes[i], ci = s.bible.characters.findIndex(c => c.name.toLowerCase() === sc.speaker.toLowerCase()), w = path.join(dir, `v${i}.wav`);
    try { await sp.say(sc.line, s, w, { pitch: ci < 0 ? 40 : [62, 38, 72, 50][ci % 4], lang: s.voiceLang }); const e = await sp.envelope(w); durs[i] = Math.max(SEC, e.dur + 0.8); voices.push({ i, w, env: e.open }); } catch (e) { notes.push('voice: ' + e.message.slice(0, 80)); }
  }
  for (let i = 0; i < ep.scenes.length; i++) {
    if (s.engine === 'gpu') { try { files.push(await gpuClip(i, ep.scenes[i], ep, s, dir, durs[i])); continue; } catch (e) { notes.push(e.message.slice(0, 140)); } }
    if (s.engine === 'fal') { try { files.push(await falClip(i, ep.scenes[i], ep, s, dir, durs[i])); continue; } catch (e) { notes.push(e.message.slice(0, 140)); } }
    if (s.engine === 'external') { try { files.push(await externalClip(i, ep.scenes[i], ep, s, dir, durs[i])); continue; } catch (e) { notes.push(e.message.slice(0, 100)); } }
    if (isPuppet) { files.push(await puppetClip(i, ep.scenes[i], ep, s, dir, durs[i], notes, (voices.find(v => v.i === i) || {}).env)); continue; }
    const f = path.join(dir, `s${i}.png`); let ok = false;
    if (key && imgFail < 2) { try { fb.spend('image'); if (s.engine === 'claude') await claudeScene(ep.scenes[i], s.bible, f); else await drawScene(ep.scenes[i], s.bible, key, f); ok = true; } catch (e) { imgFail++; notes.push(e.message.slice(0, 120)); if (!e.budget && fb.isQuota(e)) fb.blocked('image'); if (e.budget) imgFail = 9; } }
    if (!ok) await cardScene(i, ep.scenes[i], f, font);
    files.push(f);
  }
  const endF = path.join(dir, 'end.png'), hasP = await fetchProductImage(prod, endF); const endTxt = path.join(dir, 'end.txt');
  fs.writeFileSync(endTxt, wrap(prod.name, 18) + (plain(prod.priceText) ? '\n' + clean(plain(prod.priceText), 30) : '') + '\nAvailable now');
  const all = [...files, endF], parts = [], args = []; durs.push(SEC);
  all.forEach((f, i) => {
    const end = i === all.length - 1, sc = ep.scenes[i], tf = path.join(dir, `l${i}.txt`);
    if (end) { if (!hasP) { /* no product picture: coloured card */ } }
    fs.writeFileSync(tf, end ? '' : wrap(sc.speaker === 'Narrator' ? sc.line : sc.speaker + ': ' + sc.line, 26));
    if (end && !hasP) args.push('-f', 'lavfi', '-t', String(durs[i]), '-i', 'color=c=0x1f2937:s=720x1280:r=25'); else if (f.endsWith('.mp4')) args.push('-i', f); else if (end) args.push('-loop', '1', '-framerate', '25', '-t', String(durs[i]), '-i', f); else args.push('-i', f);   // zoompan makes all the frames from ONE still
    const cam = String((ep.scenes[i] || {}).camera || '').toLowerCase(), zoom = /pull|zoom out|wide/.test(cam) ? 1 : /push|zoom in|close/.test(cam) ? 0 : i % 2; const zoomS = zoom ? `z='1.12-0.0007*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'` : `z='min(zoom+0.0009,1.14)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
    const base = f.endsWith('.mp4') ? `[${i}:v]scale=720:1280,setsar=1,format=yuv420p` : end && hasP ? `[${i}:v]scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2:color=white,setsar=1,format=yuv420p` : end ? `[${i}:v]format=yuv420p` : `[${i}:v]scale=1440:2560:force_original_aspect_ratio=increase,crop=1440:2560,zoompan=${zoomS}:d=${Math.round(durs[i] * 25)}:s=720x1280:fps=25,format=yuv420p`;
    const sub = end ? (hasP ? `,drawbox=x=0:y=ih-330:w=iw:h=330:color=black@0.55:t=fill,drawtext=fontfile='${q(font)}':textfile='${q(endTxt)}':fontcolor=white:fontsize=48:line_spacing=10:x=(w-text_w)/2:y=h-300` : `,drawtext=fontfile='${q(font)}':textfile='${q(endTxt)}':fontcolor=white:fontsize=60:line_spacing=14:x=(w-text_w)/2:y=(h-text_h)/2`)
      : `,drawbox=x=0:y=ih-300:w=iw:h=230:color=black@0.5:t=fill,drawtext=fontfile='${q(font)}':textfile='${q(tf)}':fontcolor=white:fontsize=40:line_spacing=10:borderw=2:bordercolor=black@0.6:x=(w-text_w)/2:y=h-285`;
    parts.push(`${base}${sub},fade=t=in:st=0:d=0.3,fade=t=out:st=${durs[i] - 0.3}:d=0.3,fps=25,setsar=1[v${i}]`);
  });
  const dur = durs.reduce((a, b) => a + b, 0), track = s.audioId && fs.existsSync(path.join(tv.DIR(), s.audioId)) ? path.join(tv.DIR(), s.audioId) : '';
  if (track) args.push('-stream_loop', '-1', '-i', track); else args.push('-f', 'lavfi', '-t', String(dur), '-i', 'aevalsrc=0.18*sin(2*PI*110*t)*(0.5+0.5*sin(2*PI*2*t))+0.10*sin(2*PI*165*t)*(0.5+0.5*sin(2*PI*1*t))+0.08*sin(2*PI*220*t):s=44100:c=stereo');
  const out = path.join(dir, 'out.mp4'), nv = all.length; let starts = 0; const st = durs.map(d => { const x = starts; starts += d; return x; });
  voices.forEach(v => args.push('-i', v.w));
  const music = voices.length ? `[${nv}:a]atrim=0:${dur},volume=0.3,afade=t=in:d=0.5,afade=t=out:st=${dur - 1}:d=1[m]` : `[${nv}:a]atrim=0:${dur},afade=t=in:d=0.5,afade=t=out:st=${dur - 1}:d=1[a]`;
  const vmix = voices.length ? ';' + voices.map((v, k) => `[${nv + 1 + k}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${Math.round(st[v.i] * 1000 + 300)}|${Math.round(st[v.i] * 1000 + 300)},volume=1.6[s${k}]`).join(';') + `;[m]${voices.map((_, k) => `[s${k}]`).join('')}amix=inputs=${voices.length + 1}:duration=first:dropout_transition=0,volume=${voices.length + 1}[a]` : '';
  await ff([...args, '-filter_complex', parts.join(';') + ';' + all.map((_, i) => `[v${i}]`).join('') + `concat=n=${nv}:v=1:a=0[v];` + music + vmix, '-map', '[v]', '-map', '[a]', '-t', String(dur), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out], 900000);
  return { buf: fs.readFileSync(out), art: s.engine === 'gpu' && files.some(f => f.endsWith('.mp4')) ? 'video made on your PC graphics card' + (notes.length ? ' - some scenes are pictures: ' + notes[0] : '') + (voices.length ? ' + voices' : '') : s.engine === 'fal' && files.some(f => f.endsWith('.mp4')) ? 'Fal video (Happy WAN ' + (s.falRes || '480p') + ')' + (notes.length ? ' - some scenes are pictures: ' + notes[0] : '') + (voices.length ? ' + voices' : '') : s.engine === 'external' && files.some(f => f.endsWith('.mp4')) ? 'video from your own generator' + (voices.length ? ' + voices' : '') : isPuppet ? 'animated characters (puppet rig drawn by the AI)' + (voices.length ? ' with voices and lip sync' : '') : key && !imgFail ? (s.engine === 'claude' ? 'anime art drawn by Claude' : 'anime pictures (Gemini, free allowance)') : key ? 'free picture allowance used: some scenes are title cards (' + (notes[0] || 'limit') + ')' : 'title cards (no image engine)' };
}
// ---------- one day's episode ----------
let busy = false;
async function makeEpisode() {
  const s = T(); if (!require('./media').hasFfmpeg()) throw new Error('This server has no ffmpeg, so videos cannot be made.');
  await createSeries(); const prod = pickProduct(s), ep = await writeEpisode(s, prod), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-an-'));
  try {
    const { buf, art } = await render(ep, s, prod, dir); fs.mkdirSync(DIR(), { recursive: true }); const file = `ep${ep.n}-${crypto.randomBytes(3).toString('hex')}.mp4`; fs.writeFileSync(path.join(DIR(), file), buf);
    const link = prod.url ? `\n\n🛒 ${prod.name}: ${prod.url}` : '';
    const text = `${s.bible.title} · Episode ${ep.n}: ${ep.title}\n\n${ep.caption}${link}\n\n${[...ep.tags, '#anime', '#' + s.bible.title.replace(/[^\p{L}\p{N}]/gu, '')].join(' ')}`.trim();
    const conn = new Set(tv.connectedPlatforms().map(p => p.key)), pl = status().platformsAll.filter(p => p.on), slots = {};
    for (const p of pl) slots[p.key] = { label: p.label, time: bestFor(s, p.key), mode: conn.has(p.key) ? 'auto' : 'manual', status: 'pending', message: '' };
    s.day = { day: today(), ep: { ...ep, file, text, product: { id: prod.id, name: prod.name, url: prod.url }, art, slots, at: Date.now(), url: '' } };
    s.episodes.push({ n: ep.n, title: ep.title, summary: ep.summary, product: prod.name, at: Date.now() }); s.usedProducts.push(prod.id); s.usedProducts = s.usedProducts.slice(-200); s.lastError = ''; store.save(); return s.day.ep;
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} }
}
async function postSlot(k) {
  const s = T(), ep = s.day.ep, sl = ep && ep.slots[k]; if (!sl || sl.status !== 'pending') return;
  if (sl.mode === 'manual') return;                                                // the admin posts these by hand (time + caption + video are on the screen)
  try {
    if (!ep.url) { const up = await social().uploadMedia(fs.readFileSync(path.join(DIR(), ep.file)), 'video/mp4', ep.file); if (!up || !up.url) throw new Error('The shop did not accept the video upload.'); ep.url = up.url; store.save(); }
    const r = await social().post(ep.product.id, [{ platform: k, title: `${s.bible.title} · Ep ${ep.n}`, text: ep.text }], { source: 'anime series', media: { images: [], video: ep.url, waSlide: false, formats: { facebook: ['reel'], instagram: ['reel'] } } });
    const x = r[0] || {}; sl.status = x.status === 'failed' ? 'failed' : 'posted'; sl.message = x.message || ''; sl.at = Date.now();
  } catch (e) { sl.status = 'failed'; sl.message = e.message; sl.at = Date.now(); }
  store.save();
}
async function tick() {
  const s = T(); if (!s.on || busy) return; const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes(), mins = t => +t.slice(0, 2) * 60 + +t.slice(3, 5);
  busy = true;
  try {
    if (s.day.day !== today() && nowM >= mins(s.buildAt) && Date.now() >= s.retryAt) {
      try { await makeEpisode(); } catch (e) { s.lastError = e.message; s.retryAt = quotaErr(e) ? require('./freebudget').nextReset() : Date.now() + 30 * 60e3; store.save(); return; }
    }
    const ep = s.day.day === today() && s.day.ep; if (!ep) return;
    for (const [k, sl] of Object.entries(ep.slots)) if (sl.status === 'pending' && sl.mode === 'auto' && mins(sl.time) <= nowM) await postSlot(k);
  } finally { busy = false; }
}
let makingSince = 0;
const slowEngine = () => ['gpu', 'fal'].includes(T().engine);        // these take many minutes: the screen must not wait on one web request (hosting proxies cut those off)
function runBackground() {
  if (busy) throw new Error('An episode is already being made.'); busy = true; makingSince = Date.now(); const s = T(); s.day = { day: '', ep: null }; s.lastError = '';
  makeEpisode().catch(e => { s.lastError = e.message; }).finally(() => { busy = false; makingSince = 0; store.save(); });
}
async function runNow() { if (busy) throw new Error('An episode is already being made.'); busy = true; try { const s = T(); s.day = { day: '', ep: null }; return await makeEpisode(); } finally { busy = false; } }
function markDone(k) { const ep = T().day.ep, sl = ep && ep.slots[k]; if (!sl) throw new Error('Platform not found.'); sl.status = 'posted'; sl.message = 'Posted by hand'; sl.at = Date.now(); store.save(); return status(); }
async function postNow(k) { const ep = T().day.ep, sl = ep && ep.slots[k]; if (!sl) throw new Error('Platform not found.'); if (sl.mode !== 'auto') throw new Error('This platform is not connected: post it by hand.'); sl.status = 'pending'; await postSlot(k); return status(); }
async function suggestTimes() { // ask the AI for typical best times for the owner's country (a suggestion, not measured data)
  const s = T(), keys = status().platformsAll.map(p => p.key);
  const j = J(await gen('You suggest the usual best local posting time (24 h HH:MM) for one short vertical video per day on each social platform, for a given country, based on commonly published engagement patterns. Reply with ONE JSON object only: platform key -> "HH:MM".', `Country: ${s.country || 'Pakistan'}. Platform keys: ${keys.join(', ')}.`, s, 400));
  for (const [k, v] of Object.entries(j)) if (keys.includes(k) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)) s.times[k] = v; store.save(); return status();
}
function filePath(name) { const f = path.join(DIR(), path.basename(String(name || ''))); return fs.existsSync(f) ? f : ''; }
let timer = null; function start() { clearInterval(timer); timer = setInterval(() => tick().catch(e => console.error('Anime tick failed:', e.message)), 60000); }
module.exports = { LOOKS, geminiImage, slowEngine, runBackground, status, setConfig, createSeries, runNow, tick, start, markDone, postNow, suggestTimes, filePath, render, writeEpisode, BEST };
