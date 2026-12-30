// AI ADS: one click from "AI plan" to a live ad.
//  - The AI media buyer builds a COMPLETE plan per platform (objective, audience, placements, budget split, bidding, schedule, 3 creative variants, keywords,
//    tracking, stop-loss + scale rules) using what a professional buyer does for a small shop: broad targeting, automatic placements, creative testing, tiny test budgets first.
//  - META (Facebook + Instagram) is launched through the Marketing API (campaign → ad set → image → creative → ad) and then watched every day by the optimiser.
//  - GOOGLE and TIKTOK get the same full plan as a setup sheet you can copy (their API access needs developer approval that only you can obtain).
// SAFETY: a daily cap and a total cap are REQUIRED before anything can be launched; nothing is ever spent above them. Ad spend is real money (the free AI credit only pays for the planning).
const crypto = require('crypto');
const store = require('./store');
const G = require('./mktgrowth');
const social = () => require('./social'), fb = () => require('./freebudget');
const DEF = { meta: { token: '', adAccount: '', pageId: '', pixelId: '', version: 'v21.0' }, dailyCap: 0, totalCap: 0, marginPct: 25, targetCpc: 15, autoOptimise: false, campaigns: [], log: [] };
const A = () => { const s = (store.db.ads = store.db.ads || {}); for (const k of Object.keys(DEF)) if (s[k] === undefined) s[k] = JSON.parse(JSON.stringify(DEF[k])); s.meta = { ...DEF.meta, ...s.meta }; return s; };
const cl = (t, n) => String(t == null ? '' : t).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const mask = t => t ? '••••' + String(t).slice(-4) : '';
const num = x => +String(x == null ? '' : x).replace(/,/g, '').replace(/[^0-9.]/g, '') || 0;
const log = (s, m) => { s.log.unshift({ at: Date.now(), m: cl(m, 300) }); s.log = s.log.slice(0, 60); };
const actId = a => { a = String(a || '').trim(); return a ? (a.startsWith('act_') ? a : 'act_' + a.replace(/\D/g, '')) : ''; };
const ZERO = ['JPY', 'KRW', 'VND', 'CLP', 'ISK', 'UGX', 'XOF', 'XAF', 'PYG', 'RWF'];   // currencies Meta counts in whole units

function status() {
  const s = A(), c = s.campaigns; return { meta: { tokenSet: !!s.meta.token, tokenMask: mask(s.meta.token), adAccount: s.meta.adAccount, pageId: s.meta.pageId, pixelId: s.meta.pixelId, version: s.meta.version }, dailyCap: s.dailyCap, totalCap: s.totalCap, marginPct: s.marginPct, targetCpc: s.targetCpc, autoOptimise: s.autoOptimise,
    committedDaily: committed(s), campaigns: c.slice(0, 30), log: s.log.slice(0, 15), ready: !!(s.meta.token && actId(s.meta.adAccount) && s.meta.pageId && s.dailyCap > 0 && s.totalCap > 0) };
}
function setConfig(b = {}) {
  const s = A(), m = s.meta;
  if (b.meta) { const x = b.meta; if (typeof x.token === 'string' && x.token.trim() && !/^•+/.test(x.token)) m.token = x.token.trim(); for (const k of ['adAccount', 'pageId', 'pixelId']) if (x[k] !== undefined) m[k] = cl(x[k], 60); if (/^v\d+\.\d+$/.test(x.version || '')) m.version = x.version; }
  for (const [k, lo, hi] of [['dailyCap', 0, 1e7], ['totalCap', 0, 1e8], ['marginPct', 3, 90], ['targetCpc', 1, 1e5]]) if (b[k] !== undefined) s[k] = Math.min(hi, Math.max(lo, Math.round(+b[k]) || 0));
  if (b.autoOptimise !== undefined) s.autoOptimise = !!b.autoOptimise; store.save(); return status();
}
const committed = s => s.campaigns.filter(c => c.status === 'ACTIVE').reduce((a, c) => a + (c.dailyBudget || 0), 0);
const spentTotal = s => s.campaigns.reduce((a, c) => a + (c.spent || 0), 0);

