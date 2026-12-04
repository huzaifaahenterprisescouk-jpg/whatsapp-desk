// Edit button on a DC: change status / courier / CN / dispatch date / received by / notes in the app AND in the company's Excel sheet.
//  * OneDrive / SharePoint link  -> written through Microsoft Graph (needs the Microsoft sign-in with edit permission)
//  * a file path on this server  -> the .xlsx file is changed in place
//  * a sheet that was uploaded by hand (no link) -> only the app's copy changes (there is no sheet to write to)
// Before anything is written the row is checked (PO / P.R / CN still match), so a sorted or edited sheet can never get the wrong row changed.
const fs = require('fs');
const store = require('./store');
const sync = require('./sync');
const ms = require('./msgraph');
const xl = require('./xlsx');
const orders = require('./orders');

const isPath = l => /^(file:|\/|[A-Za-z]:[\\/])/.test(String(l || '').trim());
const LABEL = { status: 'Status', courier: 'Courier', cn: 'CN no', receivedBy: 'Received by', notes: 'Notes', date: 'Dispatch date', parcelCount: 'Parcels dispatched' };
// the tab an order was read from: the main tab, or one of the extra tabs of the same workbook
// an order from DC items sync that the sheet has no row for yet, or from an OLD file of a company has no row in the main sheet: it is changed in the app only (never written into the main Excel file)
const srcOf = o => { const s = sync.get(o.src); return s && (o.part || o.fromItems) ? { ...s, url: '', wb: null, wbs: {} } : s; };
const wbOf = (s, o) => (o && o.tab && s.wbs && s.wbs[o.tab]) || s.wb;
const EDITABLE = ['status', 'courier', 'cn', 'date', 'receivedBy', 'notes', 'billed', 'parcelCount'];
const APP_ONLY_OK = ['status', 'billed', 'parcelCount'];   // can always be changed in the app, even when the sheet has no column for them

// What can be edited for this order and, when nothing, why not (shown to the user).
function capability(o) {
  if (!o || !o.src) return { can: false, fields: [], reason: 'This order does not come from a company sheet.' };
  const s = srcOf(o); if (!s) return { can: false, fields: [], reason: 'The company sheet no longer exists.' };
  if (!s.url) return { can: true, local: true, fields: EDITABLE, appOnly: [], reason: '' }; // uploaded by hand: only the app's copy
  if (!wbOf(s, o) || !wbOf(s, o).cols) return { can: false, fields: [], reason: 'Press "Sync now" once so the app learns this sheet\'s columns.' };
  if (!o.row) return { can: false, fields: [], reason: 'Press "Sync now" once so the app learns this row\'s place in the sheet.' };
  const sheetFields = EDITABLE.filter(k => k !== 'billed' && wbOf(s, o).cols[k] !== undefined);
  const appOnly = APP_ONLY_OK.filter(k => !sheetFields.includes(k)), fields = EDITABLE.filter(k => sheetFields.includes(k) || appOnly.includes(k));
  if (sheetFields.length && !isPath(s.url) && !ms.signedIn()) return { can: true, fields, appOnly, signin: true, reason: 'Sign in with Microsoft (Order tracking) so the app can change the Excel file.' };
  return { can: true, fields, appOnly, reason: '' };
}

const chain = new Map(); // one write at a time per sheet
const serial = (id, fn) => { const run = (chain.get(id) || Promise.resolve()).catch(() => {}).then(fn); chain.set(id, run.catch(() => {})); return run; };

// the value as it should be written in the sheet
function cellText(k, v) {
  v = String(v == null ? '' : v).trim();
  if (k === 'parcelCount') { if (v && !/^\d{1,4}$/.test(v)) throw new Error('Parcels dispatched must be a whole number (for example 3).'); return v ? String(+v) : ''; }
  return k === 'date' ? (orders.parseDay(v) || v) : v;
}

