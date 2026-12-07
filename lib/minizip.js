// A small ZIP writer (no dependencies): "stored" entries streamed to a response, so a chat's photos can be downloaded as ONE file.
// Pictures / videos / PDFs are already compressed, so storing them is the right choice.
const zlib = require('zlib');
let TBL; const crcTable = () => { if (TBL) return TBL; TBL = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; TBL[n] = c >>> 0; } return TBL; };
const crc32 = buf => { if (typeof zlib.crc32 === 'function') return zlib.crc32(buf) >>> 0; const t = crcTable(); let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = t[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const dosTime = d => ({ time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() });
// unique, safe names inside the zip
function uniqueName(name, used) {
  let n = String(name || 'file').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^[\s.]+|[\s.]+$/g, '').slice(0, 150) || 'file';
  if (!used.has(n.toLowerCase())) { used.add(n.toLowerCase()); return n; }
  const dot = n.lastIndexOf('.'), base = dot > 0 ? n.slice(0, dot) : n, ext = dot > 0 ? n.slice(dot) : '';
  for (let i = 2; ; i++) { const c = `${base} (${i})${ext}`; if (!used.has(c.toLowerCase())) { used.add(c.toLowerCase()); return c; } }
}
// entries: [{ name, read: () => Buffer, date?: Date }]; out: any writable
async function writeZip(entries, out) {
  const central = []; let offset = 0; const used = new Set();
  const put = b => new Promise(res => { if (out.write(b)) res(); else out.once('drain', res); });
  for (const e of entries) {
    let data; try { data = e.read(); } catch { continue; } if (!data) continue;
    const name = Buffer.from(uniqueName(e.name, used), 'utf8'), { time, date } = dosTime(e.date || new Date()), crc = crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(0, 8); lh.writeUInt16LE(time, 10); lh.writeUInt16LE(date, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28);
    await put(lh); await put(name); await put(data);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(0, 10); ch.writeUInt16LE(time, 12); ch.writeUInt16LE(date, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(name.length, 28); ch.writeUInt32LE(offset, 42);
    central.push(Buffer.concat([ch, name])); offset += 30 + name.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length, 8); end.writeUInt16LE(central.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  await put(cd); await put(end); out.end();
  return central.length;
}
module.exports = { writeZip, crc32 };
