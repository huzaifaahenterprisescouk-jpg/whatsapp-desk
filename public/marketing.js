// AI Marketing Team tab (Social posting → AI Marketing Team)
window.soMarketing = async function () {
  const pane = $('#so-pane'); pane.innerHTML = '<div class="hint">Loading the team…</div>';
  let m; try { m = await api('/social/marketing'); } catch (e) { pane.innerHTML = `<div class="card pad">${esc(e.message)}</div>`; return; }
  const draw = () => {
    const aiTxt = { cloud: 'Free cloud AI (Gemini / Claude key)', local: 'Local AI on your PC', none: 'No AI connected: the team uses simple templates' }[m.ai];
    const pls = (SO && SO.platforms) || [];
    const fmt = { post: '📝 Post', banner: '🎨 Banner', reel: '🎬 Reel' };
    pane.innerHTML = `
    <div class="card pad" style="margin-bottom:12px">
      <div class="row" style="gap:14px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:240px"><div class="h3">AI Marketing Team ${m.on ? '<span class="pill ok">ON</span>' : '<span class="pill">OFF</span>'}</div>
      <div class="hint">Every day the team holds a meeting, then plans, writes, designs and schedules posts. Brain: <b>${esc(aiTxt)}</b>. Pictures today: <b>${m.day.image}</b>, AI calls today: <b>${m.day.text}</b>. Private items (underwear etc.) are never promoted.</div></div>
      <button class="btn pri" id="mk-run" ${m.running ? 'disabled' : ''}>${m.running ? 'Meeting is running…' : '🗣️ Hold today\'s meeting now'}</button></div>
      ${m.error ? `<div class="hint" style="color:#c0392b;margin-top:8px">${esc(m.error)}</div>` : ''}
      <div class="chips" style="margin-top:10px">${m.roles.map(r => `<span class="pill" title="${esc(r.name)}">${r.emoji} ${esc(r.name)}</span>`).join('')}</div>
    </div>
    <div id="mk-free"></div><div id="mk-growth"><div class="card pad"><div class="hint">Loading Google tracking and growth ideas…</div></div></div>
    <div class="card pad" style="margin-bottom:12px"><div class="h3">Today's plan</div>
      ${m.plan.length ? `<div style="margin:6px 0"><button class="btn" id="mk-all">Approve all waiting</button></div>` : '<div class="hint">No plan yet. Press “Hold today’s meeting now”.</div>'}
      ${m.plan.map(e => `<div class="row" style="gap:12px;align-items:flex-start;border-top:1px solid var(--line,#ddd);padding:10px 0">
        ${e.image ? `<img src="${esc(e.image)}" style="width:84px;height:84px;object-fit:cover;border-radius:8px">` : ''}
        <div style="flex:1;min-width:200px"><b>${esc(e.name)}</b> <span class="pill">${fmt[e.format] || e.format}</span> <span class="pill">${e.status}</span>
        <div>${esc(e.hook || '')}</div><div class="hint">${esc((e.platforms || []).join(', '))} · ${new Date(e.runAt).toLocaleString()} ${e.angle ? '· ' + esc(e.angle) : ''}</div>${e.error ? `<div class="hint" style="color:#c0392b">${esc(e.error)}</div>` : ''}</div>
        ${e.status === 'waiting' ? `<button class="btn pri" data-ok="${e.id}">Approve</button><button class="btn" data-no="${e.id}">Discard</button>` : ''}</div>`).join('')}
    </div>
    ${m.reports[0] ? (r => `<div class="card pad" style="margin-bottom:12px"><div class="h3">Latest report <span class="hint">${new Date(r.at).toLocaleString()}</span></div>
      <div class="hint">Planned ${r.planned} · scheduled ${r.scheduled} · banners ${r.banners} · ${r.ai === 'ai' ? 'written by AI' : 'template mode'}</div>
      <b>📊 What the analyst found</b><ul>${r.insights.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <b>💡 Actions</b><ul>${r.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${r.notes.length ? `<b>Notes</b><ul>${r.notes.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`)(m.reports[0]) : ''}
    <div id="mk-report"></div>
    <div class="card pad"><div class="h3">Team settings</div>
      <label class="chk"><input type="checkbox" id="mk-on" ${m.on ? 'checked' : ''}><span>Hold the meeting automatically every day</span></label>
      <div class="row" style="gap:12px;flex-wrap:wrap;margin-top:8px">
        <label>Meeting time<br><input type="time" id="mk-hour" value="${esc(m.hour)}"></label>
        <label>Posts / day<br><input type="number" id="mk-posts" min="0" max="10" value="${m.posts}" style="width:70px"></label>
        <label>Banners (of those)<br><input type="number" id="mk-banners" min="0" max="10" value="${m.banners}" style="width:70px"></label>
        <label>Reels (of those)<br><input type="number" id="mk-reels" min="0" max="4" value="${m.reels}" style="width:70px"></label>
        <label>Don't repeat a product for (days)<br><input type="number" id="mk-cool" min="1" max="90" value="${m.cooldown}" style="width:70px"></label></div>
      <div class="h3" style="margin-top:10px">Post to</div><div class="chips">${pls.map(p => `<label class="chk" style="margin:0 12px 6px 0"><input type="checkbox" data-pl="${p.key}" ${m.platforms.includes(p.key) ? 'checked' : ''}><span>${esc(p.label)}</span></label>`).join('') || '<span class="hint">Connect the shop first.</span>'}</div>
      <div style="margin-top:8px"><label class="chk"><input type="radio" name="mk-mode" value="review" ${m.mode === 'review' ? 'checked' : ''}><span><b>Review first</b>: nothing is posted until I press Approve (safe)</span></label><br>
      <label class="chk"><input type="radio" name="mk-mode" value="auto" ${m.mode === 'auto' ? 'checked' : ''}><span><b>Full auto</b>: the team schedules everything by itself</span></label></div>
      <div class="row" style="gap:12px;flex-wrap:wrap;margin-top:8px"><label style="flex:1;min-width:200px">Tone<br><input id="mk-tone" value="${esc(m.tone)}" style="width:100%"></label>
        <label style="flex:1;min-width:200px">Language<br><input id="mk-lang" value="${esc(m.lang)}" style="width:100%"></label></div>
      <label>Goal<br><input id="mk-goal" value="${esc(m.goal)}" style="width:100%"></label>
      <label>Post times (comma separated, 24h)<br><input id="mk-times" value="${esc((m.times || []).join(', '))}" style="width:100%"></label>
      <div style="margin-top:10px"><button class="btn pri" id="mk-save">Save team settings</button></div></div>`;
    if (m.free && window.freeBox) window.freeBox($('#mk-free'), m.free, () => window.soMarketing());
    mkGrowth($('#mk-growth')); mkReportBox($('#mk-report'));
    const act = async (fn, msg) => { try { m = await fn(); if (msg) toast(msg); draw(); } catch (e) { toast(e.message, true); } };
    $('#mk-run').onclick = async () => { $('#mk-run').disabled = true; $('#mk-run').textContent = 'Meeting is running…'; try { m = await api('/social/marketing/run', { method: 'POST', body: {} }); toast('Meeting finished'); } catch (e) { toast(e.message, true); try { m = await api('/social/marketing'); } catch { } } draw(); };
    const all = $('#mk-all'); if (all) all.onclick = () => act(() => api('/social/marketing/approve', { method: 'POST', body: { all: true } }), 'All approved and scheduled');
    pane.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => act(() => api('/social/marketing/approve', { method: 'POST', body: { id: b.dataset.ok } }), 'Scheduled'));
    pane.querySelectorAll('[data-no]').forEach(b => b.onclick = () => act(() => api('/social/marketing/discard', { method: 'POST', body: { id: b.dataset.no } }), 'Removed'));
    $('#mk-save').onclick = () => act(() => api('/social/marketing', { method: 'PUT', body: {
      on: $('#mk-on').checked, hour: $('#mk-hour').value, posts: $('#mk-posts').value, banners: $('#mk-banners').value, reels: $('#mk-reels').value, cooldown: $('#mk-cool').value,
      platforms: [...pane.querySelectorAll('[data-pl]:checked')].map(x => x.dataset.pl), mode: (pane.querySelector('[name=mk-mode]:checked') || {}).value || 'review',
      tone: $('#mk-tone').value, lang: $('#mk-lang').value, goal: $('#mk-goal').value, times: $('#mk-times').value.split(/[,\s]+/).filter(Boolean) } }), 'Saved');
  };
  draw(); if (m.running) setTimeout(() => { if ($('#mk-run')) window.soMarketing(); }, 5000);
};

function mkSpark(vals, color) { if (vals.length < 2) return '<div class="hint">The line appears after 2 days of tracking.</div>'; const w = 260, h = 50, mx = Math.max(...vals, 1), mn = Math.min(...vals, 0), pts = vals.map((v, i) => `${Math.round(i * w / (vals.length - 1))},${Math.round(h - 4 - (v - mn) / ((mx - mn) || 1) * (h - 8))}`).join(' '); return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;max-width:280px;height:50px"><polyline fill="none" stroke="${color}" stroke-width="2" points="${pts}"/></svg>`; }
async function mkGrowth(host, refresh) {
  if (!host) return; let g; try { g = await api('/social/marketing/growth' + (refresh ? '?refresh=1' : '')); } catch (e) { host.innerHTML = `<div class="card pad"><div class="h3">Growth &amp; Google tracking</div><div class="hint">${esc(e.message)}</div></div>`; return; }
  const t = g.track, n = t.now || {}, N = x => Number(x || 0).toLocaleString();
  const typeName = { nosales: 'Visitors, no sales', page2: 'Almost on Google page 1', ctr: 'Seen on Google, not clicked', winner: 'Best seller', lowseo: 'Weak SEO' };
  const memRows = Object.entries(g.mem).map(([b, m]) => { const r = Object.entries(m).sort((a, c) => c[1].mean - a[1].mean).slice(0, 3); return `<div style="margin:6px 0"><b>${esc(b)}</b>: ${r.map(([k, v]) => `${esc(k)} <span class="hint">(score ${Math.round(v.mean * 10) / 10}, ${v.n}×)</span>`).join(' · ')}</div>`; }).join('');
  host.innerHTML = `
  <div class="card pad" style="margin-bottom:12px"><div class="row" style="justify-content:space-between;gap:10px;flex-wrap:wrap"><div class="h3">🔎 Google SEO tracker <span class="hint">${g.gsc ? 'Search Console connected' : 'Search Console not connected in TrendSEO Pro: ranks only'}</span></div>
    <div><button class="btn sm" id="mk-gref">Refresh from shop</button> <button class="btn sm" id="mk-gap">Run TrendSEO autopilot</button></div></div>
    ${g.error ? `<div class="hint" style="color:#c0392b">${esc(g.error)}</div>` : ''}
    ${t.days ? `<div class="grid g4" style="margin:10px 0"><div><div class="hint">Google impressions (30 d)</div><b style="font-size:20px">${N(n.impr)}</b></div><div><div class="hint">Google clicks</div><b style="font-size:20px">${N(n.clicks)}</b></div><div><div class="hint">On Google page 1</div><b style="font-size:20px">${n.p1}</b> <span class="hint">· page 2: ${n.p2} · not ranking: ${n.none}</span></div><div><div class="hint">Avg SEO score</div><b style="font-size:20px">${n.score || '—'}</b></div></div>
    <div class="row" style="gap:20px;flex-wrap:wrap"><div><div class="hint">Clicks per day tracked</div>${mkSpark(t.series.map(x => x.clicks), '#1d4ed8')}</div><div><div class="hint">Products on page 1</div>${mkSpark(t.series.map(x => x.p1), '#188038')}</div><div><div class="hint">Revenue</div>${mkSpark(t.series.map(x => x.rev), '#7c3aed')}</div></div>
    <div class="hint" style="margin-top:6px">${t.days} day(s) tracked${t.moves.length ? ' · rank changes since ' + esc(t.since) + ': ' + t.moves.slice(0, 5).map(m => `#${m.id} ${m.from}→${m.to}`).join(', ') : ''}. A snapshot is saved every day, so the line grows by itself.</div>` : '<div class="hint">No data yet: needs the shop connection with TrendSEO Pro 2.5+.</div>'}</div>
  <div class="card pad" style="margin-bottom:12px"><div class="h3">🎯 Where the team will push next</div><div class="hint">The daily meeting takes half of its products from this list.</div>
    ${g.opps.length ? g.opps.map(o => `<div class="row" style="gap:10px;border-top:1px solid var(--line,#ddd);padding:8px 0;align-items:center"><div style="font-size:20px">${o.icon}</div><div style="flex:1"><b>${esc(o.name)}</b> <span class="pill">${typeName[o.type] || o.type}</span><div class="hint">${esc(o.why)} → ${esc(o.do)}</div></div><button class="btn sm" data-seo="${o.id}">SEO / AEO / GEO pack</button></div>`).join('') : '<div class="hint">Nothing yet. It fills when the shop sends analytics.</div>'}</div>
  <div class="card pad" style="margin-bottom:12px"><div class="h3">🧠 What the team has learned</div>
    <div class="hint">After every post the team waits 7 days, compares the product's views, orders and revenue with the 7 days before, and favours the formats, angles, hook styles and hours that did better. It keeps testing new ones. ${g.pending} post(s) are waiting for their 7-day result.</div>
    ${memRows || '<div class="hint" style="margin-top:6px">Nothing learned yet: the first results arrive about a week after the first scheduled posts.</div>'}
    ${g.learn.length ? `<div class="hint" style="margin-top:8px">Latest posts: ${g.learn.slice(0, 6).map(e => esc(e.name) + ' (' + e.format + (e.judged && e.result ? `, score ${e.result.score}` : ', waiting') + ')').join(' · ')}</div>` : ''}</div>
  <div class="card pad" style="margin-bottom:12px"><div class="h3">🔎 SEO · AEO · GEO packs</div><div class="hint">SEO = Google title and description. AEO = a short direct answer and FAQ that answer boxes and voice assistants can use. GEO = a factual summary and schema that AI assistants (ChatGPT, Gemini, Perplexity) can quote. Only facts from your shop are used: no invented reviews or ratings. Copy a block into the product page / TrendSEO Pro.</div>
    ${g.seo.map(x => `<div style="border-top:1px solid var(--line,#ddd);padding:10px 0"><b>${esc(x.name)}</b> <span class="pill">${x.ai ? 'AI written' : 'template'}</span> <span class="hint">${new Date(x.at).toLocaleDateString()}</span>
      ${[['Google title', x.title], ['Meta description', x.metaDescription], ['Direct answer (AEO)', x.answer], ['AI summary (GEO)', x.geo.summary], ['FAQ', x.faq.map(f => 'Q: ' + f.q + '\nA: ' + f.a).join('\n\n')], ['Related terms', x.geo.entities.join(', ')], ['Pakistan lines', x.geo.localLines.join('\n')], ['Schema (JSON-LD)', '<script type="application/ld+json">\n' + x.schema + '\n</script>']].filter(r => r[1]).map(([l, v]) => `<div style="margin:6px 0"><div class="hint">${l} <a href="#" data-copy="${encodeURIComponent(v)}">copy</a></div><div style="white-space:pre-wrap;font-size:13px;max-height:110px;overflow:auto">${esc(v)}</div></div>`).join('')}</div>`).join('') || '<div class="hint" style="margin-top:6px">No packs yet. Press a pack button above, or let the daily meeting write two a day.</div>'}</div>`;
  $('#mk-gref').onclick = async () => { $('#mk-gref').disabled = true; try { await api('/social/analytics/refresh?days=30', { method: 'POST', body: {} }); } catch (e) { toast(e.message, true); } mkGrowth(host, true); };
  $('#mk-gap').onclick = async () => { $('#mk-gap').disabled = true; try { const r = await api('/social/marketing/autopilot', { method: 'POST', body: {} }); toast('TrendSEO autopilot ran'); } catch (e) { toast(e.message, true); } $('#mk-gap').disabled = false; };
  host.querySelectorAll('[data-seo]').forEach(b => b.onclick = async () => { b.disabled = true; b.textContent = 'Writing…'; try { await api('/social/marketing/seo', { method: 'POST', body: { productId: +b.dataset.seo } }); } catch (e) { toast(e.message, true); } mkGrowth(host); });
  host.querySelectorAll('[data-copy]').forEach(a => a.onclick = ev => { ev.preventDefault(); try { navigator.clipboard.writeText(decodeURIComponent(a.dataset.copy)); toast('Copied'); } catch { toast('Select and copy by hand', true); } });
}

let MKR = 'week';
function mkReportBox(host) {
  if (!host) return; const P = [['day', 'Today'], ['week', 'This week'], ['month', 'This month'], ['quarter', 'Last 3 months'], ['year', 'This year']];
  host.innerHTML = `<div class="card pad" style="margin-bottom:12px"><div class="h3">📑 Reports</div><div class="hint">Pick a period. Every report compares with the period before and ends with 5 actions.</div><div class="chips" style="margin:8px 0">${P.map(([k, l]) => `<button class="btn sm ${MKR === k ? 'pri' : ''}" data-rp="${k}">${l}</button>`).join('')}</div><div id="mk-rout"><div class="hint">Press a period to see the report.</div></div></div>`;
  const show = async (k, refresh) => { MKR = k; host.querySelectorAll('[data-rp]').forEach(b => b.classList.toggle('pri', b.dataset.rp === k)); const out = $('#mk-rout'); out.innerHTML = '<div class="hint">Building the report…</div>'; let r; try { r = await api('/social/marketing/report?period=' + k + (refresh ? '&refresh=1' : '')); } catch (e) { out.innerHTML = `<div class="notice">${esc(e.message)}</div>`; return; }
    const N = x => Number(x || 0).toLocaleString(), arrow = q => q.d == null ? '' : `<span class="hint" style="color:${(q.d > 0) !== !!q.bad ? '#188038' : q.d === 0 ? 'inherit' : '#c0392b'}">${q.d > 0 ? '▲' : q.d < 0 ? '▼' : '='} ${q.abs ? Math.abs(q.d) : Math.abs(q.d) + '%'} <span style="color:inherit;opacity:.7">vs before (${N(q.prev)})</span></span>`;
    const ul = (t, a) => a.length ? `<b>${t}</b><ul style="margin:4px 0 8px 18px">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    const html = `<div style="margin-top:6px"><div class="h3">${esc(r.label)} <span class="hint">${new Date(r.from).toLocaleDateString()} – ${new Date(r.to).toLocaleDateString()}</span> ${r.template ? '<span class="pill">simple summary: no AI credit used</span>' : '<span class="pill">AI summary</span>'}</div>
      <div style="font-size:15px;margin:6px 0 10px"><b>${esc(r.headline)}</b></div>
      <div class="grid g4" style="gap:10px;margin-bottom:10px">${r.kpis.map(q => `<div class="card pad" style="padding:10px"><div class="hint">${esc(q.k)}</div><b style="font-size:20px">${N(q.v)}</b><div>${arrow(q)}</div></div>`).join('')}</div>
      ${ul('✅ What went well', r.wins)}${ul('⚠️ What needs attention', r.problems)}${ul('🎯 Do next', r.actions)}
      ${Object.keys(r.platforms).length ? `<div class="hint">Posts that reached: ${Object.entries(r.platforms).map(([p, n]) => esc(p) + ' ' + n).join(' · ')}</div>` : ''}${r.topPosted.length ? `<div class="hint">Most promoted: ${r.topPosted.map(esc).join(', ')}</div>` : ''}
      ${r.top.length ? `<b>Top products</b><table class="tbl" style="font-size:13px"><thead><tr><th>Product</th><th>Orders</th><th>Revenue</th><th>Views</th><th>Google clicks</th></tr></thead><tbody>${r.top.map(p => `<tr><td>${esc(p.name)}</td><td>${N(p.orders)}</td><td>Rs ${N(p.revenue)}</td><td>${N(p.views)}</td><td>${N(p.clicks)}</td></tr>`).join('')}</tbody></table>` : ''}
      ${r.campaigns.length ? `<b>Ads</b><div class="hint">${r.campaigns.map(c => esc(c.name) + ' (' + c.status + '): spent Rs ' + N(c.spent) + ', results ' + N(c.results)).join('<br>')}</div>` : ''}
      ${r.best.length ? `<div class="hint" style="margin-top:6px">🧠 Best posts: ${r.best.map(b => esc(b.name) + ' (' + b.format + ')').join(', ')}</div>` : ''}
      <div class="hint" style="margin-top:8px">${r.notes.map(esc).join('<br>')}</div>
      <div style="margin-top:8px"><button class="btn sm" id="mk-rp-print">🖨️ Print / save as PDF</button> <button class="btn sm" id="mk-rp-copy">Copy as text</button> <button class="btn sm" id="mk-rp-ref">Rebuild</button></div></div>`;
    out.innerHTML = html;
    const text = [r.label + ' (' + new Date(r.from).toLocaleDateString() + ' - ' + new Date(r.to).toLocaleDateString() + ')', r.headline, '', ...r.kpis.map(q => q.k + ': ' + N(q.v) + (q.d != null ? ' (' + (q.d > 0 ? '+' : '') + q.d + (q.abs ? '' : '%') + ' vs before)' : '')), '', 'WENT WELL', ...r.wins.map(x => '- ' + x), '', 'NEEDS ATTENTION', ...r.problems.map(x => '- ' + x), '', 'DO NEXT', ...r.actions.map((x, i) => (i + 1) + '. ' + x)].join('\n');
    $('#mk-rp-copy').onclick = () => { try { navigator.clipboard.writeText(text); toast('Copied'); } catch { toast('Select and copy by hand', true); } };
    $('#mk-rp-ref').onclick = () => show(k, true);
    $('#mk-rp-print').onclick = () => { const w = window.open('', '_blank'); if (!w) return toast('Allow pop-ups to print', true); w.document.write(`<html><head><title>${esc(r.label)}</title><style>body{font:14px Arial;margin:30px;color:#111}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:4px 8px}</style></head><body><h2>A.H. Enterprises · ${esc(r.label)}</h2>${out.querySelector('div').innerHTML.replace(/<button[\s\S]*?<\/button>/g, '')}</body></html>`); w.document.close(); w.print(); };
  };
  host.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => show(b.dataset.rp));
}