// ---------- Graph API
async function graph(method, path, params = {}, o = {}) {
  const s = A(), m = s.meta; if (!m.token) throw new Error('Add the Meta access token first.');
  const url = `https://graph.facebook.com/${m.version}/${path}`, p = new URLSearchParams({ access_token: m.token });
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) p.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
  const r = await fetch(method === 'GET' ? url + '?' + p : url, { method, headers: method === 'GET' ? {} : { 'Content-Type': 'application/x-www-form-urlencoded' }, body: method === 'GET' ? undefined : p, signal: AbortSignal.timeout(o.timeout || 60000) });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { throw new Error('Meta answered with something that is not data (HTTP ' + r.status + ').'); }
  if (j.error) throw new Error('Meta: ' + (j.error.error_user_msg || j.error.message || 'error') + (j.error.code ? ' (code ' + j.error.code + ')' : '')); return j;
}
async function test() {
  const s = A(), a = actId(s.meta.adAccount); if (!a) throw new Error('Enter the ad account id.');
  const me = await graph('GET', 'me', { fields: 'id,name' }), ac = await graph('GET', a, { fields: 'name,currency,account_status,timezone_name,disable_reason' });
  let page = null; if (s.meta.pageId) page = await graph('GET', s.meta.pageId, { fields: 'name' }).catch(e => ({ error: e.message }));
  s.meta.currency = ac.currency; s.meta.tz = ac.timezone_name; store.save();
  return { user: me.name, account: ac.name, currency: ac.currency, accountStatus: ac.account_status === 1 ? 'active' : 'status ' + ac.account_status, timezone: ac.timezone_name, page: page && (page.name || page.error) };
}

// ---------- THE PLAN
const NEG = ['free', 'jobs', 'job', 'pdf', 'diy', 'download', 'wikipedia', 'second hand', 'used', 'repair', 'how to make', 'wholesale price list'];
async function ask(sys, usr, o) { try { return await fb().text(sys, usr, { maxTokens: 1500, timeout: 90000, ...o }); } catch { return null; } }
const J = t => { try { const m = /\{[\s\S]*\}/.exec(t || ''); return m ? JSON.parse(m[0]) : null; } catch { return null; } };
const list = (a, n, len) => (Array.isArray(a) ? a : []).map(x => cl(x, len)).filter(Boolean).slice(0, n);

