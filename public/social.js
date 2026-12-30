/* Social posting (admin): products + SEO title / description / keywords / hashtags come from the TrendSEO Pro plugin on the WordPress shop.
   Write or tweak a post per platform, then post now, schedule it, or let the desk post a few products every day.
   Loaded after app.js (viewSocial is called by renderView). */
let SO = null, SOT = 'compose', SOQ = '', SOF = '', SOLim = 80, SOReq = 0, SOList = { products: [], total: 0, all: 0 }, SOCur = null, SOPack = null, SOEdit = {}, SOSel = new Set(), SORes = null, SOBusy = false, SOMedia = { images: [], video: 'none', videoUrl: '', videoName: '' }, SOUp = '', SOFmt = { facebook: ['post'], instagram: ['post'] }, SOCmt = { text: '', mentions: '' };
const SO_MODE = { plugin: 'Posted by your shop (TrendSEO)', webhook: 'Sent to your webhook (Zapier / Make / n8n…)', whatsapp: 'Sent as a WhatsApp message', api: 'Posted by this desk through the TikTok API', manual: 'By hand (copy + open)' };
const soAgo = t => { if (!t) return 'never'; const d = (Date.now() - t) / 1000; return d < 90 ? 'just now' : d < 5400 ? Math.round(d / 60) + ' min ago' : d < 129600 ? Math.round(d / 3600) + ' h ago' : new Date(t).toLocaleDateString(); };
const soPill = st => `<span class="pill ${st === 'posted' || st === 'done' ? 'green' : ''}" style="${st === 'failed' ? 'background:var(--red-soft);color:var(--red)' : st === 'queued' || st === 'manual' || st === 'pending' || st === 'running' ? 'background:var(--amber-soft);color:var(--amber)' : ''}">${esc(st)}</span>`;
const soCopy = async t => { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { await gprompt('Copy this', t); } };

async function viewSocial() {
  $('#main').innerHTML = `<div class="page">${pageHead('Social posting', 'Post every product to Facebook, Instagram, WhatsApp, TikTok, Snapchat, YouTube, Pinterest or any platform, using the SEO title, description, keywords and hashtags from TrendSEO Pro on your WordPress shop.', `<button class="btn" id="so-sync">${ic('down')} Sync products</button>`)}<div id="so-body"><div class="hint">Loading…</div></div></div>`;
  $('#so-sync').onclick = soSync;
  try { SO = await api('/social'); } catch (e) { $('#so-body').innerHTML = `<div class="notice">${esc(e.message)}</div>`; return; }
  if (!SO.connected) SOT = 'connect';
  soDraw();
  if (SOPending && SO.connected) { const x = SOPending; SOPending = null; await soPickWhenReady(x); }
}
async function soPickWhenReady(x) { for (let i = 0; i < 30 && !SOList.all && !SOList.products.length; i++) await new Promise(r => setTimeout(r, 100)); soPick(x.id, x.product ? soStoreToProd(x.product) : null); }
async function soSync() {
  const b = $('#so-sync'); b.disabled = true; try { const r = await api('/social/sync', { method: 'POST', body: {} }); SO = r; toast(`${r.products} products read from your shop`); await soLoadList(); soDraw(); } catch (e) { toast(e.message, true); } b.disabled = false;
}

// ---------- pictures: the desk fetches them (hotlink protection / http pictures / empty plugin picture are no problem) ----------
const soTok = () => 'token=' + encodeURIComponent(S.token);
const soPicUrl = id => `/api/social/img?id=${encodeURIComponent(id)}&${soTok()}`;
const soGalUrl = u => `/api/social/img?u=${encodeURIComponent(u)}&${soTok()}`;
window.soImgErr = el => { // 1st failure: try the original address; 2nd: show a grey box
  if (!el.dataset.f && el.dataset.raw) { el.dataset.f = '1'; el.src = el.dataset.raw; return; }
  el.onerror = null; const d = document.createElement('div'); d.style.cssText = `width:${el.getAttribute('width') || 42}px;height:${el.getAttribute('height') || 42}px;border-radius:8px;background:var(--slate-soft);flex:none;display:grid;place-items:center;font-size:10px;color:var(--muted,#64748b)`; d.title = 'No picture'; el.replaceWith(d);
};
const soImgTag = (proxy, raw, w, style, extra = '') => `<img src="${esc(proxy)}" data-raw="${esc(raw || '')}" width="${w}" height="${w}" style="object-fit:cover;${style || ''}" alt="" loading="lazy" onerror="soImgErr(this)" ${extra}>`;
let SOPending = null;   // a product chosen in the Store section, waiting to open here
window.soOpenProduct = (id, product) => { SOPending = { id: +id, product: product || null }; SOT = 'compose'; S.view = 'social'; location.hash = 'social'; renderShell(); };
const soStoreToProd = p => ({ id: p.id, name: p.name, sku: p.sku || '', url: p.url || '', image: p.image || '', priceText: (typeof stPrice === 'function' ? String(stPrice(p, null, WOO.cur || '')).replace(/<[^>]+>/g, '') : ''), cats: p.cats || [], seo: {}, stock: p.stock || '' });
function soFromStore() {
  modal(`<h3>${ic('cart')} Pick a product from your Store</h3><div class="search wide" style="margin-bottom:8px">${ic('search')}<input type="search" id="sfq" placeholder="Search Store products" autocomplete="off"></div><div class="pk-list" id="sfl" style="max-height:60vh;overflow:auto"></div><div class="acts"><button class="btn" id="sfc">Close</button></div>`, (bg, close) => {
    let t, R = null;
    const draw = async () => {
      try { R = await api('/woo/products?q=' + encodeURIComponent($('#sfq', bg).value) + '&limit=80'); } catch (e) { $('#sfl', bg).innerHTML = `<div class="notice">${esc(e.message)}</div>`; return; }
      $('#sfl', bg).innerHTML = R.products.map(p => `<button type="button" class="pk-row" data-id="${p.id}"><span class="pk-av prod">${p.image ? soImgTag(soPicUrl(p.id), p.image, 40, 'border-radius:8px') : ic('cart')}</span><span class="pk-b"><b>${esc(p.name)}</b><small>${esc(p.sku ? 'SKU ' + p.sku : 'ID ' + p.id)}${p.stock === 'outofstock' ? ' · out of stock' : ''}</small></span><span class="btn sm primary">Select</span></button>`).join('') || `<div class="hint" style="padding:14px 4px">${R.total ? 'No product matches.' : 'No Store products yet. Open Store and press Sync now.'}</div>`;
    };
    $('#sfq', bg).oninput = () => { clearTimeout(t); t = setTimeout(draw, 200); }; draw(); $('#sfq', bg).focus(); $('#sfc', bg).onclick = close;
    $('#sfl', bg).onclick = e => { const b = e.target.closest('.pk-row'); if (!b || !R) return; const p = R.products.find(x => x.id === +b.dataset.id); close(); if (p) soPick(p.id, soStoreToProd(p)); };
  });
}
async function soLoadList() { const n = ++SOReq; try { const r = await api(`/social/products?q=${encodeURIComponent(SOQ)}&filter=${SOF}&limit=${SOLim}`); if (n === SOReq) SOList = r; } catch { } }
function soDraw() {
  const tabs = [['compose', 'Write & post'], ['queue', 'Scheduled & history'], ['platforms', 'Platforms & automation'], ['trend', 'Trending videos'], ['anime', 'Anime series'], ['studio', 'Anime Studio'], ['motion', 'Product video'], ['marketing', 'AI Marketing Team'], ['promo', 'Promo studio'], ['ads', 'AI Ads'], ['agent', 'Marketing Agent'], ['connect', 'Connection']];
  $('#so-body').innerHTML = `<div class="seg" style="margin-bottom:14px">${tabs.map(([k, l]) => `<button data-t="${k}" class="${SOT === k ? 'on' : ''}" ${k !== 'connect' && k !== 'studio' && k !== 'motion' && k !== 'marketing' && k !== 'ads' && k !== 'agent' && !SO.connected ? 'disabled' : ''}>${l}</button>`).join('')}</div><div id="so-pane"></div>`;
  $('#so-body .seg').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; SOT = b.dataset.t; soDraw(); };
  if (SOT === 'platforms') SOCfg = null; ({ compose: soCompose, queue: soQueue, platforms: () => soPlatforms(), trend: () => window.soTrend(), anime: () => window.soAnime(), studio: () => window.soStudio(), motion: () => window.soMotion(), marketing: () => window.soMarketing(), promo: () => window.soPromo(), ads: () => window.soAds(), agent: () => window.soAgent(), connect: soConnect }[SOT])();
}

// ---------- connection ----------
function soConnect() {
  const pp = SO.pluginPlatforms || {};
  $('#so-pane').innerHTML = `<div class="grid g2" style="align-items:start"><div class="card pad"><div class="h3">Connect your WordPress shop</div>
    <div class="field"><label>Site address</label><input type="text" id="so-url" value="${esc(SO.url || SO.suggestUrl)}" placeholder="https://your-shop.com"></div>
    <div class="field"><label>Desk key</label><input type="password" id="so-key" placeholder="${SO.hasKey ? '•••••••• (saved, leave blank to keep)' : 'Paste the key from WordPress'}" autocomplete="off"></div>
    <div class="row" style="gap:8px"><button class="btn primary" id="so-save">Save &amp; test</button>${SO.connected ? '<button class="btn" id="so-pull">Read all products now</button>' : ''}</div>
    <div class="hint" style="margin-top:10px">${SO.connected ? `<span class="pulse"></span> Connected to <b>${esc(SO.site)}</b> (TrendSEO Pro ${esc(SO.version)}). ${SO.count} products read, last ${soAgo(SO.lastSync)}. New SEO data is read again every ${SO.minutes} minutes.` : (SO.lastError ? `<b style="color:var(--red)">${esc(SO.lastError)}</b>` : 'Not connected yet.')}</div></div>
    <div class="card pad"><div class="h3">How to connect</div><ol class="hint" style="padding-left:18px;line-height:1.8"><li>In WordPress install the updated <b>TrendSEO Pro 3.0.0</b> (Plugins → Add New → Upload).</li><li>Open the <b>TrendSEO Pro</b> page. It shows your <b>site address</b> and a <b>Desk key</b>.</li><li>Paste both here and press <b>Save &amp; test</b>.</li><li>From then on the desk reads each product’s SEO title, description, keywords and hashtags (the ones TrendSEO made) and writes a post for every platform.</li></ol>
      ${SO.connected ? `<div class="h3" style="margin-top:12px">Logins saved in the plugin</div><div class="hint">Posting through your shop uses the logins saved in the plugin (connect Facebook / Instagram / YouTube here in the desk):</div><div class="chips" style="margin-top:6px">${Object.entries(pp).map(([k, v]) => `<span class="pill ${v.connected ? 'green' : ''}">${esc(v.label)}: ${v.connected ? 'connected' : 'not connected'}</span>`).join('')}</div>` : ''}</div></div>`;
  $('#so-save').onclick = async () => {
    const b = { url: $('#so-url').value }; if ($('#so-key').value) b.key = $('#so-key').value;
    try { await api('/social', { method: 'PUT', body: b }); const r = await api('/social/test', { method: 'POST', body: {} }); SO = r; toast(`Connected to ${r.site}`); const s = await api('/social/sync', { method: 'POST', body: {} }); SO = s; await soLoadList(); SOT = 'compose'; soDraw(); } catch (e) { try { SO = await api('/social'); } catch { } toast(e.message, true); soConnect(); }
  };
  const pl = $('#so-pull'); if (pl) pl.onclick = soSync;
  $('#so-pane').insertAdjacentHTML('beforeend', '<div class="card pad" id="so-fb" style="margin-top:14px"></div>'); soFb(); $('#so-pane').insertAdjacentHTML('beforeend', '<div class="card pad" id="so-yt" style="margin-top:14px"></div>'); soYt();
  $('#so-pane').insertAdjacentHTML('beforeend', '<div class="card pad" id="so-tt" style="margin-top:14px"></div><div class="card pad" id="so-sc" style="margin-top:14px"></div>'); soTt(); soSc();
  $('#so-pane').insertAdjacentHTML('beforeend', '<div class="card pad" id="so-tt" style="margin-top:14px"></div><div class="card pad" id="so-sc" style="margin-top:14px"></div>'); soTt(); soSc();
}

