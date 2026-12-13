/* Social posting → "Anime series": an original anime cast + running story, one episode a day that works one product in,
   posted at each platform's best time. Platforms that are not connected show time + caption + video to post by hand. */
let AN = null;
window.soAnime = async function () {
  $('#so-pane').innerHTML = '<div class="hint">Loading…</div>';
  try { AN = await api('/social/anime'); } catch (e) { $('#so-pane').innerHTML = `<div class="notice">${esc(e.message)}</div>`; return; }
  anDraw();
};
function anDraw() {
  const a = AN, pane = $('#so-pane'), tok = 'token=' + encodeURIComponent(S.token), b = a.bible, ep = a.day;
  const warn = [!a.ffmpeg && 'ffmpeg is not installed on this server, so videos cannot be made.', !a.aiReady && 'No AI key yet (Settings → AI assistant).', a.engine === 'puppet' && !a.rsvg && 'Animated characters need rsvg-convert on the server (install librsvg2-bin); until then scenes use still pictures.', (a.engine === 'claude' || a.engine === 'puppet') && !a.claudeReady && 'Claude drawing needs a Claude key (Settings → AI assistant → Claude).', a.engine === 'claude' && !a.svgReady && 'This server cannot turn SVG drawings into pictures (install librsvg2-bin); scenes will be title cards.', a.engine === 'image' && a.aiReady && !a.imageReady && 'No Gemini key: episodes will use title cards instead of anime pictures. Add a Gemini key for real anime pictures.'].filter(Boolean);
  pane.innerHTML = `${warn.length ? `<div class="notice" style="margin-bottom:12px">${warn.map(x => '• ' + x).join('<br>')}</div>` : ''}
  <div class="grid g2" style="align-items:start">
   <div class="card pad"><div class="h3">Series</div>
    ${b ? `<div style="margin-bottom:8px"><b>${esc(b.title)}</b><div class="hint">${esc(b.logline)}</div><div class="hint" style="margin-top:6px">${b.characters.map(c => `<b>${esc(c.name)}</b> (${esc(c.role)})`).join(' · ')}</div></div>` : '<div class="hint" style="margin-bottom:8px">No series yet. It is created from the settings below (original characters, never from existing anime).</div>'}
    <div class="field"><label>Genre</label><input id="an-genre" value="${esc(a.genre)}"></div>
    <div class="field"><label>Language of the dialogue</label><input id="an-lang" value="${esc(a.language)}"></div>
    <div class="field"><label>Your country (for the best posting times)</label><input id="an-co" value="${esc(a.country)}" placeholder="Pakistan"></div>
    <div class="field"><label>Extra wishes (optional)</label><input id="an-extra" value="${esc(a.extra)}" placeholder="e.g. a school setting, funny, keep it clean"></div>
    <div class="field"><label>Pictures</label><select id="an-eng"><option value="external" ${a.engine === 'external' ? 'selected' : ''}>My own video generator (GPU server / Replicate / ComfyUI)</option><option value="puppet" ${a.engine === 'puppet' ? 'selected' : ''}>Animated characters (moving, blinking, talking)</option><option value="image" ${a.engine === 'image' ? 'selected' : ''}>Anime pictures (Gemini image)</option><option value="claude" ${a.engine === 'claude' ? 'selected' : ''}>Claude draws the scenes (vector anime art)</option><option value="cards" ${a.engine === 'cards' ? 'selected' : ''}>Title cards only (no image use)</option></select></div>
    <div class="field"><label>Episode is made at</label><input id="an-build" value="${esc(a.buildAt)}" style="max-width:110px"></div>
    <div class="field"><label>AI</label><select id="an-ai">${[['', 'Automatic'], ['gemini', 'Gemini (free tier)'], ['anthropic', 'Claude']].map(([k, l]) => `<option value="${k}" ${a.provider === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label>Audio (same track every episode; library is in “Trending videos”)</label><select id="an-au"><option value="">Desk beat</option>${a.audio.map(x => `<option value="${x.id}" ${a.audioId === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
    <label class="row" style="gap:8px;margin:6px 0"><input type="checkbox" id="an-on" ${a.on ? 'checked' : ''}> <b>One episode every day, posted automatically</b></label>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn primary" id="an-save">Save</button><button class="btn" id="an-run">Make today's episode now</button><button class="btn" id="an-new">${b ? 'Start a new series' : 'Create series'}</button></div>
    <div class="hint" id="an-msg" style="margin-top:8px">${a.lastError ? `<b style="color:var(--red)">${esc(a.lastError)}</b>` : `Episodes so far: ${a.episodes.length ? a.episodes[0].n : 0}.`}</div></div>
   <div class="card pad"><div class="h3">Posting times (best time per platform)</div>
    <div class="hint">Starting values follow commonly published evening-engagement patterns, not your own audience. Change any time, or ask the AI for your country.</div>
    <div style="margin:8px 0">${a.platformsAll.map(p => `<div class="row" style="gap:8px;align-items:center;margin:5px 0"><label style="flex:1"><input type="checkbox" class="an-pl" value="${p.key}" ${p.on ? 'checked' : ''}> ${esc(p.label)} ${p.connected ? '<span class="pill green">auto</span>' : '<span class="pill">copy &amp; paste</span>'}</label><input class="an-t" data-k="${p.key}" value="${p.time}" style="width:80px"></div>`).join('')}</div>
    <button class="btn" id="an-times">Suggest times for my country (AI)</button></div></div>

  <div class="card pad" style="margin-top:14px"><div class="h3">Voices &amp; outside tools (open source)</div>
   <label class="row" style="gap:8px;margin:6px 0"><input type="checkbox" id="an-voice" ${a.voice ? 'checked' : ''}> <b>Characters speak with a voice</b> (mouth follows the loudness of the voice)</label>
   <div class="hint">Voice program found on this server: <b>${a.voiceEngine ? esc(a.voiceEngine) : 'none'}</b>. Easy: <code>apt install espeak-ng</code> (robotic). Better: Piper, then fill in the two paths.</div>
   <div class="grid g2"><div class="field"><label>Piper program (optional)</label><input id="an-pbin" value="${esc(a.piperBin)}" placeholder="/opt/piper/piper"></div><div class="field"><label>Piper voice file (.onnx)</label><input id="an-pmod" value="${esc(a.piperModel)}" placeholder="/opt/piper/en_US-lessac-medium.onnx"></div>
   <div class="field"><label>Voice language code (eSpeak)</label><input id="an-vlang" value="${esc(a.voiceLang)}" placeholder="en, ur, ar, hi"></div><div class="field"></div>
   <div class="field"><label>My own video generator address (optional)</label><input id="an-vurl" value="${esc(a.videoUrl)}" placeholder="https://my-gpu-server/generate"></div><div class="field"><label>Its key (optional) ${a.hasVideoKey ? '(saved)' : ''}</label><input id="an-vkey" type="password" placeholder="Bearer key"></div></div>
   <div class="hint">Video generator contract: the desk sends <code>POST {prompt, seconds, aspect:"9:16"}</code> and expects an MP4 back, or JSON <code>{"url":"https://…mp4"}</code>. Open-source video models need a GPU: they cannot run on a normal NAS, so run one on your own GPU server or a hosted API and point the address here.</div>
   <div class="h3" style="margin-top:14px">AI keys ${a.keys && a.keys.anthropic ? '<span class="pill green">Claude saved</span>' : ''} ${a.keys && a.keys.gemini ? '<span class="pill green">Gemini saved</span>' : ''}</div>
   <div class="grid g2"><div class="field"><label>Claude key (draws scenes and rigs, writes stories)</label><div class="row" style="gap:6px"><input id="an-k-anthropic" type="password" autocomplete="off" placeholder="sk-ant-…" style="flex:1"><button class="btn sm an-key" data-p="anthropic">Save</button></div></div>
   <div class="field"><label>Gemini key (free tier: text and pictures)</label><div class="row" style="gap:6px"><input id="an-k-gemini" type="password" autocomplete="off" placeholder="AIza…" style="flex:1"><button class="btn sm an-key" data-p="gemini">Save</button></div></div></div>
   <div class="h3" style="margin-top:14px">GitHub tools</div>
   <div class="hint">Paste a public GitHub link. The AI reads its README and tells you what it can do for the desk and the exact steps for the admin. Nothing is downloaded or run automatically.</div>
   <div class="row" style="gap:8px;margin:8px 0"><input id="an-gh" placeholder="https://github.com/owner/repo" style="flex:1"><button class="btn" id="an-gh-add">Check repo</button></div>
   <div id="an-gh-list" class="hint">Loading…</div></div>
  <div class="card pad" style="margin-top:14px"><div class="h3">Today's episode</div>${ep ? anEp(ep, tok) : '<div class="hint">Not made yet today.</div>'}</div>
  <div class="card pad" style="margin-top:14px"><div class="h3">Story so far</div>${a.episodes.length ? a.episodes.map(e => `<div style="margin:4px 0"><b>Ep ${e.n}: ${esc(e.title)}</b> <span class="hint">· ${esc(e.product)}</span><div class="hint">${esc(e.summary)}</div></div>`).join('') : '<div class="hint">No episodes yet.</div>'}</div>`;
  const save = async () => {
    const times = {}; pane.querySelectorAll('.an-t').forEach(i => times[i.dataset.k] = i.value.trim());
    AN = { ...AN, ...(await api('/social/anime', { method: 'PUT', body: { genre: $('#an-genre').value, language: $('#an-lang').value, country: $('#an-co').value, extra: $('#an-extra').value, engine: $('#an-eng').value, voice: $('#an-voice').checked, piperBin: $('#an-pbin').value, piperModel: $('#an-pmod').value, voiceLang: $('#an-vlang').value, videoUrl: $('#an-vurl').value, ...($('#an-vkey').value ? { videoKey: $('#an-vkey').value } : {}), buildAt: $('#an-build').value.trim(), provider: $('#an-ai').value, audioId: $('#an-au').value, on: $('#an-on').checked, platforms: [...pane.querySelectorAll('.an-pl:checked')].map(x => x.value), times } })) };
  };
  const busy = async (btn, txt, fn) => { btn.disabled = true; const o = btn.textContent; btn.textContent = txt; try { await save(); AN = await fn(); } catch (e) { toast(e.message, true); try { AN = await api('/social/anime'); } catch { } } anDraw(); };
  $('#an-save').onclick = async () => { try { await save(); toast('Saved'); anDraw(); } catch (e) { toast(e.message, true); } };
  $('#an-run').onclick = e => busy(e.target, 'Making the episode… (a few minutes)', async () => { const r = await api('/social/anime/run', { method: 'POST', body: {} }); toast('Episode ready'); return r; });
  $('#an-new').onclick = e => busy(e.target, 'Writing the series…', async () => { const r = await api('/social/anime/series', { method: 'POST', body: { reset: !!a.bible } }); toast('Series created'); return r; });
  $('#an-times').onclick = e => busy(e.target, 'Asking the AI…', async () => api('/social/anime/times', { method: 'POST', body: {} }));
  if (a.free) window.freeBox(pane, a.free, () => window.soAnime());
  pane.querySelectorAll('.an-key').forEach(b => b.onclick = async () => { const v = $('#an-k-' + b.dataset.p).value.trim(); if (!v) return toast('Paste the key first', true); try { AN = await api('/social/anime/key', { method: 'PUT', body: { provider: b.dataset.p, key: v } }); toast('Key saved'); anDraw(); } catch (e) { toast(e.message, true); } });
  anRepos();
  $('#an-gh-add').onclick = async e => { const b = e.target, u = $('#an-gh').value.trim(); if (!u) return; b.disabled = true; b.textContent = 'Reading…'; try { await api('/social/repos', { method: 'POST', body: { url: u } }); $('#an-gh').value = ''; } catch (er) { toast(er.message, true); } b.disabled = false; b.textContent = 'Check repo'; anRepos(); };
  pane.querySelectorAll('.an-copy').forEach(b => b.onclick = () => soCopy(ep.text));
  pane.querySelectorAll('.an-done').forEach(b => b.onclick = async () => { try { AN = await api('/social/anime/done/' + b.dataset.k, { method: 'POST', body: {} }); anDraw(); } catch (e) { toast(e.message, true); } });
  pane.querySelectorAll('.an-now').forEach(b => b.onclick = async () => { b.disabled = true; try { AN = await api('/social/anime/post/' + b.dataset.k, { method: 'POST', body: {} }); } catch (e) { toast(e.message, true); } anDraw(); });
}
function anEp(ep, tok) {
  const v = `/api/social/anime/video/${encodeURIComponent(ep.file)}?${tok}`;
  return `<div class="row" style="gap:16px;align-items:flex-start;flex-wrap:wrap"><video src="${v}" controls style="width:200px;border-radius:10px;background:#000"></video>
   <div style="flex:1;min-width:260px"><b>Episode ${ep.n}: ${esc(ep.title)}</b><div class="hint">Promotes: ${esc(ep.product.name)} · pictures: ${esc(ep.art)}</div>
    <pre style="white-space:pre-wrap;font:inherit;background:var(--bg2,#f4f4f5);padding:8px;border-radius:8px;margin:8px 0;max-height:150px;overflow:auto">${esc(ep.text)}</pre>
    <div class="row" style="gap:8px"><button class="btn an-copy">Copy caption</button><a class="btn" href="${v}&dl=1" download>Download video</a></div></div></div>
   <div class="tbl" style="margin-top:12px"><table><thead><tr><th>Platform</th><th>Time</th><th>Status</th><th></th></tr></thead><tbody>${Object.entries(ep.slots).map(([k, s]) => `<tr><td>${esc(s.label)}</td><td><b>${s.time}</b></td><td>${s.status === 'posted' ? '<span class="pill green">posted</span>' : s.status === 'failed' ? '<span class="pill" style="background:var(--red-soft);color:var(--red)">failed</span>' : s.mode === 'auto' ? '<span class="pill">auto at ' + s.time + '</span>' : '<span class="pill">post by hand at ' + s.time + '</span>'} <span class="hint">${esc(String(s.message || '').slice(0, 100))}</span></td><td style="white-space:nowrap">${s.status === 'posted' ? '' : s.mode === 'manual' ? `<button class="btn sm an-done" data-k="${k}">Mark as posted</button>` : `<button class="btn sm an-now" data-k="${k}">${s.status === 'failed' ? 'Retry' : 'Post now'}</button>`}</td></tr>`).join('')}</tbody></table></div>`;
}

const FIT = { easy: 'easy to add', 'needs-install': 'needs installing', 'needs-gpu': 'needs a GPU', 'not-useful': 'not useful here' };
async function anRepos() {
  const el = $('#an-gh-list'); if (!el) return;
  try {
    const { repos } = await api('/social/repos'); el.innerHTML = repos.length ? repos.map(r => `<div style="border-top:1px solid var(--line,#e5e7eb);padding:8px 0"><div class="row" style="gap:8px;align-items:center"><b style="flex:1"><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.id)}</a> <span class="pill">${esc(FIT[r.fit] || r.fit)}</span></b><button class="btn sm an-gh-del" data-id="${esc(r.id)}">Remove</button></div>
      <div>${esc(r.what)}</div><div class="hint">Good for: ${esc((r.usefulFor || []).join(', ') || '-')} · Needs: ${esc(r.needs || '-')} · Licence: ${esc(r.license || 'not listed')} · ★ ${r.stars}</div><div class="hint">${esc(r.verdict)}</div>
      ${(r.steps || []).length ? `<ol class="hint" style="padding-left:18px;margin:4px 0">${r.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}<div class="hint">Risks: ${esc(r.risks || '-')}</div></div>`).join('') : 'No repositories checked yet. Ideas: espeak-ng/espeak-ng, DanielSWolf/rhubarb-lip-sync, comfyanonymous/ComfyUI, OHF-Voice/piper1-gpl.';
    el.querySelectorAll('.an-gh-del').forEach(b => b.onclick = async () => { try { await api('/social/repos?id=' + encodeURIComponent(b.dataset.id), { method: 'DELETE' }); anRepos(); } catch (e) { toast(e.message, true); } });
  } catch (e) { el.textContent = e.message; }
}
