/* Social posting → "Anime Studio": a story becomes a finished anime episode, made on YOUR PC's graphics card.
   Plan (cast, locations, camera-directed shots) → character & location sheets → keyframes → animated shots → voices → music →
   titles, subtitles, sound effects, finishing → final film. Everything in the plan can be edited before (and between) the steps. */
let STU = null, SPU = null, STUT = 0, STUDIRTY = false, STUSIG = '';
const STUSTAT = { draft: ['Draft', ''], planned: ['Planned', ''], working: ['Working…', 'amber'], done: ['Finished', 'green'], stopped: ['Stopped', ''], error: ['Error', 'red'] };
const STUCAP = { image: 'pictures', clip: 'animation', voice: 'voices', music: 'music', assemble: 'finishing', anim2d: '2D animation', anim3d: '3D animation (Blender)', motion: 'product video' };
const stuTok = () => 'token=' + encodeURIComponent(S.token), stuF = (id, n) => `/api/social/studio/projects/${id}/file/${n}?${stuTok()}`;
const stuOpt = (list, cur) => list.map(([v, l]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('');

window.soStudio = async function () {
  clearInterval(STUT); SPU = null; STUDIRTY = false; $('#so-pane').innerHTML = '<div class="hint">Loading…</div>';
  try { STU = await api('/social/studio'); } catch (e) { $('#so-pane').innerHTML = `<div class="notice">${esc(e.message)}</div>`; return; }
  stuList();
};
function stuPcBox() {
  const g = STU.gpu, caps = (g.caps || []).map(c => STUCAP[c]).filter(Boolean);
  return `<div class="card pad an-card"><div class="an-step"><span>PC</span> Your PC graphics card</div>
   ${g.online ? `<div style="margin-bottom:6px"><span class="pill green">PC online</span> ${esc(g.worker)}</div><div class="hint">Can make: <b>${caps.join(', ') || 'nothing set up yet'}</b>.${['image', 'clip', 'voice', 'music'].filter(c => !(g.caps || []).includes(c)).length ? ' Anything missing is replaced by a free fallback (Gemini pictures, camera moves on pictures, subtitles only, a simple music pad).' : ''}</div>`
    : `<div style="margin-bottom:6px"><span class="pill">PC offline</span></div><div class="hint">Start ComfyUI and <b>tools/gpu-worker/start-worker.bat</b> on the PC with the graphics card (read README.txt in that folder). Without the PC the studio still works with free fallbacks: Gemini pictures, slow camera moves, subtitles, a music pad.</div>`}
   <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn" id="stu-tok">${g.hasToken ? 'Create a new PC token' : 'Create the PC token'}</button><span class="hint" id="stu-tokv"></span></div>
   <div class="hint" style="margin-top:6px">${STU.ffmpeg ? 'This server has ffmpeg.' : 'This server has no ffmpeg: the final film is finished on your PC.'} ${STU.aiReady ? 'AI planning is ready.' : '<b>No AI key</b> (Settings → AI assistant): the plan will be a simple one you edit yourself.'}</div></div>`;
}
function stuList() {
  const pane = $('#so-pane'), L = STU.projects;
  pane.innerHTML = `<div class="an-hero"><div class="an-hero-t"><div class="an-hero-h">Anime Studio</div><div class="hint">Write a story. The studio plans the shots, draws the characters, animates every shot, adds voices, music, titles and subtitles, and hands you one finished film. The heavy work runs on your PC's graphics card.</div></div><div class="an-pills"><span class="pill">${L.length} episode(s)</span>${STU.gpu.online ? '<span class="pill green">PC online</span>' : '<span class="pill">PC offline</span>'}</div></div>
  <div class="grid g2" style="align-items:start">
   <div class="card pad an-card"><div class="an-step"><span>1</span> New episode</div>
    <div class="card" style="border:2px solid var(--accent,#7c5cff);padding:10px;margin-bottom:10px"><b>🤖 AI Producer (autopilot)</b><div class="hint">Describe what you want in a few words. The AI writes the story, designs the cast, plans the shots, draws, animates, adds voices and music and edits it. It stops after each stage so you can approve (Studio quality is on).</div>
      <textarea id="ap-idea" rows="2" placeholder="e.g. A shy delivery girl discovers her bike can fly; funny and warm, 2 minutes" style="width:100%"></textarea>
      <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><select id="ap-kind"><option value="episode">Anime episode</option><option value="commercial">Animated commercial (needs a product)</option></select><select id="ap-asp"><option value="16:9">Widescreen</option><option value="9:16">Vertical</option></select><input id="ap-min" type="number" min="0" max="40" value="2" style="width:70px" title="Minutes"> min <button class="btn primary" id="ap-go">Start the AI Producer</button></div><div class="hint" id="ap-msg"></div></div>
    <div class="field"><label>Title</label><input id="stn-title" placeholder="The Last Train"></div>
    <div class="field"><label>Story (what happens, who is in it, how it should feel)</label><textarea id="stn-story" rows="7" placeholder="Two friends miss the last train home and decide to walk through the rice fields at night…"></textarea><div class="row" style="gap:6px;margin-top:4px;align-items:center;flex-wrap:wrap"><button class="btn sm" id="stn-ai" type="button">✨ Let AI write the story</button><span class="hint" id="stn-aim">Type a few words (or nothing) and the AI writes the whole story. Replace anything you do not like.</span></div></div>
    <div class="field"><label>What to make</label><select id="stn-mode"><option value="story">Anime episode with a story (optionally promoting a product)</option><option value="product">Product film from my product photo (animated, with promo)</option></select></div>
    <div class="field"><label>Product from your store <span class="hint">(optional for a story, needed for a product film)</span></label><input id="stn-pq" placeholder="Search products…"><div id="stn-pl" class="mot-prods" style="max-height:150px"></div><div class="hint" id="stn-ps">No product selected.</div></div>
    <div class="row" style="gap:10px;flex-wrap:wrap"><div class="field" style="flex:1;min-width:130px"><label>Brand</label><input id="stn-pb" placeholder="A.H. Enterprises"></div><div class="field" style="flex:1;min-width:130px"><label>WhatsApp / phone</label><input id="stn-pph"></div><div class="field" style="flex:1;min-width:130px"><label>Website</label><input id="stn-pu"></div><div class="field" style="flex:1;min-width:130px"><label>Call to action</label><input id="stn-pc" placeholder="Order today"></div></div>
    <div class="field"><label>Animation engine</label><select id="stn-eng"><option value="art">Pictures + AI video (needs ComfyUI video model for movement)</option><option value="2d">2D cutout animation (built in, drawn by Chrome on your PC)</option><option value="3d">3D cartoon animation (Blender on your PC)</option></select><div class="hint">2D and 3D draw their own characters and places from the AI's cast design: no picture AI, no credit, real movement (walk, wave, talk, blink, emotions, camera).</div></div>
    <div class="field"><label>Look</label><div class="an-looks">${STU.looks.map(l => `<button type="button" class="an-look ${l.key === '2d-anime' ? 'on' : ''}" data-k="${l.key}"><span class="an-sw an-sw-${l.key}"></span><b>${esc(l.label)}</b><small>${esc(l.note)}</small></button>`).join('')}</div></div>
    <div class="row" style="gap:10px;flex-wrap:wrap"><div class="field" style="flex:1;min-width:150px"><label>Format</label><select id="stn-asp"><option value="16:9">Widescreen 16:9 (YouTube)</option><option value="9:16">Vertical 9:16 (Reels, Shorts, TikTok)</option></select></div>
     <div class="field" style="min-width:170px"><label>Length of the episode</label><select id="stn-min"><option value="0">Short: set by the shots number</option><option value="5">About 5 minutes</option><option value="10">About 10 minutes</option><option value="20">About 20 minutes</option><option value="30">About 30 minutes</option><option value="40">About 40 minutes</option></select></div>
     <div class="field" style="width:100px"><label>Shots</label><input id="stn-shots" type="number" min="3" max="400" value="8"></div>
     <div class="field" style="flex:1;min-width:130px"><label>Language of the voices</label><input id="stn-lang" value="English"></div></div>
    <button class="btn primary" id="stn-go">Create and plan the episode</button><div class="field" style="margin-top:8px"><label class="row" style="gap:6px;align-items:center"><input type="checkbox" id="stn-auto"> <b>Build it by itself over the week</b> (free daily credit only)</label>
     <div class="hint">Every day it does what the free daily AI allowance and your PC allow (story chapters, pictures, voices, music) and waits when the allowance is used up. From <select id="stn-fd"><option value="5">Friday</option><option value="6" selected>Saturday</option><option value="7">Sunday</option></select> it puts the finished episode together. The desk must stay online; your PC worker should be on for pictures.</div></div>
    <div class="hint" id="stn-est" style="margin-top:8px"></div><div class="hint" id="stn-msg" style="margin-top:8px"></div></div>
   ${stuPcBox()}</div>
  <div class="card pad an-card" style="margin-top:14px"><div class="an-step"><span>2</span> Your episodes</div>
   ${L.length ? L.map(p => { const s = STUSTAT[p.status] || ['', '']; return `<div class="row stu-row" data-id="${p.id}" style="gap:10px;align-items:center;padding:10px 4px;border-top:1px solid var(--line,#e2e8f0);cursor:pointer"><div style="flex:1;min-width:0"><b>${esc(p.title)}</b><div class="hint">${p.shots} shots · ${new Date(p.createdAt).toLocaleDateString()}${p.step ? ' · ' + esc(p.step) + ' ' + p.pct + '%' : ''}</div></div><span class="pill ${s[1]}">${s[0]}</span>${p.auto ? '<span class="pill amber">weekly engine</span>' : ''}${p.final ? '<span class="pill green">film ready</span>' : ''}<button class="btn sm stu-del" data-id="${p.id}">Delete</button></div>`; }).join('') : '<div class="hint">No episodes yet. Create the first one on the left.</div>'}</div>`;
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem('wd_stu_' + k) || ''; localStorage.setItem('wd_stu_' + k, v); } catch { return ''; } }; let SPID = '', SPN = '';
  [['pb', 'brand'], ['pph', 'phone'], ['pu', 'url'], ['pc', 'cta']].forEach(([i, k]) => { $('#stn-' + i).value = LS(k); });
  const est = () => { const m = +$('#stn-min').value, n = m ? Math.round(m * 60 / 7) : +$('#stn-shots').value, mode = $('#stn-mode').value; $('#stn-est').innerHTML = mode === 'product' ? 'A product film is about 40 seconds: the photo is animated on your PC (if it has a video model) or moved with the camera, then music, voice and your contact details.' : `${n} shots ≈ ${m || Math.round(n * 7 / 60)} min. On the PC: about ${Math.round(n * 1.5 / 60 * 10) / 10}+ hours for pictures (free) and ${m ? 'only the key shots are animated (about ' + Math.max(5, Math.round(n / 5)) + ' clips, roughly ' + Math.round(Math.max(5, Math.round(n / 5)) * 5 / 60 * 10) / 10 + ' hours)' : 'every shot is animated (a few minutes each)'}. Without a video model the pictures move with the camera instead. Planning is chaptered and may take several minutes.`; };
  ['stn-min', 'stn-shots', 'stn-mode'].forEach(i => $('#' + i).onchange = est); est();
  const pq = async () => { try { const r = await api('/social/products?limit=30&q=' + encodeURIComponent($('#stn-pq').value)); $('#stn-pl').innerHTML = r.products.map(p => `<label class="mot-p"><input type="radio" name="stn-pr" data-id="${esc(p.id)}" data-n="${esc(p.name)}" ${String(p.id) === SPID ? 'checked' : ''}>${p.image ? `<img loading="lazy" src="${esc(p.image)}" alt="">` : ''}<span>${esc(p.name)}</span></label>`).join('') || '<div class="hint">No products (connect the shop first).</div>'; $$('#stn-pl input').forEach(c => c.onchange = () => { SPID = c.dataset.id; SPN = c.dataset.n; $('#stn-ps').textContent = 'Selected: ' + SPN; }); } catch (e) { $('#stn-pl').textContent = e.message; } };
  $('#ap-go').onclick = async () => { const b = $('#ap-go'); b.disabled = true; $('#ap-msg').textContent = 'The AI is writing the story and planning… (about a minute)'; try { const v = await api('/social/studio/autopilot', { method: 'POST', body: { idea: $('#ap-idea').value, kind: $('#ap-kind').value, aspect: $('#ap-asp').value, minutes: +$('#ap-min').value, shots: Math.max(6, Math.min(20, Math.round((+$('#ap-min').value || 1) * 6))) } }); stuOpen(v.id); } catch (e) { $('#ap-msg').textContent = e.message; } b.disabled = false; };
  $('#stn-ai').onclick = async () => { const b = $('#stn-ai'); b.disabled = true; $('#stn-aim').textContent = 'The AI is writing…'; try { const r = await api('/social/studio/story', { method: 'POST', body: { idea: ($('#stn-title').value + '. ' + $('#stn-story').value).trim(), lang: $('#stn-lang').value, minutes: +$('#stn-min').value, productId: typeof SPID !== 'undefined' ? SPID : '', brand: $('#stn-pb').value } }); $('#stn-story').value = r.story; $('#stn-aim').textContent = 'Done. Read it, change what you like, then create the project.'; } catch (e) { $('#stn-aim').textContent = e.message; } b.disabled = false; };
  let pqt; $('#stn-pq').oninput = () => { clearTimeout(pqt); pqt = setTimeout(pq, 300); }; pq();
  let look = '2d-anime'; $$('.an-look', pane).forEach(b => b.onclick = () => { look = b.dataset.k; $$('.an-look', pane).forEach(x => x.classList.toggle('on', x === b)); });
  $('#stn-go').onclick = async () => {
    const b = $('#stn-go'); b.disabled = true; $('#stn-msg').textContent = 'Creating…';
    try {
      const p = await api('/social/studio/projects', { method: 'POST', body: { title: $('#stn-title').value, story: $('#stn-story').value, look, aspect: $('#stn-asp').value, shots: +$('#stn-shots').value, minutes: +$('#stn-min').value, lang: $('#stn-lang').value, mode: $('#stn-mode').value, engine: $('#stn-eng').value, productId: SPID, motion: +$('#stn-min').value ? 'key' : 'auto', auto: { on: $('#stn-auto').checked, finishDay: +$('#stn-fd').value }, promo: { brand: $('#stn-pb').value, phone: $('#stn-pph').value, url: $('#stn-pu').value, cta: $('#stn-pc').value } } });
      [['pb', 'brand'], ['pph', 'phone'], ['pu', 'url'], ['pc', 'cta']].forEach(([i, k]) => LS(k, $('#stn-' + i).value));
      $('#stn-msg').textContent = +$('#stn-min').value > 3 ? 'Planning chapter by chapter with the AI (several minutes, keep this page open)…' : 'Planning the shots with the AI (about a minute)…'; await api(`/social/studio/projects/${p.id}/plan`, { method: 'POST', body: {} }); toast('Plan ready'); stuOpen(p.id);
    } catch (e) { $('#stn-msg').innerHTML = `<b style="color:var(--red)">${esc(e.message)}</b>`; b.disabled = false; }
  };
  $$('.stu-row', pane).forEach(r => r.onclick = e => { if (e.target.closest('.stu-del')) return; stuOpen(r.dataset.id); });
  $$('.stu-del', pane).forEach(b => b.onclick = async () => { if (!confirm('Delete this episode and all its files?')) return; try { await api('/social/studio/projects/' + b.dataset.id, { method: 'DELETE' }); STU = await api('/social/studio'); stuList(); } catch (e) { toast(e.message, true); } });
  stuTokBtn();
}
function stuTokBtn() { const b = $('#stu-tok'); if (b) b.onclick = async () => { if (!confirm('A new token replaces the old one: the worker on the PC must get the new token.')) return; try { const r = await api('/social/anime/gpu-token', { method: 'POST', body: {} }); $('#stu-tokv').innerHTML = `Token (shown once): <code style="user-select:all">${esc(r.token)}</code> → put it in worker.config.json on the PC.`; } catch (e) { toast(e.message, true); } }; }

