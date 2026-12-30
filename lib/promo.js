// PROMO STUDIO: the "product promo video from code" method, automated.
//  1 DIRECTOR (AI)  writes a production document: voice-over, scene-by-scene storyboard (time, emotion, voice line, motion, on-screen text), pacing, claims list
//  2 FACT CHECK     every number / claim must come from the facts you gave. Nothing is built until the words are approved ("Approve the words")
//  3 BUILD          the script becomes ONE HTML page with a seek(t) function (lib/promo-kit.html); your PC (headless Chrome) draws every frame
//  4 CHECK          stills of every scene (text that does not fit is shrunk automatically) → fast draft → your notes → new version → final render 60 fps with voice-over and music
// Everything heavy runs on your PC (GPU worker). Versions v1, v2, v3 are kept. Automation: Trending videos → "AI promo" runs all steps by itself.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const store = require('./store');
const social = () => require('./social'), fb = () => require('./freebudget'), gj = () => require('./gpujobs'), tv = () => require('./trendvideo');
const DIR = () => path.join(tv().DIR(), 'promo');
const DEFLOOK = { bg: '#0b1020', bg2: '#1b2c5e', fg: '#ffffff', accent: '#ffc83d', accent2: '#4da3ff', heading: '"Segoe UI","Arial Black",Arial,sans-serif', body: '"Segoe UI",Arial,sans-serif', brand: 'A.H. Enterprises', link: '', phone: '', cta: 'Order now', rules: 'Only my colours and fonts. No invented stats, ratings or testimonials. No scene change in the middle of a sentence. Motion from the first frame. No still longer than about 2 seconds.' };
const S = () => { const s = (store.db.promo = store.db.promo || { look: {}, projects: [] }); s.look = { ...DEFLOOK, ...s.look }; return s; };
const clean = (t, n) => String(t == null ? '' : t).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const find = id => S().projects.find(p => p.id === id);
const FORMATS = { '9:16': [1080, 1920], '16:9': [1920, 1080], '1:1': [1080, 1080] };
const ANIMS = ['hook', 'product', 'feature', 'price', 'cta'];
const running = new Set();
function setLook(b = {}) { const l = S().look; for (const k of ['brand', 'link', 'phone', 'cta', 'heading', 'body']) if (b[k] !== undefined) l[k] = clean(b[k], 120); for (const k of ['bg', 'bg2', 'fg', 'accent', 'accent2']) if (/^#[0-9a-f]{6}$/i.test(b[k] || '')) l[k] = b[k]; if (b.rules !== undefined) l.rules = clean(b.rules, 800); store.save(); return l; }
const say = (p, m) => { p.msg = m; (p.log = p.log || []).push({ at: Date.now(), m: clean(m, 200) }); p.log = p.log.slice(-30); store.save(); };

// ---------- facts + script
function factsOf(p) { return [p.facts.name && 'Product: ' + p.facts.name, p.facts.price && 'Price: ' + p.facts.price, p.facts.features.length && 'Features: ' + p.facts.features.join('; '), p.facts.extra && 'Owner facts: ' + p.facts.extra, p.facts.keyword && 'Keyword: ' + p.facts.keyword, S().look.link && 'Website: ' + S().look.link, S().look.phone && 'Phone: ' + S().look.phone].filter(Boolean).join('\n'); }
const normNum = s => String(s).replace(/[,\s]/g, '');
const BANNED = /\b(guarantee[d]?|warranty|best[- ]selling|number one|no\.? ?1|#1|award|rated|five[- ]star|5[- ]star|testimonial|clinically|doctor|certified|limited stock|sale|discount|% off)\b/i;
function check(script, p) {   // code-level fact check: numbers and risky claims must come from the facts
  const facts = factsOf(p), fn = normNum(facts), issues = [], seen = new Set();
  const scan = (text, where) => { const t = String(text || ''); for (const m of t.match(/\d[\d,.]*\d|\d/g) || []) { const k = normNum(m).replace(/\.$/, ''); if (!k || seen.has(where + k)) continue; seen.add(where + k); if (!fn.includes(k)) issues.push({ where, text: m, why: `The number "${m}" is not in your facts.` }); }
    const b = BANNED.exec(t); if (b && !new RegExp('\\b' + b[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(facts)) issues.push({ where, text: b[1], why: `"${b[1]}" is a claim that is not in your facts.` }); };
  (script.scenes || []).forEach((s, i) => { const w = 'Scene ' + (i + 1); scan(s.voice, w + ' voice'); scan(s.headline, w); scan(s.sub, w); (s.bullets || []).forEach(b => scan(b, w)); scan(s.price, w); });
  return issues;
}
function normalise(sc, p) {
  const len = p.length, arr = (Array.isArray(sc.scenes) ? sc.scenes : []).slice(0, 12); let t = 0;
  const scenes = arr.map((s, i) => { const d = Math.min(8, Math.max(1.6, (+s.t1 - +s.t0) || 3)); const o = { t0: +t.toFixed(2), t1: +(t + d).toFixed(2), anim: ANIMS.includes(s.anim) ? s.anim : (i === 0 ? 'hook' : i === arr.length - 1 ? 'cta' : 'product'), emotion: clean(s.emotion, 40) || 'confident', voice: clean(s.voice, 220), headline: clean(s.headline, 70), sub: clean(s.sub, 90), bullets: (Array.isArray(s.bullets) ? s.bullets : []).map(x => clean(x, 60)).filter(Boolean).slice(0, 4), price: clean(s.price, 24), img: Math.max(0, Math.min(p.images.length - 1, Math.round(+s.img) || 0)), cta: clean(s.cta, 30), link: clean(s.link, 60) }; t += d; return o; });
  if (scenes.length < 3) throw new Error('The script has too few scenes.');
  scenes[0].anim = 'hook'; scenes[scenes.length - 1].anim = 'cta'; const k = len / t; if (k < 0.8 || k > 1.25) scenes.forEach(s => { s.t0 = +(s.t0 * k).toFixed(2); s.t1 = +(s.t1 * k).toFixed(2); });
  return { audience: clean(sc.audience, 200), format: p.format, runtime: +(scenes[scenes.length - 1].t1).toFixed(1), voiceover: scenes.map(s => s.voice).filter(Boolean).join(' '), scenes, pacing: (Array.isArray(sc.pacing) ? sc.pacing : []).map(x => clean(x, 200)).slice(0, 6), claims: (Array.isArray(sc.claims) ? sc.claims : []).map(c => ({ claim: clean(c.claim || c, 160), source: clean(c.source, 80) })).slice(0, 12) };
}
function template(p) {
  const f = p.facts, L = S().look, per = p.length / 5, feats = f.features.slice(0, 3), T = (a, b) => ({ t0: a, t1: b });
  return normalise({ audience: 'Shoppers in Pakistan', scenes: [
    { ...T(0, per * 0.7), anim: 'hook', voice: `Meet ${f.name}.`, headline: f.name, sub: '' },
    { ...T(0, per * 1.2), anim: 'product', voice: f.keyword ? `A simple choice for ${f.keyword}.` : `Made to be useful every day.`, headline: f.keyword || 'Made for everyday use', sub: f.name },
    ...(feats.length ? [{ ...T(0, per * 1.4), anim: 'feature', voice: feats.join('. ') + '.', headline: 'Why you will like it', bullets: feats }] : []),
    ...(f.price ? [{ ...T(0, per * 0.8), anim: 'price', voice: `Price: ${f.price}.`, headline: 'Price', price: f.price }] : []),
    { ...T(0, per * 0.9), anim: 'cta', voice: 'Order today on WhatsApp or our website.', headline: L.brand, cta: L.cta, link: L.link }], pacing: ['Template script: no AI was available.'], claims: [] }, p);
}
const J = t => { try { const m = /\{[\s\S]*\}/.exec(t || ''); return m ? JSON.parse(m[0]) : null; } catch { return null; } };
async function direct(p, note, prev) {
  const L = S().look, sys = `You are the director of a short product promo video made of animated HTML scenes (no camera footage). You write a PRODUCTION DOCUMENT. Language: ${p.lang}. Use ONLY the facts given; never invent numbers, stats, customer counts, ratings, testimonials, discounts or guarantees. Mark anything unsure in "claims" with source "assumption". Rules from the owner: ${L.rules}
Reply with ONE JSON object only: {"audience":"","pacing":["where a new visual appears every few seconds, where to slow down"],"claims":[{"claim":"every claim/number used","source":"which fact it comes from"}],"scenes":[{"t0":0,"t1":3,"anim":"hook|product|feature|price|cta","emotion":"voice emotion","voice":"one short spoken sentence (the whole voice-over in order reads as one natural take)","headline":"max 7 words on screen","sub":"max 10 words or empty","bullets":["max 4 short, only for feature"],"price":"only for the price scene, exactly as in facts","img":0,"cta":"button text for cta"}]}
Total length ${p.length} seconds, 5-9 scenes, scene length 2-6 seconds. Scene 1 must be a hook that stops the scroll in the first 3 seconds (a question or a bold promise that is TRUE). The last scene is "cta". Short sentences. Viewers will act: "${p.action || 'order on WhatsApp'}". Audience: ${p.audience || 'online shoppers in Pakistan'}.`;
  const usr = `FACTS:\n${factsOf(p)}\nPictures available: ${p.images.length} (use img 0..${Math.max(0, p.images.length - 1)})` + (prev ? `\n\nCURRENT SCRIPT (change only what the notes ask):\n${JSON.stringify(prev)}\n\nOWNER NOTES:\n${note}` : '');
  let j = null; try { j = J(await fb().text(sys, usr, { maxTokens: 2500, timeout: 120000 })); } catch (e) { if (note) throw e; }
  if (!j || !j.scenes) { if (note) throw new Error('The AI could not apply the notes (no AI credit?). Edit the script text yourself instead.'); return { script: template(p), ai: false }; }
  return { script: normalise(j, p), ai: true };
}
function addVersion(p, script, ai, note) { const v = (p.versions.length ? p.versions[p.versions.length - 1].v : 0) + 1; p.versions.push({ v, at: Date.now(), script, ai, note: clean(note, 300), issues: check(script, p) }); p.approved = false; p.stage = 'script'; p.versions = p.versions.slice(-12); return p.versions[p.versions.length - 1]; }
const cur = p => p.versions[p.versions.length - 1];

// ---------- project
function create(o = {}) {
  const sp = social(), prod = sp._products().find(x => x.id === +o.productId); if (!prod) throw new Error('Choose a product.'); if (sp.isPrivate(prod)) throw new Error('Private items are never advertised.');
  const L = S().look, id = crypto.randomBytes(5).toString('hex'), format = FORMATS[o.format] ? o.format : '9:16';
  const feats = (o.features && o.features.length ? o.features : (prod.features || [])).map(x => clean(x, 80)).filter(Boolean).slice(0, 6);
  const p = { id, createdAt: Date.now(), title: clean(o.title, 80) || clean(prod.name, 60), productId: prod.id, format, length: [15, 20, 30, 45, 60].includes(+o.length) ? +o.length : 30, style: o.style === 'editor' ? 'editor' : 'clean', lang: clean(o.lang, 40) || 'English', audience: clean(o.audience, 160), action: clean(o.action, 120), voice: !!o.voice, auto: !!o.auto, status: 'working', stage: 'writing', approved: false, versions: [], files: {}, stills: [], msg: 'Writing the script…', log: [], error: '',
    images: [prod.image, ...((prod.images || []).slice(0, 3))].filter(Boolean).slice(0, 4), facts: { name: clean(prod.name, 100), price: clean(sp.pkrText ? sp.pkrText(prod) : (prod.priceText || ''), 40), features: feats, keyword: clean(o.keyword || (prod.seo && prod.seo.keyword) || '', 60), extra: clean(o.facts, 800) }, link: prod.url || '' };
  S().projects.unshift(p); S().projects = S().projects.slice(0, 40); store.save(); setImmediate(() => write(p).catch(e => fail(p, e))); return view(p);
}
function fail(p, e) { running.delete(p.id); p.status = 'error'; p.error = clean(e.message || e, 300); p.msg = ''; store.save(); }
async function write(p, note) {
  p.status = 'working'; p.error = ''; say(p, note ? 'Applying your notes…' : 'The director is writing the script…'); const r = await direct(p, note, note ? cur(p).script : null), v = addVersion(p, r.script, r.ai, note || (r.ai ? '' : 'template (no AI)'));
  p.status = 'waiting'; say(p, v.issues.length ? `Version ${v.v} is ready, but ${v.issues.length} fact problem(s) must be fixed before it can be built.` : `Version ${v.v} is ready. Check the words and press “Approve the words”.`);
  if (p.auto) await autoContinue(p);
}
function editScript(id, script) { const p = find(id); if (!p) throw new Error('Not found.'); if (running.has(id)) throw new Error('Wait: this video is being made.'); let sc = script; if (typeof sc === 'string') { sc = J(sc); if (!sc) throw new Error('The script is not valid JSON.'); } const v = addVersion(p, normalise(sc, p), false, 'edited by you'); p.status = 'waiting'; say(p, `Version ${v.v} saved.`); return view(p); }
function feedback(id, note) { const p = find(id); if (!p) throw new Error('Not found.'); note = clean(note, 1500); if (!note) throw new Error('Write what to change.'); if (running.has(id)) throw new Error('Wait: this video is being made.'); p.status = 'working'; store.save(); write(p, note).catch(e => { p.status = 'waiting'; p.error = e.message; store.save(); }); return view(p); }
function approve(id, { force } = {}) { const p = find(id); if (!p) throw new Error('Not found.'); const v = cur(p); if (!v) throw new Error('No script yet.'); if (v.issues.length && !force) throw new Error('Fix the fact problems first (edit the script), or approve anyway if you checked them yourself.'); if (running.has(id)) throw new Error('Already running.'); p.approved = true; p.status = 'working'; store.save(); runStage(p, 'stills').catch(e => fail(p, e)); return view(p); }
function stage(id, which) { const p = find(id); if (!p) throw new Error('Not found.'); if (!p.approved) throw new Error('Approve the words first.'); if (!['stills', 'draft', 'final'].includes(which)) throw new Error('Unknown step.'); if (running.has(id)) throw new Error('Already running.'); p.status = 'working'; store.save(); runStage(p, which).catch(e => fail(p, e)); return view(p); }
function remove(id) { const p = find(id); if (p) { try { fs.rmSync(path.join(DIR(), id), { recursive: true, force: true }); } catch {} S().projects = S().projects.filter(x => x !== p); store.save(); } return { ok: true }; }

// ---------- timeline + page
function wavDur(buf) { try { if (buf.toString('ascii', 0, 4) !== 'RIFF') return 0; let o = 12, rate = 0, ch = 1, bits = 16; while (o + 8 <= buf.length) { const id = buf.toString('ascii', o, o + 4), n = buf.readUInt32LE(o + 4); if (id === 'fmt ') { ch = buf.readUInt16LE(o + 10); rate = buf.readUInt32LE(o + 12); bits = buf.readUInt16LE(o + 22); } if (id === 'data') return n / (rate * ch * bits / 8); o += 8 + n + (n & 1); } } catch {} return 0; }
const WPS = 2.7;
function timeline(p, durs) {
  const sc = cur(p).script, scenes = [], lines = []; let t = 0;
  sc.scenes.forEach((s, i) => { const words = s.voice.split(/\s+/).filter(Boolean), vd = durs[i] || (words.length / WPS), d = Math.max(s.t1 - s.t0, s.voice ? vd + 0.5 : 0, 1.6), st = t + (s.voice ? 0.15 : 0);
    scenes.push({ ...s, t0: +t.toFixed(3), t1: +(t + d).toFixed(3), voiceStart: +st.toFixed(3), voiceDur: vd });
    if (words.length) { const tot = words.reduce((a, w) => a + w.length + 1, 0); let c = 0, line = []; words.forEach((w, k) => { line.push({ w, t: +(st + vd * c / tot).toFixed(3) }); c += w.length + 1; if (line.length >= 5 || k === words.length - 1) { lines.push({ t0: line[0].t, t1: +(st + vd * c / tot + 0.2).toFixed(3), words: line }); line = []; } }); }
    t += d; });
  return { scenes, lines, dur: +(t + 0.6).toFixed(2) };
}
async function embed(url) { try { const r = await fetch(url, { signal: AbortSignal.timeout(25000) }); if (!r.ok) return url; const b = Buffer.from(await r.arrayBuffer()); if (b.length > 2.5e6) return url; const ct = (r.headers.get('content-type') || 'image/jpeg').split(';')[0]; return `data:${ct};base64,${b.toString('base64')}`; } catch { return url; } }
async function buildPage(p, tl, dir) {
  const L = S().look, [w, h] = FORMATS[p.format], imgs = []; for (const u of p.images) imgs.push(await embed(u)); if (!imgs.length) imgs.push('');
  const spec = { w, h, fps: 30, dur: tl.dur, style: p.style, brand: L.brand, imgs, look: { bg: L.bg, bg2: L.bg2, fg: L.fg, accent: L.accent, accent2: L.accent2, heading: L.heading, body: L.body }, scenes: tl.scenes.map(s => ({ t0: s.t0, t1: s.t1, anim: s.anim, headline: s.headline, sub: s.sub, bullets: s.bullets, price: s.price, img: s.img, cta: s.cta || L.cta, link: s.link || L.link })), lines: tl.lines };
  const kit = fs.readFileSync(path.join(__dirname, 'promo-kit.html'), 'utf8').replace('/*SPEC*/null', () => JSON.stringify(spec).replace(/</g, '\\u003c')); fs.writeFileSync(path.join(dir, 'page.html'), kit); return { w, h };
}
async function runStage(p, which) {
  running.add(p.id); const dir = path.join(DIR(), p.id); fs.mkdirSync(dir, { recursive: true });
  try {
    if (!gj().online() || !gj().can('promo')) throw new Error('Your PC worker is not running, or it cannot draw promo videos yet. Start the PC worker (it needs ffmpeg and Chrome/Edge + Playwright: see README).');
    // voice-over: one short take per scene, made on the PC (only if your PC has a voice engine and you asked for it)
    const sc = cur(p).script, durs = [], voice = []; p.files.voice = p.files.voice || {};
    if (p.voice && gj().can('voice')) for (let i = 0; i < sc.scenes.length; i++) { const s = sc.scenes[i]; if (!s.voice) { durs[i] = 0; continue; } const key = crypto.createHash('md5').update(s.voice + p.lang + s.emotion).digest('hex').slice(0, 10), name = `v${i}_${key}.wav`, f = path.join(dir, name);
      if (!fs.existsSync(f)) { say(p, `Voice for scene ${i + 1}…`); try { fs.writeFileSync(f, await gj().enqueue({ kind: 'voice', text: s.voice, voice: { name: '', gender: 'female', tone: s.emotion }, lang: p.lang, seed: 7 }, { wait: 6 * 60000 })); } catch (e) { say(p, `Voice failed for scene ${i + 1} (${e.message}): captions only.`); continue; } }
      durs[i] = wavDur(fs.readFileSync(f)); voice[i] = name; }
    const tl = timeline(p, durs), files = ['page.html']; const { w, h } = await buildPage(p, tl, dir); p.files.page = 'page.html'; p.dur = tl.dur;
    const vj = tl.scenes.map((s, i) => voice[i] ? { file: voice[i], t: s.voiceStart } : null).filter(Boolean); vj.forEach(v => files.push(v.file));
    const job = { kind: 'promo', project: 'promo_' + p.id, page: 'page.html', files, w, h, dur: tl.dur, voice: vj, bpm: 100, mode: which === 'stills' ? 'stills' : 'render' };
    // the desk's asset route finds files by project id; promo files live under their own id
    job.project = p.id;
    if (which === 'stills') {
      say(p, 'Your PC is drawing a still of every scene…'); const buf = await gj().enqueue({ ...job, scale: 0.5 }, { wait: 10 * 60000 }); let m = {}; try { m = JSON.parse(Buffer.from(buf.meta || '', 'base64').toString()); } catch {}
      p.stills = []; (m.stills || []).forEach((b, i) => { const n = `still${i}.jpg`; fs.writeFileSync(path.join(dir, n), Buffer.from(b, 'base64')); p.stills.push(n); }); p.fit = m.fit || { fixed: 0, issues: [] }; p.stage = 'stills'; p.status = 'waiting'; say(p, `Stills ready${p.fit.fixed ? ` (${p.fit.fixed} text fix(es) were made automatically)` : ''}${p.fit.issues.length ? ': ' + p.fit.issues.join('; ') : ''}.`);
      if (p.auto) { running.delete(p.id); await autoContinue(p); return; }
    } else {
      const fin = which === 'final'; say(p, fin ? 'Final render: 60 fps, full size (several minutes)…' : 'Drawing the fast draft…');
      const buf = await gj().enqueue({ ...job, quality: fin ? 'final' : 'draft', fps: fin ? 60 : 30, scale: fin ? 1 : 0.5 }, { wait: 90 * 60000 }); const n = fin ? 'final.mp4' : 'draft.mp4'; fs.writeFileSync(path.join(dir, n), buf); p.files[which] = n; p.files[which + 'V'] = cur(p).v; p.stage = which; p.status = fin ? 'done' : 'waiting'; say(p, fin ? 'The final video is ready.' : 'The draft is ready. Watch it, then send notes or press “Final render”.');
    }
  } finally { running.delete(p.id); store.save(); }
}
async function autoContinue(p) {
  const v = cur(p); if (!p.approved) { if (v.issues.length) { if ((p.fixTries = (p.fixTries || 0) + 1) > 2) { fail(p, new Error('The script kept failing the fact check: ' + v.issues.slice(0, 2).map(i => i.why).join(' '))); return; } say(p, 'Fixing fact problems automatically…'); await write(p, 'Remove or correct these problems using ONLY the facts: ' + v.issues.map(i => i.where + ': ' + i.why).join(' | ')); return; } p.approved = true; await runStage(p, 'stills'); return; }
  if (p.stage === 'stills') { await runStage(p, 'final'); }
}
// automation (Trending videos → AI promo): returns the finished MP4
async function autoRun({ productId, hook, length = 30, voice = true, lang = 'English', style = 'clean' } = {}) {
  const v = create({ productId, length, voice, lang, auto: true, style, title: 'Auto promo' }), p = find(v.id);
  for (let i = 0; i < 1100; i++) { await new Promise(r => setTimeout(r, 5000)); if (p.status === 'error') throw new Error('The promo failed: ' + p.error); if (p.status === 'done') break; const c = cur(p); if (c && c.issues.length && p.stage === 'script' && p.status === 'waiting' && (p.versions.length >= 3)) throw new Error('The promo script kept failing the fact check, so it was not posted.'); }
  if (p.status !== 'done') throw new Error('The promo was not finished in time.'); return { buf: fs.readFileSync(path.join(DIR(), p.id, 'final.mp4')), projectId: p.id };
}
const view = p => { const v = cur(p); return { id: p.id, title: p.title, productId: p.productId, format: p.format, length: p.length, style: p.style, lang: p.lang, voice: p.voice, auto: p.auto, status: p.status, stage: p.stage, approved: p.approved, msg: p.msg, error: p.error, stills: p.stills, fit: p.fit || null, files: p.files, dur: p.dur || 0, versions: p.versions.map(x => ({ v: x.v, at: x.at, ai: x.ai, note: x.note, issues: x.issues.length })), current: v ? { v: v.v, script: v.script, issues: v.issues, markdown: markdown(p, v) } : null, facts: factsOf(p), log: (p.log || []).slice(-6), image: p.images[0] || '', createdAt: p.createdAt }; };
function markdown(p, v) { const s = v.script; return `# ${p.title}\n\n## 1. Audience, format and runtime\n${s.audience || '—'} · ${p.format} · ${s.runtime}s\n\n## 2. Voice-over (one read)\n${s.voiceover}\n\n## 3. Storyboard\n` + s.scenes.map((x, i) => `**Scene ${i + 1}** (${x.t0}-${x.t1}s, ${x.emotion}, motion: ${x.anim})\n- Voice: ${x.voice}\n- On screen: ${[x.headline, x.sub, ...(x.bullets || []), x.price].filter(Boolean).join(' | ')}`).join('\n\n') + `\n\n## 4. Pacing notes\n${(s.pacing || []).map(x => '- ' + x).join('\n') || '-'}\n\n## 5. Claims and numbers to check\n${(s.claims || []).map(c => `- ${c.claim} (${c.source || 'source?'})`).join('\n') || '-'}`; }
const status = () => ({ look: S().look, projects: S().projects.map(view), online: gj().online(), can: gj().online() && gj().can('promo'), voiceOk: gj().online() && gj().can('voice') });
const get = id => { const p = find(id); if (!p) throw new Error('Not found'); return view(p); };
const filePath = (id, name) => { if (!/^[\w.-]{1,80}$/.test(String(name || '')) || !/^[a-f0-9]{10}$/.test(String(id || ''))) return ''; const f = path.join(DIR(), id, name); return fs.existsSync(f) ? f : ''; };
module.exports = { status, get, create, approve, stage, feedback, editScript, remove, setLook, autoRun, filePath, check, _timeline: timeline, _normalise: normalise };
