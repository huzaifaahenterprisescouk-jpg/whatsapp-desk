// A tiny fal.ai-STYLE server on your own PC (off by default). It answers the same queue calls as fal.ai
//   POST /{endpoint}   -> { request_id, status_url, response_url }      GET status_url -> { status }      GET response_url -> { images:[{url}] } or { video:{url} }
// but draws with YOUR graphics card (the ComfyUI engines of this worker: Animagine/Flux for pictures, LTX/Wan for video) - free, nothing leaves your PC.
// It does NOT copy fal.ai's paid models: every picture endpoint is answered by your picture model, every video endpoint by your video model.
// Turn on: "falLocalPort": 8199 in worker.config.json. Tools that let you change the fal address (queue host + storage address) can then use
// http://127.0.0.1:8199 as the host and any text as the key.
const http = require('http'), crypto = require('crypto');
const SIZES = { square_hd: [1024, 1024], square: [768, 768], portrait_4_3: [768, 1024], portrait_16_9: [720, 1280], landscape_4_3: [1024, 768], landscape_16_9: [1280, 720] };
function start(DO, port, log = console.log) {
  const jobs = new Map(), files = new Map(), base = 'http://127.0.0.1:' + port, id = () => crypto.randomBytes(8).toString('hex');
  const send = (res, code, obj, type) => { res.writeHead(code, { 'Content-Type': type || 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(Buffer.isBuffer(obj) ? obj : JSON.stringify(obj)); };
  const body = req => new Promise(ok => { const c = []; let n = 0; req.on('data', d => { n += d.length; if (n < 200e6) c.push(d); }); req.on('end', () => ok(Buffer.concat(c))); });
  const grab = async u => { if (!u) return ''; const m = /^http:\/\/127\.0\.0\.1:\d+\/files\/(\w+)/.exec(u); if (m && files.has(m[1])) return files.get(m[1]).buf.toString('base64'); if (/^data:/.test(u)) return u.split(',')[1] || ''; if (!/^https?:\/\//.test(u)) return ''; const r = await fetch(u); return Buffer.from(await r.arrayBuffer()).toString('base64'); };
  const store = (buf, type, ext) => { const f = id(); files.set(f, { buf, type }); return `${base}/files/${f}.${ext}`; };
  async function work(j, ep, inp) {
    try {
      const video = /video|animate|motion|wan|kling|veo|seedance|h3/i.test(ep) && !/text-to-image|image-edit|\/edit$/i.test(ep), seed = Math.floor(Math.random() * 1e9);
      if (video) {
        const dur = Math.max(2, Math.min(8, Math.round(+inp.duration || 5))), vert = /9:16|portrait/.test(String(inp.aspect_ratio || '')), res = /1080/.test(inp.resolution || '') ? 1080 : /480/.test(inp.resolution || '') ? 480 : 720;
        const sh = Math.round(res / 32) * 32, lg = Math.round(res * 16 / 9 / 32) * 32;                      // 720p = 720 on the short side
        const buf = await DO.clip({ id: j, prompt: String(inp.prompt || ''), seconds: dur, width: vert ? sh : lg, height: vert ? lg : sh, seed, image: await grab(inp.start_image_url || inp.image_url || (inp.image_urls || [])[0]) });
        jobs.get(j).out = { video: { url: store(buf, 'video/mp4', 'mp4'), content_type: 'video/mp4' }, seed };
      } else {
        const sz = typeof inp.image_size === 'object' && inp.image_size ? [inp.image_size.width, inp.image_size.height] : SIZES[inp.image_size] || (/9:16|portrait/.test(String(inp.aspect_ratio || '')) ? [720, 1280] : [1280, 720]);
        const refs = []; for (const u of [...(inp.image_urls || []), inp.image_url].filter(Boolean).slice(0, 3)) refs.push(await grab(u));
        const buf = await DO.image({ id: j, prompt: String(inp.prompt || ''), negative: String(inp.negative_prompt || ''), width: +sz[0] || 1280, height: +sz[1] || 720, seed, refs: refs.filter(Boolean) });
        jobs.get(j).out = { images: [{ url: store(buf, 'image/png', 'png'), width: +sz[0], height: +sz[1], content_type: 'image/png' }], seed, has_nsfw_concepts: [false] };
      }
      jobs.get(j).status = 'COMPLETED';
    } catch (e) { jobs.get(j).status = 'FAILED'; jobs.get(j).error = e.message; log('fal-local job failed:', e.message); }
  }
  const srv = http.createServer(async (req, res) => {
    try {
      if (req.method === 'OPTIONS') return send(res, 204, '');
      const u = new URL(req.url, base), p = u.pathname;
      let m;
      if (req.method === 'POST' && p === '/storage/upload/initiate') { const b = JSON.parse((await body(req)).toString() || '{}'), f = id(); files.set(f, { buf: Buffer.alloc(0), type: b.content_type || 'application/octet-stream' }); return send(res, 200, { upload_url: `${base}/upload/${f}`, file_url: `${base}/files/${f}.bin` }); }
      if (req.method === 'PUT' && (m = /^\/upload\/(\w+)$/.exec(p))) { const f = files.get(m[1]); if (!f) return send(res, 404, { detail: 'unknown upload' }); f.buf = await body(req); return send(res, 200, {}); }
      if (req.method === 'GET' && (m = /^\/files\/(\w+)(\.\w+)?$/.exec(p))) { const f = files.get(m[1]); return f ? send(res, 200, f.buf, f.type) : send(res, 404, { detail: 'no such file' }); }
      if (req.method === 'GET' && (m = /^\/_status\/(\w+)$/.exec(p))) { const j = jobs.get(m[1]); return j ? send(res, 200, { status: j.status, ...(j.error ? { error: j.error } : {}) }) : send(res, 404, { detail: 'unknown request' }); }
      if (req.method === 'GET' && (m = /^\/_result\/(\w+)$/.exec(p))) { const j = jobs.get(m[1]); return j && j.out ? send(res, 200, j.out) : send(res, j ? 400 : 404, { detail: j ? (j.error || 'not finished') : 'unknown request' }); }
      if (req.method === 'POST' && /^\/[a-z0-9._-]+(\/[a-z0-9._-]+){1,3}$/i.test(p)) { const inp = JSON.parse((await body(req)).toString() || '{}'), j = id(); jobs.set(j, { status: 'IN_QUEUE' }); jobs.get(j).status = 'IN_PROGRESS'; work(j, p, inp); return send(res, 200, { request_id: j, status_url: `${base}/_status/${j}`, response_url: `${base}/_result/${j}` }); }
      send(res, 404, { detail: 'not found' });
    } catch (e) { send(res, 500, { detail: e.message }); }
  });
  srv.listen(port, '127.0.0.1', () => log('fal-style local server on ' + base));
  return srv;
}
module.exports = { start };
