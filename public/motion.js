/* Social posting → "Product video": pick products from the shop, pick a look, get a beat-synced motion-graphics video made on your PC. */
let MOT = null, MOTT = 0, MOTSEL = new Map(), MOTQ = '', MOTSTY = 'neon-tech';
const motTok = () => 'token=' + encodeURIComponent(S.token), motF = (id, n, dl) => `/api/social/motion/projects/${id}/file/${n}?${motTok()}${dl ? '&dl=1' : ''}`;
const motLS = (k, v) => { try { if (v === undefined) return localStorage.getItem('wd_mot_' + k) || ''; localStorage.setItem('wd_mot_' + k, v); } catch { return ''; } };
const MOTST = { queued: ['Waiting', ''], working: ['Making…', 'amber'], done: ['Ready', 'green'], error: ['Error', 'red'] };

window.soMotion = async function () {
  clearInterval(MOTT); $('#so-pane').innerHTML = '<div class="hint">Loading…</div>';
  try { MOT = await api('/social/motion'); } catch (e) { $('#so-pane').innerHTML = `<div class="notice">${esc(e.message)}</div>`; return; }
  motDraw(); motPoll();
};
function motPoll() { clearInterval(MOTT); MOTT = setInterval(async () => { if (!$('#mot-list')) return clearInterval(MOTT); try { MOT = await api('/social/motion'); motFill(); } catch {} }, 4000); }
function motPc() {
  const g = MOT.gpu;
  if (g.online && MOT.canMotion) return '<span class="pill green">PC ready</span>';
  if (g.online) return '<span class="pill amber">PC online, motion not set up</span><div class="hint" style="margin-top:6px">On the PC, in the gpu-worker folder run <b>npm install playwright</b> and <b>npx playwright install chromium</b>, then restart the worker (README.txt).</div>';
  return '<span class="pill">PC offline</span><div class="hint" style="margin-top:6px">Start <b>tools/gpu-worker</b> on your PC. Videos wait in line until it is running.</div>';
}
function motDraw() {
  const stys = MOT.styles.map(s => `<button type="button" class="mot-sty ${s.key === MOTSTY ? 'on' : ''}" data-k="${s.key}"><span class="mot-sw" style="background:linear-gradient(135deg,${s.palette.bg1},${s.palette.bg2})"><i style="background:${s.palette.acc}"></i><i style="background:${s.palette.acc2}"></i></span><b>${esc(s.label)}</b><small>${esc(s.note)}</small></button>`).join('');
  $('#so-pane').innerHTML = `<div class="grid g2" style="align-items:start">
   <div class="card pad">
    <div class="an-step"><span>1</span> Choose products</div>
    <input id="mot-q" placeholder="Search products…" value="${esc(MOTQ)}"><div id="mot-prods" class="mot-prods hint">Loading products…</div>
    <div class="hint" id="mot-selc" style="margin-top:6px"></div>
    <div class="an-step" style="margin-top:14px"><span>2</span> Look</div><div class="mot-stys">${stys}</div>
    <div class="an-step" style="margin-top:14px"><span>3</span> Format, length, music</div>
    <div class="row" style="gap:10px;flex-wrap:wrap">
     <div class="field"><label>Format</label><select id="mot-fmt"><option value="9:16">Vertical 9:16 (Reels, Shorts, Status)</option><option value="1:1">Square 1:1</option><option value="16:9">Wide 16:9 (YouTube)</option></select></div>
     <div class="field"><label>Length</label><select id="mot-dur"><option>10</option><option>15</option><option selected>20</option><option>30</option><option>45</option><option>60</option></select></div>
     <div class="field"><label>Engine</label><select id="mot-eng"><option value="ae">After-Effects style motion graphics</option><option value="blender">Blender 3D commercial (needs Blender on the PC)</option><option value="cinematic">Blender CINEMATIC film: AI director + many shots + pro edit (slow, best)</option></select></div>
     <label class="row" style="gap:6px;margin:4px 0"><input type="checkbox" id="mot-ai"> Let AI make a clean studio picture of the product first</label>
     <label class="row" style="gap:6px;margin:4px 0"><input type="checkbox" id="mot-3d"> Build a 3D model of the product (Claude looks at the picture and Blender builds it; bottles, cans, jars, cups, boxes)</label>
     <div class="field"><label>Music</label><select id="mot-aud"><option value="">Built-in beat</option>${MOT.audio.map(a => `<option value="${esc(a.id)}">${esc(a.name || a.id)}</option>`).join('')}</select></div></div>
    <div class="hint">Cuts land on the beat of the music. Add songs in Trending videos → audio library.</div>
    <div class="an-step" style="margin-top:14px"><span>4</span> Your details on the video (optional)</div>
    <div class="row" style="gap:10px;flex-wrap:wrap">
     <div class="field"><label>Brand name</label><input id="mot-brand" value="${esc(motLS('brand'))}" placeholder="A.H. Enterprises"></div>
     <div class="field"><label>Website</label><input id="mot-url" value="${esc(motLS('url'))}" placeholder="www.yourshop.com"></div>
     <div class="field"><label>WhatsApp / phone</label><input id="mot-phone" value="${esc(motLS('phone'))}" placeholder="03xx xxxxxxx"></div>
     <div class="field"><label>Call to action</label><input id="mot-cta" value="${esc(motLS('cta'))}" placeholder="Order today"></div></div>
    <div class="row" style="gap:8px;margin-top:12px;align-items:center;flex-wrap:wrap"><button class="btn primary" id="mot-go">Make video</button>${motPc()}</div>
    <div class="hint" style="margin-top:6px">The on-screen text only uses the product's own data${MOT.aiReady ? ' (AI writes the wording, it may not invent facts or discounts)' : ' (no AI key set, so simple wording is used)'}. The price is shown in PKR only when the shop's exchange rate is known.</div>
   </div>
   <div class="card pad"><div class="an-step"><span>▶</span> Your videos</div><div id="mot-list"></div></div></div>`;
  $('#mot-fmt').value = motLS('fmt') || '9:16'; $('#mot-dur').value = motLS('dur') || '20'; $('#mot-aud').value = motLS('aud');
  $$('.mot-sty').forEach(b => b.onclick = () => { MOTSTY = b.dataset.k; $$('.mot-sty').forEach(x => x.classList.toggle('on', x === b)); });
  let t; $('#mot-q').oninput = e => { MOTQ = e.target.value; clearTimeout(t); t = setTimeout(motProds, 300); };
  $('#mot-go').onclick = motGo; motProds(); motFill();
}
async function motProds() {
  const box = $('#mot-prods'); if (!box) return;
  try {
    const r = await api('/social/products?limit=40&q=' + encodeURIComponent(MOTQ)); if (!$('#mot-prods')) return;
    box.classList.remove('hint'); box.innerHTML = r.products.length ? r.products.map(p => { MOTSEL.has(String(p.id)) && MOTSEL.set(String(p.id), p.name); return `<label class="mot-p"><input type="checkbox" data-id="${esc(p.id)}" data-n="${esc(p.name)}" ${MOTSEL.has(String(p.id)) ? 'checked' : ''}>${p.image ? `<img loading="lazy" src="${esc(p.image)}" alt="">` : '<span class="mot-noimg">no picture</span>'}<span>${esc(p.name)}</span></label>`; }).join('') : '<div class="hint">No products. Connect the shop and press Sync now in the Connection tab.</div>';
    $$('#mot-prods input').forEach(c => c.onchange = () => { c.checked ? MOTSEL.set(c.dataset.id, c.dataset.n) : MOTSEL.delete(c.dataset.id); motSel(); }); motSel();
  } catch (e) { box.innerHTML = esc(e.message); }
}
const motSel = () => { const e = $('#mot-selc'); if (e) e.textContent = MOTSEL.size ? `${MOTSEL.size} selected: one video is made for each.` : 'Tick one or more products.'; };
async function motGo() {
  if (!MOTSEL.size) return toast('Tick at least one product.');
  const v = id => $('#' + id).value.trim(), b = { productIds: [...MOTSEL.keys()], style: MOTSTY, format: v('mot-fmt'), duration: +v('mot-dur'), engine: $('#mot-eng').value, aiImage: $('#mot-ai').checked, model3d: $('#mot-3d').checked, audioId: v('mot-aud'), brand: v('mot-brand'), url: v('mot-url'), phone: v('mot-phone'), cta: v('mot-cta') };
  for (const [k, id] of [['brand', 'mot-brand'], ['url', 'mot-url'], ['phone', 'mot-phone'], ['cta', 'mot-cta'], ['fmt', 'mot-fmt'], ['dur', 'mot-dur'], ['aud', 'mot-aud']]) motLS(k, v(id));
  try { MOT = await api('/social/motion/projects', { method: 'POST', body: b }); MOTSEL.clear(); $$('#mot-prods input').forEach(c => { c.checked = false; }); motSel(); motFill(); toast('Added. Your PC will make the video.'); } catch (e) { toast(e.message); }
}
function motFill() {
  const el = $('#mot-list'); if (!el) return; const L = MOT.projects;
  if (!L.length) { el.innerHTML = '<div class="hint">No videos yet. Tick a product and press Make video.</div>'; return; }
  const open = new Set($$('#mot-list video').filter(x => !x.paused).map(x => x.dataset.id)); if (open.size && L.every(p => p.status === 'done' || open.has(p.id))) return; // do not interrupt a playing video
  el.innerHTML = L.map(p => { const st = MOTST[p.status] || ['', '']; return `<div class="stu-box"><div class="row" style="gap:8px;align-items:center;justify-content:space-between"><b>${esc(p.name)}</b><span class="pill ${st[1]}">${st[0]}</span></div>
   <div class="hint">${esc(MOT.styles.find(s => s.key === p.style)?.label || p.style)} · ${esc(p.format)} · ${p.duration}s${p.audioId ? '' : ' · built-in beat'}</div>
   ${p.status === 'done' ? `<video data-id="${p.id}" controls preload="metadata" class="mot-vid mot-${p.format.replace(':', 'x')}" src="${motF(p.id, p.file)}"></video><div class="row" style="gap:8px;margin-top:6px"><a class="btn" href="${motF(p.id, p.file, 1)}" download>Download</a><button class="btn" data-del="${p.id}">Delete</button></div>`
     : p.status === 'error' ? `<div class="notice">${esc(p.error)}</div><div class="row" style="gap:8px"><button class="btn" data-retry="${p.id}">Try again</button><button class="btn" data-del="${p.id}">Delete</button></div>`
     : `<div class="hint">${esc(p.msg || '')}</div>`}</div>`; }).join('');
  $$('[data-del]', el).forEach(b => b.onclick = async () => { if (!confirm('Delete this video?')) return; try { MOT = await api('/social/motion/projects/' + b.dataset.del, { method: 'DELETE' }).then(() => api('/social/motion')); motFill(); } catch (e) { toast(e.message); } });
  $$('[data-retry]', el).forEach(b => b.onclick = async () => { try { await api(`/social/motion/projects/${b.dataset.retry}/retry`, { method: 'POST', body: {} }); MOT = await api('/social/motion'); motFill(); } catch (e) { toast(e.message); } });
}