async function plan({ productId, platforms = ['meta'], dailyBudget = 1500, days = 7, goal = 'sales' } = {}) {
  const s = A(), sp = social(), p = sp._products().find(x => x.id === +productId); if (!p) throw new Error('Choose a product.'); if (sp.isPrivate(p)) throw new Error('Private items are never advertised.');
  platforms = platforms.filter(x => ['meta', 'google', 'tiktok'].includes(x)); if (!platforms.length) throw new Error('Choose at least one ad platform.');
  dailyBudget = Math.max(200, Math.round(+dailyBudget) || 1500); days = Math.min(60, Math.max(3, Math.round(+days) || 7)); goal = ['sales', 'traffic', 'messages'].includes(goal) ? goal : 'sales';
  const pk = await sp.packFor(p.id), price = num(pk.product.pkr), link = (pk.platforms.facebook && pk.platforms.facebook.link) || pk.product.url || p.url || '';
  let st = null; try { const an = await sp.analytics(30); st = G.stats(an)[p.id]; var phrases = ((an.products || []).find(x => x.id === p.id) || {}).phrases || []; } catch { phrases = []; }
  const w = { meta: 0.5, google: 0.3, tiktok: 0.2 }, tot = platforms.reduce((a, k) => a + w[k], 0), split = Object.fromEntries(platforms.map(k => [k, Math.round(dailyBudget * w[k] / tot)]));
  const cpaOK = price ? Math.round(price * s.marginPct / 100) : 0;           // what one sale may cost before it stops paying
  const hasPixel = !!s.meta.pixelId, minSales = cpaOK ? cpaOK * 5 : 0;      // Meta leaves "learning" with ~50 sales a week: ≈ 7 a day
  const objective = goal === 'messages' ? 'OUTCOME_ENGAGEMENT' : (goal === 'sales' && hasPixel && split.meta >= minSales) ? 'OUTCOME_SALES' : 'OUTCOME_TRAFFIC';
  const warn = []; if (goal === 'sales' && objective !== 'OUTCOME_SALES') warn.push(hasPixel ? `The budget (Rs ${split.meta}/day) is too small for Meta to learn "sales" (it needs about 7 sales a day). The plan buys cheap, qualified clicks (Traffic) first and moves to Sales when orders come in.` : 'No Meta pixel is set, so the plan buys qualified clicks (Traffic). Add the pixel id to optimise for sales.');
  if (!price) warn.push('The product has no price in the shop data: the stop-loss rules use your cost-per-click target instead.');
  if (!link) warn.push('The product has no link: the ad cannot be launched until it has a page.');
  const kw = [...new Set([pk.keyword, ...(phrases || []).filter(x => x.impr > 0).sort((a, b) => b.clicks - a.clicks).slice(0, 8).map(x => x.q)].filter(Boolean))].slice(0, 10);
  const ai = J(await ask(`You are a senior performance-marketing buyer for a small Pakistani online shop. Write in simple English (add Roman Urdu only if natural). Use ONLY the facts given. No false claims, no guarantees, no medical/income promises, no "best in the world", no invented discounts, reviews or stock, no personal-attribute targeting words ("are you overweight"). Reply with ONE JSON object only: {"primary":["3 Facebook/Instagram primary texts, max 125 chars, each a different angle: problem, benefit, offer/trust"],"headlines":["3 headlines max 40 chars"],"description":"max 30 chars","tiktokCaptions":["2 captions max 90 chars"],"tiktokHooks":["2 hooks for the first 2 seconds of a vertical video"],"gHeadlines":["12 Google headlines max 30 chars each"],"gDescriptions":["4 Google descriptions max 90 chars each"],"interests":["5 interest ideas for Pakistan audience"],"keywords":["8 buyer-intent search keywords"]}`,
    JSON.stringify({ name: pk.product.name, price: pk.product.pkr, features: (pk.features || []).slice(0, 8), keyword: pk.keyword, googlePhrases: kw, seoTitle: pk.product.seo && pk.product.seo.title })) || '');
  const nm = cl(pk.product.name, 60), pr = pk.product.pkr || '';
  const T = {
    primary: list(ai && ai.primary, 3, 125), headlines: list(ai && ai.headlines, 3, 40),
    gH: list(ai && ai.gHeadlines, 15, 30), gD: list(ai && ai.gDescriptions, 4, 90), tt: list(ai && ai.tiktokCaptions, 2, 90), hooks: list(ai && ai.tiktokHooks, 2, 120), interests: list(ai && ai.interests, 6, 40), keywords: list(ai && ai.keywords, 10, 60) };
  const fillP = [`Looking for ${nm}? Order today and get it delivered.`, `${nm}${pr ? ' for ' + pr : ''}: simple, useful, ready to ship.`, `Order ${nm} on WhatsApp or the website.`]; while (T.primary.length < 3) T.primary.push(fillP[T.primary.length]);
  const fillH = [cl(nm, 40), cl('Order ' + nm, 40), cl('Shop ' + nm + ' online', 40)]; while (T.headlines.length < 3) T.headlines.push(fillH[T.headlines.length]);
  const fillG = [nm, 'Buy ' + nm, nm + ' Online', 'Order Online Today', 'Delivery in Pakistan', 'Shop Now on WhatsApp', nm + (pr ? ' ' + pr : ''), 'Best Price Online', 'Easy Ordering', 'Order ' + nm, 'Buy Online Pakistan']; for (const x of fillG) { if (T.gH.length >= 12) break; const c = cl(x, 30); if (c && !T.gH.includes(c)) T.gH.push(c); }
  const fillD = [`Order ${nm} online in Pakistan. Message us on WhatsApp.`, `${nm}${pr ? ' - ' + pr : ''}. Fast delivery. Order today.`, 'Official shop. Easy ordering on WhatsApp or website.', 'See photos, price and order in a minute.']; while (T.gD.length < 4) T.gD.push(cl(fillD[T.gD.length], 90));
  const utm = { utm_source: '{platform}', utm_medium: 'paid', utm_campaign: 'ai_' + p.id + '_' + new Date().toISOString().slice(0, 10) };
  const stopLoss = [`Pause an ad that spent ≥ Rs ${cpaOK ? cpaOK * 2 : s.targetCpc * 30} with no ${goal === 'sales' ? 'sale' : 'good clicks'}.`, 'Pause an ad with CTR under 0.5% after 1,500 impressions (the creative is not working).', 'Pause when frequency is above 3.5 (people are tired of it).', `Raise the budget by 20% (max once every 3 days, never above your daily cap) when the cost is ${cpaOK ? 'under 70% of Rs ' + cpaOK + ' per sale' : 'under 70% of Rs ' + s.targetCpc + ' per click'}.`, 'Never change anything in the first 48 hours (the platform is still learning).'];
  const out = { id: 'p_' + crypto.randomBytes(4).toString('hex'), at: Date.now(), productId: p.id, name: nm, price, link, goal, days, dailyBudget, split, image: pk.images[0] || p.image || '', images: (pk.images || []).slice(0, 3), warnings: warn, allowedCostPerSale: cpaOK, ai: !!ai, stopLoss, platforms: {} };
  const start = new Date(); start.setDate(start.getDate() + 1); start.setHours(0, 5, 0, 0);
  if (platforms.includes('meta')) out.platforms.meta = { budget: split.meta, objective, optimization: objective === 'OUTCOME_SALES' ? 'OFFSITE_CONVERSIONS (Purchase)' : objective === 'OUTCOME_ENGAGEMENT' ? 'CONVERSATIONS' : 'LANDING_PAGE_VIEWS', setup: [
    ['Objective', { OUTCOME_SALES: 'Sales', OUTCOME_TRAFFIC: 'Traffic', OUTCOME_ENGAGEMENT: 'Engagement (messages)' }[objective]], ['Structure', '1 campaign · 1 ad set · 3 ads (3 texts/headlines on the same photo, so the system shows you the winner)'],
    ['Audience', 'Pakistan, age 20-55, broad (no narrow interests: broad + Advantage+ audience is cheaper and learns faster)'], ['Interest ideas (suggestions only)', T.interests.join(', ') || '—'], ['Placements', 'Automatic (Advantage+) across Facebook, Instagram, Messenger, Audience Network'], ['Daily budget', 'Rs ' + split.meta],
    ['Schedule', `${start.toLocaleString()} for ${days} days, all day`], ['Bid strategy', 'Lowest cost (no cap) while learning'], ['Call to action', 'Shop Now'], ['Link', link + (link.includes('?') ? '&' : '?') + 'utm_source=meta&utm_medium=paid&utm_campaign=' + utm.utm_campaign], ['Pixel', hasPixel ? s.meta.pixelId : 'not set']],
    primary: T.primary, headlines: T.headlines, description: cl(ai && ai.description, 30) || cl(pr ? 'Only ' + pr : 'Order today', 30), targeting: { countries: ['PK'], age_min: 20, age_max: 55 }, start: start.getTime(), objective };
  if (platforms.includes('google')) out.platforms.google = { budget: split.google, setup: [
    ['Campaign type', 'Search (Performance Max only if you have Merchant Center product feed)'], ['Goal', goal === 'sales' ? 'Sales (or Leads if you sell on WhatsApp)' : 'Website traffic'], ['Bidding', 'Maximize clicks with a max CPC of Rs ' + Math.max(s.targetCpc, 10) + ' until you have ~30 conversions, then Target CPA' + (cpaOK ? ' Rs ' + cpaOK : '')],
    ['Networks', 'Search network ON · Search partners OFF · Display expansion OFF (saves money)'], ['Locations', 'Pakistan (presence only, not "interest")'], ['Languages', 'English + Urdu'], ['Daily budget', 'Rs ' + split.google], ['Devices', 'All (mobile will lead; check after 7 days)'], ['Final URL', link + (link.includes('?') ? '&' : '?') + 'utm_source=google&utm_medium=cpc&utm_campaign=' + utm.utm_campaign],
    ['Conversion tracking', 'Import purchases / WhatsApp clicks from GA4 or the WooCommerce Google Ads plugin before launch']],
    keywords: [...new Set([...kw, ...T.keywords, `buy ${nm.toLowerCase()}`, `${nm.toLowerCase()} price in pakistan`])].slice(0, 15).map(k => ({ text: k.toLowerCase(), match: 'phrase' })), exact: [nm.toLowerCase()], negatives: NEG, headlines: T.gH, descriptions: T.gD };
  if (platforms.includes('tiktok')) out.platforms.tiktok = { budget: split.tiktok, setup: [
    ['Objective', hasPixel && goal === 'sales' ? 'Website conversions' : 'Traffic'], ['Placement', 'TikTok only (automatic inside TikTok)'], ['Audience', 'Pakistan, 18-44, no interest restriction (let the video find buyers)'], ['Daily budget', 'Rs ' + split.tiktok + ' (TikTok has a minimum per ad group: raise it if the app refuses)'], ['Schedule', `${days} days, all day`],
    ['Creative', 'Vertical 9:16 video, 9-15 s. Hook in the first 2 seconds. Make it in Trending videos / Product video; use 2-3 variants'], ['Call to action', 'Shop Now'], ['Link', link + (link.includes('?') ? '&' : '?') + 'utm_source=tiktok&utm_medium=paid&utm_campaign=' + utm.utm_campaign]], captions: T.tt.length ? T.tt : [cl(`${nm}${pr ? ' ' + pr : ''} 🛒 Order now`, 90)], hooks: T.hooks.length ? T.hooks : [`Stop scrolling: ${nm}`, `You need to see ${nm}`] };
  s.drafts = [out, ...(s.drafts || []).slice(0, 9)]; log(s, `Plan made for ${nm}: ${platforms.join(', ')} · Rs ${dailyBudget}/day`); store.save(); return out;
}

