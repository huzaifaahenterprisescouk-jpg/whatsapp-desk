/* Social posting → "Trending videos": choose country + city once; the desk picks what is trending there, Claude writes a short script,
   ffmpeg makes a vertical video with your audio track, and it is posted to the connected platforms. Loaded after social.js. */
let TV = null;
window.soTrend = async function () {
  const pane = $('#so-pane'); pane.innerHTML = '<div class="hint">Loading…</div>';
  try { TV = await api('/social/trend'); } catch (e) { pane.innerHTML = `<div class="notice">${esc(e.message)}</div>`; return; }
  tvDraw();
};
function tvDraw() {
  const t = TV, pane = $('#so-pane'), tok = 'token=' + encodeURIComponent(S.token);
  const warn = [!t.ffmpeg && 'ffmpeg is not installed on this server, so videos cannot be made (the Docker image has it).', !t.aiReady && 'No AI key yet: add a Gemini (free) or Claude key in Settings → AI assistant.', !t.connected.length && 'No connected platform yet (Platforms &amp; automation). Videos will not be posted anywhere.'].filter(Boolean);
  const times = (t.times || []).join(', ');
  pane.innerHTML = `<div class="an-hero"><div class="an-hero-t"><div class="an-hero-h">Trending videos</div><div class="hint">Short vertical videos from what is trending in your country, made and posted by the desk.</div></div><div class="an-pills"><span class="pill">${t.today}/${t.perDay} today</span>${t.on ? '<span class="pill green">daily posting on</span>' : '<span class="pill">daily posting off</span>'}</div></div>
  ${warn.length ? `<div class="notice" style="margin-bottom:12px">${warn.map(x => '• ' + x).join('<br>')}</div>` : ''}
  <div class="grid g2" style="align-items:start">
   <div class="card pad an-card"><div class="an-step"><span>1</span> Set once</div>
    <div class="field"><label>Country</label><select id="tv-co"><option value="">Choose…</option>${Object.entries(t.countries).map(([k, v]) => `<option value="${k}" ${t.country === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>
    <div class="field"><label>City</label><input id="tv-city" value="${esc(t.city)}" placeholder="e.g. Karachi"></div>
    <div class="field"><label>Language of the video text</label><input id="tv-lang" value="${esc(t.language)}" placeholder="English, Roman Urdu, Arabic…"></div>
    <div class="field"><label>Look</label><select id="tv-style">${[['bold', 'Bold colours'], ['calm', 'Calm'], ['neon', 'Neon']].map(([k, l]) => `<option value="${k}" ${t.style === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label>Videos per day (keeps the free AI limit safe)</label><input id="tv-n" type="number" min="1" max="6" value="${t.perDay}"></div>
    <div class="field"><label>Post times (24 h, comma separated)</label><input id="tv-times" value="${esc(times)}"></div>
    <div class="field"><label>AI</label><select id="tv-ai">${[['', 'Automatic (whichever key is set)'], ['gemini', 'Gemini (free tier)'], ['anthropic', 'Claude']].map(([k, l]) => `<option value="${k}" ${t.provider === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label>Extra instruction (optional)</label><input id="tv-extra" value="${esc(t.extra)}" placeholder="e.g. keep it family friendly, mention my shop at the end"></div>
    <label class="row" style="gap:8px;margin:6px 0"><input type="checkbox" id="tv-on" ${t.on ? 'checked' : ''}> <b>Make and post videos automatically every day</b></label>
    <div class="row" style="gap:8px"><button class="btn primary" id="tv-save">Save</button><button class="btn" id="tv-run">Make 1 video now</button></div>
    <div class="hint" id="tv-msg" style="margin-top:8px">Today: ${t.today}/${t.perDay} videos made.${t.lastError ? ` <b style="color:var(--red)">${esc(t.lastError)}</b>` : ''}</div></div>
   <div class="card pad an-card"><div class="an-step"><span>2</span> Post to</div>
    <div class="hint">Only platforms that are connected can be ticked. Nothing ticked = all connected ones.</div>
    <div class="chips" style="margin:8px 0">${t.connected.length ? t.connected.map(p => `<label class="pill"><input type="checkbox" class="tv-pl" value="${p.key}" ${(t.platforms || []).includes(p.key) ? 'checked' : ''}> ${esc(p.label)}</label>`).join(' ') : '<span class="hint">None connected.</span>'}</div>
    <div class="h3" style="margin-top:14px">Audio (the same track in every video)</div>
    <div class="hint">Upload music you are allowed to use (your own or royalty-free). Platforms do not give out their trending sounds, so those cannot be copied. With no track, a soft beat made by the desk is used.</div>
    <div style="margin:8px 0">${t.audio.length ? t.audio.map(a => `<div class="row" style="gap:8px;align-items:center;margin:4px 0"><label style="flex:1"><input type="radio" name="tv-au" value="${a.id}" ${t.audioId === a.id ? 'checked' : ''}> ${esc(a.name)}</label><audio controls preload="none" style="height:30px;max-width:180px" src="/api/social/trend/audio/${a.id}?${tok}"></audio><button class="btn sm tv-del" data-id="${a.id}">Remove</button></div>`).join('') + `<label class="row" style="gap:8px;margin:4px 0"><input type="radio" name="tv-au" value="" ${!t.audioId ? 'checked' : ''}> Desk beat (no upload)</label>` : '<div class="hint">No track uploaded yet.</div>'}</div>
    <input type="file" id="tv-file" accept="audio/*" hidden><button class="btn" id="tv-up">Upload audio</button>
    <div class="h3" style="margin-top:14px">Trending now</div><div id="tv-top" class="hint">${t.country ? 'Loading…' : 'Choose a country first.'}</div></div>
  </div>
  <div class="card pad an-card" style="margin-top:14px"><div class="an-step"><span>▶</span> Latest videos</div>${tvHist(t.history || [])}</div>`;
  const save = async () => {
    const body = { country: $('#tv-co').value, city: $('#tv-city').value, language: $('#tv-lang').value, style: $('#tv-style').value, perDay: +$('#tv-n').value, times: $('#tv-times').value.split(/[,\s]+/).filter(Boolean), provider: $('#tv-ai').value, extra: $('#tv-extra').value, on: $('#tv-on').checked, platforms: [...pane.querySelectorAll('.tv-pl:checked')].map(x => x.value), audioId: (pane.querySelector('input[name=tv-au]:checked') || {}).value || '' };
    TV = { ...TV, ...(await api('/social/trend', { method: 'PUT', body })) };
  };
  $('#tv-save').onclick = async () => { try { await save(); toast('Saved'); tvDraw(); tvTop(); } catch (e) { toast(e.message, true); } };
  $('#tv-run').onclick = async () => {
    const b = $('#tv-run'); b.disabled = true; b.textContent = 'Making the video… (about a minute)';
    try { await save(); const r = await api('/social/trend/run', { method: 'POST', body: { n: 1 } }); TV = r; const v = r.done[0]; toast(v && v.ok ? 'Video made and posted' : 'Video made, check the result below'); } catch (e) { toast(e.message, true); try { TV = await api('/social/trend'); } catch { } }
    tvDraw(); tvTop();
  };
  $('#tv-up').onclick = () => $('#tv-file').click();
  $('#tv-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const r = await fetch('/api/social/trend/audio?name=' + encodeURIComponent(f.name), { method: 'POST', headers: { Authorization: 'Bearer ' + S.token, 'Content-Type': 'application/octet-stream' }, body: f }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Upload failed'); TV = { ...TV, ...j }; toast('Audio added'); tvDraw(); tvTop(); } catch (er) { toast(er.message, true); } };
  pane.querySelectorAll('.tv-del').forEach(b => b.onclick = async () => { try { TV = { ...TV, ...(await api('/social/trend/audio/' + b.dataset.id, { method: 'DELETE' })) }; tvDraw(); tvTop(); } catch (e) { toast(e.message, true); } });
  tvTop(); if (t.free) window.freeBox(pane, t.free, () => window.soTrend());
}
async function tvTop() {
  const el = $('#tv-top'); if (!el || !TV.country) return;
  try { const r = await api('/social/trend/topics?country=' + TV.country); el.innerHTML = r.topics.slice(0, 10).map((x, i) => `${i + 1}. ${esc(x.title)}${x.traffic ? ` <span style="opacity:.6">(${esc(x.traffic)})</span>` : ''}`).join('<br>'); } catch (e) { el.textContent = e.message; }
}
function tvHist(h) {
  if (!h.length) return '<div class="hint">No videos yet.</div>';
  return `<div class="tbl"><table><thead><tr><th>When</th><th>Topic</th><th>Result</th></tr></thead><tbody>${h.slice(0, 20).map(r => `<tr><td>${new Date(r.at).toLocaleString()}</td><td>${esc(r.topic)}<div class="hint">${esc(r.hook || '')}</div></td><td>${(r.results || []).map(x => `${soPill(x.status)} ${esc(x.label)}${x.message ? ': ' + esc(String(x.message).slice(0, 110)) : ''}`).join('<br>')}</td></tr>`).join('')}</tbody></table></div>`;
}
// the shared daily free allowance (Trending videos + Anime series): shown at the top of both tabs
window.freeBox = function (pane, f, redraw) {
  const d = document.createElement('div'); d.className = 'card pad'; d.style.marginBottom = '12px';
  d.innerHTML = `<div class="row" style="gap:14px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:240px"><div class="h3">Free daily allowance ${f.blocked ? '<span class="pill" style="background:var(--red-soft);color:var(--red)">limit reached</span>' : '<span class="pill green">ok</span>'}</div>
   <div class="hint">AI text today: <b>${f.usedText}/${f.text}</b> · AI pictures today: <b>${f.usedImage}/${f.image}</b>. Resets ${new Date(f.resets).toLocaleString()}. When it is used up the desk stops calling the AI, waits for the reset and continues by itself (anime scenes become title cards). Uses Gemini's free tier whenever a Gemini key is set.</div></div>
   <label class="hint">Text calls/day <input id="fb-t" type="number" min="1" max="500" value="${f.text}" style="width:70px"></label><label class="hint">Pictures/day <input id="fb-i" type="number" min="0" max="100" value="${f.image}" style="width:70px"></label>
   <label class="hint"><input type="checkbox" id="fb-f" ${f.freeOnly ? 'checked' : ''}> Free mode (Gemini)</label><button class="btn sm" id="fb-s">Save</button></div>`;
  pane.prepend(d); d.querySelector('#fb-s').onclick = async () => { try { await api('/social/free', { method: 'PUT', body: { text: +d.querySelector('#fb-t').value, image: +d.querySelector('#fb-i').value, freeOnly: d.querySelector('#fb-f').checked } }); toast('Saved'); redraw(); } catch (e) { toast(e.message, true); } };
};
