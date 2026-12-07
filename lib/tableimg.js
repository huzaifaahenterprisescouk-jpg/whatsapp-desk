// Draws a table as a PNG picture (green header, grey cells, dashed borders: like the Excel table) so it can be sent on WhatsApp.
// Uses the optional "sharp" package; if it is not installed this returns null and the caller sends the plain-text report instead.
let sharp = null; try { sharp = require('sharp'); } catch { sharp = null; }
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function wrap(text, max) {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' '), lines = []; let cur = '';
  for (let w of words) {
    while (w.length > max) { if (cur) { lines.push(cur); cur = ''; } lines.push(w.slice(0, max)); w = w.slice(max); }
    if (!w) continue;
    if ((cur + ' ' + w).trim().length > max) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur); return lines.length ? lines : [''];
}
// cols: [{ title, w (pixels), align: 'center'|'left', max (characters per line) }]   rows: [[cell, ...]]  (a cell is a string or an array of lines; { t, red } marks a red line)
async function tablePng(title, cols, rows) {
  if (!sharp) return null;
  const F = 'DejaVu Sans, Arial, Helvetica, sans-serif', FS = 17, LH = 23, PADY = 11, HEAD = 46, TITLE = title ? 40 : 0, W = cols.reduce((a, c) => a + c.w, 0);
  const cellLines = (c, col) => (Array.isArray(c) ? c : [c]).flatMap(x => { const t = x && x.t !== undefined ? x.t : x, red = !!(x && x.red); return wrap(t, col.max || 99).map(l => ({ t: l, red })); });
  const prepared = rows.map(r => r.map((c, i) => cellLines(c, cols[i])));
  const heights = prepared.map(r => Math.max(...r.map(l => l.length)) * LH + PADY * 2);
  const H = TITLE + HEAD + heights.reduce((a, b) => a + b, 0) + 4;
  let x = 0, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff"/>`;
  if (title) svg += `<text x="12" y="27" font-family="${F}" font-size="19" font-weight="bold" fill="#222">${esc(title)}</text>`;
  const line = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2f2f2f" stroke-width="1.4" stroke-dasharray="5,3"/>`;
  cols.forEach(c => { svg += `<rect x="${x}" y="${TITLE}" width="${c.w}" height="${HEAD}" fill="#70ad47"/><text x="${x + c.w / 2}" y="${TITLE + 29}" text-anchor="middle" font-family="${F}" font-size="${FS}" font-weight="bold" fill="#111">${esc(c.title)}</text>`; x += c.w; });
  let y = TITLE + HEAD;
  prepared.forEach((r, ri) => {
    x = 0; const h = heights[ri];
    r.forEach((lines, ci) => {
      const c = cols[ci], mid = c.align !== 'left', tx = mid ? x + c.w / 2 : x + 10, top = y + (h - lines.length * LH) / 2 + 17;
      svg += `<rect x="${x}" y="${y}" width="${c.w}" height="${h}" fill="${ri % 2 ? '#d9d9d9' : '#e7e6e6'}"/>`;
      lines.forEach((l, li) => { svg += `<text x="${tx}" y="${top + li * LH}" text-anchor="${mid ? 'middle' : 'start'}" font-family="${F}" font-size="${FS}" font-weight="${c.bold ? 'bold' : 'normal'}" fill="${l.red ? '#c00000' : '#111'}">${esc(l.t)}</text>`; });
      x += c.w;
    });
    y += h;
  });
  // dashed grid lines
  x = 0; for (let i = 0; i <= cols.length; i++) { svg += line(x, TITLE, x, H - 2); if (i < cols.length) x += cols[i].w; }
  y = TITLE; svg += line(0, y, W, y); y += HEAD; svg += line(0, y, W, y); heights.forEach(h => { y += h; svg += line(0, y, W, y); });
  svg += '</svg>';
  return sharp(Buffer.from(svg)).png().toBuffer();
}
module.exports = { tablePng, available: () => !!sharp };
