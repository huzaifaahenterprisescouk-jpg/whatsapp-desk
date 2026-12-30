// GROWTH BRAIN of the AI Marketing Team: learning loop + Google SEO tracker + opportunity finder + SEO / AEO / GEO writer.
// Pure helpers: they get the team's settings object `s` (store.db.marketing) and the shop analytics feed `an` (TrendSEO Pro /analytics).
const DAY = 86400000;
const num = x => +x || 0;
const STYLES = ['a question', 'a surprising number or benefit', 'problem then solution', 'urgency or limited offer', 'what customers say (no invented quotes)'];
const day = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// ---- stats per product from the analytics feed
function stats(an) {
  const out = {}; for (const p of (an && an.products) || []) {
    const g = p.gsc || {}, so = p.social || {};
    out[p.id] = { id: p.id, name: p.name, url: p.url, views: num(p.views), orders: num(p.orders), rev: num(p.revenue), impr: num(g.impr), clicks: num(g.clicks), pos: num(g.pos), kw: p.kw_pos == null ? null : num(p.kw_pos), keyword: p.keyword || '', score: p.score == null ? null : num(p.score), soc: num(so.likes) + 2 * num(so.comments) + 3 * num(so.shares) + 2 * num(so.saves) + num(so.views) / 20 };
  } return out;
}

// ---- GOOGLE TRACKER: one snapshot per day, kept 120 days
function snapshot(s, an) {
  if (!an || !an.products) return null; const T = an.totals || {}, P = an.products, d = day();
  const snap = { day: d, at: Date.now(), views: num(T.views), orders: num(T.orders), rev: num(T.rev), impr: num(T.impr), clicks: num(T.clicks), gsc: !!an.gsc_ok,
    p1: P.filter(p => p.kw_pos > 0 && p.kw_pos <= 10).length, p2: P.filter(p => p.kw_pos > 10 && p.kw_pos <= 20).length, none: P.filter(p => p.kw_pos === 0).length,
    pos: an.search && an.search.totals ? num(an.search.totals.position) : 0, score: Math.round(P.filter(p => p.score != null).reduce((a, p) => a + p.score, 0) / Math.max(1, P.filter(p => p.score != null).length)),
    kw: Object.fromEntries(P.filter(p => p.kw_pos != null).sort((a, b) => num(b.views) - num(a.views)).slice(0, 80).map(p => [p.id, p.kw_pos])) };
  s.track = (s.track || []).filter(x => x.day !== d); s.track.push(snap); s.track = s.track.slice(-120); return snap;
}
function trackSummary(s) {
  const t = s.track || []; if (!t.length) return { days: 0, series: [], moves: [] };
  const a = t[Math.max(0, t.length - 8)], b = t[t.length - 1], moves = [];
  for (const id of Object.keys(b.kw || {})) { const x = a.kw && a.kw[id], y = b.kw[id]; if (x && y && x !== y) moves.push({ id: +id, from: x, to: y }); }
  return { days: t.length, series: t.map(x => ({ day: x.day, impr: x.impr, clicks: x.clicks, p1: x.p1, orders: x.orders, rev: x.rev, score: x.score })), now: b, since: a.day, moves: moves.sort((m, n) => (n.from - n.to) - (m.from - m.to)).slice(0, 8) };
}

