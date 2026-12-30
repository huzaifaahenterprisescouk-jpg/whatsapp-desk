// AI MARKETING TEAM: six AI "employees" that run a daily meeting on the FREE credit (free Gemini key, or your own PC's local AI) and do not stop when a limit is reached:
//   Analyst      reads yesterday's results (shop analytics + what was posted) and writes what works
//   Strategist   decides today's posts: which products, which angle, post / banner / reel, which time
//   Copywriter   hook, caption, hashtags in your tone and language (templates when no AI credit is left)
//   Designer     a promo banner made from the product photo (free Gemini picture; the plain product photo when the daily picture credit is used up)
//   Reel maker   a vertical video (the shop slideshow video, free)
//   Social manager  schedules / posts at the planned times on the platforms you chose (private items are never picked)
// "Review mode" (default) leaves the plan waiting for your OK; "Full auto" schedules it by itself.
const crypto = require('crypto');
const store = require('./store');
const G = require('./mktgrowth');
const social = () => require('./social'), fb = () => require('./freebudget');
const DEF = { on: false, hour: '09:00', posts: 3, banners: 2, reels: 1, platforms: [], mode: 'review', tone: 'friendly and persuasive', lang: 'English', goal: 'More orders on WhatsApp and the website', times: ['10:30', '14:00', '19:30'], cooldown: 10, plan: [], reports: [], lastDay: '', running: false, error: '', day: { day: '', text: 0, image: 0 } };
const M = () => { const s = (store.db.marketing = store.db.marketing || {}); for (const k of Object.keys(DEF)) if (s[k] === undefined) s[k] = JSON.parse(JSON.stringify(DEF[k])); return s; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const clean = (t, n) => String(t == null ? '' : t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
const ROLES = [['analyst', 'Analyst', '📊'], ['strategist', 'Strategist', '🧭'], ['copywriter', 'Copywriter', '✍️'], ['seo', 'SEO / AEO / GEO specialist', '🔎'], ['learner', 'Growth analyst (learns)', '🧠'], ['designer', 'Designer', '🎨'], ['reel', 'Reel maker', '🎬'], ['manager', 'Social manager', '📣']];
function status() {
  const s = M(), f = fb().status(); if (s.day.day !== today()) s.day = { day: today(), text: 0, image: 0 };
  let ai = 'none'; try { const k = require('./ai').keyStatus(); ai = k.gemini || k.anthropic ? 'cloud' : k.local ? 'local' : 'none'; } catch {}
  return { ...s, roles: ROLES.map(([k, n, e]) => ({ key: k, name: n, emoji: e })), ai, free: f, products: social()._products().filter(p => !social().isPrivate(p)).length, connected: social().configured() };
}
function setConfig(b = {}) {
  const s = M();
  if (b.on !== undefined) s.on = !!b.on; if (/^\d\d:\d\d$/.test(b.hour || '')) s.hour = b.hour;
  for (const [k, lo, hi] of [['posts', 0, 10], ['banners', 0, 10], ['reels', 0, 4], ['cooldown', 1, 90]]) if (b[k] !== undefined) s[k] = Math.min(hi, Math.max(lo, Math.round(+b[k]) || 0));
  if (Array.isArray(b.platforms)) s.platforms = b.platforms.map(x => String(x).toLowerCase().replace(/[^a-z0-9_-]/g, '')).filter(Boolean).slice(0, 20);
  if (['review', 'auto'].includes(b.mode)) s.mode = b.mode;
  for (const k of ['tone', 'lang', 'goal']) if (b[k] !== undefined) s[k] = clean(b[k], 200);
  if (Array.isArray(b.times)) s.times = b.times.filter(t => /^\d\d:\d\d$/.test(t)).slice(0, 10);
  store.save(); return status();
}
// one counted AI text call; null when there is no AI credit at all (the caller then uses a template)
async function ask(sys, usr, o = {}) { const s = M(); try { s.day.text++; const t = await fb().text(sys, usr, { maxTokens: 1200, timeout: 90000, ...o }); return t || null; } catch { return null; } }
const parse = t => { try { const m = /[\[{][\s\S]*[\]}]/.exec(t || ''); return m ? JSON.parse(m[0]) : null; } catch { return null; } };
async function fetchB64(url) { try { const r = await fetch(url, { signal: AbortSignal.timeout(30000) }); if (!r.ok) return ''; return Buffer.from(await r.arrayBuffer()).toString('base64'); } catch { return ''; } }
const slot = (hhmm, i) => { const [h, m] = hhmm.split(':').map(Number), d = new Date(); d.setHours(h, m, 0, 0); if (d.getTime() < Date.now() + 5 * 60000) d.setDate(d.getDate() + 1); return d.getTime(); };
const ANGLES = ['a problem it solves', 'a surprising feature', 'who it is perfect for', 'value for money', 'a quick how-to / use case', 'why customers love it'];

async function meeting({ force = false } = {}) {
  const s = M(), sp = social(); if (s.running) throw new Error('The meeting is already running.');
  if (!sp.configured()) throw new Error('Connect the shop first (Social posting → Connection).');
  if (!s.platforms.length) throw new Error('Choose at least one platform for the team.');
  s.running = true; s.error = ''; s.day = s.day.day === today() ? s.day : { day: today(), text: 0, image: 0 }; store.save();
  const rep = { id: 'r_' + crypto.randomBytes(4).toString('hex'), at: Date.now(), day: today(), notes: [], insights: [], tips: [], planned: 0, scheduled: 0, banners: 0, ai: 'template' };
  try {
    // 1) ANALYST
    let facts = {}, an7 = null; try { an7 = await sp.analytics(7); facts = an7 || {}; } catch {}
    let an30 = null; try { an30 = await sp.analytics(30); G.snapshot(s, an30); } catch {}
    try { const j = G.judge(s, an7); if (j) rep.notes.push(`🧠 Learned from ${j} earlier post(s): what they did to views, orders and revenue.`); } catch {}
    const opps = an30 ? G.opportunities(an30).filter(o => { const p = sp._products().find(x => x.id === o.id); return p && !sp.isPrivate(p); }) : []; rep.opps = opps.length;
    const hist = (sp._S().history || []).slice(0, 40), okN = hist.filter(h => (h.results || []).some(r => r.status === 'ok' || r.status === 'done' || r.status === 'success')).length;
    const brief = JSON.stringify({ analytics: facts, recentPosts: hist.slice(0, 15).map(h => ({ name: h.name, source: h.source, ok: (h.results || []).map(r => r.platform + ':' + r.status) })) }).slice(0, 6000);
    const a = parse(await ask('You are the analyst of a small Pakistani shop marketing team. Reply with ONE JSON object only: {"insights":["3-5 short findings"],"tips":["3 specific actions for today"],"bestPlatforms":["keys"]}.', `Goal: ${s.goal}\nData (may be empty):\n${brief}`, { maxTokens: 700 }));
    if (a && Array.isArray(a.insights)) { rep.insights = a.insights.map(x => clean(x, 200)).slice(0, 5); rep.tips = (a.tips || []).map(x => clean(x, 200)).slice(0, 4); rep.ai = 'ai'; }
    else { rep.insights = [`${hist.length} posts in the history, ${okN} reached at least one platform.`, 'No AI credit was available for a deeper analysis, so only counts are shown.']; rep.tips = ['Post a product with a clear price and a WhatsApp link.', 'Keep the posting times steady for a few days to learn the best time.']; }
    // 2) STRATEGIST
    const n = s.posts, recent = new Set((s.learn || []).filter(e => e.at > Date.now() - s.cooldown * 86400000).map(e => e.productId)), oppPick = [], seenO = new Set();
    for (const o of opps) { if (oppPick.length >= Math.ceil(n / 2) || seenO.has(o.id) || recent.has(o.id) || o.type === 'lowseo') continue; const p = sp._products().find(x => x.id === o.id); if (p && p.image) { seenO.add(o.id); oppPick.push({ ...p, _opp: o }); } }
    const picked = [...oppPick, ...sp.pickViral(n + oppPick.length, s.cooldown).filter(p => !seenO.has(p.id))].slice(0, n); if (!picked.length) throw new Error('No product to promote: every product is out of stock, private, without a picture, or posted in the last ' + s.cooldown + ' days.');
    const plan = await ask('You are the head of marketing. Reply with ONE JSON object only: {"items":[{"productId":number,"angle":"short","format":"post|banner|reel"}]}. Use each product once; mix formats; the angle is the story of the post.', `Goal: ${s.goal}\nTips from the analyst: ${rep.tips.join(' | ')}\nWhat worked in earlier posts (learned from real sales/views):\n${G.memSummary(s) || 'nothing learned yet'}\nProducts: ${JSON.stringify(picked.map(p => ({ productId: p.id, name: p.name, cats: p.cats, price: p.priceText || p.price, growthNote: p._opp ? p._opp.why : undefined })))}\nBanners allowed today: ${s.banners}, reels: ${s.reels}`, { maxTokens: 700 });
    let items = ((parse(plan) || {}).items || []).filter(x => picked.some(p => p.id === +x.productId));
    if (items.length < picked.length) items = picked.map((p, i) => ({ productId: p.id, angle: ANGLES[i % ANGLES.length], format: i < s.reels ? 'reel' : i < s.reels + s.banners ? 'banner' : 'post' }));
    // honour the daily limits
    let nb = 0, nr = 0; for (const it of items) { it.format = ['post', 'banner', 'reel'].includes(it.format) ? it.format : 'post'; if (it.format === 'banner' && ++nb > s.banners) it.format = 'post'; if (it.format === 'reel' && ++nr > s.reels) it.format = 'post'; }
    // 3-5) COPYWRITER + DESIGNER + REEL MAKER, one product at a time
    const out = [], mh = (s.mem || {}).hour || {}, times = (s.times.length ? s.times : ['12:00']).slice().sort((a, b) => ((mh[b.slice(0, 2) + ':00'] || { mean: 0 }).mean) - ((mh[a.slice(0, 2) + ':00'] || { mean: 0 }).mean));
    for (let i = 0; i < items.length; i++) {
      const it = items[i], p = picked.find(x => x.id === +it.productId); if (!p) continue;
      if (p._opp) { it.angle = p._opp.angle; it.opp = p._opp.type; }
      it.style = G.choose(s, 'hook style', G.STYLES);
      try {
        const pk = await sp.packFor(p.id), use = s.platforms.filter(k => pk.platforms[k]); if (!use.length) { rep.notes.push(`${p.name}: none of the chosen platforms is set up for it.`); continue; }
        const trend = k => [...new Set([...(pk.platforms[k].suggested || []), ...(pk.platforms[k].hashtags || [])])].slice(0, 10);
        const c = parse(await ask(`You are the copywriter of a Pakistani shop. Write in ${s.lang}, tone: ${s.tone}. Reply with ONE JSON object only: {"hook":"max 90 chars, scroll-stopping, written as ${it.style}","caption":"max 280 chars, one clear call to action (order on WhatsApp / website)","bannerText":"max 6 words for a promo banner","bannerStyle":"short visual idea"}. No false claims, no medical or income promises.`, `Product: ${pk.product.name}\nPrice: ${pk.product.pkr || pk.product.priceText || ''}\nAngle: ${it.angle}\nDescription: ${String((pk.product.seo || {}).desc || '').slice(0, 400)}`, { maxTokens: 600 })) || {};
        if (c.hook) rep.ai = 'ai';
        const hook = clean(c.hook, 120) || `Have you seen ${pk.product.name}?`, cap = clean(c.caption, 400) || `${it.angle ? it.angle[0].toUpperCase() + it.angle.slice(1) + '. ' : ''}Order today and get it delivered.`;
        const msgs = use.map(k => { const base = pk.platforms[k]; return { platform: k, ...base, text: `${hook}\n\n${cap}\n\n${pk.product.pkr ? '💰 Price: ' + pk.product.pkr + '\n\n' : ''}${base.link ? '🛒 ' + base.link + '\n\n' : ''}${trend(k).join(' ')}`.trim() }; });
        let media = { images: (pk.images || []).slice(0, 6), formats: { facebook: ['post'], instagram: ['post'] } }, banner = '';
        if (it.format === 'banner') {   // DESIGNER: a promo banner from the product photo, free Gemini picture credit
          try {
            const key = require('./ai').keyFor('gemini').key; if (!key) throw new Error('no Gemini key'); if (fb().status().blocked && fb().status().blocked.image) throw new Error('free picture credit used up today');
            const ref = p.image ? await fetchB64(p.image) : ''; if (!ref) throw new Error('no product photo');
            fb().spend('image'); s.day.image++; const fs = require('fs'), os = require('os'), path = require('path'), file = path.join(os.tmpdir(), 'mkt-' + crypto.randomBytes(4).toString('hex') + '.png');
            await require('./animeseries').geminiImage(`Create a professional square social-media promo banner for this exact product (keep its real shape and colours). Big clean headline: "${clean(c.bannerText, 40) || pk.product.name}". Small line: "${pk.product.pkr || ''}". Style: ${clean(c.bannerStyle, 120) || 'modern, bright, premium retail'}. Brand: ${store.db.companyName || 'A.H. Enterprises'}. No other text.`, key, file, [ref]);
            const up = await sp.uploadMedia(fs.readFileSync(file), 'image/png', `banner-${p.id}.png`); try { fs.unlinkSync(file); } catch {}
            if (up && up.url) { banner = up.url; media.images = [up.url, ...media.images].slice(0, 6); rep.banners++; }
          } catch (e) { rep.notes.push(`Banner for ${p.name} skipped: ${e.message} (the product photos are used).`); }
        } else if (it.format === 'reel') { media = { images: (pk.images || []).slice(0, 6), video: 'auto', waSlide: true, formats: { facebook: ['reel'], instagram: ['reel'] } }; }
        const e = { id: 'm_' + crypto.randomBytes(4).toString('hex'), productId: p.id, name: p.name, image: banner || p.image || '', format: it.format, angle: clean(it.angle, 80), style: it.style, opp: it.opp || '', base: (an7 && G.stats(an7)[p.id]) || null, platforms: use, items: msgs, media, runAt: slot(times[i % times.length], i), status: 'waiting', hook };
        out.push(e);
      } catch (e) { rep.notes.push(`${p.name}: ${e.message}`); }
    }
    // SEO / AEO / GEO SPECIALIST: packs for the products where Google work pays off most
    try { const want = opps.filter(o => ['ctr', 'page2', 'lowseo', 'nosales'].includes(o.type)); let k = 0; for (const o of want) { if (k >= 2) break; if ((s.seo || {})[o.id] && Date.now() - s.seo[o.id].at < 14 * 86400000) continue; await seoFor(o.id, an30); k++; } if (k) rep.notes.push(`🔎 SEO specialist wrote ${k} SEO / AEO / GEO pack(s): open them in the team page.`); } catch (e) { rep.notes.push('SEO packs skipped: ' + e.message); }
    rep.planned = out.length;
    // 6) SOCIAL MANAGER
    if (s.mode === 'auto') for (const e of out) { try { sp.schedule(e.productId, e.items, e.runAt, 'ai-team', e.media); e.status = 'scheduled'; rep.scheduled++; G.record(s, e, an7); } catch (er) { e.status = 'failed'; e.error = er.message; } }
    s.plan = [...out, ...s.plan.filter(x => x.status === 'waiting' && x.runAt > Date.now()).slice(0, 10)].slice(0, 40);
    s.lastDay = today(); s.reports.unshift(rep); s.reports = s.reports.slice(0, 30);
  } catch (e) { s.error = e.message; rep.notes.push('Stopped: ' + e.message); s.reports.unshift(rep); s.reports = s.reports.slice(0, 30); }
  finally { s.running = false; store.save(); }
  return status();
}
async function seoFor(pid, an) {
  const sp = social(), s = M(), pk = await sp.packFor(+pid); let ctx = {}; const st = an ? G.stats(an)[+pid] : null; if (st) ctx = { views: st.views, orders: st.orders, googleImpressions: st.impr, googleClicks: st.clicks, googleRank: st.kw, mainKeyword: st.keyword, url: st.url };
  const pack = await G.seoPack(pk, ctx, (sy, us, o) => ask(sy, us, o), s); s.seo = s.seo || {}; s.seo[+pid] = pack;
  const keep = Object.values(s.seo).sort((a, b) => b.at - a.at).slice(0, 40); s.seo = Object.fromEntries(keep.map(x => [x.productId, x])); store.save(); return pack;
}
async function growth({ refresh = false } = {}) {
  const sp = social(), s = M(); let an = null, err = ''; try { an = await sp.analytics(30, { refresh }); G.snapshot(s, an); store.save(); } catch (e) { err = e.message; }
  const opps = an ? G.opportunities(an).filter(o => { const p = sp._products().find(x => x.id === o.id); return p && !sp.isPrivate(p); }) : [];
  const learn = (s.learn || []).slice(0, 12).map(e => ({ name: e.name, format: e.format, style: e.style, at: e.at, judged: e.judged, result: e.result || null }));
  return { error: err, gsc: !!(an && an.gsc_ok), opps, track: G.trackSummary(s), mem: s.mem || {}, learn, seo: Object.values(s.seo || {}).sort((a, b) => b.at - a.at), pending: (s.learn || []).filter(e => !e.judged).length };
}
async function runAutopilot() { return social().autopilot({ run: true }); }
function approve(id) { const s = M(), e = s.plan.find(x => x.id === id && x.status === 'waiting'); if (!e) throw new Error('That plan item is not waiting.'); e.runAt = Math.max(e.runAt, Date.now() + 60000); social().schedule(e.productId, e.items, e.runAt, 'ai-team', e.media); e.status = 'scheduled'; G.record(s, e, null); store.save(); return status(); }
function approveAll() { const s = M(); for (const e of s.plan.filter(x => x.status === 'waiting')) { try { e.runAt = Math.max(e.runAt, Date.now() + 60000); social().schedule(e.productId, e.items, e.runAt, 'ai-team', e.media); e.status = 'scheduled'; G.record(s, e, null); } catch (er) { e.status = 'failed'; e.error = er.message; } } store.save(); return status(); }
function discard(id) { const s = M(); s.plan = s.plan.filter(x => !(x.id === id && x.status === 'waiting')); store.save(); return status(); }
let timer = null;
async function tick() { try { require('./mktreport').absorb(); } catch {} const s = M(), d = new Date(); if (s.trackDay !== today() && social().configured()) { s.trackDay = today(); store.save(); try { const a = await social().analytics(30); G.snapshot(s, a); G.judge(s, await social().analytics(7)); store.save(); } catch {} } if (!s.on || s.running || s.lastDay === today()) return; if (d.getHours() * 60 + d.getMinutes() < +s.hour.slice(0, 2) * 60 + +s.hour.slice(3)) return; s.lastDay = today(); store.save(); await meeting().catch(e => { s.error = e.message; store.save(); }); }
function start() { clearInterval(timer); timer = setInterval(() => tick().catch(() => {}), 60000); }
module.exports = { growth, seoFor, runAutopilot, status, setConfig, meeting, approve, approveAll, discard, start };
