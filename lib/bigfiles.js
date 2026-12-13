// Large files for e-mail. Mail servers refuse attachments above ~25 MB, so a big file is kept on the desk and the mail carries a download link
// (like Gmail does with Drive). Files are streamed to disk, so a multi-GB file does not use memory. Links work for BIG_FILE_DAYS (default 30).
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const cfg = require('./config'), store = require('./store');
const DIR = () => path.join(path.dirname(cfg.dataFile), 'bigfiles');
const box = () => { const d = store.db; d.bigfiles = d.bigfiles || {}; return d.bigfiles; };
const MAX = () => Math.max(50, +process.env.MAX_BIG_FILE_MB || 20480) * 1048576;     // default 20 GB per file
const DAYS = () => Math.max(1, +process.env.BIG_FILE_DAYS || 30);
const safeName = n => String(n || 'file').replace(/[\\/:*?"<>|\r\n\t]+/g, '_').trim().slice(0, 150) || 'file';
const fmt = n => n >= 1073741824 ? (n / 1073741824).toFixed(2) + ' GB' : n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const get = id => { const m = box()[String(id || '')]; return m && m.exp > Date.now() && fs.existsSync(path.join(DIR(), m.id)) ? m : null; };
const urlOf = m => `${String(m.origin || '').replace(/\/+$/, '')}/dl/${m.id}/${encodeURIComponent(m.name)}`;
const view = m => ({ id: m.id, name: m.name, size: m.size, type: m.type, url: urlOf(m), exp: m.exp });
function receive(req, me, name, type, origin) {   // stream the request body to disk
  return new Promise((ok, fail) => {
    const len = +req.headers['content-length'] || 0;
    if (len > MAX()) { req.resume(); return fail(new Error(`That file is ${fmt(len)}; the limit is ${fmt(MAX())} (MAX_BIG_FILE_MB).`)); }
    const id = crypto.randomBytes(16).toString('hex'); try { fs.mkdirSync(DIR(), { recursive: true }); } catch (e) { return fail(e); }
    const file = path.join(DIR(), id), ws = fs.createWriteStream(file); let n = 0, dead = false;
    const bad = e => { if (dead) return; dead = true; try { ws.destroy(); } catch {} fs.unlink(file, () => {}); fail(e); };
    req.on('data', c => { n += c.length; if (n > MAX()) { bad(new Error(`The limit is ${fmt(MAX())} per file.`)); req.destroy(); } });
    req.on('error', bad); req.on('aborted', () => bad(new Error('Upload cancelled'))); ws.on('error', bad);
    ws.on('finish', () => { if (dead) return; if (!n) { fs.unlink(file, () => {}); return fail(new Error('The file is empty.')); }
      const m = { id, name: safeName(name), size: n, type: String(type || 'application/octet-stream').slice(0, 100), by: me.id, byName: me.name, at: Date.now(), exp: Date.now() + DAYS() * 864e5, origin: String(origin || '') };
      box()[id] = m; store.save(); ok(m); });
    req.pipe(ws);
  });
}
function keepBuffer(buf, name, type, me, origin) {   // a mail attachment that is too big for the mail server becomes a link
  const id = crypto.randomBytes(16).toString('hex'); fs.mkdirSync(DIR(), { recursive: true }); fs.writeFileSync(path.join(DIR(), id), buf);
  const m = { id, name: safeName(name), size: buf.length, type: String(type || 'application/octet-stream'), by: me && me.id, byName: me && me.name, at: Date.now(), exp: Date.now() + DAYS() * 864e5, origin: String(origin || '') };
  box()[id] = m; store.save(); return m;
}
function serve(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean), m = get(parts[1]);
  if (!m) { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><body style="font-family:system-ui;padding:40px;max-width:520px;margin:auto"><h2>This file is no longer available</h2><p>The link has expired or the file was removed. Ask the sender to send it again.</p>'); }
  const file = path.join(DIR(), m.id); let size; try { size = fs.statSync(file).size; } catch { res.writeHead(404); return res.end('Not found'); }
  let start = 0, end = size - 1, code = 200; const rg = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
  if (rg && (rg[1] || rg[2])) { if (rg[1]) { start = +rg[1]; if (rg[2]) end = Math.min(end, +rg[2]); } else { start = Math.max(0, size - +rg[2]); } if (start > end || start >= size) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end(); } code = 206; }
  const h = { 'Content-Type': m.type || 'application/octet-stream', 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(m.name)}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  if (code === 206) h['Content-Range'] = `bytes ${start}-${end}/${size}`;
  res.writeHead(code, h); if (req.method === 'HEAD') return res.end();
  const rs = fs.createReadStream(file, { start, end }); rs.on('error', () => res.destroy()); res.on('close', () => rs.destroy()); rs.pipe(res);
}
function sweep() { try { const b = box(); let ch = false; for (const id of Object.keys(b)) if (b[id].exp <= Date.now()) { fs.unlink(path.join(DIR(), id), () => {}); delete b[id]; ch = true; } if (ch) store.save(); } catch {} }
setTimeout(sweep, 60e3).unref(); setInterval(sweep, 6 * 3600e3).unref();
module.exports = { receive, keepBuffer, get, view, urlOf, serve, fmt, days: DAYS, max: MAX };
