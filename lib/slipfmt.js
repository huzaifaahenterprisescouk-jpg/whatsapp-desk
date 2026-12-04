// Address slip FORMATS, one per tab of the sheet.
//
// Every company sheet can have its own slip tab (SLIP, CUSTOM, "WITH BC" ...), each laid out differently. The desk copies the LOOK of that tab:
// column widths, row heights, merged cells, borders, fonts, fills, the QR picture. The cells that hold the data of the sample DC (branch address,
// branch name, region, contact, branch code, DC no ...) are recognised by their label (BRANCH ADDRESS:, Branch Code, DC NO. ...) or by holding the
// sample DC / branch number, and are filled with the data of the DC being printed. The user can correct any cell in DC items sync -> Edit.
const xlsx = require('./xlsx');

const norm = s => String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, ' ').trim();
const nkey = v => String(v == null ? '' : v).trim().replace(/\.0+$/, '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^0+(?=\d)/, '');

// what a cell can be filled with
const ROLES = { co: 'Company title', ad: 'Branch address', bn: 'Branch name', rg: 'Region', cy: 'City', kh: 'City code', bu: 'Branch unit', ct: 'Person / name', ph: 'Contact', bc: 'Branch code', dn: 'DC no', it: 'Carton items + total qty', dt: 'Date', po: 'PO no', pr: 'P.R / Req no' };
const LABELS = [
  ['ad', /^(branch address|address|deliver to|delivery to|delivery address|deliver address)$/],
  ['bn', /^(branch name|name of branch)$/],
  ['rg', /^(region city|region|region zone)$/],
  ['bu', /^(branch unit|unit)$/],
  ['ct', /^(name|name department|name dept|name dep|person|attention|attn|receiver|contact person|name of person|name of receiver)$/],
  ['ph', /^(contact|contact no|contact number|contact nos|phone|phone no|mobile|mobile no|tel|cell)$/],
  ['bc', /^(branch code|br code|cost code|cost centre|cost center)$/],
  ['dn', /^(dc no|dc number|dc|dc num|challan no|delivery challan no)$/],
  ['po', /^(po no|po number|po|p o no)$/],
  ['pr', /^(pr no|req no|p r no|requisition no|requisition|req)$/],
  ['dt', /^(date|dc date)$/],
];
const BELOW_FIRST = new Set(['ct', 'ph', 'bc', 'dn']);
const labelRole = v => { const t = norm(v); if (!t || t.length > 32) return ''; for (const [k, re] of LABELS) if (re.test(t)) return k; return ''; };
const isLabel = v => !!labelRole(v) || /^(kindly check|branch$)/.test(norm(v));

const MAXR = 90, MAXC = 30;
const parseB = b => { const m = /^(\d+)px (\w+) (#[0-9a-fA-F]{3,8})/.exec(b || ''); return m ? { w: +m[1], st: m[2], col: m[3] } : null; };

// the tab -> { tab, W, H, cells, lines, qr, styles, sample, roles }
// "A1:H22" (or "A:H") -> { c0, c1, r0?, r1? } 0-based; '' = automatic
const colN = L => String(L).toUpperCase().split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
function parseArea(a) { const m = /^\s*([A-Za-z]{1,3})\s*(\d*)\s*:\s*([A-Za-z]{1,3})\s*(\d*)\s*$/.exec(a || ''); if (!m) return null; const o = { c0: Math.min(colN(m[1]), colN(m[3])), c1: Math.max(colN(m[1]), colN(m[3])) }; if (m[2] && m[4]) { o.r0 = Math.min(+m[2], +m[4]) - 1; o.r1 = Math.max(+m[2], +m[4]) - 1; } return o; }
function build(buf, tab, rows, s, rec, over, area) {
  let g; try { g = xlsx.readGrid(buf, tab); } catch { return null; }
  const val = (r, c) => String(((rows[r] || [])[c]) == null ? '' : (rows[r] || [])[c]).replace(/\r/g, '').trim().slice(0, 400);
  const sty = (r, c) => { const row = g.sty[r]; return row ? g.css[row[c] || 0] || g.css[0] : g.css[0]; };

  // merged cells
  const merges = g.merges.filter(m => m[0] < MAXR && m[1] < MAXC).map(m => [m[0], m[1], Math.min(m[2], MAXR - 1), Math.min(m[3], MAXC - 1)]);
  const headOf = new Map(), spanOf = new Map();
  for (const m of merges) { spanOf.set(m[0] + ',' + m[1], m); for (let r = m[0]; r <= m[2]; r++) for (let c = m[1]; c <= m[3]; c++) headOf.set(r + ',' + c, m); }
  const head = (r, c) => { const m = headOf.get(r + ',' + c); return m ? [m[0], m[1]] : [r, c]; };
  const covered = (r, c) => { const m = headOf.get(r + ',' + c); return !!m && !(m[0] === r && m[1] === c); };
  const at = (r, c) => { const [hr, hc] = head(r, c); return val(hr, hc); };

  // the area that holds the slip: every cell with text, a border or a fill
  let r0 = 1e9, c0 = 1e9, r1 = -1, c1 = -1;
  for (let r = 0; r < MAXR; r++) for (let c = 0; c < MAXC; c++) {
    const st = sty(r, c), has = val(r, c) || (st && (st.b.some(Boolean) || /background:/.test(st.c)));
    if (has && g.rh[r] !== 0 && g.cw[c] !== 0) { r0 = Math.min(r0, r); c0 = Math.min(c0, c); r1 = Math.max(r1, r); c1 = Math.max(c1, c); }
  }
  if (!parseArea(area)) for (const m of merges) if (m[0] >= r0 && m[1] >= c0 && m[0] <= r1 + 1 && m[1] <= c1 + 1) { r1 = Math.max(r1, m[2]); c1 = Math.max(c1, m[3]); }
  { const A = parseArea(area); if (A) { c0 = A.c0; c1 = Math.min(A.c1, MAXC - 1); if (A.r0 != null) { r0 = A.r0; r1 = Math.min(A.r1, MAXR - 1); } else if (r1 < 0) return null; if (r1 < 0 || r0 > r1) return null; } }   // the print area chosen by the user: nothing outside it is drawn
  if (r1 < 0) return null;

  // geometry (px)
  const X = [0], Y = [0];
  for (let c = c0; c <= c1; c++) X.push(X[X.length - 1] + (g.cw[c] || 0));
  for (let r = r0; r <= r1; r++) Y.push(Y[Y.length - 1] + (g.rh[r] || 0));
  const xs = c => X[Math.max(0, Math.min(c, c1 + 1) - c0)], ys = r => Y[Math.max(0, Math.min(r, r1 + 1) - r0)];
  let W = X[X.length - 1], H = Y[Y.length - 1];

  // which cell holds what
  const role = new Map(), sample = {}; const setRole = (r, c, k) => { const [hr, hc] = head(r, c), key = hr + ',' + hc; if (!role.has(key)) { role.set(key, k); } };
  const labs = [];
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { if (covered(r, c)) continue; const k = labelRole(val(r, c)); if (k) labs.push({ k, r, c, m: spanOf.get(r + ',' + c) || [r, c, r, c] }); }
  const used = new Set();
  const free = (r, c) => { const [hr, hc] = head(r, c); const v = val(hr, hc); return v && !isLabel(v) && !role.has(hr + ',' + hc) && !(labelRole(v)); };
  const right = L => { for (let d = L.m[3] + 1; d <= Math.min(c1, L.m[3] + 6); d++) { if (free(L.m[0], d)) return head(L.m[0], d); if (val(...head(L.m[0], d)) && isLabel(val(...head(L.m[0], d)))) break; } return null; };
  const below = L => { for (let d = L.m[2] + 1; d <= Math.min(r1, L.m[2] + 3); d++) { if (free(d, L.m[1])) return head(d, L.m[1]); } return null; };
  for (const L of labs) {
    if (used.has(L.k)) continue;
    const a = BELOW_FIRST.has(L.k) ? below(L) || right(L) : right(L) || below(L);
    if (!a) continue; used.add(L.k); setRole(a[0], a[1], L.k);
    if (L.k === 'ct') { const rt = right(L); if (rt && val(...rt).length <= 12) setRole(rt[0], rt[1], 'kh'); }       // the short city code next to "NAME / DEPARTMENT:"
  }
  // numbers of the sample DC / branch that are written elsewhere on the slip (small DC no above the boxes ...)
  const dcKeys = [...((rec && rec.dc) || [])], bcKey = rec && rec.k;
  // the sample DC may not have been found by the label scan: take it from the cell filled as "DC NO." and from any short number written 2+ times on the slip (the small DC no above the boxes)
  for (const [key, k] of role) if (k === 'dn') { const [rr, cc] = key.split(',').map(Number), nk = nkey(val(rr, cc)); if (nk && !dcKeys.includes(nk)) dcKeys.push(nk); }
  if (!dcKeys.length) { const cnt = new Map(); for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { if (covered(r, c)) continue; const v = val(r, c); if (/^\d{4,8}$/.test(v) && nkey(v) !== bcKey) cnt.set(nkey(v), (cnt.get(nkey(v)) || 0) + 1); } const top = [...cnt].sort((a, b) => b[1] - a[1])[0]; if (top && top[1] >= 2) dcKeys.push(top[0]); }
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    if (covered(r, c)) continue; const v = val(r, c), k = nkey(v); if (!k || role.has(r + ',' + c) || labelRole(v)) continue;
    if (dcKeys.includes(k)) setRole(r, c, 'dn'); else if (bcKey && k === bcKey) setRole(r, c, 'bc');
  }
  // the title ("M/S JS BANK")
  for (let r = r0; r <= Math.min(r1, r0 + 3); r++) { let hit = false; for (let c = c0; c <= c1; c++) if (!covered(r, c) && /^m\s*\/\s*s\b/i.test(val(r, c)) && !role.has(r + ',' + c)) { setRole(r, c, 'co'); hit = true; break; } if (hit) break; }
  // corrections made by the user (DC items sync -> Edit)
  for (const [key, k] of Object.entries(over || {})) { const m = /^(\d+),(\d+)$/.exec(key); if (!m) continue; const [hr, hc] = head(+m[1], +m[2]), kk = hr + ',' + hc; if (k && ROLES[k]) role.set(kk, k); else role.delete(kk); }

  // borders -> thin lines on the cell edges
  const H_ = new Map(), V_ = new Map(), better = (a, b) => !a || (b && b.w > a.w) ? b : a;
  const put = (map, key, b) => { if (b) map.set(key, better(map.get(key), b)); };
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const st = sty(r, c); if (!st) continue; const m = headOf.get(r + ',' + c), [t, ri, bo, le] = st.b.map(parseB);
    if (!m || r === m[0]) put(H_, r + ',' + c, t); if (!m || r === m[2]) put(H_, (r + 1) + ',' + c, bo);
    if (!m || c === m[1]) put(V_, r + ',' + c, le); if (!m || c === m[3]) put(V_, r + ',' + (c + 1), ri);
  }
  const lines = [];
  for (let r = r0; r <= r1 + 1; r++) for (let c = c0; c <= c1; c++) { const b = H_.get(r + ',' + c); if (!b) continue; const last = lines[lines.length - 1];
    if (last && !last[3] && last[6] === b.w + b.st + b.col && Math.abs(last[1] - ys(r)) < .5 && Math.abs(last[0] + last[2] - xs(c)) < .5) last[2] += xs(c + 1) - xs(c); else lines.push([xs(c), ys(r), xs(c + 1) - xs(c), 0, b.w, b.st, b.w + b.st + b.col, b.col]); }
  for (let c = c0; c <= c1 + 1; c++) for (let r = r0; r <= r1; r++) { const b = V_.get(r + ',' + c); if (!b) continue; const last = lines[lines.length - 1];
    if (last && last[3] && last[6] === b.w + b.st + b.col && Math.abs(last[0] - xs(c)) < .5 && Math.abs(last[1] + last[2] - ys(r)) < .5) last[2] += ys(r + 1) - ys(r); else lines.push([xs(c), ys(r), ys(r + 1) - ys(r), 1, b.w, b.st, b.w + b.st + b.col, b.col]); }

  // the cells
  const styles = [], sIdx = new Map(), cells = [];
  const flex = c => { const a = (/text-align:(\w+)/.exec(c) || [])[1], v = (/vertical-align:(\w+)/.exec(c) || [])[1]; return `display:flex;justify-content:${a === 'center' ? 'center' : a === 'right' ? 'flex-end' : 'flex-start'};align-items:${v === 'top' ? 'flex-start' : v === 'middle' ? 'center' : 'flex-end'};` + (a ? '' : 'text-align:left;'); };
  const cs = c => { let css = (c || '').replace(/vertical-align:\w+;/, ''); css = flex(c || '') + css; if (!/white-space/.test(css)) css += 'white-space:pre;'; if (!/font-size/.test(css)) css += `font-size:${g.fz || 14.7}px;`; if (!/font-family/.test(css)) css += 'font-family:Calibri,Carlito,Arial,sans-serif;'; return css; };
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    if (covered(r, c)) continue; const m = spanOf.get(r + ',' + c) || [r, c, r, c], key = r + ',' + c, v = val(r, c), k = role.get(key) || '', st = sty(r, c);
    if (!v && !k) continue;
    let x = xs(c), y = ys(r), w = xs(m[3] + 1) - x, h = ys(m[2] + 1) - y;
    const wrap = /white-space:pre-wrap/.test(st.c), left = !/text-align:(center|right)/.test(st.c);
    if (!wrap && left && m[3] === c) { let d = c + 1; while (d <= c1 && !val(...head(r, d)) && !role.has(head(r, d).join(',')) && !covered(r, d) && !(sty(r, d).b[3])) { w += xs(d + 1) - xs(d); d++; } }      // text runs on into the empty cells to its right, like Excel
    const css = cs(st.c); let si = sIdx.get(css); if (si === undefined) { si = styles.length; sIdx.set(css, si); styles.push(css); }
    cells.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(w * 10) / 10, Math.round(h * 10) / 10, si, v, k, r, c]);
  }

  // the QR picture
  let qr = null;
  try {
    const p = xlsx.readPics(buf, tab)[0];
    if (p) { const x = xs(p.c0) + p.x0, y = ys(p.r0) + p.y0; let w, h; if (p.w) { w = p.w; h = p.h; } else { w = xs(p.c1) + p.x1 - x; h = ys(p.r1) + p.y1 - y; } if (w > 8 && h > 8 && x < X[X.length - 1] && y < Y[Y.length - 1]) { qr = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) }; W = Math.max(W, qr.x + qr.w); H = Math.max(H, qr.y + qr.h); } }
  } catch { /* no picture */ }

  return { tab, W: Math.round(W), H: Math.round(H), cells, lines: lines.map(l => [Math.round(l[0] * 10) / 10, Math.round(l[1] * 10) / 10, Math.round(l[2] * 10) / 10, l[3], l[4], l[5], l[7]]), styles, qr, dcs: dcKeys, bc: (rec && rec.c) || '', co: (rec && rec.co) || s.company || '' };
}

module.exports = { build, parseArea, ROLES, norm };