// ---------- Continue with Facebook ----------
// Sign in on Facebook, tick the Page: the desk hands the connection to your shop, which posts. No token pasting.
let SOFb = null, SOFbState = '';
async function soFb() {
  const host = $('#so-fb'); if (!host) return;
  try { SOFb = await api('/social/fb' + (SOFbState ? '?state=' + SOFbState : '')); } catch (e) { host.innerHTML = `<div class="notice">${esc(e.message)}</div>`; return; }
  const F = SOFb, red = F.redirect || (location.origin + '/api/social/fb/callback'), shop = SO.connected;
  let h = '<div class="h3">Facebook Page: sign in</div>';
  if (F.pages && F.pages.length) {
    h += `<div class="hint" style="margin-bottom:8px">Signed in. Which Page should the desk post to?</div>` + F.pages.map(p => `<label class="chk" style="margin:4px 0"><input type="radio" name="so-fbp" value="${esc(p.id)}"><span><b>${esc(p.name)}</b>${p.ig ? ` <span class="hint">with Instagram @${esc(p.ig)}</span>` : ''}</span></label>`).join('') + '<div style="margin-top:8px"><button class="btn primary" id="so-fbsel">Use this Page</button></div>';
  } else if (F.pageId) {
    h += `<div class="hint"><span class="pulse"></span> Connected to <b>${esc(F.pageName)}</b>${F.igName ? ` and Instagram <b>@${esc(F.igName)}</b>` : ''}${F.user ? ` (signed in as ${esc(F.user)})` : ''}. Posts to Facebook use this Page.</div>
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn" id="so-fbgo">Sign in again / change Page</button><button class="btn ghost danger" id="so-fbx">Disconnect</button></div>`;
  } else {
    h += `<div class="hint" style="margin-bottom:8px">Click <b>Continue with Facebook</b>, sign in on Facebook, tick your Page. The desk connects it to your shop; nothing to copy or paste.</div>
      <div class="row" style="gap:8px"><button class="btn primary" id="so-fbgo" ${F.appId && F.hasSecret && F.redirect && shop ? '' : 'disabled'}>Continue with Facebook</button>${shop ? '' : '<span class="hint">Connect your shop above first.</span>'}</div>`;
  }
  h += `<details style="margin-top:12px" ${F.appId && F.hasSecret ? '' : 'open'}><summary style="cursor:pointer"><b>One-time Facebook app setup</b> <span class="hint">(5 minutes, free, no review for your own Page)</span></summary>
    <ol class="hint" style="padding-left:18px;line-height:1.8"><li>Go to <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener">developers.facebook.com/apps</a> → <b>Create app</b> → use case <b>Other</b> → type <b>Business</b>.</li>
    <li>In the app add the product <b>Facebook Login for Business</b> (or <b>Facebook Login</b>) → Settings → <b>Valid OAuth Redirect URIs</b>: paste <code>${esc(red)}</code></li>
    <li>App settings → Basic: copy the <b>App ID</b> and <b>App Secret</b> into the boxes below. Keep the app in <b>Development</b> mode; you (the app admin) can post to Pages you manage.</li></ol>
    <div class="grid g2" style="gap:8px"><div class="field"><label>App ID</label><input type="text" id="so-fbid" value="${esc(F.appId)}"></div><div class="field"><label>App Secret</label><input type="password" id="so-fbsec" placeholder="${F.hasSecret ? '•••••••• (saved, leave blank to keep)' : ''}" autocomplete="off"></div></div>
    <div class="field"><label>This desk's secure address (https)</label><input type="text" id="so-fbpub" value="${esc(F.publicUrl || (location.protocol === 'https:' ? location.origin : ''))}" placeholder="https://desk.your-company.com"></div>
    <button class="btn" id="so-fbsave">Save app details</button></details>`;
  host.innerHTML = h;
  const on = (id, fn) => { const e = $(id); if (e) e.onclick = fn; };
  on('#so-fbsave', async () => { try { SOFb = await api('/social/fb', { method: 'PUT', body: { appId: $('#so-fbid').value, appSecret: $('#so-fbsec').value, publicUrl: $('#so-fbpub').value } }); toast('Saved'); soFb(); } catch (e) { toast(e.message, true); } });
  on('#so-fbgo', async () => {
    try { const r = await api('/social/fb/login', { method: 'POST', body: {} }); const w = window.open(r.url, 'fblogin', 'width=620,height=720'); if (!w) location.href = r.url; } catch (e) { toast(e.message, true); }
  });
  on('#so-fbsel', async () => { const v = ($('input[name=so-fbp]:checked') || {}).value; if (!v) return toast('Choose a Page', true); try { await api('/social/fb/select', { method: 'POST', body: { state: F.pendingState, pageId: v } }); SOFbState = ''; toast('Facebook Page connected'); SO = await api('/social'); soConnect(); } catch (e) { toast(e.message, true); } });
  on('#so-fbx', async () => { if (!await gconfirm('Disconnect the Facebook Page? Posts to Facebook stop until you connect again.')) return; try { await api('/social/fb/disconnect', { method: 'POST', body: {} }); SOFbState = ''; SO = await api('/social'); soConnect(); } catch (e) { toast(e.message, true); } });
}
window.addEventListener('message', async e => { if (e.origin !== location.origin || !e.data || e.data.fb === undefined) return; if (!e.data.fb) { toast('Facebook sign-in did not finish', true); return; } SOFbState = e.data.state || ''; try { SO = await api('/social'); } catch { } if ($('#so-fb')) { if (SOFbState && !SO.pluginPlatforms) { } soConnect(); } });

// ---------- compose ----------
async function soCompose() {
  $('#so-pane').innerHTML = `<div class="grid" style="grid-template-columns:minmax(260px,340px) 1fr;gap:14px;align-items:start"><div class="card pad" style="padding:12px"><div class="row" style="gap:6px;flex-wrap:nowrap"><div style="position:relative;flex:1;min-width:0"><input type="search" id="so-q" style="width:100%;padding-right:30px" placeholder="Search name, SKU, ID, category…" autocomplete="off" value="${esc(SOQ)}"><button type="button" id="so-qx" title="Clear" style="position:absolute;right:6px;top:50%;transform:translateY(-50%);border:0;background:transparent;cursor:pointer;font-size:16px;line-height:1;display:${SOQ ? 'block' : 'none'}">×</button></div><select id="so-f" style="width:auto;flex:none;max-width:140px"><option value="">All</option><option value="unposted" ${SOF === 'unposted' ? 'selected' : ''}>Never posted</option><option value="poor" ${SOF === 'poor' ? 'selected' : ''}>SEO needs work</option><option value="optimized" ${SOF === 'optimized' ? 'selected' : ''}>Optimized</option><option value="instock" ${SOF === 'instock' ? 'selected' : ''}>In stock</option><option value="noimage" ${SOF === 'noimage' ? 'selected' : ''}>No picture</option></select></div><div class="row" style="margin:6px 2px;gap:8px;justify-content:space-between;align-items:center"><div class="hint" id="so-cnt"></div><button type="button" class="btn sm" id="so-store" title="Choose a product from the Store section">${ic('cart')} From Store</button></div><div id="so-list" style="max-height:68vh;overflow:auto"></div></div><div id="so-det"><div class="card pad"><div class="empty" style="padding:40px">Choose a product on the left.</div></div></div></div>`;
  $('#so-store').onclick = soFromStore;
  let t; const qx = $('#so-qx'); $('#so-q').oninput = e => { SOQ = e.target.value; SOLim = 80; qx.style.display = SOQ ? 'block' : 'none'; clearTimeout(t); t = setTimeout(async () => { await soLoadList(); soDrawList(); }, 250); };
  qx.onclick = async () => { SOQ = ''; SOLim = 80; $('#so-q').value = ''; qx.style.display = 'none'; await soLoadList(); soDrawList(); $('#so-q').focus(); };
  $('#so-f').onchange = async e => { SOF = e.target.value; SOLim = 80; await soLoadList(); soDrawList(); };
  if (!SOList.all) await soLoadList(); soDrawList(); if (SOCur) soDrawDet();
}
function soDrawList() {
  $('#so-cnt').textContent = `${SOList.total} of ${SOList.all} products`;
  $('#so-list').innerHTML = SOList.products.map(p => { const sc = p.seo && p.seo.score; return `<div class="pk-row ${SOCur && SOCur.id === p.id ? 'on' : ''}" data-id="${p.id}" style="cursor:pointer;display:flex;gap:10px;align-items:center;padding:8px;border-radius:10px">
    ${p.image ? soImgTag(soPicUrl(p.id), p.image, 42, 'border-radius:8px;flex:none') : '<div style="width:42px;height:42px;border-radius:8px;background:var(--slate-soft);flex:none"></div>'}
    <div style="min-width:0;flex:1"><div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)}</div><div class="hint" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc((p.seo && p.seo.keyword) || 'no keyword yet')}${p.deskPosted || p.lastPosted ? ' · posted ' + soAgo(Math.max(p.deskPosted, p.lastPosted)) : ''}</div></div>
    ${sc != null ? `<span class="pill ${sc >= 80 ? 'green' : ''}" title="TrendSEO score">${sc}</span>` : ''}</div>`; }).join('') || `<div class="empty" style="padding:24px">${SOQ || SOF ? 'No product matches this search.' : 'No products. Press <b>Sync products</b>.'}</div>`;
  if (SOList.products.length < SOList.total) $('#so-list').insertAdjacentHTML('beforeend', `<div style="padding:8px;text-align:center"><button class="btn sm" id="so-more">Show more (${SOList.total - SOList.products.length} left)</button></div>`);
  $('#so-list').onclick = async e => { if (e.target.closest('#so-more')) { SOLim += 200; await soLoadList(); soDrawList(); return; } const r = e.target.closest('[data-id]'); if (r) soPick(+r.dataset.id); };
}
async function soPick(id, fallback) {
  SOCur = SOList.products.find(p => p.id === id) || fallback || { id, name: 'Product ' + id, image: '', url: '', seo: {} }; SOPack = null; SORes = null; SOEdit = {}; SOOpen = new Set(); soDrawList();
  $('#so-det').innerHTML = `<div class="card pad"><div class="hint">Writing posts for “${esc(SOCur.name)}”… (reads today’s trending tags, about 10 seconds the first time)</div></div>`;
  try {
    SOPack = await api('/social/pack/' + id);
    SOSel = new Set(SO.platforms.filter(p => p.on).map(p => p.key));
    for (const [k, v] of Object.entries(SOPack.platforms)) SOEdit[k] = { title: v.title, text: v.text, hashtags: v.hashtags, keywords: v.keywords, link: v.link, suggested: v.suggested || v.hashtags || [], images: SOPack.images };
    const pics = [...new Set([SOCur.image, ...(SOPack.images || [])].filter(Boolean))].slice(0, 10);
    SOMedia = { images: pics.map((u, i) => ({ url: u, on: i === 0, own: false })), video: 'none', videoUrl: '', videoName: '' }; SOUp = ''; SOFmt = { facebook: ['post'], instagram: ['post'] };
    const fbk = SOEdit.facebook || SOEdit.instagram || {}; SOCmt = { text: `🛒 Order here: ${fbk.link || SOCur.url}`, mentions: '' };
    soDrawDet();
  } catch (e) { $('#so-det').innerHTML = `<div class="notice">${esc(e.message)}</div>`; }
}
function soDrawDet() {
  if (!SOPack) return; const P = SOPack.product, seo = P.seo || {};
  $('#so-det').innerHTML = `<div class="card pad"><div class="row" style="gap:14px;align-items:flex-start">${(P.image || (SOPack.images || [])[0]) ? `${P.image ? soImgTag(soPicUrl(P.id), P.image, 86, 'border-radius:12px;flex:none') : soImgTag(soGalUrl(SOPack.images[0]), SOPack.images[0], 86, 'border-radius:12px;flex:none')}` : '<div class="hint" style="width:86px;height:86px;flex:none;display:grid;place-items:center;text-align:center;border:1px dashed var(--line-2);border-radius:12px">No picture</div>'}
    <div style="min-width:0;flex:1"><div class="h3" style="margin:0">${esc(P.name)}</div><div class="hint">${esc(P.priceText || '')} · <a href="${esc(P.url)}" target="_blank" rel="noopener">open on shop</a></div>
    <div style="margin-top:6px"><b>SEO title:</b> ${esc(seo.title)} ${seo.has_title ? '' : '<span class="pill">not set by TrendSEO yet</span>'}</div>
    <div><b>SEO description:</b> ${esc(seo.desc)} ${seo.has_desc ? '' : '<span class="pill">not set yet</span>'}</div>
    <div><b>Keywords:</b> ${esc((seo.keywords || []).join(', ') || SOPack.keyword || '—')}</div>
    <div><b>Hashtags:</b> ${esc((seo.hashtags || []).join(' ') || '—')}</div></div></div>
    ${seo.has_title && seo.has_desc ? '' : '<div class="hint" style="margin-top:8px">Tip: TrendSEO Pro is still optimising this product in the background (see Product analytics → Autopilot). Press Sync products later to pick up the new title, description and hashtags.</div>'}</div>
  <div id="so-flow"></div>
  <div class="card pad" style="margin-top:12px"><div class="h3">Post to</div><div class="chips">${SO.platforms.map(p => `<label class="chk" style="margin:0 12px 6px 0"><input type="checkbox" data-pl="${p.key}" ${SOSel.has(p.key) ? 'checked' : ''}><span>${esc(p.label)}</span></label>`).join('')}</div></div>
  <div id="so-media"></div>
  <div id="so-fmt"></div>
  <div id="so-blocks"></div>
  <div class="card pad" style="margin-top:12px"><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn primary" id="so-post" ${SOBusy ? 'disabled' : ''}>${ic('send')} Post now</button>
    <span class="hint">or</span><input type="datetime-local" id="so-when" value="${new Date(Date.now() + 3600e3 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)}"><button class="btn" id="so-sched">Schedule</button></div>
    <div id="so-res" style="margin-top:10px"></div></div>`;
  $$('#so-det [data-pl]').forEach(c => c.onchange = () => { c.checked ? SOSel.add(c.dataset.pl) : SOSel.delete(c.dataset.pl); soMedia(); soFormats(); soBlocks(); });
  $('#so-post').onclick = () => soGo(false); $('#so-sched').onclick = () => soGo(true); soMedia(); soFormats(); soBlocks(); soRes(); soFlow();
}
let SOOpen = new Set();