// ---------- LAUNCH ON META
const minor = (s, amt) => Math.round(amt * (ZERO.includes(String(s.meta.currency || 'PKR').toUpperCase()) ? 1 : 100));
async function launchMeta(planId, { live = false } = {}) {
  const s = A(), d = (s.drafts || []).find(x => x.id === planId); if (!d) throw new Error('Plan not found. Make the plan again.'); const pm = d.platforms.meta; if (!pm) throw new Error('This plan has no Meta part.');
  if (!(s.dailyCap > 0 && s.totalCap > 0)) throw new Error('Set your daily cap and total cap first (Ads → Safety). Nothing is launched without them.');
  if (!s.meta.token || !actId(s.meta.adAccount) || !s.meta.pageId) throw new Error('Connect Meta first: token, ad account id and Facebook page id.');
  if (!d.link) throw new Error('The product has no page link.'); if (s.campaigns.some(c => c.planId === planId)) throw new Error('This plan was already launched.');
  const total = pm.budget * d.days; if (live && committed(s) + pm.budget > s.dailyCap) throw new Error(`Daily cap: Rs ${committed(s)} is already running and this adds Rs ${pm.budget}; your cap is Rs ${s.dailyCap}.`);
  const reserved = s.campaigns.filter(c => c.status !== 'DELETED').reduce((x, c) => x + (c.dailyBudget || 0) * (c.days || 0), 0); if (reserved + total > s.totalCap) throw new Error(`Total cap: Rs ${reserved} is already planned in earlier ads and this one can cost up to Rs ${total}; your total cap is Rs ${s.totalCap}.`);
  const a = actId(s.meta.adAccount), st = live ? 'ACTIVE' : 'PAUSED', made = {};
  try {
    if (!s.meta.currency) { const ac = await graph('GET', a, { fields: 'currency' }); s.meta.currency = ac.currency; }
    const camp = await graph('POST', a + '/campaigns', { name: `AI · ${d.name} · ${new Date().toISOString().slice(0, 10)}`, objective: pm.objective, status: st, special_ad_categories: [], buying_type: 'AUCTION', is_adset_budget_sharing_enabled: false }); made.campaign = camp.id;
    const goal = pm.objective === 'OUTCOME_SALES' ? { optimization_goal: 'OFFSITE_CONVERSIONS', promoted_object: { pixel_id: s.meta.pixelId, custom_event_type: 'PURCHASE' } } : pm.objective === 'OUTCOME_ENGAGEMENT' ? { optimization_goal: 'CONVERSATIONS', destination_type: 'WHATSAPP', promoted_object: { page_id: s.meta.pageId } } : { optimization_goal: 'LANDING_PAGE_VIEWS', ...(s.meta.pixelId ? {} : {}) };
    const as = await graph('POST', a + '/adsets', { name: 'Broad Pakistan · automatic placements', campaign_id: camp.id, daily_budget: minor(s, pm.budget), billing_event: 'IMPRESSIONS', bid_strategy: 'LOWEST_COST_WITHOUT_CAP', targeting: { geo_locations: { countries: ['PK'] }, age_min: pm.targeting.age_min, age_max: pm.targeting.age_max }, start_time: new Date(Math.max(pm.start, Date.now() + 120000)).toISOString(), end_time: new Date(Math.max(pm.start, Date.now() + 120000) + d.days * 86400000).toISOString(), status: st, ...goal }); made.adset = as.id;
    const img = d.image && await fetch(d.image, { signal: AbortSignal.timeout(30000) }).then(async r => r.ok ? Buffer.from(await r.arrayBuffer()) : null).catch(() => null); if (!img) throw new Error('The product picture could not be downloaded.');
    const up = await graph('POST', a + '/adimages', { bytes: img.toString('base64') }), hash = Object.values(up.images || {})[0] && Object.values(up.images)[0].hash; if (!hash) throw new Error('Meta did not accept the picture.');
    const link = pm.setup.find(r => r[0] === 'Link')[1], ads = [];
    for (let i = 0; i < 3; i++) {
      const cr = await graph('POST', a + '/adcreatives', { name: `${d.name} v${i + 1}`, object_story_spec: { page_id: s.meta.pageId, link_data: { image_hash: hash, link, message: pm.primary[i], name: pm.headlines[i], description: pm.description, call_to_action: { type: pm.objective === 'OUTCOME_ENGAGEMENT' ? 'WHATSAPP_MESSAGE' : 'SHOP_NOW', value: { link } } } } });
      const ad = await graph('POST', a + '/ads', { name: `${d.name} v${i + 1}`, adset_id: as.id, creative: { creative_id: cr.id }, status: st }); ads.push(ad.id);
    }
    const rec = { id: 'c_' + crypto.randomBytes(4).toString('hex'), planId, platform: 'meta', name: d.name, productId: d.productId, objective: pm.objective, goal: d.goal, status: live ? 'ACTIVE' : 'PAUSED', dailyBudget: pm.budget, days: d.days, campaignId: camp.id, adsetId: as.id, ads, created: Date.now(), startedAt: live ? Date.now() : 0, lastScale: 0, allowed: d.allowedCostPerSale, spent: 0, results: 0 };
    s.campaigns.unshift(rec); log(s, `Meta ${live ? 'LIVE' : 'created paused'}: ${d.name}, Rs ${pm.budget}/day for ${d.days} days`); store.save(); return rec;
  } catch (e) {   // do not leave half-built things behind
    if (made.campaign) { try { await graph('POST', made.campaign, { status: 'PAUSED' }); } catch {} } log(s, 'Meta launch stopped: ' + e.message); store.save(); throw new Error(e.message + (made.campaign ? ' (the half-made campaign was set to paused; delete it in Ads Manager if you like)' : ''));
  }
}
async function setStatus(id, status) {
  const s = A(), c = s.campaigns.find(x => x.id === id); if (!c) throw new Error('Campaign not found.'); if (!['ACTIVE', 'PAUSED'].includes(status)) throw new Error('Bad status.');
  if (status === 'ACTIVE' && c.status !== 'ACTIVE' && committed(s) + c.dailyBudget > s.dailyCap) throw new Error(`Daily cap: this would put Rs ${committed(s) + c.dailyBudget}/day live; your cap is Rs ${s.dailyCap}.`);
  await graph('POST', c.campaignId, { status }); await graph('POST', c.adsetId, { status }); c.status = status; if (status === 'ACTIVE' && !c.startedAt) c.startedAt = Date.now(); log(s, `${c.name}: ${status}`); store.save(); return c;
}

