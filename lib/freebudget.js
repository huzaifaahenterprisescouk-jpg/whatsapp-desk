// One shared DAILY FREE ALLOWANCE for the Trending videos and the Anime series. Every AI text call and every AI picture is counted;
// when the daily number is used up (or the AI answers "quota / rate limit") the desk stops using the AI until the limit resets
// (Google resets free quotas at midnight Pacific time) and the anime episode falls back to title cards instead of failing.
// The numbers are conservative starting values: Google changes the free tier, so check yours in Google AI Studio and edit them here.
const store = require('./store');
const DEF = { text: 25, image: 6, day: '', usedText: 0, usedImage: 0, blockedUntil: { text: 0, image: 0 }, freeOnly: true };
const B = () => { const s = (store.db.freeBudget = store.db.freeBudget || {}); for (const k of Object.keys(DEF)) if (s[k] === undefined) s[k] = JSON.parse(JSON.stringify(DEF[k])); roll(s); return s; };
// the reset moment: next midnight in Pacific time
function nextReset(now = Date.now()) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(now)), g = t => +f.find(p => p.type === t).value;
  const sec = (g('hour') % 24) * 3600 + g('minute') * 60 + g('second'); return now + (86400 - sec) * 1000 + 5000;
}
function dayKey(now = Date.now()) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date(now)); }
function roll(s) { const d = dayKey(); if (s.day !== d) { s.day = d; s.usedText = 0; s.usedImage = 0; s.blockedUntil = { text: 0, image: 0 }; } }
const left = kind => { const s = B(); return Date.now() < (s.blockedUntil[kind] || 0) ? 0 : Math.max(0, s[kind] - (kind === 'text' ? s.usedText : s.usedImage)); };
function spend(kind) { const s = B(); if (!left(kind)) { const e = new Error(kind === 'image' ? 'The free picture allowance for today is used up.' : 'The free AI allowance for today is used up. It starts again at ' + new Date(nextReset()).toLocaleString() + '.'); e.budget = true; e.kind = kind; throw e; } if (kind === 'text') s.usedText++; else s.usedImage++; store.save(); }
function blocked(kind) { const s = B(); s.blockedUntil[kind] = nextReset(); store.save(); }   // the AI itself said "limit reached"
const isQuota = e => /quota|rate.?limit|429|exhaust|resource_exhausted|credit|billing|overload|free tier/i.test(String((e && e.message) || e));
function status() { const s = B(); return { text: s.text, image: s.image, usedText: s.usedText, usedImage: s.usedImage, leftText: left('text'), leftImage: left('image'), resets: nextReset(), blocked: Date.now() < Math.max(s.blockedUntil.text, s.blockedUntil.image), freeOnly: s.freeOnly }; }
function setConfig(b = {}) { const s = B(); if (b.text !== undefined) s.text = Math.min(500, Math.max(1, +b.text || 25)); if (b.image !== undefined) s.image = Math.min(100, Math.max(0, +b.image || 0)); if (b.freeOnly !== undefined) s.freeOnly = !!b.freeOnly; store.save(); return status(); }
// the AI provider to use: in free mode Gemini (it has a free tier) whenever a Gemini key exists
const provider = chosen => { const s = B(); return s.freeOnly && require('./ai').keyFor('gemini').key ? 'gemini' : (chosen || undefined); };
// one counted AI text call
async function text(sys, usr, o = {}) {
  spend('text');
  try { return await require('./ai').generate(sys, usr, { ...o, provider: provider(o.provider) }); }
  catch (e) { if (isQuota(e)) { blocked('text'); e.budget = true; } throw e; }
}
module.exports = { status, setConfig, spend, blocked, left, isQuota, nextReset, text, provider };