async function writeSheet(s, o, cells) {
  const cols = wbOf(s, o).cols, sheet = wbOf(s, o).sheet;
  // the columns that identify the row: they must still hold what we loaded, or the sheet moved
  const check = ['po', 'pr', 'cn', 'orderId'].filter(k => cols[k] !== undefined && String(o[k] || '').trim() && !/^(Row|DC) ?\d+$/.test(o[k]) && !(k === 'po' && o.poManual)).map(k => [cols[k], o[k]]);
  const verify = vals => { for (const [c, want] of check) if (orders.normId(vals[c]) !== orders.normId(want)) throw new Error('This row of the sheet has changed since it was loaded (someone edited or sorted the Excel file). Press Sync now, then try again.'); };
  const patch = buf => { verify(xl.rowValues(buf, sheet, o.row)); return xl.patchCells(buf, sheet, o.row, cells); };
  if (isPath(s.url)) {
    const f = s.url.trim().replace(/^file:\/\//, ''); let buf;
    try { buf = fs.readFileSync(f); } catch (e) { throw new Error(`Cannot read ${f}: ${e.message}`); }
    const out = patch(buf), tmp = f + '.tmp-' + process.pid;
    try { fs.writeFileSync(tmp, out); fs.renameSync(tmp, f); } catch (e) { try { fs.unlinkSync(tmp); } catch {} throw new Error(`Cannot write to ${f}: ${e.code === 'EACCES' || e.code === 'EROFS' ? 'the folder is read-only for the app (share it with write access, see README)' : e.message}`); }
    return 'file';
  }
  if (!ms.signedIn()) throw new Error('Sign in with Microsoft first (Order tracking → Microsoft sign-in) so the app can change the Excel file.');
  const r = await ms.editRow(s.url, { sheet, row: o.row, cells, check, patch });
  return r.via;
}

// changes: { status, courier, cn, date, receivedBy, notes } (only the keys that changed)
async function edit(o, changes, by) {
  const cap = capability(o); if (!cap.can) throw new Error(cap.reason);
  const s = srcOf(o), set = {};
  const hasCol = k => !!(wbOf(s, o) && wbOf(s, o).cols && wbOf(s, o).cols[k] !== undefined);
  for (const k of EDITABLE) if (changes[k] !== undefined && cap.fields.includes(k)) {
    if (k === 'billed') { const v = changes.billed === 'billed' ? 'billed' : changes.billed === 'unbilled' ? 'unbilled' : ''; if (v && v !== (orders.billedOf(o) ? 'billed' : 'unbilled')) set.billed = v; continue; }
    const v = cellText(k, changes[k]); if (v !== String(k === 'date' ? (o.updated || '') : o[k] || '').trim()) set[k] = v;
  }
  if (!Object.keys(set).length) throw new Error('Nothing was changed.');
  if (set.status !== undefined && !set.status) throw new Error('Pick a status.');
  return serial(o.src, async () => {
    let where = 'app';
    if (s.url) {
      const cells = Object.entries(set).filter(([k]) => k !== 'billed' && hasCol(k)).map(([k, value]) => ({ col: wbOf(s, o).cols[k], value }));
      if (cells.length) where = await writeSheet(s, o, cells); // throws before the app's copy is touched
    }
    const was = o.status;
    for (const [k, v] of Object.entries(set)) { if (k === 'billed') continue; if (k === 'date') o.updated = v; else o[k] = v; }
    // what the sheet has no column for is remembered by the app (and re-applied after every sync)
    const db = store.db; db.dcOver = db.dcOver || {}; const ok = orders.overKey(o), ov = db.dcOver[ok] || {};
    if (set.status !== undefined && !hasCol('status')) ov.status = set.status;
    if (set.parcelCount !== undefined && !hasCol('parcelCount')) { if (set.parcelCount) ov.parcelCount = set.parcelCount; else delete ov.parcelCount; }
    if (set.billed) { ov.billed = set.billed === 'billed'; o.billedManual = ov.billed; }
    if (Object.keys(ov).length) db.dcOver[ok] = ov;
    if (!hasCol('status') && set.status === undefined && !ov.status) o.status = orders.statusFromCn(o.cn);
    o.editedBy = by || ''; o.editedAt = Date.now();
    store.save();
    return { o, statusChanged: o.status !== was, where, set };
  });
}

// Writes a PO number that the admin typed into the PO column of the company's Excel sheet (when the sheet can be written to).
// Returns where it went: 'file' | a Graph label | 'app' (only the app's copy; `why` says why the sheet was not changed).
async function setPo(o, po) {
  const s = srcOf(o); if (!s || !s.url) return { where: 'app', why: s ? 'This sheet was uploaded by hand, so there is no Excel file to write to.' : '' };
  if (!wbOf(s, o) || !wbOf(s, o).cols || wbOf(s, o).cols.po === undefined || !o.row) return { where: 'app', why: 'The app does not know this sheet\'s PO column yet (press Sync now once).' };
  if (!isPath(s.url) && !ms.signedIn()) return { where: 'app', why: 'Not signed in with Microsoft, so the Excel file was not changed.' };
  try { return { where: await serial(o.src, () => writeSheet(s, o, [{ col: wbOf(s, o).cols.po, value: po }])) }; }
  catch (e) { return { where: 'app', why: e.message }; }
}

// ---- "Edit columns" (bulk): any column of the sheet, including empty ones, one value per DC ----
// cells: { courier|cn|date|receivedBy|notes : value,  'd:<sheet column heading>' : value }  (only the cells that changed)
// A sheet column that is really one of the standard fields (CN, Courier ...) goes through edit(), so status / CN logic stays the same.
const cellOf = (o, label) => { for (const list of [o.extra, o.mapped]) { const e = (list || []).find(x => x[0] === label); if (e) return String(e[1] == null ? '' : e[1]); } return ''; };
function setCell(o, label, v) {
  for (const list of [o.extra, o.mapped]) { const e = (list || []).find(x => x[0] === label); if (e) { if (v) e[1] = v; else list.splice(list.indexOf(e), 1); return; } }
  if (v) (o.extra = o.extra || []).push([label, v, 1]);
}
async function editCells(o, cells, by) {
  const cap = capability(o); if (!cap.can) throw new Error(cap.reason);
  const s = srcOf(o), headers = (wbOf(s, o) && wbOf(s, o).headers) || [], cols = (wbOf(s, o) && wbOf(s, o).cols) || {}, std = {}, gen = [];
  for (const [k, raw] of Object.entries(cells || {})) {
    const v = String(raw == null ? '' : raw).trim();
    if (k.startsWith('d:')) {
      const label = k.slice(2), idx = headers.indexOf(label);
      const role = idx >= 0 ? ['status', 'courier', 'cn', 'receivedBy', 'notes', 'date', 'parcelCount'].find(r => cols[r] === idx) : '';
      if (role) { std[role] = v; continue; }
      if (idx >= 0 && ['po', 'pr', 'orderId'].some(r => cols[r] === idx)) throw new Error(`"${label}" identifies the row, so it cannot be changed here.`);
      if (idx < 0 && s.url) throw new Error(`This company's sheet has no column "${label}".`);
      gen.push([label, idx, v]);
    } else if (EDITABLE.includes(k) && k !== 'billed' && k !== 'status') std[k] = v;
  }
  let statusChanged = false, where = 'app', any = false;
  if (Object.keys(std).length) { try { const r = await edit(o, std, by); any = true; statusChanged = r.statusChanged; where = r.where; } catch (e) { if (e.message !== 'Nothing was changed.') throw e; } }
  const todo = gen.filter(([label, , v]) => v !== cellOf(o, label).trim());
  if (todo.length) {
    any = true;
    await serial(o.src, async () => {
      if (s.url) { const w = todo.filter(([, i]) => i >= 0).map(([, i, v]) => ({ col: i, value: v, num: /^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(v) })); if (w.length) where = await writeSheet(s, o, w); }   // throws before the app's copy is touched
      for (const [label, , v] of todo) setCell(o, label, v);
      o.editedBy = by || ''; o.editedAt = Date.now(); store.save();
    });
  }
  if (!any) throw new Error('Nothing was changed.');
  return { o, statusChanged, where };
}

module.exports = { capability, edit, editCells, setPo, LABEL, EDITABLE };
