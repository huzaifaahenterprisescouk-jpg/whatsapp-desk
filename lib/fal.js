// Minimal Fal (fal.ai) queue client in plain Node - the same calls the "make-an-anime" plugin makes (see tools/make-an-anime), no Ruby needed.
//   POST https://queue.fal.run/{endpoint} -> { request_id, status_url, response_url };  poll status_url;  GET response_url -> output.
// PAID service: every call is charged to the owner's own Fal account. The key is stored in the desk data file and never sent to the browser.
const QUEUE = 'https://queue.fal.run', STORAGE = 'https://rest.alpha.fal.ai/storage/upload/initiate?storage_type=fal-cdn-v3';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function req(key, method, url, body, ms = 120000) {
  const r = await fetch(url, { method, headers: { Authorization: 'Key ' + key, 'Content-Type': 'application/json', Accept: 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(ms) });
  const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch {}
  if (!r.ok) { const d = j.detail; const m = Array.isArray(d) ? d.map(x => x.msg || JSON.stringify(x)).join('; ') : (typeof d === 'string' ? d : (j.error && (j.error.message || j.error)) || t.slice(0, 200)); const e = new Error(`Fal answered ${r.status}: ${String(m).slice(0, 200)}`); e.status = r.status; throw e; }
  return j;
}
// submit + wait + fetch the result
async function run(key, endpoint, input, { timeout = 900000, poll = 4000 } = {}) {
  if (!key) throw new Error('No Fal key saved (Anime series → Fal video).');
  if (!/^[a-z0-9._-]+(\/[a-z0-9._-]+){1,3}$/i.test(endpoint)) throw new Error('Bad Fal endpoint');
  const sub = await req(key, 'POST', `${QUEUE}/${endpoint}`, input), t0 = Date.now();
  if (!sub.status_url || !sub.response_url) throw new Error('Fal did not return a request address.');
  for (;;) {
    if (Date.now() - t0 > timeout) throw new Error('Fal took too long (over ' + Math.round(timeout / 60000) + ' min).');
    const st = await req(key, 'GET', sub.status_url);
    if (st.status === 'COMPLETED') break;
    if (st.status && !/^(IN_QUEUE|IN_PROGRESS)$/.test(st.status)) throw new Error('Fal status: ' + st.status);
    await sleep(poll);
  }
  return req(key, 'GET', sub.response_url, undefined, 300000);
}
async function upload(key, buf, contentType, name) {
  const init = await req(key, 'POST', STORAGE, { content_type: contentType, file_name: name });
  const r = await fetch(init.upload_url, { method: 'PUT', headers: { 'Content-Type': contentType }, body: buf, signal: AbortSignal.timeout(300000) });
  if (!r.ok) throw new Error('Fal upload answered ' + r.status); return init.file_url;
}
async function download(url, max = 200e6) {
  if (!/^https:\/\//i.test(url)) throw new Error('Unexpected download address');
  const r = await fetch(url, { signal: AbortSignal.timeout(300000) }); if (!r.ok) throw new Error('Could not download from Fal (' + r.status + ')');
  const b = Buffer.from(await r.arrayBuffer()); if (b.length < 1000 || b.length > max) throw new Error('The downloaded file was empty or too large.'); return b;
}
module.exports = { run, upload, download, EP: { image: 'fal-ai/nano-banana-2', happy: 'alibaba/happy-wan/image-to-video', h3: 'minimax/h3-max/image-to-video' } };
