// One shared DAILY FREE ALLOWANCE for the Trending videos and the Anime series. Every AI text call and every AI picture is counted;
// when the daily number is used up (or the AI answers "quota / rate limit") the desk stops using the AI until the limit resets
// (Google resets free quotas at midnight Pacific time) and the anime episode falls back to title cards instead of failing.
// The desk puts NO cap of its own any more (0 = unlimited). It only stops when Google itself answers "quota / rate limit" (that is Google's limit, nobody can remove it), then waits for the reset.
const store = require('./store');
const DEF = { text: 0, image: 0, day: '', usedText: 0, usedImage: 0, blockedUntil: { text: 0, image: 0 }, freeOnly: true };
const B = () => { const s = (store.db.freeBudget = store.db.freeBudget || {}); for (const k of Object.keys(DEF)) if (s[k] === undefined) s[k] = JSON.parse(JSON.stringify(DEF[k])); if (!s.noCap) { s.noCap = true; s.text = 0; s.image = 0; store.save(); } roll(s); return s; };   // 0 = no daily cap of our own (older saved caps are cleared once)
// the reset moment: next midnight in Pacific time
function nextReset(now = Date.now()) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(now)), g = t => +f.find(p => p.type === t).value;
  const sec = (g('hour') % 24) * 3600 + g('minute') * 60 + g('second'); return now + (86400 - sec) * 1000 + 5000;
}
function dayKey(now = Date.now()) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date(now)); }
function roll(s) { const d = dayKey(); if (s.day !== d) { s.day = d; s.usedText = 0; s.usedImage = 0; s.blockedUntil = { text: 0, image: 0 }; } }
const left = kind => { const s = B(); return Date.now() < (s.blockedUntil[kind] || 0) ? 0 : (s[kind] > 0 ? Math.max(0, s[kind] - (kind === 'text' ? s.usedText : s.usedImage)) : 1e9); };
function spend(kind) { const s = B(); if (!left(kind)) { const e = new Error(kind === 'image' ? 'The free picture allowance for today is used up.' : 'The free AI allowance for today is used up. It starts again at ' + new Date(nextReset()).toLocaleString() + '.'); e.budget = true; e.kind = kind; throw e; } if (kind === 'text') s.usedText++; else s.usedImage++; store.save(); }
function blocked(kind) { const s = B(); s.blockedUntil[kind] = nextReset(); store.save(); }   // the AI itself said "limit reached"
const isQuota = e => /quota|rate.?limit|429|exhaust|resource_exhausted|credit|billing|overload|free tier/i.test(String((e && e.message) || e));
function status() { const s = B(); return { text: s.text, image: s.image, usedText: s.usedText, usedImage: s.usedImage, leftText: s.text > 0 ? left('text') : -1, leftImage: s.image > 0 ? left('image') : -1, unlimited: !(s.text > 0 || s.image > 0), resets: nextReset(), blocked: Date.now() < Math.max(s.blockedUntil.text, s.blockedUntil.image), freeOnly: s.freeOnly }; }
function setConfig(b = {}) { const s = B(); if (b.text !== undefined) s.text = Math.max(0, +b.text || 0); if (b.image !== undefined) s.image = Math.max(0, +b.image || 0); if (b.freeOnly !== undefined) s.freeOnly = !!b.freeOnly; store.save(); return status(); }
// the AI provider to use: in free mode Gemini (it has a free tier) whenever a Gemini key exists
const provider = chosen => { const s = B(); return s.freeOnly && require('./ai').keyFor('gemini').key ? 'gemini' : (chosen || undefined); };
// one counted AI text call
async function text(sys, usr, o = {}) {
  spend('text');
  try { return await require('./ai').generate(sys, usr, { ...o, provider: provider(o.provider) }); }
  catch (e) { if (isQuota(e)) { blocked('text'); try { const ai = require('./ai'); if (ai.keyStatus().local) return await ai.generate(sys, usr, { ...o, provider: 'local' }); } catch {} e.budget = true; } throw e; }
}
module.exports = { status, setConfig, spend, blocked, left, isQuota, nextReset, text, provider };