// ---------- one episode ----------
async function stuOpen(id) {
  clearInterval(STUT); STUDIRTY = false; $('#so-pane').innerHTML = '<div class="hint">Loading…</div>';
  try { SPU = await api('/social/studio/projects/' + id); STU = await api('/social/studio'); } catch (e) { toast(e.message, true); return soStudio(); }
  stuDraw();
}
function stuDraw() {
  const p = SPU, pane = $('#so-pane'), pl = p.plan, s = STUSTAT[p.status] || ['', ''], on = p.working;
  pane.innerHTML = `<div class="row" style="gap:10px;align-items:center;margin-bottom:10px;flex-wrap:wrap"><button class="btn" id="stp-back">← All episodes</button><div style="flex:1;font-size:19px;font-weight:700">${esc(p.title)}</div><span class="pill ${s[1]}" id="stp-pill">${s[0]}</span>${STU.gpu.online ? '<span class="pill green">PC online</span>' : '<span class="pill">PC offline</span>'}</div>
  <div class="card pad an-card" id="stp-prog"></div>
  <div class="card pad an-card" style="margin-top:12px"><div class="an-step"><span>⏱</span> Weekly engine</div>
   <label class="row" style="gap:6px;align-items:center"><input type="checkbox" id="stp-auto" ${p.autoView && p.autoView.on ? 'checked' : ''}> Build this episode by itself, a little every day, using only the free daily allowance</label>
   <div class="row" style="gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap"><span class="hint">Put the finished episode together from</span><select id="stp-fd">${stuOpt([['5', 'Friday'], ['6', 'Saturday'], ['7', 'Sunday']], String((p.autoView || {}).finishDay || 6))}</select><button class="btn sm" id="stp-autosave" ${on ? 'disabled' : ''}>Save</button></div>
   <div class="hint" style="margin-top:6px">${p.autoView && p.autoView.on ? (p.autoView.pausedUntil > Date.now() ? 'Waiting until ' + new Date(p.autoView.pausedUntil).toLocaleString() + ' (allowance used up or PC not ready). ' : p.final ? 'Done. ' : on ? 'Working now. ' : 'Checks every 5 minutes. ') + 'Progress (sheets/keys-clips-voices/music/shots/chapters): ' + esc(p.autoView.progress) : 'Off.'} Everything made so far is kept, so nothing is paid twice.</div></div>
  <div class="card pad an-card" style="margin-top:12px"><div class="an-step"><span>1</span> Story &amp; settings</div>
   <div class="field"><label>Story</label><textarea id="stp-story" rows="5">${esc(p.story)}</textarea></div>
   <div class="row" style="gap:10px;flex-wrap:wrap">
    <div class="field" style="min-width:170px;flex:1"><label>Look</label><select id="stp-look">${stuOpt(STU.looks.map(l => [l.key, l.label]), p.look)}</select></div>
    <div class="field" style="min-width:150px;flex:1"><label>Format</label><select id="stp-asp">${stuOpt([['16:9', 'Widescreen 16:9'], ['9:16', 'Vertical 9:16']], p.aspect)}</select></div>
    <div class="field" style="width:100px"><label>Shots (plan)</label><input id="stp-shots" type="number" min="3" max="400" value="${p.shots}"></div>
    <div class="field" style="min-width:130px;flex:1"><label>Voice language</label><input id="stp-lang" value="${esc(p.lang)}"></div></div>
   <details class="an-adv" style="margin-top:6px"><summary><b>Engines &amp; finishing</b> (leave on Automatic if unsure)</summary><div class="grid g2" style="margin-top:10px">
    <div class="field"><label>Animation engine</label><select id="stp-eng">${stuOpt([['art', 'Pictures + AI video'], ['2d', '2D cutout animation (PC with Chrome)'], ['3d', '3D cartoon animation (PC with Blender)']], p.engine || 'art')}</select></div>
    <div class="field" style="flex-basis:100%"><label>Engine for pictures and animation</label><div class="row" style="gap:6px;flex-wrap:wrap"><select id="stp-cloud"><option value="" ${p.cloud ? '' : 'selected'}>FREE: my PC graphics card / Gemini free key</option><option value="fal" ${p.cloud === 'fal' ? 'selected' : ''}>PAID: Fal.ai cloud (GPT Image + Happy WAN)</option></select><input id="stp-fkey" type="password" placeholder="Fal key (leave empty to keep the saved one)" style="min-width:210px" autocomplete="off"><input id="stp-fcap" type="number" min="2" max="500" value="${p.falCap || 40}" style="width:70px" title="Most Fal calls this project may use"></div><div class="hint">PAID = every picture and every animated shot is charged to YOUR fal.ai account (nothing is free). The number is a safety limit: the project stops after that many Fal calls${p.falUsed ? ` (used so far: ${p.falUsed})` : ''}. The key is stored on the server and never shown again.</div></div>
    <div class="field"><label>Pictures</label><select id="stp-images">${stuOpt([['auto', 'Automatic (PC if it can, else Gemini)'], ['pc', 'My PC graphics card'], ['gemini', 'Gemini (free key)']], p.images)}</select></div>
    <div class="field"><label>Animation</label><select id="stp-motion">${stuOpt([['key', 'Smart: AI video only for action shots, camera moves for the rest (recommended)'], ['auto', 'Automatic (PC video if available)'], ['pc', 'My PC graphics card (video model)'], ['stills', 'No video: slow camera moves on the pictures (fast, free)']], p.motion)}</select></div>
    <div class="field"><label>Music</label><select id="stp-music">${stuOpt([['auto', 'Automatic (PC music, else a simple pad)'], ['pc', 'My PC (music generator)'], ['synth', 'Simple background pad'], ['none', 'No music']], p.music)}</select></div>
    <div class="field"><label>Final film is finished on</label><select id="stp-finish">${stuOpt([['auto', 'Automatic'], ['pc', 'My PC'], ['server', 'This server']], p.finish)}</select></div>
    <div class="field" style="flex-basis:100%"><label class="row" style="gap:6px"><input type="checkbox" id="stp-pro" ${p.pro ? 'checked' : ''}> <b>Studio quality (slow, best result)</b></label><div class="hint">4 tries for every picture and the AI (Gemini/Claude) picks the best · every shot is animated (2 takes) · 1080p · the work stops after each stage so you can approve it. A long episode can take days on your PC.</div></div>
    <div class="field"><label>Film size</label><select id="stp-q">${stuOpt([['hd', 'HD (1280×720 / 720×1280)'], ['sd', 'Small (854×480 / 480×854)']], p.quality)}</select></div>
    <div class="field"><label>End card text</label><input id="stp-end" value="${esc(p.endText)}"></div>
    <label class="row" style="gap:8px"><input type="checkbox" id="stp-voices" ${p.voices ? 'checked' : ''}> Characters speak (needs a voice command on the PC)</label>
    <label class="row" style="gap:8px"><input type="checkbox" id="stp-subs" ${p.subs ? 'checked' : ''}> Subtitles in the film</label>
    <label class="row" style="gap:8px"><input type="checkbox" id="stp-cards" ${p.titleCards ? 'checked' : ''}> Title card and end card</label></div></details>
   <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn" id="stp-saveset">Save settings</button><button class="btn" id="stp-plan">${pl ? 'Make a NEW plan (replaces the plan below)' : 'Make the plan'}</button></div></div>
  ${pl && pl.shots.length ? '<div class="card pad an-card" style="margin-top:12px" id="stp-review"></div>' : ''}
  ${pl ? stuPlanHtml(p) : '<div class="notice" style="margin-top:12px">No plan yet. Press “Make the plan”.</div>'}
  <div class="card pad an-card" style="margin-top:12px" id="stp-final"></div>
  <details class="an-adv"><summary>Activity log</summary><pre id="stp-log" style="white-space:pre-wrap;font-size:12px;max-height:240px;overflow:auto;margin:10px 0 0"></pre></details>`;
  stuProg(); stuFinal(); stuLog(); stuBind(); stuReview();
  clearInterval(STUT); if (on) STUT = setInterval(stuPoll, 3000);
}
function stuProg() {
  const p = SPU, el = $('#stp-prog'); if (!el) return; const on = p.working, pl = p.plan;
  const STEPS = [['sheets', 'Character &amp; location sheets'], ['keys', 'Keyframe pictures'], ['clips', 'Animation'], ['voices', 'Voices'], ['music', 'Music'], ['finish', 'Final film']];
  el.innerHTML = `<div class="an-step"><span>2</span> Make the episode</div>
   ${p.gate && !on ? `<div class="card" style="border:2px solid var(--accent,#7c5cff);padding:10px;margin-bottom:8px"><b>Stage finished — your turn.</b><div class="hint">Look at the results below (pictures, takes). Fix or approve what you want, then continue with “${esc((STEPS.find(x => x[0] === p.gate) || [0, p.gate])[1])}”.</div><button class="btn primary" id="stp-cont" style="margin-top:6px">Continue ▶</button></div>` : ''}
   ${on ? `<div style="height:8px;border-radius:6px;background:var(--line,#e2e8f0);overflow:hidden;margin-bottom:8px"><div style="height:100%;width:${Math.max(4, p.pct || 0)}%;background:var(--accent,#4f46e5);transition:width .4s"></div></div>` : ''}
   <div class="${p.status === 'error' ? 'notice' : 'hint'}" style="margin-bottom:8px">${on ? '<b>Working: ' + esc((STEPS.find(x => x[0] === p.step) || [0, p.step || 'planning'])[1].replace(/&amp;/g, '&')) + '</b> – ' : ''}${esc(p.msg || (pl ? 'Check the plan below, then press the big button.' : ''))}</div>
   ${pl ? `<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px"><button class="btn primary" id="stp-all" ${on ? 'disabled' : ''}>Make the whole episode</button>${on ? '<button class="btn" id="stp-stop">Stop</button>' : ''}</div>
   <div class="hint" style="margin-bottom:4px">Or one step at a time (existing results are kept; “redo” makes them again):</div>
   <div class="row" style="gap:6px;flex-wrap:wrap">${STEPS.map(([k, l]) => `<span style="display:inline-flex;gap:2px"><button class="btn sm stp-step" data-s="${k}" ${on ? 'disabled' : ''}>${l}</button><button class="btn sm stp-redo" data-s="${k}" title="Make this step again for everything" ${on ? 'disabled' : ''}>↻</button></span>`).join('')}</div>` : ''}`;
  const ct = $('#stp-cont'); if (ct) ct.onclick = () => stuRun(['sheets', 'keys', 'clips', 'voices', 'music', 'finish'].slice(['sheets', 'keys', 'clips', 'voices', 'music', 'finish'].indexOf(p.gate)));
  const all = $('#stp-all'); if (all) all.onclick = () => stuRun([]); const sp = $('#stp-stop'); if (sp) sp.onclick = async () => { try { SPU = await api(`/social/studio/projects/${SPU.id}/stop`, { method: 'POST', body: {} }); stuProg(); } catch (e) { toast(e.message, true); } };
  $$('.stp-step', el).forEach(b => b.onclick = () => stuRun([b.dataset.s])); $$('.stp-redo', el).forEach(b => b.onclick = () => { if (confirm('Make this step again for all shots? (The old results are replaced.)')) stuRun([b.dataset.s], [b.dataset.s]); });
}
function stuReview() {
  const p = SPU, el = $('#stp-review'); if (!el || !p.plan) return; const sh = p.plan.shots, fs = p.files.shots || [], on = p.working, ok = sh.filter((_, i) => (fs[i] || {}).ok).length, have = sh.filter((_, i) => (fs[i] || {}).key || (fs[i] || {}).clip).length;
  el.innerHTML = `<div class="an-step"><span>✔</span> Review the shots <span class="hint" style="font-weight:400">${have} of ${sh.length} drawn · ${ok} approved</span></div>
   <div class="hint" style="margin-bottom:8px">Look at every shot. Press ↻ on a bad one to draw it again (new random result), tick “OK” on the good ones. Approved shots are never redrawn by “redo all”.</div>
   <div class="row" style="gap:6px;margin:0 0 10px;align-items:flex-start;flex-wrap:wrap"><textarea id="rv-dir" rows="2" style="flex:1;min-width:220px" placeholder="Director's note for the WHOLE film (applies to every shot drawn from now on), e.g. darker mood, rainy city, more emotional faces">${esc(p.directorNote || '')}</textarea><button class="btn sm" id="rv-dirs">Save note</button></div>
   <div class="stu-rev">${sh.map((s, i) => { const f = fs[i] || {}; return `<div class="stu-rv ${f.ok ? 'ok' : ''}" data-i="${i}">
     ${f.prev ? `<video src="${stuF(p.id, f.prev)}?v=${f.prevAt || 0}" controls muted loop preload="metadata" playsinline class="stu-thumb"></video><div class="hint">▶ small preview (not final)</div>` : f.clip ? `<video src="${stuF(p.id, f.clip)}" muted loop preload="metadata" playsinline class="stu-thumb stu-hv"></video>` : f.key ? `<a href="${stuF(p.id, f.key)}" target="_blank"><img class="stu-thumb" src="${stuF(p.id, f.key)}" loading="lazy"></a>` : '<div class="stu-thumb stu-none">no picture yet</div>'}
     <div class="row" style="gap:4px;align-items:center;margin-top:4px;flex-wrap:wrap"><b>${i + 1}</b><label class="row" style="gap:3px"><input type="checkbox" class="rv-ok" data-i="${i}" ${f.ok ? 'checked' : ''}> OK</label>
     <button class="btn sm rv-r" data-s="keys" data-i="${i}" ${on || f.ok ? 'disabled' : ''} title="Draw this picture again">↻ pic</button><button class="btn sm rv-r" data-s="clips" data-i="${i}" ${on || f.ok ? 'disabled' : ''} title="Animate this shot again">↻ move</button></div>
     <details style="margin-top:4px"><summary class="hint" style="cursor:pointer">🎬 Direct this shot${((p.notes || {})[i] || {}).text ? ' ✎' : ''}</summary><textarea class="rv-note" data-i="${i}" rows="2" placeholder="e.g. she looks angry, camera from low angle, rain starts" style="width:100%;margin-top:4px">${esc(((p.notes || {})[i] || {}).text || '')}</textarea><div class="row" style="gap:4px;margin-top:4px;flex-wrap:wrap"><button class="btn sm rv-d" data-m="preview" data-i="${i}" ${on ? 'disabled' : ''}>👁 Preview</button><button class="btn sm primary rv-d" data-m="make" data-i="${i}" ${on ? 'disabled' : ''}>Make it</button></div></details>
     ${(f.cands || []).length > 1 ? `<div class="hint" style="margin-top:4px">${f.pickedBy ? 'AI picked the best of ' : 'Tries: '}${f.cands.length} — click another to use it:</div><div class="row" style="gap:3px;flex-wrap:wrap">${f.cands.map((c, k) => `<img class="rv-c" data-i="${i}" data-n="${c}" src="${stuF(p.id, c)}" loading="lazy" title="Try ${k + 1}" style="width:44px;height:30px;object-fit:cover;border-radius:4px;cursor:pointer;border:2px solid ${c === f.key ? 'var(--accent,#7c5cff)' : 'transparent'}">`).join('')}</div>` : ''}
     ${(f.takes || []).length > 1 ? `<div class="row" style="gap:4px;margin-top:4px;flex-wrap:wrap">${f.takes.map((c, k) => `<button class="btn sm rv-c" data-i="${i}" data-n="${c}" style="${c === f.clip ? 'outline:2px solid var(--accent,#7c5cff)' : ''}">Take ${k + 1}</button>`).join('')}</div>` : ''}
     ${f.keyErr || f.clipErr ? `<div class="hint" style="color:var(--red)">${esc((f.keyErr || f.clipErr).slice(0, 90))}</div>` : ''}</div>`; }).join('')}</div>
   <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn sm" id="rv-redo" ${on ? 'disabled' : ''}>↻ Redo every shot that is not approved</button><button class="btn sm" id="rv-all">Approve all drawn shots</button></div>`;
  $$('.stu-hv', el).forEach(v => { v.onmouseenter = () => v.play().catch(() => {}); v.onmouseleave = () => v.pause(); });
  $$('.rv-ok', el).forEach(c => c.onchange = async () => { try { const r = await api(`/social/studio/projects/${SPU.id}/approve`, { method: 'POST', body: { i: +c.dataset.i, ok: c.checked } }); SPU.files = r.files; stuReview(); } catch (e) { toast(e.message, true); c.checked = !c.checked; } });
  $$('.rv-c', el).forEach(b => b.onclick = async () => { try { SPU = await api(`/social/studio/projects/${SPU.id}/pick`, { method: 'POST', body: { i: +b.dataset.i, name: b.dataset.n } }); stuDraw(); } catch (e) { toast(e.message, true); } });
  $$('.rv-r', el).forEach(b => b.onclick = () => stuRun([b.dataset.s], [b.dataset.s], +b.dataset.i));
  $('#rv-redo', el).onclick = async () => { const todo = sh.map((_, i) => i).filter(i => !(fs[i] || {}).ok); if (!todo.length) return toast('Every shot is approved.'); if (!confirm(`Draw ${todo.length} shot(s) again? Approved shots are kept.`)) return; try { for (const i of todo) { SPU = await api(`/social/studio/projects/${SPU.id}/run`, { method: 'POST', body: { steps: ['keys', 'clips'], force: ['keys', 'clips'], only: i } }); stuDraw(); while ((await api('/social/studio/projects/' + SPU.id)).working) await new Promise(r => setTimeout(r, 2500)); } SPU = await api('/social/studio/projects/' + SPU.id); stuDraw(); } catch (e) { toast(e.message, true); } };
  $('#rv-dirs', el).onclick = async () => { try { const r = await api(`/social/studio/projects/${SPU.id}/director`, { method: 'POST', body: { note: $('#rv-dir', el).value } }); SPU.directorNote = r.directorNote; toast('Saved. Shots you redraw now follow it.'); } catch (e) { toast(e.message, true); } };
  $$('.rv-d', el).forEach(b => b.onclick = async () => { const i = +b.dataset.i, t = $(`.rv-note[data-i="${i}"]`, el).value.trim(); if (!t) return toast('Write what you want changed first.', true); b.disabled = true; try { SPU = await api(`/social/studio/projects/${SPU.id}/direct`, { method: 'POST', body: { i, note: t, mode: b.dataset.m } }); stuDraw(); } catch (e) { toast(e.message, true); b.disabled = false; } });
  $('#rv-all', el).onclick = async () => { try { for (let i = 0; i < sh.length; i++) if (((fs[i] || {}).key || (fs[i] || {}).clip) && !(fs[i] || {}).ok) await api(`/social/studio/projects/${SPU.id}/approve`, { method: 'POST', body: { i, ok: true } }); SPU = await api('/social/studio/projects/' + SPU.id); stuDraw(); } catch (e) { toast(e.message, true); } };
}
function stuFinal() {
  const p = SPU, el = $('#stp-final'); if (!el) return; const f = p.files || {};
  el.innerHTML = `<div class="an-step"><span>3</span> The finished film</div>${f.final ? `<video src="${stuF(p.id, f.final)}&t=${p.finishedAt || 0}" controls preload="metadata" style="width:100%;max-width:${p.aspect === '9:16' ? '340px' : '820px'};border-radius:12px;background:#000"></video>
   <div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><a class="btn primary" href="${stuF(p.id, f.final)}&dl=1" download>Download the film (MP4)</a>${f.srt ? `<a class="btn" href="${stuF(p.id, f.srt)}&dl=1" download>Subtitles (SRT)</a>` : ''}</div>` : '<div class="hint">Not finished yet. When all steps are done the film appears here with a download button.</div>'}`;
}
function stuLog() { const el = $('#stp-log'); if (el) el.textContent = (SPU.log || []).join('\n'); }
async function stuRun(steps, force = [], only) {
  try { if (STUDIRTY) await stuSave(true); SPU = await api(`/social/studio/projects/${SPU.id}/run`, { method: 'POST', body: { steps, force, only } }); stuDraw(); } catch (e) { toast(e.message, true); }
}
async function stuPoll() {
  try {
    const was = SPU.status, files = JSON.stringify(SPU.files), np = await api('/social/studio/projects/' + SPU.id); SPU = { ...SPU, ...np, plan: STUDIRTY ? SPU.plan : np.plan };
    stuProg(); stuLog(); const sig = JSON.stringify(np.files); if (sig !== files) { stuFinal(); stuReview(); (np.plan ? np.plan.shots : []).forEach((_, i) => stuMedia(i)); }
    if (!np.working) { clearInterval(STUT); if (!STUDIRTY) stuDraw(); else { const pi = $('#stp-pill'); if (pi) pi.textContent = (STUSTAT[np.status] || [''])[0]; } }
  } catch (e) { /* the connection may blink; the next tick tries again */ }
}

