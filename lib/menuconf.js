// Which welcome-menu buttons customers see (Settings → Menu buttons → "Show"). Default: Guide & information, Track my order, Talk to our team.
// Everything else the customer types is answered by the AI bot (when AI auto-reply is ON in Settings → AI assistant).
const store = require('./store');
const ALL = ['guide', 'org', 'track', 'human', 'retail', 'call', 'ai', 'custom'], DEFAULT = 'guide,track,human';
function shownList() { const raw = (store.db.settings || {}).menuShow; const l = String(raw === undefined || raw === null ? DEFAULT : raw).split(',').map(x => x.trim()).filter(x => ALL.includes(x)); return l.length ? l : DEFAULT.split(','); }
const shown = k => shownList().includes(k);
module.exports = { shown, shownList, ALL, DEFAULT };
