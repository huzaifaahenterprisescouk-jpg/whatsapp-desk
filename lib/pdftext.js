// Dependency-free PDF text reader: gives back the text of a PDF with its LINES and COLUMNS kept (columns are separated by two or more spaces),
// which is what a payment advice / cheque list needs. Handles ASCII85 / Flate / ASCIIHex streams, WinAnsi fonts and ToUnicode maps.
// If the file cannot be read this way (scans, odd encodings) and the server has the `pdftotext` program, that is used as a second try.
const zlib = require('zlib');
const { execFile } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');

const isPdf = b => Buffer.isBuffer(b) && b.length > 8 && b.slice(0, 1024).includes('%PDF-');

function a85(s) {
  s = s.replace(/\s+/g, ''); if (s.startsWith('<~')) s = s.slice(2); const end = s.indexOf('~>'); if (end >= 0) s = s.slice(0, end);
  const out = []; let t = [], n = 0;
  for (const ch of s) {
    if (ch === 'z' && !n) { out.push(0, 0, 0, 0); continue; }
    const c = ch.charCodeAt(0) - 33; if (c < 0 || c > 84) continue; t[n++] = c;
    if (n === 5) { let v = 0; for (let i = 0; i < 5; i++) v = v * 85 + t[i]; out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255); n = 0; }
  }
  if (n > 1) { for (let i = n; i < 5; i++) t[i] = 84; let v = 0; for (let i = 0; i < 5; i++) v = v * 85 + t[i]; const b = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]; out.push(...b.slice(0, n - 1)); }
  return Buffer.from(out);
}
const hexdec = s => { s = s.replace(/[^0-9a-fA-F]/g, ''); if (s.length % 2) s += '0'; return Buffer.from(s, 'hex'); };

function decodeStream(dict, raw) {
  const f = /\/Filter\s*(\[[^\]]*\]|\/\w+)/.exec(dict); let filters = f ? (f[1].match(/\/\w+/g) || []).map(x => x.slice(1)) : [], buf = raw;
  try {
    for (const name of filters) {
      if (name === 'ASCII85Decode' || name === 'A85') buf = a85(buf.toString('latin1'));
      else if (name === 'ASCIIHexDecode' || name === 'AHx') buf = hexdec(buf.toString('latin1'));
      else if (name === 'FlateDecode' || name === 'Fl') { try { buf = zlib.inflateSync(buf); } catch { buf = zlib.inflateSync(buf, { finishFlush: zlib.constants.Z_SYNC_FLUSH }); } }
      else return null;                                                    // an image / unknown filter: not text
    }
  } catch { return null; }
  return buf;
}

// ---------- objects ----------
function readObjects(buf) {
  const s = buf.toString('latin1'), objs = new Map(), re = /(\d+)\s+(\d+)\s+obj\b/g; let m;
  while ((m = re.exec(s))) {
    const start = m.index + m[0].length, end = s.indexOf('endobj', start); if (end < 0) break;
    let body = s.slice(start, end), stream = null;
    const si = body.indexOf('stream');
    if (si >= 0 && /^\s*(\r?\n|\r)/.test(body.slice(si + 6))) {
      const dict = body.slice(0, si); let b0 = start + si + 6; if (s[b0] === '\r') b0++; if (s[b0] === '\n') b0++;
      let b1 = s.indexOf('endstream', b0); if (b1 < 0) b1 = end; let sl = b1; if (s[sl - 1] === '\n') sl--; if (s[sl - 1] === '\r') sl--;
      stream = decodeStream(dict, buf.slice(b0, sl)); body = dict;
    }
    objs.set(+m[1], { body, stream }); re.lastIndex = end + 6;
  }
  // objects packed inside object streams (PDF 1.5)
  for (const [, o] of [...objs]) if (o.stream && /\/Type\s*\/ObjStm/.test(o.body)) {
    const n = +((/\/N\s+(\d+)/.exec(o.body) || [])[1] || 0), first = +((/\/First\s+(\d+)/.exec(o.body) || [])[1] || 0), t = o.stream.toString('latin1'), head = t.slice(0, first).trim().split(/\s+/).map(Number);
    for (let i = 0; i < n; i++) { const id = head[i * 2], off = head[i * 2 + 1], next = i + 1 < n ? head[i * 2 + 3] : t.length - first; if (!objs.has(id)) objs.set(id, { body: t.slice(first + off, first + next), stream: null }); }
  }
  return objs;
}
// the text of a /Key entry of a dictionary: either << ... >> (balanced) or a reference "N 0 R"
function entry(str, key) {
  const i = str.search(new RegExp('/' + key + '(?![A-Za-z0-9])')); if (i < 0) return null;
  let j = i + key.length + 1; while (/\s/.test(str[j] || '')) j++;
  if (str.startsWith('<<', j)) { let d = 0, k = j; for (; k < str.length; k++) { if (str.startsWith('<<', k)) { d++; k++; } else if (str.startsWith('>>', k)) { d--; k++; if (!d) { k++; break; } } } return str.slice(j, k); }
  const r = /^(\d+)\s+\d+\s+R/.exec(str.slice(j)); if (r) return { ref: +r[1] };
  if (str[j] === '[') { const e = str.indexOf(']', j); return str.slice(j, e + 1); }
  return null;
}
const resolve = (objs, v) => v && v.ref ? (objs.get(v.ref) || {}).body || '' : v || '';