// ---- LEARNING LOOP (a small bandit: tries things, remembers the average result, then favours the winners but keeps experimenting)
function memAdd(s, bucket, key, score) { s.mem = s.mem || {}; const m = (s.mem[bucket] = s.mem[bucket] || {}), o = (m[key] = m[key] || { n: 0, mean: 0 }); o.n++; o.mean += (score - o.mean) / o.n; }
function choose(s, bucket, options, eps = 0.3) {
  const m = (s.mem || {})[bucket] || {}, fresh = options.filter(o => !(m[o] && m[o].n)), rnd = a => a[Math.floor(Math.random() * a.length)];
  if (fresh.length) return rnd(fresh); if (Math.random() < eps) return rnd(options);
  return options.slice().sort((a, b) => m[b].mean - m[a].mean)[0];
}
function memSummary(s) {
  const out = []; for (const [b, m] of Object.entries(s.mem || {})) { const r = Object.entries(m).filter(([, v]) => v.n >= 1).sort((a, c) => c[1].mean - a[1].mean).slice(0, 3); if (r.length) out.push(`${b}: ` + r.map(([k, v]) => `${k} (score ${Math.round(v.mean * 10) / 10}, ${v.n}x)`).join('; ')); }
  return out.join('\n');
}
const score = (b, c) => Math.round(((c.views - b.views) / 10 + 25 * (c.orders - b.orders) + (c.rev - b.rev) / 500 + (c.soc - b.soc)) * 10) / 10;
function record(s, e, an) {   // a post was scheduled: remember what it was and how the product looked BEFORE
  const b = e.base || stats(an)[e.productId] || { views: 0, orders: 0, rev: 0, soc: 0 };
  s.learn = s.learn || []; s.learn.unshift({ id: e.id, productId: e.productId, name: e.name, format: e.format, angle: e.angle || '', style: e.style || '', hour: new Date(e.runAt).getHours(), platforms: e.platforms || [], at: e.runAt, base: { views: b.views, orders: b.orders, rev: b.rev, soc: b.soc }, judged: false }); s.learn = s.learn.slice(0, 300);
}
function judge(s, an) {   // 7+ days after a post: compare the product's last-7-days numbers with the 7 days before it, and learn
  if (!an || !an.products) return 0; const st = stats(an); let n = 0;
  for (const e of s.learn || []) { if (e.judged || e.at > Date.now() - 7 * DAY) continue; const c = st[e.productId]; e.judged = true; if (!c) continue;
    const sc = score(e.base, c); e.result = { dViews: c.views - e.base.views, dOrders: c.orders - e.base.orders, dRev: c.rev - e.base.rev, score: sc };
    memAdd(s, 'format', e.format, sc); if (e.angle) memAdd(s, 'angle', e.angle, sc); if (e.style) memAdd(s, 'hook style', e.style, sc); memAdd(s, 'hour', String(e.hour).padStart(2, '0') + ':00', sc); for (const p of e.platforms) memAdd(s, 'platform', p, sc); n++; }
  return n;
}

// ---- OPPORTUNITY FINDER: where a bit of work gives the most sales / Google traffic
function opportunities(an) {
  const P = (an && an.products) || [], o = []; const top = (arr, n, f) => arr.sort(f).slice(0, n);
  for (const p of top(P.filter(p => p.views >= 20 && !p.orders), 4, (a, b) => b.views - a.views)) o.push({ id: p.id, name: p.name, type: 'nosales', angle: 'why it is worth buying: trust, delivery, price and a WhatsApp order link', icon: '🛒', why: `${p.views} visitors, 0 orders`, do: 'Trust + offer post and a clearer price line.' });
  for (const p of top(P.filter(p => p.kw_pos >= 8 && p.kw_pos <= 20), 4, (a, b) => a.kw_pos - b.kw_pos)) o.push({ id: p.id, name: p.name, type: 'page2', angle: 'a helpful how-to / use-case post (links and shares help Google)', icon: '🚀', why: `Google rank ${p.kw_pos} for "${p.keyword || 'main keyword'}": almost page 1`, do: 'Push with social posts + FAQ/answer block.' });
  for (const p of top(P.filter(p => p.gsc && p.gsc.impr >= 100 && p.gsc.impr > 0 && p.gsc.clicks / p.gsc.impr < 0.02), 4, (a, b) => b.gsc.impr - a.gsc.impr)) o.push({ id: p.id, name: p.name, type: 'ctr', angle: 'the strongest benefit in one line', icon: '🔎', why: `${p.gsc.impr} Google views but only ${p.gsc.clicks} clicks`, do: 'Rewrite the Google title + description (SEO pack).' });
  for (const p of top(P.filter(p => p.orders > 0), 3, (a, b) => num(b.revenue) - num(a.revenue))) o.push({ id: p.id, name: p.name, type: 'winner', angle: 'why customers love it', icon: '🏆', why: `${p.orders} orders, Rs ${Math.round(num(p.revenue))}`, do: 'Double down: more posts and a banner.' });
  for (const p of top(P.filter(p => p.score != null && p.score < 50 && p.views > 0), 3, (a, b) => b.views - a.views)) o.push({ id: p.id, name: p.name, type: 'lowseo', angle: 'a clear benefit post', icon: '🛠️', why: `SEO score ${p.score}/100`, do: 'Generate the SEO / AEO / GEO pack.' });
  const seen = new Set(); return o.filter(x => !seen.has(x.id + x.type) && seen.add(x.id + x.type));
}