// ---------- AI writer (Claude / Gemini), country and interest: shared by Daily auto-posting and the Flow prompts ----------
const SO_COUNTRIES = ['Pakistan', 'India', 'Bangladesh', 'United Arab Emirates', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Oman', 'Bahrain', 'United Kingdom', 'United States', 'Canada', 'Australia', 'Germany', 'France', 'Turkey', 'Egypt', 'Malaysia', 'Indonesia', 'Singapore', 'Nigeria', 'South Africa', 'Brazil', 'Mexico', 'Philippines'];
const SO_PROV = { anthropic: 'Claude', gemini: 'Gemini' };
const soCountryOpts = cur => `<option value="">Any country</option>${SO_COUNTRIES.map(c => `<option ${c === cur ? 'selected' : ''}>${esc(c)}</option>`).join('')}${cur && !SO_COUNTRIES.includes(cur) ? `<option selected>${esc(cur)}</option>` : ''}`;
// which AI writes ("default" = the one chosen in Settings → AI assistant) and its key
const soProvOpts = (cur, withTemplate) => `${withTemplate ? `<option value="" ${!cur ? 'selected' : ''}>Built-in template (free, instant)</option>` : `<option value="default" ${!cur || cur === 'default' ? 'selected' : ''}>The AI of Settings → AI assistant (${esc(SO_PROV[(SO.aiKeys || {}).default] || 'Gemini')})</option>`}<option value="anthropic" ${cur === 'anthropic' ? 'selected' : ''}>Claude (Anthropic)</option><option value="gemini" ${cur === 'gemini' ? 'selected' : ''}>Gemini (Google, free tier)</option>`;
function soKeyBox(provider, id) {
  const k = SO.aiKeys || {}, p = provider === 'default' ? k.default : provider; if (!p || !SO_PROV[p]) return '';
  const has = !!k[p];
  return `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;margin-top:6px"><span class="pill ${has ? 'green' : ''}">${SO_PROV[p]} key ${has ? 'set' : 'missing'}</span>${has && provider === 'default' ? '' : `<input type="password" id="${id}" placeholder="${p === 'anthropic' ? 'sk-ant-…' : 'AIza…'}" autocomplete="off" style="width:240px"><button class="btn sm" type="button" data-akey="${p}" data-akin="${id}">${has ? 'Replace key' : 'Save key'}</button>`}<span class="hint">${p === 'anthropic' ? 'Claude API keys are paid per use (console.anthropic.com) and are separate from the claude.ai app plan: a free claude.ai account has no API credits.' : 'Gemini has a free tier for text (aistudio.google.com/apikey).'}</span></div>`;
}
async function soSaveKey(btn) { const inp = document.getElementById(btn.dataset.akin); if (!inp || !inp.value.trim()) return toast('Paste the key first', true); try { SO = await api('/social/ai-key', { method: 'PUT', body: { provider: btn.dataset.akey, key: inp.value.trim() } }); toast(SO_PROV[btn.dataset.akey] + ' key saved'); inp.value = ''; return true; } catch (e) { toast(e.message, true); } }


// ---------- Facebook / Instagram: post, Reel, Story + first comment ----------
const SO_FMT = { post: 'Post', reel: 'Reel', story: 'Story' };
function soFormats() {
  const host = $('#so-fmt'); if (!host) return; const pl = ['facebook', 'instagram'].filter(k => SOSel.has(k) && SOEdit[k]);
  if (!pl.length) { host.innerHTML = ''; return; }
  const hasVid = soVideoValue() && soVideoValue() !== 'none';
  host.innerHTML = `<div class="card pad" style="margin-top:12px"><div class="h3">Facebook &amp; Instagram: where to post</div>
    ${pl.map(k => `<div style="margin-bottom:8px"><b>${k === 'facebook' ? 'Facebook Page' : 'Instagram'}</b> ${['post', 'reel', 'story'].map(f => `<label class="chk" style="display:inline-flex;margin:0 0 0 14px"><input type="checkbox" data-fk="${k}" data-ff="${f}" ${SOFmt[k].includes(f) ? 'checked' : ''}><span>${k === 'instagram' && f === 'post' ? 'Feed post' : SO_FMT[f]}</span></label>`).join('')}</div>`).join('')}
    ${pl.some(k => SOFmt[k].includes('reel')) && !hasVid ? '<div class="notice" style="margin:4px 0">A Reel needs a video: choose one in <i>Pictures &amp; video</i> above (your own, or the shop’s slideshow, which is already vertical).</div>' : ''}
    <div class="hint">Stories last 24 hours and take a picture or a video. Reels are vertical videos of 3–90 seconds.</div>
    <div class="field" style="margin-top:10px"><label>First comment <span class="hint">(added under the Facebook post / Reel and the Instagram post; Stories cannot have comments)</span></label><textarea id="so-cmt" rows="3" style="width:100%">${esc(SOCmt.text)}</textarea></div>
    <div class="field"><label>Mention these accounts in the comment <span class="hint">(optional, @names separated by spaces: for example your partners, shops or customers who agreed)</span></label><input type="text" id="so-cmm" value="${esc(SOCmt.mentions)}" placeholder="@account1 @account2"></div>
    <div class="hint">⚠️ Facebook and Instagram do not let any app tag <i>everyone</i> or people at random: it is treated as spam and can get the Page restricted. Mentions of specific accounts you list here (up to 10) work on Instagram; on Facebook they show as plain text.</div></div>`;
  host.onchange = e => { const t = e.target; if (t.dataset.fk) { const a = new Set(SOFmt[t.dataset.fk]); t.checked ? a.add(t.dataset.ff) : a.delete(t.dataset.ff); SOFmt[t.dataset.fk] = [...a]; soFormats(); } };
  host.oninput = e => { if (e.target.id === 'so-cmt') SOCmt.text = e.target.value; if (e.target.id === 'so-cmm') SOCmt.mentions = e.target.value; };
}
const soComment = () => { const m = (SOCmt.mentions.match(/@[\w.]+/g) || []).slice(0, 10).join(' '); return [SOCmt.text.trim(), m].filter(Boolean).join('\n\n'); };

// ---------- pictures + video for the post ----------
// Pictures start as the product's own pictures from WordPress (the main one ticked); tick more, or add your own. Video: none, the shop's automatic slideshow, or your own file.
const soPicked = () => SOMedia.images.filter(i => i.on).map(i => i.url);
const soVideoValue = () => SOMedia.video === 'mine' ? SOMedia.videoUrl : SOMedia.video;
function soMedia() {
  const M = SOMedia, host = $('#so-media'); if (!host) return; const sel = SOSel, labels = SO.platforms.filter(p => sel.has(p.key)).map(p => p.key);
  const nPics = soPicked().length, hasVid = soVideoValue() && soVideoValue() !== 'none';
  const notes = [];
  if (sel.has('facebook') && nPics && hasVid) notes.push('Facebook cannot put pictures and a video in one post, so your Page gets <b>two posts</b>: the pictures (as one multi-picture post) and the video, both with the same text.');
  if (sel.has('facebook') && nPics > 1 && !hasVid) notes.push(`Facebook will publish <b>one post with ${nPics} pictures</b>.`);
  if (sel.has('whatsapp_status')) notes.push('WhatsApp Status shows your ticked pictures (up to 5) or your video as separate updates for 24 hours.');
  if (sel.has('instagram') && nPics > 1) notes.push('Instagram posts the first ticked picture (or the video as a Reel).');
  if ((sel.has('youtube') || sel.has('tiktok')) && !hasVid) notes.push('YouTube and TikTok need a video: choose a video below, or they are skipped.');
  host.innerHTML = `<div class="card pad" style="margin-top:12px"><div class="h3">Pictures &amp; video</div>
    <div class="hint" style="margin-bottom:8px">These are the product’s own pictures from your shop. Tick the ones to post, and add your own if you like.</div>
    <div class="row" style="gap:8px;flex-wrap:wrap">${M.images.map((im, i) => `<label style="position:relative;cursor:pointer;display:block;width:88px;height:88px;border-radius:10px;overflow:hidden;outline:${im.on ? '3px solid var(--green,#16a34a)' : '1px solid var(--line-2)'};outline-offset:-1px"><img src="${esc(soGalUrl(im.url))}" data-raw="${esc(im.url)}" onerror="soImgErr(this)" width="88" height="88" style="width:100%;height:100%;object-fit:cover;opacity:${im.on ? 1 : .45}" alt=""><input type="checkbox" data-pi="${i}" ${im.on ? 'checked' : ''} style="position:absolute;top:5px;left:5px">${im.own ? '<span class="pill" style="position:absolute;bottom:4px;right:4px;font-size:10px">yours</span>' : ''}</label>`).join('')}
      <label class="btn sm" style="align-self:center;cursor:pointer">${ic('plus')} Add pictures<input type="file" id="so-addpic" accept="image/jpeg,image/png,image/gif,image/webp" multiple hidden></label></div>
    <div class="h3" style="margin-top:14px">Video</div>
    <div style="display:grid;gap:4px"><label class="chk"><input type="radio" name="so-vid" value="none" ${M.video === 'none' ? 'checked' : ''}><span>No video</span></label>
      <label class="chk"><input type="radio" name="so-vid" value="auto" ${M.video === 'auto' ? 'checked' : ''}><span>Make a slideshow video from the product pictures <span class="hint">(your shop renders it with FFmpeg; can take a minute)</span></span></label>
      <label class="chk"><input type="radio" name="so-vid" value="mine" ${M.video === 'mine' ? 'checked' : ''}><span>Use my own video ${M.videoUrl ? `<span class="pill green">${esc(M.videoName || 'uploaded')}</span>` : ''}</span></label></div>
    <div style="margin:6px 0 0 24px;display:${M.video === 'mine' ? 'block' : 'none'}"><label class="btn sm" style="cursor:pointer">${M.videoUrl ? 'Replace video' : 'Choose video'}<input type="file" id="so-addvid" accept="video/mp4,video/quicktime,video/webm" hidden></label> <span class="hint">MP4 or MOV, up to 150 MB</span></div>
    ${SOUp ? `<div class="hint" style="margin-top:8px"><span class="pulse"></span> ${esc(SOUp)}</div>` : ''}
    ${notes.map(n => `<div class="hint" style="margin-top:8px">ℹ️ ${n}</div>`).join('')}</div>`;
  host.onchange = e => {
    const t = e.target;
    if (t.dataset.pi !== undefined) { SOMedia.images[+t.dataset.pi].on = t.checked; soMedia(); }
    else if (t.name === 'so-vid') { SOMedia.video = t.value; soMedia(); soFormats(); }
    else if (t.id === 'so-addpic') soUpload([...t.files], 'image');
    else if (t.id === 'so-addvid') soUpload([...t.files].slice(0, 1), 'video');
  };
}
async function soUpload(files, kind) {
  for (const f of files) {
    SOUp = `Uploading ${f.name} to your shop… ${kind === 'video' ? '(videos can take a while)' : ''}`; soMedia();
    try {
      const r = await fetch('/api/social/upload?name=' + encodeURIComponent(f.name), { method: 'POST', headers: { Authorization: 'Bearer ' + S.token, 'Content-Type': f.type || 'application/octet-stream' }, body: f });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Upload failed');
      if (j.type === 'video') { SOMedia.video = 'mine'; SOMedia.videoUrl = j.url; SOMedia.videoName = f.name; }
      else SOMedia.images.push({ url: j.url, on: true, own: true });
    } catch (e) { toast(e.message, true); }
  }
  SOUp = ''; soMedia();
}
function soBlocks() {
  const img = soPicked()[0] || (SOPack && SOPack.images && SOPack.images[0]) || (SOPack && SOPack.product.image) || '';
  $('#so-blocks').innerHTML = `<div class="card pad" style="margin-top:12px;padding:6px 14px"><div class="hint" style="margin:8px 0 4px">Tap a platform to see / edit its post, copy it, or check how it is sent.</div>` + SO.platforms.filter(p => SOSel.has(p.key) && SOEdit[p.key]).map(p => { const e = SOEdit[p.key], open = SOOpen.has(p.key);
    return `<div data-b="${p.key}" style="border-top:1px solid var(--line)"><button type="button" data-tg="1" style="all:unset;box-sizing:border-box;width:100%;cursor:pointer;display:flex;align-items:center;gap:10px;padding:11px 2px"><span style="width:14px;display:inline-block;transition:.15s;transform:rotate(${open ? 90 : 0}deg)">▸</span><b style="flex:1">${esc(p.label)}</b><span class="hint">${esc(SO_MODE[p.mode])}</span></button>
      <div style="display:${open ? 'block' : 'none'};padding:0 2px 14px">
      ${p.mode === 'plugin' ? '<div class="hint" style="margin:0 0 8px">Your shop posts this text with the pictures and video chosen above, using its own login.</div>' : ''}
      ${p.mode === 'api' ? '<div class="hint" style="margin:0 0 8px">This desk posts to TikTok itself. TikTok needs a <b>video</b> (choose or add one under Pictures &amp; video, for example the one you made with Flow AI) or it will make a picture post from the ticked pictures.</div>' : ''}
      ${p.mode === 'webhook' && !p.webhook ? '<div class="notice" style="margin:0 0 8px">No webhook address yet. Add it under Platforms &amp; automation.</div>' : ''}
      <div class="row" style="gap:12px;align-items:flex-start">${img ? `${soImgTag(soGalUrl(img), img, 96, 'border-radius:10px;flex:none')}` : '<div class="hint" style="width:96px;flex:none;text-align:center;padding:8px;border:1px dashed var(--line-2);border-radius:10px">No picture found</div>'}
      <div style="flex:1;min-width:0"><div class="field"><label>Title <span class="hint" data-n="t">${e.title.length}</span></label><input type="text" data-f="title" value="${esc(e.title)}"></div>
      <div class="field"><label>Description / caption <span class="hint" data-n="x">${e.text.length}</span></label><textarea data-f="text" rows="${Math.min(10, Math.max(4, e.text.split('\n').length + 1))}" style="width:100%">${esc(e.text)}</textarea></div></div></div>
      ${(e.suggested || []).length ? `<div style="margin:6px 0"><div class="hint"><b>Trending hashtags</b> for ${esc(p.label)} (from TrendSEO: Google Trends, YouTube, TikTok, search suggestions). Tap to add or remove:</div><div class="chips" data-tags="1" style="margin-top:4px">${e.suggested.map(t => `<button type="button" class="pill ${(e.text || '').includes(t) ? 'green' : ''}" data-ht="${esc(t)}" style="cursor:pointer;border:0">${esc(t)}</button>`).join('')}</div></div>` : `<div class="hint"><b>Hashtags:</b> ${esc((e.hashtags || []).join(' ') || '—')}</div>`}<div class="hint"><b>Keywords / tags:</b> ${esc((e.keywords || []).join(', ') || '—')}</div>
      <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn sm" data-c="post">Copy post</button><button class="btn sm ghost" data-c="title">Copy title</button><button class="btn sm ghost" data-c="tags">Copy hashtags</button><button class="btn sm ghost" data-c="kw">Copy keywords</button>${p.open ? `<a class="btn sm ghost" href="${esc(p.open)}" target="_blank" rel="noopener">Open ${esc(p.label)}</a>` : ''}</div></div></div>`; }).join('') + '</div>';
  $$('#so-blocks [data-b]').forEach(b => {
    const k = b.dataset.b; b.oninput = ev => { const f = ev.target.dataset.f; if (!f) return; SOEdit[k][f] = ev.target.value; b.querySelector(`[data-n="${f === 'title' ? 't' : 'x'}"]`).textContent = ev.target.value.length; };
    b.onclick = ev => {
      if (ev.target.closest('[data-tg]')) { SOOpen.has(k) ? SOOpen.delete(k) : SOOpen.add(k); const body = b.lastElementChild, o = SOOpen.has(k); body.style.display = o ? 'block' : 'none'; b.querySelector('[data-tg] span').style.transform = `rotate(${o ? 90 : 0}deg)`; return; }
      const h = ev.target.closest('[data-ht]');
      if (h) { const e = SOEdit[k], t = h.dataset.ht, re = new RegExp('(^|\\s)' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$)', 'g'); e.text = re.test(e.text) ? e.text.replace(re, ' ').replace(/[ \t]+\n/g, '\n').replace(/[ \t]{2,}/g, ' ').trim() : e.text.replace(/\s+$/, '') + (/#\S+\s*$/.test(e.text) ? ' ' : '\n\n') + t; const ta = b.querySelector('[data-f="text"]'); ta.value = e.text; b.querySelector('[data-n="x"]').textContent = e.text.length; h.classList.toggle('green'); return; }
      const c = ev.target.closest('[data-c]'); if (!c) return; const e = SOEdit[k]; soCopy({ post: e.text, title: e.title, tags: (e.hashtags || []).join(' '), kw: (e.keywords || []).join(', ') }[c.dataset.c]);
    };
  });
}
function soRes() {
  const r = SORes; $('#so-res').innerHTML = r ? r.map(x => `<div class="row" style="gap:8px;margin-top:4px">${soPill(x.status)} <b>${esc(x.label)}</b> <span class="hint">${esc(x.message || '')}</span></div>`).join('') : '';
}
async function soGo(later) {
  const items = SO.platforms.filter(p => SOSel.has(p.key) && SOEdit[p.key]).map(p => ({ platform: p.key, ...SOEdit[p.key] }));
  if (!items.length) return toast('Tick at least one platform', true);
  for (const k of ['facebook', 'instagram']) if (SOSel.has(k) && !SOFmt[k].length) return toast(`Tick Post, Reel or Story for ${k === 'facebook' ? 'Facebook' : 'Instagram'}`, true);
  const media = { images: soPicked(), video: soVideoValue() || 'none', formats: Object.fromEntries(['facebook', 'instagram'].filter(k => SOSel.has(k)).map(k => [k, SOFmt[k]])), comment: soComment() };
  if (SOMedia.video === 'mine' && !SOMedia.videoUrl) return toast('Choose your video first, or pick another video option', true);
  if (!media.images.length && media.video === 'none') return toast('Tick at least one picture or choose a video', true);
  try {
    if (later) { const t = new Date($('#so-when').value).getTime(); await api('/social/schedule', { method: 'POST', body: { productId: SOCur.id, items, runAt: t, media } }); toast('Scheduled'); SO = await api('/social'); return; }
    if (!await gconfirm(`Post “${SOCur.name}” to ${items.map(i => SO.platforms.find(p => p.key === i.platform).label).join(', ')} now?`)) return;
    SOBusy = true; $('#so-post').disabled = true; $('#so-res').innerHTML = '<div class="hint">Posting… this can take a few minutes when a video is rendered.</div>';
    const r = await api('/social/post', { method: 'POST', body: { productId: SOCur.id, items, media } }); SORes = r.results; SO = await api('/social'); toast('Done');
  } catch (e) { toast(e.message, true); }
  SOBusy = false; if ($('#so-post')) { $('#so-post').disabled = false; soRes(); }
}

// ---------- queue + history ----------
function soQueue() {
  const q = SO.queue || [], h = SO.history || [];
  $('#so-pane').innerHTML = `<div class="card pad"><div class="h3">Scheduled</div>${q.length ? `<table class="tbl"><thead><tr><th>When</th><th>Product</th><th>Platforms</th><th>Status</th><th></th></tr></thead><tbody>${q.map(x => `<tr><td>${new Date(x.runAt).toLocaleString()}</td><td>${esc(x.name)}</td><td>${esc((x.platforms || []).join(', '))}</td><td>${soPill(x.status)}${(x.results || []).filter(r => r.status === 'failed').map(r => `<div class="hint">${esc(r.label)}: ${esc(r.message)}</div>`).join('')}</td><td>${x.status === 'pending' ? `<button class="btn sm ghost danger" data-x="${x.id}">Cancel</button>` : ''}</td></tr>`).join('')}</tbody></table>` : '<div class="hint">Nothing scheduled.</div>'}</div>
  <div class="card pad" style="margin-top:12px"><div class="row" style="justify-content:space-between"><div class="h3" style="margin:0">History</div><button class="btn sm" id="so-plog">Show shop log</button></div>
  ${h.length ? h.map(x => `<div style="padding:8px 0;border-top:1px solid var(--line)"><div><b>${esc(x.name)}</b> <span class="hint">${new Date(x.at).toLocaleString()} · ${esc(x.source)}</span></div>${x.results.map(r => `<div class="row" style="gap:8px;margin-top:3px">${soPill(r.status)} ${esc(r.label)} <span class="hint">${esc(r.message || '')}</span></div>`).join('')}</div>`).join('') : '<div class="hint" style="margin-top:8px">No posts yet.</div>'}<div id="so-plogout"></div></div>`;
  $('#so-pane').onclick = async e => { const c = e.target.closest('[data-x]'); if (c) { try { await api('/social/queue/' + c.dataset.x, { method: 'DELETE' }); SO = await api('/social'); soQueue(); } catch (er) { toast(er.message, true); } } };
  $('#so-plog').onclick = async () => { try { const r = await api('/social/log'); $('#so-plogout').innerHTML = `<div class="h3" style="margin-top:14px">Shop log (TrendSEO Pro)</div>` + (r.rows.map(x => `<div style="padding:6px 0;border-top:1px solid var(--line)">${soPill(x.status)} <b>${esc(x.platform)}</b> product #${esc(x.product_id)} <span class="hint">${esc(x.created)} · ${esc(x.message || '')}</span></div>`).join('') || '<div class="hint">Empty.</div>'); } catch (er) { toast(er.message, true); } };
}

// ---------- platforms + automation ----------
let SOCfg = null, SOChats = [];
async function soPlatforms(reuse) {
  if (!reuse || !SOCfg) SOCfg = JSON.parse(JSON.stringify({ platforms: SO.platforms, waTargets: SO.waTargets, waStatusTo: SO.waStatusTo || [], privateWords: SO.privateWords || [], waDelay: SO.waDelay, auto: SO.auto }));
  if (!reuse || !SOChats.length) { try { SOChats = (await api('/social/chats')).chats; } catch { SOChats = []; } }
  const A = SOCfg.auto;
  $('#so-pane').innerHTML = `<div class="card pad"><div class="h3">Platforms</div><div class="hint" style="margin-bottom:8px">Choose how each platform is posted. <b>Posted by your shop</b> uses the logins saved in TrendSEO Pro (Facebook Page, Instagram, YouTube, and webhooks for TikTok / Snapchat / Pinterest). <b>TikTok API</b> (TikTok row only) posts straight from this desk once you sign in under Connection → TikTok. <b>Webhook</b> sends exactly the text you see here to any service that accepts JSON (Zapier, Make, n8n, Buffer…), which can then post to TikTok, Snapchat, X, LinkedIn, Telegram or anything else. <b>By hand</b> gives copy buttons and opens the platform.</div>
    <div id="so-plrows">${SOCfg.platforms.map((p, i) => `<div class="grid" style="grid-template-columns:auto 1.1fr 1.3fr 2fr auto;gap:8px;align-items:center;margin-bottom:8px" data-i="${i}"><input type="checkbox" data-k="on" ${p.on ? 'checked' : ''} title="Ticked by default when writing a post"><input type="text" data-k="label" value="${esc(p.label)}" ${p.builtin ? 'disabled' : ''}>
      <select data-k="mode">${Object.entries(SO_MODE).filter(([m]) => (m !== 'plugin' || SO.pluginKeys.includes(p.key)) && (m !== 'whatsapp' || p.key.startsWith('whatsapp')) && (m !== 'api' || p.key === 'tiktok')).map(([m, l]) => `<option value="${m}" ${p.mode === m ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <input type="text" data-k="webhook" value="${esc(p.webhook)}" placeholder="${p.mode === 'webhook' ? 'https://hooks.zapier.com/…' : p.mode === 'plugin' ? 'set the webhook in TrendSEO for TikTok / Snapchat' : ''}" ${p.mode === 'webhook' ? '' : 'disabled'}>${p.builtin ? '<span></span>' : '<button class="btn sm ghost danger" data-del="1">' + ic('trash') + '</button>'}</div>`).join('')}</div>
    <button class="btn sm" id="so-addpl">${ic('plus')} Add another platform</button></div>
  <div class="card pad" style="margin-top:12px"><div class="h3">WhatsApp: where to send posts</div><div class="hint">Product posts are sent as a picture + caption from your linked number to the chats and groups you tick. Messages are sent one by one with a pause, so WhatsApp does not mistake it for spam. Only send to people who expect your messages.</div>
    <input type="text" id="so-cq" style="width:100%" placeholder="Search chats and groups…" style="margin:8px 0"><div id="so-chats" style="max-height:220px;overflow:auto"></div>
    <div class="field" style="max-width:260px;margin-top:8px"><label>Pause between messages (seconds)</label><input type="number" id="so-delay" min="2" max="60" value="${SOCfg.waDelay}"></div></div>
  <div class="card pad" style="margin-top:12px"><div class="h3">WhatsApp Channel &amp; Status</div>
    <div class="hint" style="margin-bottom:8px">Tick <b>WhatsApp Status</b> and / or <b>WhatsApp Channel</b> in the list above to post there too. Both use your <b>linked phone</b> (Settings → WhatsApp connection), not the official Cloud API.<br>• <b>Status</b>: your ticked pictures (up to 5) or your video, with the caption, shown for 24 hours to your chats and you.<br>• <b>Channel</b>: pictures / video + caption sent to each channel below. You must be its owner or admin.</div>
    <div class="field" style="margin:8px 0"><label>Who can see your Status <span class="hint">(extra phone numbers with country code, one per line; your chats and synced contacts are included automatically)</span></label><textarea id="so-stto" rows="3" style="width:100%" placeholder="923001234567">${esc((SOCfg.waStatusTo || []).join('\n'))}</textarea></div>
    <div id="so-chl">${(SO.waChannels || []).map(c => `<div class="row" style="gap:8px;margin-bottom:4px"><span class="pill green">📢 ${esc(c.name)}</span><button class="btn sm ghost danger" data-rc="${esc(c.jid)}">Remove</button></div>`).join('') || '<div class="hint">No channel added yet.</div>'}</div>
    <div class="row" style="gap:8px;margin-top:8px"><input type="text" id="so-chlink" style="flex:1" placeholder="Channel link: https://whatsapp.com/channel/…"><button class="btn" id="so-chadd">Add channel</button></div>
    <div class="hint" style="margin-top:6px">In WhatsApp: open your channel → ⋮ → Share → Copy link. Posting to Status and Channels is unofficial WhatsApp access, so test with one product first and keep the volume low.</div></div>
  <div class="card pad" style="margin-top:12px"><div class="h3">Daily auto-posting</div><label class="chk"><input type="checkbox" id="so-aon" ${A.on ? 'checked' : ''}><span><b>Post products automatically every day</b></span></label>
    <div class="hint" style="margin:4px 0 8px">Each day the desk picks the products that were posted longest ago (in stock, with a picture), writes fresh posts from their SEO data and posts them to the platforms ticked below.</div>
    <div class="field"><label>Post times <span class="hint">(add as many as you like — each time posts its own products, every day)</span></label>
      <div id="so-times">${(A.times && A.times.length ? A.times : [{ time: String(A.hour).padStart(2, '0') + ':00', n: A.perDay }]).map(soTimeRow).join('')}</div>
      <button class="btn sm" id="so-tmadd" type="button">${ic('plus')} Add a post time</button>
      <div class="hint" style="margin-top:6px">Example: 10:00 → 1 product, 14:00 → 2 products, 20:00 → 1 product. Each time picks the products that were posted longest ago (a product is not reused inside the “do not repeat” days of the viral autopilot). If the desk was switched off for more than 6 hours past a time, that time is skipped.</div></div>
    <div class="field" style="margin:10px 0"><label>🔒 Private items: never auto-posted <span class="hint">(one word or phrase per line. Any product whose name, category, tag or SKU contains one of these is skipped by every automatic post, video and ad. Whole words only: "bra" does not catch "brand".)</span></label><textarea id="so-priv" rows="4" style="width:100%" placeholder="bra">${esc((SOCfg.privateWords || []).join('\n'))}</textarea><button class="btn sm" id="so-privreset" type="button" style="margin-top:4px">Restore the standard list</button></div>
    <div class="hint" style="margin:10px 0 4px"><b>Platforms to upload to</b> (the admin chooses):</div>
    <div class="chips" id="so-ap">${SOCfg.platforms.map(p => `<label class="chk" style="margin:0 12px 6px 0"><input type="checkbox" data-ap="${p.key}" ${A.platforms.includes(p.key) ? 'checked' : ''}><span>${esc(p.label)}</span></label>`).join('')}</div>
    <div id="so-afmt"></div>
    <label class="chk" style="margin-top:8px"><input type="checkbox" id="so-awas" ${A.waSlideshow !== false ? 'checked' : ''}><span>WhatsApp Status / Channel: send a <b>slideshow video</b> of the product pictures with the SEO description <span class="hint">(a generated video is sent as the video itself. ${SO.ffmpeg === false ? '<b style="color:#b45309">ffmpeg is not installed on this server, so pictures are sent one by one.</b>' : 'Untick to send the pictures one by one.'})</span></span></label>
    <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:10px"><div class="field"><label>Audience country <span class="hint">(posts and videos are written for people there)</span></label><select id="so-actry" style="width:auto">${soCountryOpts(A.country)}</select></div><div class="field" style="flex:1;min-width:220px"><label>Interest / niche <span class="hint">(for example: men's jewelry, gifts, fitness)</span></label><input type="text" id="so-aint" value="${esc(A.interest || '')}" placeholder="optional" style="width:100%"></div></div>
    <div style="border-top:1px solid var(--line);margin-top:12px;padding-top:10px"><label class="chk"><input type="checkbox" id="so-avir" ${A.viral ? 'checked' : ''}><span><b>🔥 Viral video autopilot</b> – pick a product by itself, make a viral video and upload it (max. per day below; the normal posts above still go out at every post time)</span></label>
      <div class="hint" style="margin:4px 0 8px">At the post times ticked 🎬 (up to the videos-per-day limit), the desk also picks an in-stock product that has not been posted lately (best SEO score first), reads <b>today’s trending tags of each ticked platform</b> from TrendSEO Pro, writes a hook + caption, and uploads the product pictures as a slideshow video (Reel / Short / TikTok) to the platforms ticked above. The video is made by your shop (FFmpeg), not by Claude.</div>
      <div class="field" style="margin-bottom:8px"><label>Video engine</label><select id="so-aeng" style="width:auto"><option value="slideshow" ${A.engine !== 'veo' ? 'selected' : ''}>Slideshow of product pictures (shop, free)</option><option value="veo" ${A.engine === 'veo' ? 'selected' : ''}>Google Flow AI (Veo) – real AI video</option></select></div>
      <div id="so-veo" style="display:${A.engine === 'veo' ? 'block' : 'none'};border:1px solid var(--line);border-radius:10px;padding:10px;margin-bottom:8px"><label class="chk" style="margin-bottom:8px"><input type="checkbox" id="so-aip" ${A.aiPrompt ? 'checked' : ''}><span>Let the AI above write the video prompt <span class="hint">(trending for the country and interest set above; one more small request per video. Off = the built-in prompt.)</span></span></label><div class="hint" style="margin-bottom:6px">Flow has no public API, so the desk uses <b>Veo</b>, the model behind Flow, through the Gemini API. It starts from the product picture, makes an 8-second vertical video with sound, uploads it to your shop and posts it on the schedule above. <b>Google charges for this</b> (paid Gemini API tier, billed per second of video; a Flow / Google AI subscription does not cover API use). Keep products per day low.</div>
        <div class="row" style="gap:10px;flex-wrap:wrap"><div class="field"><label>Gemini API key ${SO.hasVeoKey ? '<span class="pill green">set</span>' : ''}</label><input type="password" id="so-vkey" placeholder="${SO.veoKeyHint || 'AIza…'}" autocomplete="off" style="width:220px"></div><div class="field"><label>Veo model</label><input type="text" id="so-vmod" value="${esc(A.veoModel || 'veo-3.1-fast-generate-preview')}" style="width:250px"></div><div class="field"><label>Look</label><select id="so-vsty" style="width:auto"><option value="viral" ${A.flowStyle === 'viral' || !A.flowStyle ? 'selected' : ''}>Viral TikTok / Reels</option><option value="premium" ${A.flowStyle === 'premium' ? 'selected' : ''}>Premium studio ad</option><option value="lifestyle" ${A.flowStyle === 'lifestyle' ? 'selected' : ''}>Lifestyle</option><option value="luxury" ${A.flowStyle === 'luxury' ? 'selected' : ''}>Luxury cinematic</option><option value="minimal" ${A.flowStyle === 'minimal' ? 'selected' : ''}>Clean minimal</option></select></div></div></div>
      <label class="chk"><input type="checkbox" id="so-aai" ${A.ai !== false ? 'checked' : ''}><span>Use AI for the hook and caption <span class="hint">(one small request per video. Untick to use the built-in template with zero tokens.)</span></span></label>
      <div class="field" style="margin-top:6px"><label>Which AI writes it</label><select id="so-aprov" style="width:auto">${soProvOpts(A.aiProvider, false)}</select><div id="so-akeybox">${soKeyBox(A.aiProvider || 'default', 'so-akin')}</div><div class="hint" style="margin-top:4px"><b>Claude writes, it does not film:</b> Claude cannot make video itself. It writes the hook, the caption and (below) the Veo video prompt; the video comes from your shop's slideshow or from Veo.</div></div>
      <div class="field" style="margin-top:8px"><label>Videos per day (at most) <span class="hint">(a video is made only at the post times ticked 🎬 above, up to this number a day; every post time still posts its normal products. Set 0 for no videos.)</span></label><input type="number" id="so-avpd" min="0" max="10" value="${A.videosPerDay === undefined ? 2 : A.videosPerDay}" style="width:90px"></div>
      <div class="field" style="margin-top:8px"><label>Do not repeat a product for (days)</label><input type="number" id="so-acd" min="1" max="90" value="${A.cooldown || 14}" style="width:90px"></div>
      <div class="row" style="gap:8px;margin-top:8px"><button class="btn" id="so-virnow">Make &amp; upload one now</button><span class="hint" id="so-virout"></span></div></div></div>
  <div style="margin-top:12px"><button class="btn primary" id="so-pls">Save</button></div>`;
  $('#so-tmadd').onclick = () => {      // next free time: 2 hours after the latest, then every free 30 minutes (never a duplicate - duplicates are dropped on save)
    const used = new Set($$('#so-times [data-tm]').map(i => i.value).filter(Boolean)), mm = t => +t.slice(0, 2) * 60 + +t.slice(3, 5), fmt = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    const last = [...used].sort().pop(); let m = last ? mm(last) + 120 : 540; if (m > 1439) m = 0;
    for (let i = 0; i < 48 && used.has(fmt(m)); i++) m = (m + 30) % 1440;
    $('#so-times').insertAdjacentHTML('beforeend', soTimeRow({ time: fmt(m), n: 1 }));
  };
  $('#so-times').onclick = e => { const x = e.target.closest('[data-tx]'); if (x) x.closest('[data-tr]').remove(); };
  $('#so-aeng').onchange = e => { $('#so-veo').style.display = e.target.value === 'veo' ? 'block' : 'none'; };
  // Facebook / Instagram: where to post (the same choices as the manual post screen), shown as soon as one of them is ticked
  const afmt = () => {
    const host = $('#so-afmt'), A2 = SOCfg.auto; A2.formats = A2.formats || {}; const sel = $$('[data-ap]').filter(c => c.checked).map(c => c.dataset.ap).filter(k => k === 'facebook' || k === 'instagram'), viral = $('#so-avir') && $('#so-avir').checked;
    if (!sel.length) { host.innerHTML = ''; return; }
    const cur = k => A2.formats[k] || (viral ? ['reel'] : ['post']);
    host.innerHTML = `<div style="border:1px solid var(--line);border-radius:10px;padding:10px;margin-top:8px"><div class="h3" style="margin:0 0 6px">Facebook &amp; Instagram: where to post</div>
      ${sel.map(k => `<div style="margin-bottom:6px"><b>${k === 'facebook' ? 'Facebook Page' : 'Instagram'}</b> ${['post', 'reel', 'story'].map(f => `<label class="chk" style="display:inline-flex;margin:0 0 0 14px"><input type="checkbox" data-afk="${k}" data-aff="${f}" ${cur(k).includes(f) ? 'checked' : ''}><span>${k === 'instagram' && f === 'post' ? 'Feed post' : SO_FMT[f]}</span></label>`).join('')}</div>`).join('')}
      <div class="hint">Stories last 24 hours. Reels are vertical videos of 3–90 seconds: the shop's slideshow is made automatically for them${viral ? '; the viral video autopilot posts its video to what you tick here (Reel by default)' : ''}.</div>
      <div class="field" style="margin-top:8px"><label>First comment <span class="hint">(optional, added under every auto post / Reel; Stories cannot have comments)</span></label><textarea id="so-acm" rows="2" style="width:100%">${esc(A2.comment || '')}</textarea></div></div>`;
  };
  afmt();
  $('#so-afmt').onchange = e => { const t = e.target; if (!t.dataset.afk) return; const k = t.dataset.afk, a2 = new Set(SOCfg.auto.formats[k] || (($('#so-avir') && $('#so-avir').checked) ? ['reel'] : ['post'])); t.checked ? a2.add(t.dataset.aff) : a2.delete(t.dataset.aff); SOCfg.auto.formats[k] = [...a2]; };
  $('#so-ap').onchange = () => { if ($('#so-acm')) SOCfg.auto.comment = $('#so-acm').value; afmt(); };
  $('#so-avir').onchange = afmt;
  $('#so-aprov').onchange = e => { $('#so-akeybox').innerHTML = soKeyBox(e.target.value, 'so-akin'); };
  $('#so-akeybox').onclick = async e => { const b = e.target.closest('[data-akey]'); if (b && await soSaveKey(b)) $('#so-akeybox').innerHTML = soKeyBox($('#so-aprov').value, 'so-akin'); };
  $('#so-virnow').onclick = async e => { const b = e.currentTarget; soReadRows(); if (!SOCfg.auto.platforms.length) return toast('Tick at least one platform first', true); b.disabled = true; $('#so-virout').textContent = 'Picking a product and making the video… this can take a few minutes.'; try { await api('/social', { method: 'PUT', body: { auto: SOCfg.auto, ...(SOCfg.veoKey ? { veoKey: SOCfg.veoKey } : {}) } }); SOCfg.veoKey = ''; const r = await api('/social/viral/run', { method: 'POST', body: { n: 1 } }); SO = r; const d = (r.done || [])[0] || {}; $('#so-virout').textContent = d.error ? '⚠️ ' + d.error : `Posted “${d.name}” to ${(d.platforms || []).join(', ')}${d.ai ? '' : ' (template copy, no AI)'}. See Scheduled & history.`; } catch (er) { $('#so-virout').textContent = ''; toast(er.message, true); } b.disabled = false; };
  if ($('#so-privreset')) $('#so-privreset').onclick = async () => { try { SO = await api('/social', { method: 'PUT', body: { privateReset: true } }); SOCfg = null; soPlatforms(); toast('Standard list restored'); } catch (e) { toast(e.message, true); } };
  $('#so-chadd').onclick = async () => { try { const r = await api('/social/wa/channel', { method: 'POST', body: { link: $('#so-chlink').value } }); SO = r; toast('Channel added: ' + r.channel.name); soReadRows(); soPlatforms(true); } catch (e) { toast(e.message, true); } };
  $('#so-chl').onclick = async e => { const b = e.target.closest('[data-rc]'); if (!b) return; try { SO = await api('/social/wa/channel?jid=' + encodeURIComponent(b.dataset.rc), { method: 'DELETE' }); soReadRows(); soPlatforms(true); } catch (er) { toast(er.message, true); } };
  soChatList('');
  $('#so-cq').oninput = e => soChatList(e.target.value);
  $('#so-plrows').onchange = e => { const r = e.target.closest('[data-i]'); if (!r) return; const p = SOCfg.platforms[+r.dataset.i], k = e.target.dataset.k; if (!k) return; p[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (k === 'mode') { soReadRows(); soPlatforms(true); } };
  $('#so-plrows').onclick = e => { const d = e.target.closest('[data-del]'); if (d) { soReadRows(); SOCfg.platforms.splice(+d.closest('[data-i]').dataset.i, 1); soPlatforms(true); } };
  $('#so-addpl').onclick = async () => { soReadRows(); const n = String(await gprompt('Name of the platform (for example X, LinkedIn, Telegram)', '') || '').trim(); if (!n) return; SOCfg.platforms.push({ key: n.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 24) || 'other' + SOCfg.platforms.length, label: n, mode: 'webhook', webhook: '', on: true, open: '', builtin: false }); soPlatforms(true); };
  $('#so-pls').onclick = async () => {
    soReadRows();
    try { SO = await api('/social', { method: 'PUT', body: SOCfg }); toast('Saved'); SOCfg = null; soPlatforms(); } catch (e) { toast(e.message, true); }
  };
}
const soTimeRow = t => `<div class="row" data-tr="1" style="gap:8px;margin-bottom:6px;align-items:center"><input type="time" data-tm="1" value="${esc(t.time)}" style="width:130px"><span class="hint">posts</span><input type="number" data-tn="1" min="0" max="5" value="${t.n === 0 ? 0 : +t.n || 1}" style="width:70px"><span class="hint">product(s)</span><label class="chk" style="margin:0 0 0 6px" title="Make and upload a viral video at this time (up to the videos-per-day limit below)"><input type="checkbox" data-tv="1" ${t.v ? 'checked' : ''}><span>🎬 video</span></label><button class="btn sm ghost danger" type="button" data-tx="1" title="Remove">${ic('trash')}</button></div>`;
function soReadRows() { if ($('#so-priv')) SOCfg.privateWords = $('#so-priv').value.split(/\n/).map(x => x.trim()).filter(Boolean); if ($('#so-stto')) SOCfg.waStatusTo = $('#so-stto').value.split(/[\s,;]+/).filter(Boolean); $$('#so-plrows [data-i]').forEach(r => { const p = SOCfg.platforms[+r.dataset.i]; $$('[data-k]', r).forEach(i => { p[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value; }); }); const g = id => $(id); if (g('#so-delay')) { SOCfg.waDelay = +g('#so-delay').value; Object.assign(SOCfg.auto, { on: g('#so-aon').checked, times: $$('#so-times [data-tr]').map(r => ({ time: $('[data-tm]', r).value, n: Math.max(0, +$('[data-tn]', r).value), v: $('[data-tv]', r).checked })).filter(x => x.time), viral: g('#so-avir').checked, ai: g('#so-aai').checked, cooldown: +g('#so-acd').value, videosPerDay: Math.max(0, +g('#so-avpd').value || 0), engine: g('#so-aeng').value, veoModel: g('#so-vmod').value, flowStyle: g('#so-vsty').value, waSlideshow: g('#so-awas').checked, aiProvider: g('#so-aprov').value, aiPrompt: g('#so-aip').checked, country: g('#so-actry').value, interest: g('#so-aint').value.trim() }); if (g('#so-acm')) SOCfg.auto.comment = g('#so-acm').value; if (g('#so-vkey') && g('#so-vkey').value.trim()) SOCfg.veoKey = g('#so-vkey').value.trim(); } SOCfg.auto.platforms = $$('[data-ap]').filter(c => c.checked).map(c => c.dataset.ap); }
function soChatList(q) {
  const k = q.trim().toLowerCase(), set = new Set(SOCfg.waTargets), all = [...SOChats, ...SOCfg.waTargets.filter(t => !SOChats.some(c => c.phone === t)).map(t => ({ phone: t, name: t, isGroup: false }))];
  $('#so-chats').innerHTML = all.filter(c => !k || (c.name + c.phone).toLowerCase().includes(k)).map(c => `<label class="chk" style="margin:2px 0"><input type="checkbox" data-ph="${esc(c.phone)}" ${set.has(c.phone) ? 'checked' : ''}><span>${c.isGroup ? '👥 ' : ''}${esc(c.name)} <span class="hint">${c.isGroup ? 'group' : '+' + esc(c.phone)}</span></span></label>`).join('') || '<div class="hint">No chats yet. Chats and groups appear here after they have written to the desk.</div>';
  $('#so-chats').onchange = e => { const ph = e.target.dataset.ph; if (!ph) return; const s = new Set(SOCfg.waTargets); e.target.checked ? s.add(ph) : s.delete(ph); SOCfg.waTargets = [...s]; };
}

// ---------- Continue with Google (YouTube) ----------
async function soYt() {
  const host = $('#so-yt'); if (!host) return; let Y; try { Y = await api('/social/yt'); } catch (e) { host.innerHTML = `<div class="notice">${esc(e.message)}</div>`; return; }
  const red = Y.redirect || (location.origin + '/api/social/yt/callback'), ready = Y.clientId && Y.hasSecret && Y.redirect && SO.connected;
  host.innerHTML = `<div class="h3">YouTube: sign in with Google</div>` + (Y.channel ? `<div class="hint"><span class="pulse"></span> Connected to <b>${esc(Y.channel)}</b>. Videos you post (your own or the shop's slideshow) are uploaded there.</div><div class="row" style="gap:8px;margin-top:8px"><button class="btn" id="so-ytgo">Sign in again</button><button class="btn ghost danger" id="so-ytx">Disconnect</button></div>`
    : `<div class="hint" style="margin-bottom:8px">Click <b>Continue with Google</b>, choose your channel's account and allow uploads. YouTube needs a video, so choose one in <i>Pictures &amp; video</i> when posting.</div><button class="btn primary" id="so-ytgo" ${ready ? '' : 'disabled'}>Continue with Google</button>${SO.connected ? '' : ' <span class="hint">Connect your shop above first.</span>'}`)
    + `<details style="margin-top:12px" ${Y.clientId && Y.hasSecret ? '' : 'open'}><summary style="cursor:pointer"><b>One-time Google setup</b> <span class="hint">(free)</span></summary><ol class="hint" style="padding-left:18px;line-height:1.8"><li>Open <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener">Google Cloud Console</a>, create a project and <b>Enable</b> “YouTube Data API v3”.</li><li>APIs &amp; Services → <b>OAuth consent screen</b>: type External, add yourself under <b>Test users</b>. (Testing mode is fine; Google asks you to sign in again every 7 days unless you press <b>Publish app</b>.)</li><li><b>Credentials → Create credentials → OAuth client ID</b> → Web application → Authorized redirect URI: <code>${esc(red)}</code></li><li>Paste the Client ID and secret below.</li></ol>
    <div class="grid g2" style="gap:8px"><div class="field"><label>Client ID</label><input type="text" id="so-ytid" value="${esc(Y.clientId)}"></div><div class="field"><label>Client secret</label><input type="password" id="so-ytsec" placeholder="${Y.hasSecret ? '•••••••• (saved)' : ''}" autocomplete="off"></div></div>
    <div class="field"><label>This desk's secure address (https)</label><input type="text" id="so-ytpub" value="${esc(Y.publicUrl || (location.protocol === 'https:' ? location.origin : ''))}"></div><button class="btn" id="so-ytsave">Save</button></details>`;
  const on = (id, fn) => { const e = $(id); if (e) e.onclick = fn; };
  on('#so-ytsave', async () => { try { await api('/social/yt', { method: 'PUT', body: { clientId: $('#so-ytid').value, clientSecret: $('#so-ytsec').value, publicUrl: $('#so-ytpub').value } }); toast('Saved'); soYt(); } catch (e) { toast(e.message, true); } });
  on('#so-ytgo', async () => { try { const r = await api('/social/yt/login', { method: 'POST', body: {} }); const w = window.open(r.url, 'ytlogin', 'width=620,height=720'); if (!w) location.href = r.url; } catch (e) { toast(e.message, true); } });
  on('#so-ytx', async () => { if (!await gconfirm('Disconnect YouTube?')) return; try { await api('/social/yt/disconnect', { method: 'POST', body: {} }); SO = await api('/social'); soConnect(); } catch (e) { toast(e.message, true); } });
}
window.addEventListener('message', async e => { if (e.origin !== location.origin || !e.data || e.data.yt === undefined) return; if (!e.data.yt) { toast('Google sign-in did not finish', true); return; } try { SO = await api('/social'); } catch { } if ($('#so-yt')) soConnect(); });


// ---------- TikTok API settings ----------
async function soTt() {
  const host = $('#so-tt'); if (!host) return; let T; try { T = await api('/social/tt'); } catch (e) { host.innerHTML = `<div class="notice">${esc(e.message)}</div>`; return; }
  const red = T.redirect || (location.origin + '/api/social/tt/callback'), ready = T.clientKey && T.hasSecret && T.redirect;
  host.innerHTML = `<div class="h3">TikTok: API settings &amp; sign-in</div>` + (T.connected
    ? `<div class="hint"><span class="pulse"></span> Connected to <b>${esc(T.name || 'TikTok')}</b>. Videos and picture posts you send to TikTok go out from this desk. The TikTok row under Platforms is set to “Posted by this desk through the TikTok API”.</div>
       <div class="row" style="gap:8px;margin-top:8px"><button class="btn" id="so-ttest">Test connection</button><button class="btn" id="so-ttgo">Sign in again</button><button class="btn ghost danger" id="so-ttx">Disconnect</button></div>`
    : `<div class="hint" style="margin-bottom:8px">Enter your TikTok app's <b>Client key</b> and <b>Client secret</b> below (once), then press <b>Continue with TikTok</b>.</div><button class="btn primary" id="so-ttgo" ${ready ? '' : 'disabled'}>Continue with TikTok</button>`)
    + `<div class="grid g2" style="gap:8px;margin-top:12px"><div class="field"><label>Who can see posts</label><select id="so-ttpriv">${Object.entries(T.privacyOptions).map(([k, l]) => `<option value="${k}" ${T.privacy === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
      <div class="field"><label>How to send</label><select id="so-ttdraft"><option value="0" ${T.draft ? '' : 'selected'}>Publish directly</option><option value="1" ${T.draft ? 'selected' : ''}>Send to my TikTok app as a draft (finish and add music there)</option></select></div></div>
    <details style="margin-top:8px" ${T.clientKey && T.hasSecret ? '' : 'open'}><summary style="cursor:pointer"><b>TikTok app setup</b> <span class="hint">(free)</span></summary>
    <ol class="hint" style="padding-left:18px;line-height:1.8"><li>Open <a href="https://developers.tiktok.com/apps" target="_blank" rel="noopener">developers.tiktok.com/apps</a> → <b>Connect an app</b> (create one).</li>
    <li>Add the products <b>Login Kit</b> and <b>Content Posting API</b> (turn on <b>Direct Post</b>). Scopes: <code>${esc(T.scopes.join(', '))}</code>.</li>
    <li>Login Kit → <b>Redirect URI</b>: <code>${esc(red)}</code></li>
    <li>Content Posting API → <b>URL properties</b>: verify your shop's address (the site that hosts your product videos / pictures), because TikTok pulls the file from that address.</li>
    <li>Copy the <b>Client key</b> and <b>Client secret</b> into the boxes below. Add your own TikTok account under <b>Sandbox → Target users</b> to test. Until TikTok approves (audits) your app, every post is private (“Only me”).</li></ol>
    <div class="grid g2" style="gap:8px"><div class="field"><label>Client key</label><input type="text" id="so-ttkey" value="${esc(T.clientKey)}" autocomplete="off"></div><div class="field"><label>Client secret</label><input type="password" id="so-ttsec" placeholder="${T.hasSecret ? '•••••••• (saved, leave blank to keep)' : ''}" autocomplete="off"></div></div>
    <div class="field"><label>This desk's secure address (https)</label><input type="text" id="so-ttpub" value="${esc(T.publicUrl || (location.protocol === 'https:' ? location.origin : ''))}" placeholder="https://desk.your-company.com"></div></details>
    <div style="margin-top:8px"><button class="btn" id="so-ttsave">Save TikTok settings</button></div>`;
  const on = (id, fn) => { const e = $(id); if (e) e.onclick = fn; };
  on('#so-ttsave', async () => { try { await api('/social/tt', { method: 'PUT', body: { clientKey: $('#so-ttkey').value, clientSecret: $('#so-ttsec').value, publicUrl: $('#so-ttpub').value, privacy: $('#so-ttpriv').value, draft: $('#so-ttdraft').value === '1' } }); toast('Saved'); soTt(); } catch (e) { toast(e.message, true); } });
  on('#so-ttgo', async () => { try { await api('/social/tt', { method: 'PUT', body: { clientKey: $('#so-ttkey') ? $('#so-ttkey').value : undefined, clientSecret: $('#so-ttsec') ? $('#so-ttsec').value : undefined, publicUrl: $('#so-ttpub') ? $('#so-ttpub').value : undefined } }); const r = await api('/social/tt/login', { method: 'POST', body: {} }); const w = window.open(r.url, 'ttlogin', 'width=620,height=720'); if (!w) location.href = r.url; } catch (e) { toast(e.message, true); } });
  on('#so-ttest', async () => { try { const r = await api('/social/tt/test', { method: 'POST', body: {} }); toast('TikTok works: ' + (r.name || 'connected')); } catch (e) { toast(e.message, true); } });
  on('#so-ttx', async () => { if (!await gconfirm('Disconnect TikTok?')) return; try { await api('/social/tt/disconnect', { method: 'POST', body: {} }); SO = await api('/social'); soConnect(); } catch (e) { toast(e.message, true); } });
}
window.addEventListener('message', async e => { if (e.origin !== location.origin || !e.data || e.data.tt === undefined) return; if (!e.data.tt) { toast('TikTok sign-in did not finish', true); return; } try { SO = await api('/social'); } catch { } if ($('#so-tt')) soConnect(); });

// ---------- Snapchat API settings ----------
async function soSc() {
  const host = $('#so-sc'); if (!host) return; let C; try { C = await api('/social/sc'); } catch (e) { host.innerHTML = `<div class="notice">${esc(e.message)}</div>`; return; }
  const red = C.redirect || (location.origin + '/api/social/sc/callback'), ready = C.clientId && C.hasSecret && C.redirect;
  host.innerHTML = `<div class="h3">Snapchat: API settings &amp; sign-in</div>` + (C.connected
    ? `<div class="hint"><span class="pulse"></span> Connected to <b>${esc(C.name || 'Snapchat')}</b>. The login is saved and refreshes itself.</div><div class="row" style="gap:8px;margin-top:8px"><button class="btn" id="so-sctest">Test connection</button><button class="btn" id="so-scgo">Sign in again</button><button class="btn ghost danger" id="so-scx">Disconnect</button></div>`
    : `<div class="hint" style="margin-bottom:8px">Enter your Snapchat app's <b>Client ID</b> and <b>Client secret</b> below (once), then press <b>Continue with Snapchat</b>.</div><button class="btn primary" id="so-scgo" ${ready ? '' : 'disabled'}>Continue with Snapchat</button>`)
    + `<div class="notice" style="margin-top:10px">Snapchat does not give normal accounts an open “post to Spotlight / Stories” API (only Snap-approved partners get it). Until your app has that access, Snapchat posts from this desk go through your <b>webhook</b> (Zapier / Make / n8n) or <b>by hand</b> (copy + open Snapchat); set that under Platforms &amp; automation. The sign-in here keeps the API login ready and checks that your Snap app works.</div>
    <div class="grid g2" style="gap:8px;margin-top:12px"><div class="field"><label>Access to ask for</label><select id="so-scscope"><option value="marketing" ${C.scope === 'marketing' ? 'selected' : ''}>Marketing API (ads &amp; accounts)</option><option value="profile" ${C.scope === 'profile' ? 'selected' : ''}>Public Profile API (needs Snap approval)</option><option value="both" ${C.scope === 'both' ? 'selected' : ''}>Both</option></select></div>
      <div class="field"><label>Public profile ID <span class="hint">(optional)</span></label><input type="text" id="so-scpid" value="${esc(C.profileId)}" autocomplete="off"></div></div>
    <details style="margin-top:8px" ${C.clientId && C.hasSecret ? '' : 'open'}><summary style="cursor:pointer"><b>Snapchat app setup</b> <span class="hint">(free)</span></summary>
    <ol class="hint" style="padding-left:18px;line-height:1.8"><li>Open <a href="https://business.snapchat.com/" target="_blank" rel="noopener">business.snapchat.com</a> → Business Details → <b>OAuth Apps</b> → <b>New OAuth App</b> (for the Public Profile API, apply at <a href="https://developers.snap.com/" target="_blank" rel="noopener">developers.snap.com</a>).</li>
    <li><b>Redirect URI</b>: <code>${esc(red)}</code></li>
    <li>Copy the <b>Client ID</b> and <b>Client secret</b> (the secret is shown only once) into the boxes below.</li></ol>
    <div class="grid g2" style="gap:8px"><div class="field"><label>Client ID</label><input type="text" id="so-scid" value="${esc(C.clientId)}" autocomplete="off"></div><div class="field"><label>Client secret</label><input type="password" id="so-scsec" placeholder="${C.hasSecret ? '•••••••• (saved, leave blank to keep)' : ''}" autocomplete="off"></div></div>
    <div class="field"><label>This desk's secure address (https)</label><input type="text" id="so-scpub" value="${esc(C.publicUrl || (location.protocol === 'https:' ? location.origin : ''))}" placeholder="https://desk.your-company.com"></div></details>
    <div style="margin-top:8px"><button class="btn" id="so-scsave">Save Snapchat settings</button></div>`;
  const on = (id, fn) => { const e = $(id); if (e) e.onclick = fn; }, body = () => ({ clientId: $('#so-scid') ? $('#so-scid').value : undefined, clientSecret: $('#so-scsec') ? $('#so-scsec').value : undefined, publicUrl: $('#so-scpub') ? $('#so-scpub').value : undefined, scope: $('#so-scscope').value, profileId: $('#so-scpid').value });
  on('#so-scsave', async () => { try { await api('/social/sc', { method: 'PUT', body: body() }); toast('Saved'); soSc(); } catch (e) { toast(e.message, true); } });
  on('#so-scgo', async () => { try { await api('/social/sc', { method: 'PUT', body: body() }); const r = await api('/social/sc/login', { method: 'POST', body: {} }); const w = window.open(r.url, 'sclogin', 'width=620,height=720'); if (!w) location.href = r.url; } catch (e) { toast(e.message, true); } });
  on('#so-sctest', async () => { try { const r = await api('/social/sc/test', { method: 'POST', body: {} }); toast('Snapchat works: ' + (r.name || 'connected')); } catch (e) { toast(e.message, true); } });
  on('#so-scx', async () => { if (!await gconfirm('Disconnect Snapchat?')) return; try { await api('/social/sc/disconnect', { method: 'POST', body: {} }); SO = await api('/social'); soConnect(); } catch (e) { toast(e.message, true); } });
}
window.addEventListener('message', async e => { if (e.origin !== location.origin || !e.data || e.data.sc === undefined) return; if (!e.data.sc) { toast('Snapchat sign-in did not finish', true); return; } try { SO = await api('/social'); } catch { } if ($('#so-sc')) soConnect(); });

// ---------- Flow AI video prompts (made from the product's own data) ----------
const SO_FLOW_URL = 'https://labs.google/fx/tools/flow';
let SOFlow = null, SOFlowOpen = false, SOFlowStyle = 'premium', SOFlowW = { provider: '', country: '', interest: '' }, SOFlowAI = false;
async function soFlow(reload, useAI) {
  if (useAI !== undefined) SOFlowAI = !!useAI; if (!SOFlowW.country && SO.auto && SO.auto.country) SOFlowW.country = SO.auto.country; if (!SOFlowW.interest && SO.auto && SO.auto.interest) SOFlowW.interest = SO.auto.interest;
  const host = $('#so-flow'); if (!host || !SOCur) return; const id = SOCur.id;
  if (reload || !SOFlow || SOFlow.product.id !== id) { SOFlow = null; if (SOFlowOpen) { host.innerHTML = `<div class="card pad" style="margin-top:12px"><div class="hint">${SOFlowAI ? 'Asking ' + SO_PROV[SOFlowW.provider] + ' for trending prompts' + (SOFlowW.country ? ' in ' + esc(SOFlowW.country) : '') + '… (10–40 seconds)' : 'Writing video prompts from this product’s data…'}</div></div>`; try { SOFlow = SOFlowAI ? await api(`/social/flow-ai/${id}`, { method: 'POST', body: { style: SOFlowStyle, ...SOFlowW } }) : await api(`/social/flow/${id}?style=${SOFlowStyle}`); } catch (e) { SOFlowAI = false; host.innerHTML = `<div class="notice" style="margin-top:12px">${esc(e.message)} <button class="btn sm" id="so-flowback">Show the template prompts</button></div>`; $('#so-flowback').onclick = () => soFlow(true, false); return; } if (!SOCur || SOCur.id !== id) return; } }
  const F = SOFlow, img = SOCur.image || (SOPack && SOPack.images && SOPack.images[0]) || '';
  let h = `<div class="card pad" style="margin-top:12px"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><div class="h3" style="margin:0;flex:1">🎬 Flow AI video prompts <span class="hint">(made from this product’s data)</span></div><button class="btn sm" id="so-flowtg">${SOFlowOpen ? 'Hide' : 'Show prompts'}</button></div>`;
  if (SOFlowOpen && F) {
    h += `<div class="hint" style="margin:8px 0">Detected as <b>${esc(F.product.kind)}</b>${F.product.keyword ? ` · keyword <b>${esc(F.product.keyword)}</b>` : ''}. Copy a prompt → open Flow → upload the product picture as the reference → generate → add the finished video under <i>Pictures &amp; video</i> below to post it.</div>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:10px"><select id="so-flowst">${Object.entries(F.styles).map(([k, l]) => `<option value="${k}" ${F.style === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
      <a class="btn sm primary" href="${SO_FLOW_URL}" target="_blank" rel="noopener">Open Google Flow</a>${img ? `<a class="btn sm" href="${esc(img)}" target="_blank" rel="noopener" download>Open product picture</a>` : ''}<button class="btn sm ghost" id="so-flowall">Copy all prompts</button><a class="btn sm ghost" href="/api/social/flow-all.csv?style=${F.style}&token=${encodeURIComponent(S.token)}">Download prompts for ALL products (CSV)</a></div>`;
    h += `<div style="border:1px solid var(--line);border-radius:10px;padding:10px;margin-bottom:8px"><div class="h3" style="margin:0 0 6px">✨ Trending prompts for a country &amp; interest <span class="hint">(written by an AI)</span></div>
      <div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end"><div class="field"><label>Write with</label><select id="so-fwr" style="width:auto"><option value="" ${!SOFlowW.provider ? 'selected' : ''}>Built-in template (free)</option><option value="anthropic" ${SOFlowW.provider === 'anthropic' ? 'selected' : ''}>Claude</option><option value="gemini" ${SOFlowW.provider === 'gemini' ? 'selected' : ''}>Gemini (free tier)</option></select></div>
        <div class="field"><label>Country</label><select id="so-fct" style="width:auto">${soCountryOpts(SOFlowW.country)}</select></div>
        <div class="field" style="flex:1;min-width:180px"><label>Interest / niche</label><input type="text" id="so-fin" value="${esc(SOFlowW.interest)}" placeholder="for example: men's jewelry, gifts" style="width:100%"></div>
        <button class="btn primary sm" id="so-fgo" ${SOFlowW.provider ? '' : 'disabled'}>Write trending prompts</button></div>
      <div id="so-fkey">${SOFlowW.provider ? soKeyBox(SOFlowW.provider, 'so-fkin') : ''}</div>
      <div class="hint" style="margin-top:6px">${F.ai ? `Written by <b>${SO_PROV[F.ai.provider]}</b>${F.ai.country ? ' for <b>' + esc(F.ai.country) + '</b>' : ''}${F.ai.interest ? ' · <b>' + esc(F.ai.interest) + '</b>' : ''}${F.ai.tags.length ? ' · using today’s tags ' + esc(F.ai.tags.slice(0, 5).join(' ')) : ''}. The template prompts follow below them.` : 'Pick Claude or Gemini, a country and an interest: the AI writes video prompts in the styles that are popular with people there. It works from what it knows of current trends (it has no live feed), so check each idea before you use it.'}</div></div>`;
    h += F.prompts.map((p, i) => `<div style="border-top:1px solid var(--line);padding:10px 0"><div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><b style="flex:1">${i + 1}. ${esc(p.title)}</b>${p.ai ? '<span class="pill green">AI</span>' : ''}<span class="pill">${esc(p.aspect)}</span><span class="pill">${p.seconds}s</span></div><div class="hint" style="margin:2px 0 6px">${p.trend ? `Trend: <b>${esc(p.trend)}</b> · ` : ''}Best for: ${esc(p.where)} · ${p.chars} characters</div>
      <textarea data-fp="${i}" rows="${Math.min(14, 6 + Math.floor(p.chars / 260))}" style="width:100%">${esc(p.prompt)}</textarea><div class="row" style="gap:6px;margin-top:6px"><button class="btn sm" data-fc="${i}">Copy prompt</button><a class="btn sm ghost" href="${SO_FLOW_URL}" target="_blank" rel="noopener">Open Flow</a></div></div>`).join('');
    h += `<div style="border-top:1px solid var(--line);padding:10px 0"><div class="hint"><b>Voice-over line</b> (add in your editor / Flow audio): ${esc(F.voiceover)}</div><div class="hint" style="margin-top:4px"><b>Caption:</b> ${esc(F.caption)}</div><ul class="hint" style="padding-left:18px;line-height:1.7;margin-top:8px">${F.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
  }
  host.innerHTML = h + '</div>';
  $('#so-flowtg').onclick = () => { SOFlowOpen = !SOFlowOpen; soFlow(); };
  if (SOFlowOpen && F) {
    $('#so-flowst').onchange = e => { SOFlowStyle = e.target.value; soFlow(true, SOFlowAI); };
    const keep = () => { SOFlowW.country = $('#so-fct').value; SOFlowW.interest = $('#so-fin').value.trim(); };
    $('#so-fwr').onchange = e => { keep(); SOFlowW.provider = e.target.value; $('#so-fgo').disabled = !SOFlowW.provider; $('#so-fkey').innerHTML = SOFlowW.provider ? soKeyBox(SOFlowW.provider, 'so-fkin') : ''; if (!SOFlowW.provider && SOFlowAI) soFlow(true, false); };
    $('#so-fct').onchange = keep; $('#so-fin').oninput = keep;
    $('#so-fkey').onclick = async e => { const b = e.target.closest('[data-akey]'); if (b && await soSaveKey(b)) $('#so-fkey').innerHTML = soKeyBox(SOFlowW.provider, 'so-fkin'); };
    $('#so-fgo').onclick = () => { keep(); if (!SOFlowW.provider) return; if (!(SO.aiKeys || {})[SOFlowW.provider]) return toast('Save the ' + SO_PROV[SOFlowW.provider] + ' key first', true); soFlow(true, true); };
    $('#so-flowall').onclick = () => soCopy(F.prompts.map((p, i) => `${i + 1}. ${p.title} (${p.aspect}, ${p.seconds}s)\n${$(`[data-fp="${i}"]`).value}`).join('\n\n'));
    $$('#so-flow [data-fc]').forEach(b => b.onclick = () => soCopy($(`[data-fp="${b.dataset.fc}"]`).value));
  }
}