// ---------- fonts ----------
function parseCMap(t) {
  const map = new Map(), u16 = h => { let s = ''; for (let i = 0; i < h.length; i += 4) s += String.fromCharCode(parseInt(h.slice(i, i + 4), 16)); return s; };
  for (const b of t.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const m of b[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) map.set(parseInt(m[1], 16), u16(m[2]));
  for (const b of t.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) for (const m of b[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]+>|\[[^\]]*\])/g)) {
    const a = parseInt(m[1], 16), z = parseInt(m[2], 16);
    if (m[3][0] === '[') { const l = [...m[3].matchAll(/<([0-9a-fA-F]+)>/g)].map(x => x[1]); for (let c = a; c <= z && c - a < l.length; c++) map.set(c, u16(l[c - a])); }
    else { const base = m[3].slice(1, -1), v = parseInt(base, 16); for (let c = a; c <= z && c - a < 65536; c++) map.set(c, u16((v + c - a).toString(16).padStart(base.length, '0'))); }
  }
  return map;
}
const WIN = { 0x80: '€', 0x82: ',', 0x85: '…', 0x91: "'", 0x92: "'", 0x93: '"', 0x94: '"', 0x95: '•', 0x96: '-', 0x97: '-', 0xa0: ' ' };
function fontsOf(objs, resBody) {
  const fonts = {}, fd = entry(resBody, 'Font'); const fdb = resolve(objs, fd); if (!fdb) return fonts;
  for (const m of fdb.matchAll(/\/([^\s\/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g)) {
    const fo = (objs.get(+m[2]) || {}).body || '', tu = entry(fo, 'ToUnicode'), cm = tu && tu.ref && objs.get(tu.ref) && objs.get(tu.ref).stream;
    fonts[m[1]] = { cmap: cm ? parseCMap(cm.toString('latin1')) : null, wide: /\/Subtype\s*\/Type0/.test(fo) };
  }
  return fonts;
}

// ---------- content stream ----------
function tokens(s) {
  const out = []; let i = 0; const n = s.length;
  while (i < n) {
    const c = s[i];
    if (c <= ' ') { i++; continue; }
    if (c === '%') { while (i < n && s[i] !== '\n' && s[i] !== '\r') i++; continue; }
    if (c === '(') { let d = 1, j = i + 1, b = []; while (j < n && d) { const ch = s[j]; if (ch === '\\') { const x = s[j + 1]; if (/[0-7]/.test(x)) { let o = x, k = j + 2; while (k < j + 4 && /[0-7]/.test(s[k])) o += s[k++]; b.push(parseInt(o, 8) & 255); j = k; continue; } const map = { n: 10, r: 13, t: 9, b: 8, f: 12 }; if (x === '\n') { j += 2; continue; } if (x === '\r') { j += s[j + 2] === '\n' ? 3 : 2; continue; } b.push(map[x] !== undefined ? map[x] : x.charCodeAt(0)); j += 2; continue; } if (ch === '(') d++; else if (ch === ')') { d--; if (!d) break; } b.push(ch.charCodeAt(0) & 255); j++; } out.push({ t: 's', v: Buffer.from(b) }); i = j + 1; continue; }
    if (c === '<' && s[i + 1] !== '<') { const e = s.indexOf('>', i); out.push({ t: 's', v: hexdec(s.slice(i + 1, e)) }); i = e + 1; continue; }
    if (c === '<' || c === '>') { i += 2; continue; }
    if (c === '[') { out.push({ t: '[' }); i++; continue; }
    if (c === ']') { out.push({ t: ']' }); i++; continue; }
    if (c === '/') { let j = i + 1; while (j < n && !/[\s\/<>\[\]()%]/.test(s[j])) j++; out.push({ t: 'n', v: s.slice(i + 1, j) }); i = j; continue; }
    let j = i; while (j < n && !/[\s\/<>\[\]()%]/.test(s[j])) j++; const w = s.slice(i, j); out.push(/^[+-]?(\d+\.?\d*|\.\d+)$/.test(w) ? { t: 'd', v: parseFloat(w) } : { t: 'o', v: w }); i = j;
  }
  return out;
}
function runText(content, fonts, items) {
  const tk = tokens(content), st = [], gs = []; let ctm = [1, 0, 0, 1, 0, 0], tx = 0, ty = 0, lx = 0, ly = 0, fs = 10, lead = 0, font = null, arr = null;
  const mul = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
  const show = b => {
    let txt = '';
    if (font && font.cmap && font.cmap.size) { const step = font.wide || (font.cmap.size > 256) ? 2 : 1; for (let k = 0; k + step <= b.length; k += step) { const code = step === 2 ? (b[k] << 8) | b[k + 1] : b[k]; txt += font.cmap.has(code) ? font.cmap.get(code) : ''; } }
    else for (const v of b) txt += v >= 0x80 && v <= 0xa0 && WIN[v] !== undefined ? WIN[v] : String.fromCharCode(v);
    if (!txt) return; const w = txt.length * fs * 0.5;
    items.push({ x: ctm[0] * tx + ctm[2] * ty + ctm[4], y: ctm[1] * tx + ctm[3] * ty + ctm[5], s: txt, fs: fs * Math.abs(ctm[3] || 1), w: w * Math.abs(ctm[0] || 1) }); tx += w;
  };
  for (const t of tk) {
    if (t.t === '[') { arr = []; continue; } if (t.t === ']') { const a = arr; arr = null; st.push({ t: 'a', v: a }); continue; }
    if (arr) { arr.push(t); continue; }
    if (t.t !== 'o') { st.push(t); if (st.length > 12) st.shift(); continue; }
    const op = t.v, nums = st.filter(q => q.t === 'd').map(q => q.v), nl = nums.length;
    if (op === 'q') gs.push(ctm.slice());
    else if (op === 'Q') { if (gs.length) ctm = gs.pop(); }
    else if (op === 'cm' && nl >= 6) ctm = mul(nums.slice(-6), ctm);
    else if (op === 'BT') { tx = ty = lx = ly = 0; }
    else if (op === 'Tf') { const nm = st.find(q => q.t === 'n'); font = nm ? fonts[nm.v] || null : null; if (nl) fs = Math.abs(nums[nl - 1]) || fs; }
    else if (op === 'Tm' && nl >= 6) { lx = tx = nums[nl - 2]; ly = ty = nums[nl - 1]; }
    else if ((op === 'Td' || op === 'TD') && nl >= 2) { lx += nums[nl - 2]; ly += nums[nl - 1]; tx = lx; ty = ly; if (op === 'TD') lead = -nums[nl - 1]; }
    else if (op === 'TL' && nl) lead = nums[nl - 1];
    else if (op === 'T*') { ly -= lead; tx = lx; ty = ly; }
    else if (op === 'Tj') { const s = st.find(q => q.t === 's'); if (s) show(s.v); }
    else if (op === "'" || op === '"') { ly -= lead; tx = lx; ty = ly; const s = [...st].reverse().find(q => q.t === 's'); if (s) show(s.v); }
    else if (op === 'TJ') { const a = st.find(q => q.t === 'a'); if (a) for (const e of a.v) { if (e.t === 's') show(e.v); else if (e.t === 'd') { if (e.v < -180) tx += fs * 0.3; tx -= e.v / 1000 * fs; } } }
    st.length = 0;
  }
}

// ---------- layout ----------
function layout(items) {
  items.sort((a, b) => b.y - a.y || a.x - b.x); const lines = [];
  for (const it of items) { const l = lines.find(q => Math.abs(q.y - it.y) <= Math.max(2, it.fs * 0.35)); if (l) l.items.push(it); else lines.push({ y: it.y, items: [it] }); }
  const fsAvg = items.length ? items.reduce((a, b) => a + b.fs, 0) / items.length : 10, ch = fsAvg * 0.5;
  return lines.sort((a, b) => b.y - a.y).map(l => {
    l.items.sort((a, b) => a.x - b.x); let s = '', end = null;
    for (const it of l.items) { if (end !== null) { const gap = it.x - end; s += gap > ch * 2.2 ? '  ' + ' '.repeat(Math.min(12, Math.floor(gap / (ch * 3)))) : gap > ch * 0.4 && !/^\s/.test(it.s) && !/\s$/.test(s) ? ' ' : ''; } s += it.s; end = it.x + it.w; }
    return s.replace(/[ \t]+$/, '');
  }).filter(Boolean).join('\n');
}

function extract(buf) {
  if (!isPdf(buf)) return '';
  const objs = readObjects(buf), pages = [];
  for (const [id, o] of objs) if (/\/Type\s*\/Page(?![a-zA-Z])/.test(o.body)) pages.push([id, o]);
  const parentRes = (o, depth = 0) => { const r = entry(o.body, 'Resources'); if (r) return resolve(objs, r); const p = entry(o.body, 'Parent'); return p && p.ref && depth < 6 ? parentRes(objs.get(p.ref) || { body: '' }, depth + 1) : ''; };
  const all = [];
  for (const [, pg] of pages.sort((a, b) => a[0] - b[0])) {
    const fonts = fontsOf(objs, parentRes(pg)), items = [], c = entry(pg.body, 'Contents');
    let refs = []; if (c && c.ref) { const b = (objs.get(c.ref) || {}).body || ''; refs = /^\s*\[/.test(b) ? [...b.matchAll(/(\d+)\s+\d+\s+R/g)].map(m => +m[1]) : [c.ref]; } else if (typeof c === 'string') refs = [...c.matchAll(/(\d+)\s+\d+\s+R/g)].map(m => +m[1]);
    for (const r of refs) { const o = objs.get(r); if (o && o.stream) runText(o.stream.toString('latin1'), fonts, items); }
    const t = layout(items); if (t) all.push(t);
  }
  return all.join('\n\f\n');
}

function viaTool(buf) {                                                   // second try: poppler's pdftotext, when this server has it
  return new Promise(res => {
    const f = path.join(os.tmpdir(), 'pt_' + process.pid + '_' + Date.now() + '.pdf');
    try { fs.writeFileSync(f, buf); } catch { return res(''); }
    execFile('pdftotext', ['-layout', f, '-'], { timeout: 20000, maxBuffer: 8e6 }, (e, out) => { try { fs.unlinkSync(f); } catch {} res(e ? '' : String(out || '')); });
  });
}
async function pdfText(buf) {
  let t = ''; try { t = extract(buf); } catch {}
  if (t.replace(/\s+/g, '').length < 20) { const alt = await viaTool(buf); if (alt.trim()) t = alt; }
  return t;
}
module.exports = { pdfText, extract, isPdf, readObjects };