// ---- SEO / AEO / GEO writer
const jl = t => { try { const m = /\{[\s\S]*\}/.exec(t || ''); return m ? JSON.parse(m[0]) : null; } catch { return null; } };
const cl = (t, n) => String(t == null ? '' : t).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
function schema(pk, faq, url) {
  const price = String(pk.product.pkr || '').replace(/[^0-9.]/g, ''), o = { '@context': 'https://schema.org', '@graph': [{ '@type': 'Product', name: pk.product.name, description: cl((pk.product.seo && (pk.product.seo.description || pk.product.seo.desc)) || pk.product.name, 300), image: (pk.images || []).slice(0, 3), url: url || undefined, ...(price ? { offers: { '@type': 'Offer', priceCurrency: 'PKR', price, availability: 'https://schema.org/InStock', url: url || undefined } } : {}) }] };
  if (faq.length) o['@graph'].push({ '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  return JSON.stringify(o, null, 2);   // no ratings / reviews are ever added: only facts the shop has
}
async function seoPack(pk, ctx, ask, cfg) {
  const p = pk.product, kw = cl(pk.keyword || (p.seo && (p.seo.keyword || p.seo.title)) || '', 80), facts = { name: p.name, price: p.pkr, keyword: kw, features: (pk.features || []).slice(0, 8).map(x => cl(x, 120)), seoTitle: cl(p.seo && p.seo.title, 120), seoDescription: cl(p.seo && (p.seo.description || p.seo.desc), 400), google: ctx || {} };
  const j = jl(await ask(`You are an SEO, AEO (answer-engine) and GEO (AI-search citation) specialist for a Pakistani online shop. Language: ${cfg.lang}. Use ONLY the facts given: never invent specs, certifications, ratings, reviews, warranty or stock. Reply with ONE JSON object only: {"title":"max 60 chars, main keyword first","metaDescription":"max 155 chars with a call to action","answer":"40-55 words that directly answer 'what is it / who is it for / why buy it' in plain sentences an AI assistant can quote","faq":[{"q":"real customer question","a":"short factual answer"}],"geo":{"summary":"2 neutral factual sentences naming the product, its use, the price in PKR and that it can be ordered from the shop in Pakistan","entities":["related terms, uses and places AI engines should connect to it"],"localLines":["1-3 lines for Pakistan (delivery / cash on delivery only if the facts say so)"]}} with 4 faq items.`, JSON.stringify(facts), { maxTokens: 1200 }));
  const priceTxt = p.pkr ? ` Price: ${p.pkr}.` : '', name = p.name;
  const r = j && j.title ? { title: cl(j.title, 70), metaDescription: cl(j.metaDescription, 170), answer: cl(j.answer, 400), faq: (j.faq || []).slice(0, 5).map(f => ({ q: cl(f.q, 160), a: cl(f.a, 400) })).filter(f => f.q && f.a), geo: { summary: cl(j.geo && j.geo.summary, 400), entities: ((j.geo && j.geo.entities) || []).map(x => cl(x, 60)).slice(0, 10), localLines: ((j.geo && j.geo.localLines) || []).map(x => cl(x, 200)).slice(0, 3) }, ai: true }
    : { title: cl(`${name} | Buy online in Pakistan`, 70), metaDescription: cl(`Order ${name} online in Pakistan.${priceTxt} Message us on WhatsApp to order.`, 155), answer: cl(`${name} is sold by A.H. Enterprises and can be ordered online in Pakistan.${priceTxt} Message the shop on WhatsApp or order on the website.`, 400),
      faq: [{ q: `Where can I buy ${name} in Pakistan?`, a: `You can order it online from the shop's website or on WhatsApp.` }, { q: `What is the price of ${name}?`, a: p.pkr ? `The listed price is ${p.pkr}.` : 'The current price is shown on the product page.' }], geo: { summary: cl(`${name} is available to order online in Pakistan.${priceTxt}`, 300), entities: [name, kw].filter(Boolean), localLines: [] }, ai: false };
  r.schema = schema(pk, r.faq, ctx && ctx.url); r.productId = pk.product.id; r.name = name; r.at = Date.now(); return r;
}
module.exports = { STYLES, stats, snapshot, trackSummary, memAdd, choose, memSummary, record, judge, opportunities, seoPack, day };