// ---------- THE OPTIMISER: reads real results, applies the stop-loss / scale rules
const act = (row, names) => { let t = 0; for (const a of row.actions || []) if (names.includes(a.action_type)) t += +a.value || 0; return t; };
async function optimise({ apply = true } = {}) {
  const s = A(), live = s.campaigns.filter(c => c.platform === 'meta' && c.status === 'ACTIVE'); const rep = [];
  for (const c of live) {
    if (c.days && c.startedAt && Date.now() > c.startedAt + c.days * 86400000 + 86400000) { c.status = 'ENDED'; continue; }
    let rows; try { rows = (await graph('GET', actId(s.meta.adAccount) + '/insights', { level: 'ad', fields: 'ad_id,ad_name,adset_id,spend,impressions,clicks,ctr,frequency,actions', date_preset: 'maximum', filtering: [{ field: 'campaign.id', operator: 'IN', value: [c.campaignId] }], limit: 50 })).data || []; } catch (e) { rep.push({ campaign: c.name, note: 'Could not read results: ' + e.message }); continue; }
    const sales = r => act(r, ['purchase', 'omni_purchase', 'offsite_conversion.fb_pixel_purchase']), good = r => c.goal === 'sales' && c.objective === 'OUTCOME_SALES' ? sales(r) : c.objective === 'OUTCOME_ENGAGEMENT' ? act(r, ['onsite_conversion.messaging_conversation_started_7d']) : act(r, ['landing_page_view', 'link_click']);
    c.spent = rows.reduce((a, r) => a + (+r.spend || 0), 0); c.results = rows.reduce((a, r) => a + good(r), 0); const age = Date.now() - (c.startedAt || c.created), notes = [];
    if (age < 48 * 3600000) { rep.push({ campaign: c.name, note: 'Learning: no changes in the first 48 hours.', spent: c.spent, results: c.results }); continue; }
    const lim = c.allowed ? c.allowed * 2 : s.targetCpc * 30;
    for (const r of rows) {
      const sp = +r.spend || 0, imp = +r.impressions || 0, ctr = +r.ctr || 0, fr = +r.frequency || 0, g = good(r); let why = '';
      if (c.objective === 'OUTCOME_SALES' && sp >= lim && !g) why = `spent Rs ${Math.round(sp)} with no sale`; else if (imp >= 1500 && ctr < 0.5) why = `CTR ${ctr.toFixed(2)}% after ${imp} views`; else if (fr > 3.5) why = `frequency ${fr.toFixed(1)}`; else if (c.objective !== 'OUTCOME_SALES' && sp >= lim && !g) why = `spent Rs ${Math.round(sp)} without results`;
      if (why && rows.filter(x => x !== r).length >= 1) { notes.push(`Pause "${r.ad_name}": ${why}`); if (apply) { try { await graph('POST', r.ad_id, { status: 'PAUSED' }); } catch (e) { notes.push('(could not pause: ' + e.message + ')'); } } }
    }
    const cost = c.results ? c.spent / c.results : 0, goodCost = c.allowed ? c.allowed * 0.7 : s.targetCpc * 0.7;
    if (c.results >= 3 && cost && cost <= goodCost && Date.now() - c.lastScale > 72 * 3600000) {
      const nb = Math.min(Math.round(c.dailyBudget * 1.2), c.dailyBudget + (s.dailyCap - committed(s)));
      if (nb > c.dailyBudget) { notes.push(`Raise the daily budget Rs ${c.dailyBudget} → Rs ${nb} (cost per result Rs ${Math.round(cost)} is good)`); if (apply) { try { await graph('POST', c.adsetId, { daily_budget: minor(s, nb) }); c.dailyBudget = nb; c.lastScale = Date.now(); } catch (e) { notes.push('(could not raise: ' + e.message + ')'); } } }
    }
    if (s.totalCap && spentTotal(s) >= s.totalCap) { notes.push('TOTAL CAP reached: pausing'); if (apply) { try { await setStatus(c.id, 'PAUSED'); } catch {} } }
    rep.push({ campaign: c.name, spent: Math.round(c.spent), results: c.results, cost: Math.round(cost), notes: notes.length ? notes : ['No change needed.'] });
    if (apply && notes.some(n => !/^\(/.test(n))) log(s, `${c.name}: ${notes.slice(0, 2).join('; ')}`);
  }
  store.save(); return rep;
}
let timer = null; function start() { clearInterval(timer); timer = setInterval(() => { const s = A(), d = new Date(), k = d.toISOString().slice(0, 10); if (s.autoOptimise && s.lastOpt !== k && d.getHours() >= 8) { s.lastOpt = k; store.save(); optimise({ apply: true }).catch(() => {}); } }, 600000); }
module.exports = { status, setConfig, test, plan, launchMeta, setStatus, optimise, start, drafts: () => A().drafts || [], _graph: graph };