// ---------- the plan editor ----------
function stuPlanHtml(p) {
  const pl = p.plan, SFXN = STU.sfx, VFXN = STU.vfx;
  return `<div class="card pad an-card" style="margin-top:12px" id="stp-plan-card"><div class="an-step"><span>★</span> The plan <span class="hint" style="font-weight:400">(edit anything, then press Save the plan)</span></div>
   <div class="grid g2"><div class="field"><label>Episode title</label><input id="stpl-title" value="${esc(pl.title)}"></div><div class="field"><label>One-line summary (shown on the title card)</label><input id="stpl-log" value="${esc(pl.logline)}"></div></div>
   <div class="field"><label>Art direction (used in every picture so the whole film looks the same)</label><textarea id="stpl-style" rows="2">${esc(pl.style)}</textarea></div>
   <div class="h3" style="margin:12px 0 6px">Characters</div><div id="stpl-cast">${pl.cast.map((c, i) => `<div class="stc stu-box" data-i="${i}" data-locked="${c.locked ? 1 : 0}" data-design="${esc(JSON.stringify(c.design || {}))}">
     <div class="row" style="gap:8px;flex-wrap:wrap"><input class="c-n" placeholder="Name" value="${esc(c.name)}" style="width:140px"><input class="c-a" placeholder="Age" value="${esc(c.age)}" style="width:64px"><select class="c-g">${stuOpt([['female', 'Female voice'], ['male', 'Male voice']], c.voice.gender)}</select><input class="c-t" placeholder="Voice tone (warm, deadpan…)" value="${esc(c.voice.tone)}" style="flex:1;min-width:140px"><input class="c-vn" placeholder="Voice name on your PC (optional)" value="${esc(c.voice.name)}" style="width:190px"><button class="btn sm stu-delc" data-i="${i}">Remove</button></div>
     <textarea class="c-l" rows="2" placeholder="Fixed look: hair, eyes, outfit, colours, one signature item">${esc(c.look)}</textarea>
     <div class="row" style="gap:12px;align-items:flex-start;flex-wrap:wrap">${p.files.cast && p.files.cast[c.name] ? `<div><div class="hint">Face reference (kept the same in every shot)</div><img class="stu-thumb" src="${stuF(p.id, p.files.cast[c.name])}" loading="lazy"></div>` : ''}${p.files.models && p.files.models[c.name] ? `<div><div class="hint">Model sheet: front, side, back, faces</div><a href="${stuF(p.id, p.files.models[c.name])}" target="_blank"><img class="stu-thumb" style="max-width:300px" src="${stuF(p.id, p.files.models[c.name])}" loading="lazy"></a></div>` : ''}</div>
     <label class="row" style="gap:6px;margin-top:6px" title="A locked character keeps this exact picture and model sheet even when you press ↻ on the sheets step"><input type="checkbox" class="c-lock" ${c.locked ? 'checked' : ''}> 🔒 Lock this character (keep this look; do not redraw it)</label></div>`).join('') || '<div class="hint">No characters (narration-only film).</div>'}</div>
   <button class="btn sm" id="stpl-addc" style="margin-top:6px">+ Character</button>
   <div class="h3" style="margin:14px 0 6px">Locations</div><div id="stpl-locs">${pl.locations.map((l, i) => `<div class="stl stu-box" data-i="${i}" data-env="${esc(JSON.stringify(l.env || {}))}"><div class="row" style="gap:8px"><input class="l-n" placeholder="Name" value="${esc(l.name)}" style="width:170px"><input class="l-l" placeholder="What it looks like" value="${esc(l.look)}" style="flex:1"><button class="btn sm stu-dell" data-i="${i}">Remove</button></div>${p.files.locs && p.files.locs[l.name] ? `<img class="stu-thumb" src="${stuF(p.id, p.files.locs[l.name])}" loading="lazy">` : ''}</div>`).join('') || '<div class="hint">No locations.</div>'}</div>
   <button class="btn sm" id="stpl-addl" style="margin-top:6px">+ Location</button>
   <div class="h3" style="margin:14px 0 6px">Shots (${pl.shots.length})</div>
   ${pl.shots.map((s, i) => `<div class="sts stu-box" data-i="${i}" data-actors="${esc(JSON.stringify(s.actors || []))}"><div class="row" style="gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap"><b style="min-width:62px">Shot ${i + 1}</b>${p.product ? `<label class="row" style="gap:3px" title="Shows the real photo of ${esc(p.product.name)}"><input type="checkbox" class="s-prod" ${s.product ? 'checked' : ''}> product photo</label>` : ''}
     <select class="s-loc"><option value="">(no location)</option>${stuOpt(pl.locations.map(l => [l.name, l.name]), s.location)}</select>
     <input class="s-cam" value="${esc(s.camera)}" placeholder="Camera: slow push-in, low angle…" style="flex:1;min-width:180px">
     <select class="s-mo">${stuOpt([['static', 'Talking / still'], ['action', 'Action / big movement']], s.motion)}</select>
     <input class="s-sec" type="number" min="2" max="10" step="0.5" value="${s.sec}" style="width:70px" title="seconds"><span class="hint">sec</span>
     <button class="btn sm stu-up" data-i="${i}" title="Move up">↑</button><button class="btn sm stu-dn" data-i="${i}" title="Move down">↓</button><button class="btn sm stu-dup" data-i="${i}">Copy</button><button class="btn sm stu-dels" data-i="${i}">Remove</button></div>
     <div class="stu-shotgrid"><div>
      <div class="row" style="gap:10px;flex-wrap:wrap;margin-bottom:6px">${pl.cast.map(c => `<label class="row" style="gap:4px"><input type="checkbox" class="s-c" value="${esc(c.name)}" ${s.cast.some(x => x.toLowerCase() === c.name.toLowerCase()) ? 'checked' : ''}> ${esc(c.name)}</label>`).join('') || '<span class="hint">Add characters above to place them in shots.</span>'}</div>
      <div class="field"><label>Picture (what the keyframe shows)</label><textarea class="s-img" rows="2">${esc(s.image)}</textarea></div>
      <div class="field"><label>Motion (what moves)</label><input class="s-mp" value="${esc(s.motionPrompt)}"></div>
      <div class="field"><label>Dialogue (who says what)</label>${[0, 1, 2].map(k => { const d = s.dialogue[k] || { who: '', line: '' }; return `<div class="row" style="gap:6px;margin-bottom:4px"><select class="s-dw" style="width:130px"><option value="">(nobody)</option>${stuOpt(pl.cast.map(c => [c.name, c.name]), d.who)}</select><input class="s-dl" value="${esc(d.line)}" placeholder="line ${k + 1}" style="flex:1"></div>`; }).join('')}</div>
      <div class="field"><label>Narration (optional, read by a narrator voice)</label><input class="s-nar" value="${esc(s.narration)}"></div>
      <div class="row" style="gap:10px;flex-wrap:wrap"><span class="hint">Sound:</span>${SFXN.map(k => `<label class="row" style="gap:3px"><input type="checkbox" class="s-sfx" value="${k}" ${s.sfx.includes(k) ? 'checked' : ''}> ${k}</label>`).join('')}</div>
      <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:4px"><span class="hint">Effects:</span>${VFXN.map(k => `<label class="row" style="gap:3px"><input type="checkbox" class="s-vfx" value="${k}" ${s.vfx.includes(k) ? 'checked' : ''}> ${k}</label>`).join('')}</div></div>
     <div class="stu-media" data-i="${i}"></div></div></div>`).join('')}
   <div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn sm" id="stpl-adds">+ Shot</button></div>
   <div class="grid g2" style="margin-top:12px"><div class="field"><label>Music mood</label><select id="stpl-mood">${stuOpt([['calm', 'Calm'], ['tense', 'Tense'], ['bright', 'Bright']], pl.music.mood)}</select></div><div class="field"><label>Music description (for the PC's music generator)</label><input id="stpl-mup" value="${esc(pl.music.prompt)}"></div></div>
   <div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" id="stpl-save">Save the plan</button><span class="hint" id="stpl-msg"></span></div></div>`;
}
function stuMedia(i) {
  const el = $(`.stu-media[data-i="${i}"]`); if (!el || !SPU.plan) return; const p = SPU, f = (p.files.shots || [])[i] || {}, s = p.plan.shots[i]; if (!s) return;
  el.innerHTML = `${f.key ? `<a href="${stuF(p.id, f.key)}" target="_blank"><img class="stu-thumb" src="${stuF(p.id, f.key)}" loading="lazy"></a>` : '<div class="hint">No picture yet</div>'}
   ${f.clip ? `<video src="${stuF(p.id, f.clip)}" controls muted loop preload="metadata" class="stu-thumb"></video>` : f.clipErr ? `<div class="hint" style="color:var(--red)">${esc(f.clipErr)}</div>` : ''}
   ${(f.voice || []).filter(Boolean).map(v => `<audio src="${stuF(p.id, v)}" controls preload="none" style="width:100%;height:30px"></audio>`).join('')}
   ${f.keyErr ? `<div class="hint" style="color:var(--red)">${esc(f.keyErr)}</div>` : ''}
   <div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px"><button class="btn sm stu-r" data-s="keys" data-i="${i}" ${p.working ? 'disabled' : ''}>↻ Picture</button><button class="btn sm stu-r" data-s="clips" data-i="${i}" ${p.working ? 'disabled' : ''}>↻ Animate</button><button class="btn sm stu-r" data-s="voices" data-i="${i}" ${p.working ? 'disabled' : ''}>↻ Voice</button></div>`;
  $$('.stu-r', el).forEach(b => b.onclick = () => { if (STUDIRTY && !confirm('Your plan edits will be saved first.')) return; stuRun([b.dataset.s], [b.dataset.s], +b.dataset.i); });
}
const stuJ = (t, d = {}) => { try { return JSON.parse(t || ''); } catch { return d; } };
function stuCollect() {
  const g = (r, q) => (r.querySelector(q) || {}).value || '', ck = (r, q) => [...r.querySelectorAll(q)].filter(x => x.checked).map(x => x.value);
  return {
    title: $('#stpl-title').value, logline: $('#stpl-log').value, style: $('#stpl-style').value,
    cast: $$('.stc').map(r => ({ name: g(r, '.c-n').trim(), age: g(r, '.c-a'), look: g(r, '.c-l'), voice: { gender: g(r, '.c-g'), tone: g(r, '.c-t'), name: g(r, '.c-vn') }, design: stuJ(r.dataset.design), locked: !!(r.querySelector('.c-lock') || {}).checked })),
    locations: $$('.stl').map(r => ({ name: g(r, '.l-n').trim(), look: g(r, '.l-l'), env: stuJ(r.dataset.env) })),
    shots: $$('.sts').map(r => ({ location: g(r, '.s-loc'), cast: ck(r, '.s-c'), camera: g(r, '.s-cam'), motion: g(r, '.s-mo'), sec: +g(r, '.s-sec') || 4, image: g(r, '.s-img'), motionPrompt: g(r, '.s-mp'), narration: g(r, '.s-nar'), product: !!(r.querySelector('.s-prod') || {}).checked, actors: stuJ(r.dataset.actors, []), sfx: ck(r, '.s-sfx'), vfx: ck(r, '.s-vfx'), dialogue: [...r.querySelectorAll('.s-dl')].map((x, k) => ({ who: r.querySelectorAll('.s-dw')[k].value, line: x.value })).filter(d => d.line.trim()) })),
    music: { mood: $('#stpl-mood').value, prompt: $('#stpl-mup').value },
  };
}
function stuSettings() { return { engine: $('#stp-eng').value, story: $('#stp-story').value, look: $('#stp-look').value, aspect: $('#stp-asp').value, shots: +$('#stp-shots').value, lang: $('#stp-lang').value, images: $('#stp-images').value, cloud: $('#stp-cloud') ? $('#stp-cloud').value : '', falCap: $('#stp-fcap') ? +$('#stp-fcap').value : 40, falKey: $('#stp-fkey') ? $('#stp-fkey').value.trim() : '', motion: $('#stp-motion').value, music: $('#stp-music').value, finish: $('#stp-finish').value, quality: $('#stp-q').value, pro: $('#stp-pro') ? $('#stp-pro').checked : false, endText: $('#stp-end').value, voices: $('#stp-voices').checked, subs: $('#stp-subs').checked, titleCards: $('#stp-cards').checked }; }
async function stuSave(quiet) {
  const body = stuSettings(); if ($('#stpl-title')) { body.plan = stuCollect(); body.title = body.plan.title; body.fileShots = (SPU.files && SPU.files.shots) || []; }
  const r = await api('/social/studio/projects/' + SPU.id, { method: 'PUT', body }); SPU = { ...SPU, ...r }; STUDIRTY = false; if (!quiet) toast('Saved'); return r;
}
function stuEditPlan(fn) { const pl = stuCollect(); fn(pl); SPU.plan = { ...SPU.plan, ...pl, music: pl.music }; STUDIRTY = true; const card = $('#stp-plan-card'), t = document.createElement('div'); t.innerHTML = stuPlanHtml(SPU); card.replaceWith(t.firstElementChild); stuBindPlan(); }
function stuBindPlan() {
  const card = $('#stp-plan-card'); if (!card) return; card.addEventListener('input', () => { STUDIRTY = true; }); card.addEventListener('change', () => { STUDIRTY = true; });
  (SPU.plan.shots || []).forEach((_, i) => stuMedia(i));
  const idx = b => +b.dataset.i, emptyShot = () => ({ location: '', cast: [], camera: 'slow push-in, eye level', motion: 'static', sec: 4, image: '', motionPrompt: '', dialogue: [], narration: '', sfx: [], vfx: [], product: false });
  $('#stpl-addc').onclick = () => stuEditPlan(pl => pl.cast.push({ name: 'New character', age: '', look: '', voice: { gender: 'female', tone: '', name: '' } }));
  $('#stpl-addl').onclick = () => stuEditPlan(pl => pl.locations.push({ name: 'New place', look: '' }));
  $('#stpl-adds').onclick = () => stuEditPlan(pl => pl.shots.push(emptyShot()));
  $$('.stu-delc', card).forEach(b => b.onclick = () => stuEditPlan(pl => pl.cast.splice(idx(b), 1)));
  $$('.stu-dell', card).forEach(b => b.onclick = () => stuEditPlan(pl => pl.locations.splice(idx(b), 1)));
  $$('.stu-dels', card).forEach(b => b.onclick = () => { if (confirm('Remove this shot? (Its picture and clip files stay with the old numbering: use ↻ on the shots after it.)')) stuEditPlan(pl => { pl.shots.splice(idx(b), 1); SPU.files.shots.splice(idx(b), 1); }); });
  $$('.stu-dup', card).forEach(b => b.onclick = () => stuEditPlan(pl => { pl.shots.splice(idx(b) + 1, 0, JSON.parse(JSON.stringify(pl.shots[idx(b)]))); SPU.files.shots.splice(idx(b) + 1, 0, {}); }));
  $$('.stu-up', card).forEach(b => b.onclick = () => idx(b) > 0 && stuEditPlan(pl => { const i = idx(b); [pl.shots[i - 1], pl.shots[i]] = [pl.shots[i], pl.shots[i - 1]]; const f = SPU.files.shots; [f[i - 1], f[i]] = [f[i], f[i - 1]]; }));
  $$('.stu-dn', card).forEach(b => b.onclick = () => idx(b) < SPU.plan.shots.length - 1 && stuEditPlan(pl => { const i = idx(b); [pl.shots[i + 1], pl.shots[i]] = [pl.shots[i], pl.shots[i + 1]]; const f = SPU.files.shots; f[i + 1] = f[i + 1] || {}; f[i] = f[i] || {}; [f[i + 1], f[i]] = [f[i], f[i + 1]]; }));
  $('#stpl-save').onclick = async () => { try { await stuSave(); $('#stpl-msg').textContent = 'Saved.'; } catch (e) { $('#stpl-msg').innerHTML = `<b style="color:var(--red)">${esc(e.message)}</b>`; } };
}
function stuBind() {
  $('#stp-back').onclick = () => { clearInterval(STUT); if (STUDIRTY && !confirm('You have unsaved plan edits. Leave anyway?')) return; soStudio(); };
  $('#stp-autosave').onclick = async () => { try { await api('/social/studio/projects/' + SPU.id, { method: 'PUT', body: { auto: { on: $('#stp-auto').checked, finishDay: +$('#stp-fd').value } } }); toast('Saved'); stuOpen(SPU.id); } catch (e) { toast(e.message, true); } };
  $('#stp-saveset').onclick = async () => { try { await stuSave(); stuDraw(); } catch (e) { toast(e.message, true); } };
  $('#stp-plan').onclick = async () => {
    if (SPU.plan && !confirm('Make a new plan? Your plan edits and the pictures made so far will be replaced.')) return;
    const b = $('#stp-plan'); b.disabled = true; b.textContent = 'Planning (about a minute)…';
    try { await api('/social/studio/projects/' + SPU.id, { method: 'PUT', body: stuSettings() }); SPU = await api(`/social/studio/projects/${SPU.id}/plan`, { method: 'POST', body: {} }); STUDIRTY = false; stuDraw(); } catch (e) { toast(e.message, true); b.disabled = false; b.textContent = 'Make the plan'; }
  };
  stuBindPlan();
}
