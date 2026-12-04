/* Auto mail & dispatch follow-up: the Settings card.
   The switch at the top turns the whole thing on / off (saved at once). Everything else is saved with the Save button.
   Below: drafts waiting for approval, open dispatch follow-ups, the activity log and a Test box that shows what would be sent. */
function amSettingsCard(root) {
  if (!root) return;
  let c = null, tab = 'drafts';
  const fmt = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const sw = (id, on, label, hint = '') => `<label class="chk" style="align-items:flex-start"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span>${label}${hint ? `<small class="hint" style="display:block;font-weight:500">${hint}</small>` : ''}</span></label>`;
  const load = async () => { try { c = await api('/automail'); draw(); } catch (e) { root.innerHTML = `<div class="hint">${esc(e.message)}</div>`; } };
  const ruleRow = r => `<div class="am-rule row" style="gap:8px;margin-bottom:6px;flex-wrap:wrap" data-id="${esc(r.id || '')}"><input list="am-co" class="am-rc" placeholder="Company (or * for all)" value="${esc(r.company)}" style="flex:1 1 180px"><input class="am-rn" placeholder="Dispatch person" value="${esc(r.name)}" style="flex:1 1 130px"><input class="am-rp" placeholder="WhatsApp number e.g. 0300 1234567" value="${esc(r.phone)}" style="flex:1 1 170px"><button class="btn sm ghost danger am-rx" type="button" title="Remove">${ic('trash')}</button></div>`;
  const qaRow = q => `<div class="am-qa" data-id="${esc(q.id || '')}" style="border:1px solid var(--line);border-radius:10px;padding:8px;margin-bottom:8px"><input class="am-qq" placeholder="When the mail contains (words, comma separated) e.g. timing, opening hours" value="${esc(q.q)}" style="width:100%;margin-bottom:6px"><textarea class="am-qa-a" rows="2" placeholder="Then answer / use this information" style="width:100%">${esc(q.a)}</textarea><div style="text-align:right"><button class="btn sm ghost danger am-qx" type="button">${ic('trash')} Remove</button></div></div>`;
  const teamRow = u => { const opts = u.role === 'admin' ? (c.orgs || []) : (u.assigned || []); return `<tr data-u="${esc(u.id)}"><td><b>${esc(u.name)}</b><small class="hint" style="display:block">${u.role === 'admin' ? 'Administrator' : 'Team member'}${u.role === 'admin' ? '' : ' · assigned: ' + (u.assigned.length ? esc(u.assigned.map(x => x.name).join(', ')) : 'no company yet')}</small></td><td style="text-align:center"><input type="checkbox" class="am-ua" ${u.allowed ? 'checked' : ''}></td><td style="text-align:center"><input type="checkbox" class="am-uo" ${u.on ? 'checked' : ''}></td><td><select class="am-uc" multiple size="${Math.min(4, Math.max(2, opts.length))}" style="width:100%;min-width:190px">${opts.map(o => `<option value="${esc(o.id)}" ${(u.companies || []).includes(o.id) ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select><div class="hint">${(u.companies || []).length ? 'Only the selected companies' : u.role === 'admin' ? 'Empty = every company' : 'Empty = all assigned companies'}</div></td></tr>`; };
  const routeRow = r => `<div class="am-route" data-id="${esc(r.id || '')}" style="border:1px solid var(--line);border-radius:10px;padding:8px;margin-bottom:8px"><div class="row" style="gap:8px;margin-bottom:6px"><input class="am-rm" placeholder="Address or domain, e.g. ali@bank.com or bank.com" value="${esc(r.match)}" style="flex:1"><button class="btn sm ghost danger am-rtx" type="button" title="Remove">${ic('trash')}</button></div><select class="am-rco" multiple size="${Math.min(5, Math.max(3, (c.orgs || []).length))}" style="width:100%">${(c.orgs || []).map(o => `<option value="${esc(o.id)}" ${(r.companies || []).includes(o.id) ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select><div class="hint">Select the companies whose order sheets are used for mail from this address / domain (Ctrl+click for several).</div></div>`;
  const chRow = x => `<div class="am-ch" data-id="${esc(x.id || '')}" style="border:1px solid var(--line);border-radius:10px;padding:8px;margin-bottom:8px"><input class="am-chl" placeholder="Answer the dispatch person sees, e.g. Waiting for stock" value="${esc(x.label)}" style="width:100%;margin-bottom:6px"><textarea class="am-chc" rows="3" placeholder="Reply for the customer, e.g. Your order {order} is waiting for stock. We expect to dispatch on {date}." style="width:100%">${esc(x.customer)}</textarea><div class="row" style="justify-content:space-between;gap:8px"><label class="chk"><input type="checkbox" class="am-chd" ${x.needDate ? 'checked' : ''}><span>Dispatch person must also type a date</span></label><button class="btn sm ghost danger am-chx" type="button">${ic('trash')} Remove</button></div></div>`;
  function draw() {
    const w = c.wa, boxes = c.boxes || [];
    root.innerHTML = `
    <div class="am-top" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:12px 14px;border-radius:12px;background:var(--surface-2);margin-bottom:14px">
      <label class="chk" style="font-weight:800;font-size:15px"><input type="checkbox" id="am-on" ${c.enabled ? 'checked' : ''}><span>Auto mail is ${c.enabled ? '<b style="color:var(--green,#188038)">ON</b>' : '<b>OFF</b>'}</span></label>
      <span class="hint" style="flex:1 1 260px">When ON, new status / delivery e-mails are answered with the order details, and pending dispatches are chased on WhatsApp. Mail that arrived before you switched it on is never answered.</span>
      <span class="hint">${c.aiReady ? '🤖 AI connected' : '⚠️ No AI key: plain replies from a template (Settings → AI assistant)'} · ${c.waReady ? '💬 WhatsApp connected' : '⚠️ WhatsApp not connected'}</span>
    </div>

    <div class="h3" style="margin:16px 0 6px">${ic('users')} Auto reply per team member</div>
    <div class="field">${sw('am-pu', c.perUser, 'Control auto reply per team member', 'ON: a mail is answered only by the person its company is assigned to (Organizations page), only if you allowed them below and they have their own switch ON, and only from their companies\' order data. OFF: one setting for everybody, as before.')}</div>
    <div class="tbl-wrap"><table class="tbl" id="am-team"><thead><tr><th>Person</th><th style="text-align:center">Allowed</th><th style="text-align:center">Switch ON</th><th>Answers for these companies</th></tr></thead><tbody>${(c.team || []).map(teamRow).join('')}</tbody></table></div>
    <div class="hint" style="margin:6px 0 12px"><b>Allowed</b> = you let this person use auto reply. <b>Switch ON</b> = their own on / off (they can change it themselves in Mail → My auto reply; you can too). <b>Companies</b>: leave empty = a team member answers all the companies assigned to them, the administrator answers every company. Pick companies to narrow it (e.g. choose only the companies the administrator should answer). A team member can only be narrowed inside their own assigned companies. If the person a company is assigned to has auto reply off, nobody else answers it.</div>
    <div class="h3" style="margin:16px 0 6px">${ic('mail')} Mail from an address or domain → these companies</div>
    <div class="hint" style="margin-bottom:8px">When a mail comes from this exact address or from this domain (e.g. <b>bank.com</b> covers anybody@bank.com and anybody@branch.bank.com), the AI answers only from the order sheets of the companies you select — even if that sender is not registered under Organizations. An exact address wins over a domain. Use as many rules, domains and companies as you need.</div>
    <div id="am-routes">${(c.routes || []).map(routeRow).join('')}</div><button class="btn sm" id="am-rtadd" type="button">${ic('plus')} Add an address / domain</button>
    <div class="grid g2" style="gap:12px;margin-top:14px">
      <div class="field"><label>When a reply is ready</label><select id="am-mode"><option value="draft" ${c.mode === 'draft' ? 'selected' : ''}>Keep it as a draft — a person approves each one (recommended)</option><option value="auto" ${c.mode === 'auto' ? 'selected' : ''}>Send it automatically</option></select></div>
      <div class="field"><label>Whose mail is answered</label><select id="am-snd"><option value="known" ${c.senders === 'known' ? 'selected' : ''}>Only registered companies (Organizations) — safest</option><option value="any" ${c.senders === 'any' ? 'selected' : ''}>Anyone (only the orders named in their mail)</option></select></div>
      <div class="field"><label>Language of replies</label><input id="am-lang" value="${esc(c.language)}" placeholder="English"></div>
      <div class="field"><label>Mailboxes it answers</label><select id="am-box" multiple size="${Math.min(4, Math.max(2, boxes.length))}" style="min-height:60px">${boxes.map(b => `<option value="${esc(b.id)}" ${(c.mailboxes || []).includes(b.id) ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}</select><div class="hint">Select none = every mailbox (Ctrl+click for several).</div></div>
    </div>
    <div class="field">${sw('am-cu', c.customerUpdates, 'Tell the customer by e-mail when the dispatch person answers and when it is dispatched', 'Follows the draft / automatic choice above.')}</div>
    <div class="field">${sw('am-pr', c.includePrices, 'Allow prices, rates and amounts in replies', 'Off = columns whose name contains the words below are never shared.')}</div>

    <div class="h3" style="margin:16px 0 6px">${ic('search')} Which mails count as a status question</div>
    <div class="grid g2" style="gap:12px"><div class="field"><label>Mails it reacts to</label><select id="am-trg"><option value="keywords" ${c.triggerMode !== 'all' ? 'selected' : ''}>Only mails that contain a keyword (below)</option><option value="all" ${c.triggerMode === 'all' ? 'selected' : ''}>Track every mail (any mail that names an order number)</option></select></div>
      <div class="field"><label>Your keywords <small class="hint">(comma or new line; words or phrases)</small></label><textarea id="am-kw" rows="3" placeholder="e.g. kab milega, delivery date, material not received, dispatch kab">${esc(c.keywords || '')}</textarea></div></div>
    <div class="field">${sw('am-bk', c.builtinKeywords !== false, 'Also use the built-in words', 'status, deliver, dispatch, pending, track, CN, consignment, shipment, where, when, update, urgent, reminder, follow-up, not received, awaiting ...')}</div>
    <div class="field">${sw('am-af', c.aiFind !== false, 'Let the AI read the mail and find the PO / P.R / DC / CN numbers', 'The AI picks the reference numbers out of the mail (any wording, any layout), each is looked up in the company order sheets and the reply is written from the orders found. The normal number search always runs as well. Needs the AI key.')}</div>
    <div class="field">${sw('am-ad', c.aiDetect, 'When no keyword matches, let the AI decide whether the customer wants a status', 'Needs the AI key. Catches questions worded in a way your keywords do not cover.')}</div>

    <div class="h3" style="margin:16px 0 6px">${ic('spark')} What it knows and what it may do <small class="hint" style="font-weight:500">add your own details here</small></div>
    <div class="field"><label>Extra rules for the AI</label><textarea id="am-ins" rows="3" placeholder="e.g. Always greet with 'Dear Sir'. Dispatch happens Monday to Saturday before 5 pm. For urgent mails also mention our dispatch manager is informed.">${esc(c.instructions)}</textarea></div>
    <div class="field"><label>Extra data / company facts it can use</label><textarea id="am-kn" rows="5" placeholder="Paste anything it may quote: dispatch days, courier details, policies, contact person names, FAQ ...">${esc(c.knowledge)}</textarea></div>
    <div class="grid g2" style="gap:12px"><div class="field"><label>Sheet columns it may share <small class="hint">(comma separated, empty = all except prices)</small></label><input id="am-sf" value="${esc(c.shareFields)}" placeholder="e.g. item, quantity, remarks"></div>
      <div class="field"><label>Words that mark a price column</label><input id="am-pw" value="${esc(c.priceWords)}"></div></div>
    <div class="field"><label>Custom answers <small class="hint">(when a mail contains these words, the AI also gets this answer)</small></label><div id="am-qas">${(c.qa || []).map(qaRow).join('')}</div><button class="btn sm" id="am-qadd" type="button">${ic('plus')} Add an answer</button></div>

    <div class="h3" style="margin:16px 0 6px">${ic('wa')} Dispatch follow-up on WhatsApp</div>
    <div class="field">${sw('am-wa', w.enabled, 'When the order in the mail is still pending dispatch, ask the dispatch person on WhatsApp when it will go out', 'Their answer ("tomorrow", "5 Dec", "dispatched CN 123") is saved and the customer is told by e-mail.')}</div>
    <div class="grid g2" style="gap:12px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
      <div class="field"><label>Ask after (minutes)</label><input id="am-ask" type="number" min="0" value="${w.askDelayMin}"></div>
      <div class="field"><label>Remind every (minutes)</label><input id="am-rem" type="number" min="5" value="${w.remindMin}"></div>
      <div class="field"><label>Reminders before alerting you</label><input id="am-max" type="number" min="0" max="10" value="${w.maxReminders}"></div>
      <div class="field"><label>Alert number (yours)</label><input id="am-alp" value="${esc(w.alertPhone)}" placeholder="WhatsApp number"></div>
    </div>
    <div class="field"><label>Ready-made answers for the dispatch person</label><div class="hint" style="margin-bottom:6px">Each answer gets a number in the WhatsApp question; the dispatch person just types the number (e.g. <b>2</b>, or <b>1 tomorrow</b> when a date is needed) and the customer is mailed the reply you wrote for it. In the reply you can use <b>{order}</b> <b>{po}</b> <b>{dc}</b> <b>{company}</b> <b>{date}</b> <b>{name}</b>. A free-text answer (date, “dispatched CN …”) still works.</div>
      <input id="am-pq" value="${esc(w.preQuestion || '')}" placeholder="Question shown above the numbered answers" style="width:100%;margin-bottom:8px">
      <div id="am-chs">${(w.choices || []).map(chRow).join('')}</div><button class="btn sm" id="am-chadd" type="button">${ic('plus')} Add a ready-made answer</button>
      <div class="field" style="margin-top:8px"><label>Reply to the customer</label><select id="am-cm"><option value="ai" ${w.choiceMode !== 'exact' ? 'selected' : ''}>AI uses my text and may improve the wording (recommended)</option><option value="exact" ${w.choiceMode === 'exact' ? 'selected' : ''}>Send my text exactly as written</option></select></div></div>
    <div class="field"><label>Who handles dispatch</label><div id="am-rules">${(w.rules || []).map(ruleRow).join('')}</div><datalist id="am-co">${(c.companies || []).map(n => `<option value="${esc(n)}">`).join('')}</datalist><button class="btn sm" id="am-radd" type="button">${ic('plus')} Add a dispatch person</button><div class="hint">One line with * covers every company. A line for a specific company wins over *.</div></div>
    <div class="acts" style="justify-content:flex-start"><button class="btn primary" id="am-save">Save auto-mail settings</button></div>

    <div class="row" style="gap:6px;margin:18px 0 8px;flex-wrap:wrap" id="am-tabs">${[['drafts', `Drafts to approve (${(c.pending || []).length})`], ['jobs', `Dispatch follow-ups (${(c.jobs || []).filter(j => !j.closed).length})`], ['log', 'Activity'], ['test', 'Test']].map(([k, l]) => `<button class="btn sm ${tab === k ? 'primary' : ''}" data-t="${k}">${l}</button>`).join('')}<button class="btn sm ghost" id="am-rf" title="Refresh">${ic('refresh')}</button></div>
    <div id="am-pane"></div>`;
    pane(); wire();
  }
  function pane() {
    const el = $('#am-pane', root); if (!el) return;
    if (tab === 'drafts') el.innerHTML = (c.pending || []).length ? c.pending.map(p => `<div class="card" style="padding:10px;margin-bottom:8px" data-p="${esc(p.id)}"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${esc(p.subject)}</b><span class="hint">${p.byName ? 'answering as ' + esc(p.byName) + ' · ' : ''}to ${esc(p.to.join(', '))} · ${esc(p.refs.join(', '))} · ${p.kind} · ${p.source === 'ai' ? '🤖 AI' : 'template'} · ${fmt(p.at)}</span></div><textarea rows="7" style="width:100%;margin:8px 0">${esc(p.text)}</textarea><div class="row" style="gap:8px"><button class="btn sm primary am-send">${ic('send')} Approve & send</button><button class="btn sm am-dis">Discard</button></div></div>`).join('') : '<div class="hint">No drafts waiting.</div>';
    else if (tab === 'jobs') el.innerHTML = (c.jobs || []).length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Order</th><th>Company</th><th>Asked</th><th>Status</th><th>Expected</th><th></th></tr></thead><tbody>${c.jobs.map(j => `<tr><td>${esc(j.po ? 'PO ' + j.po : j.dc ? 'DC ' + j.dc : j.orderId)}<small class="hint"> AM${j.n}</small></td><td>${esc(j.company)}</td><td>${esc(j.who || j.phone)} · ${j.asks || 0}×</td><td>${esc(j.closed ? (j.state === 'closed' ? 'closed' : j.state) : j.state)}${j.alerted && !j.closed ? ' ⚠️' : ''}</td><td>${esc(j.reason ? j.reason + (j.expected ? ' · ' + j.expected : '') : j.expected || j.cn || '')}</td><td>${j.closed ? '' : `<button class="btn sm ghost am-jc" data-j="${esc(j.id)}">Close</button>`}</td></tr>`).join('')}</tbody></table></div>` : '<div class="hint">No follow-ups yet.</div>';
    else if (tab === 'log') el.innerHTML = (c.log || []).length ? (c.log || []).map(l => `<div style="padding:5px 0;border-bottom:1px solid var(--line);font-size:12.5px"><span class="hint">${fmt(l.at)}</span> <b>${esc(l.type)}</b> ${esc(l.text)}</div>`).join('') : '<div class="hint">Nothing yet.</div>';
    else el.innerHTML = `<div class="hint" style="margin-bottom:8px">Type a pretend customer mail. Nothing is sent: you see what the system would do.</div><div class="grid g2" style="gap:8px"><input id="amt-from" placeholder="Sender e-mail (must belong to a registered company)"><input id="amt-sub" placeholder="Subject e.g. Status of PO 228497"></div><textarea id="amt-txt" rows="4" style="width:100%;margin:8px 0" placeholder="Mail text"></textarea><button class="btn primary" id="amt-go">Run test</button><pre id="amt-out" style="white-space:pre-wrap;margin-top:10px;font:12.5px/1.5 inherit"></pre>`;
  }
  const collect = () => ({
    triggerMode: $('#am-trg', root).value, keywords: $('#am-kw', root).value, builtinKeywords: $('#am-bk', root).checked, aiDetect: $('#am-ad', root).checked, aiFind: $('#am-af', root).checked,
    perUser: $('#am-pu', root).checked, team: $$('#am-team tr[data-u]', root).map(r => ({ id: r.dataset.u, allowed: $('.am-ua', r).checked, on: $('.am-uo', r).checked, companies: [...$('.am-uc', r).selectedOptions].map(o => o.value) })),
    routes: $$('.am-route', root).map(r => ({ id: r.dataset.id, match: $('.am-rm', r).value, companies: [...$('.am-rco', r).selectedOptions].map(o => o.value) })),
    mode: $('#am-mode', root).value, senders: $('#am-snd', root).value, language: $('#am-lang', root).value, mailboxes: [...$('#am-box', root).selectedOptions].map(o => o.value),
    customerUpdates: $('#am-cu', root).checked, includePrices: $('#am-pr', root).checked, instructions: $('#am-ins', root).value, knowledge: $('#am-kn', root).value, shareFields: $('#am-sf', root).value, priceWords: $('#am-pw', root).value,
    qa: $$('.am-qa', root).map(r => ({ id: r.dataset.id, q: $('.am-qq', r).value, a: $('.am-qa-a', r).value })),
    wa: { enabled: $('#am-wa', root).checked, askDelayMin: $('#am-ask', root).value, remindMin: $('#am-rem', root).value, maxReminders: $('#am-max', root).value, alertPhone: $('#am-alp', root).value, preQuestion: $('#am-pq', root).value, choiceMode: $('#am-cm', root).value, choices: $$('.am-ch', root).map(r => ({ id: r.dataset.id, label: $('.am-chl', r).value, customer: $('.am-chc', r).value, needDate: $('.am-chd', r).checked })), rules: $$('.am-rule', root).map(r => ({ id: r.dataset.id, company: $('.am-rc', r).value.trim() || '*', name: $('.am-rn', r).value, phone: $('.am-rp', r).value })) },
  });
  function wire() {
    $('#am-on', root).onchange = async e => { const on = e.target.checked; try { c = await api('/automail', { method: 'PUT', body: { enabled: on } }); toast(on ? 'Auto mail is ON' : 'Auto mail is OFF'); draw(); } catch (er) { toast(er.message, true); e.target.checked = !on; } };
    $('#am-save', root).onclick = async () => { try { const b = collect(); c = await api('/automail', { method: 'PUT', body: b }); toast('Auto-mail settings saved'); draw(); } catch (e) { toast(e.message, true); } };
    $('#am-rtadd', root).onclick = () => $('#am-routes', root).insertAdjacentHTML('beforeend', routeRow({ id: '', match: '', companies: [] }));
    $('#am-chadd', root).onclick = () => $('#am-chs', root).insertAdjacentHTML('beforeend', chRow({ id: '', label: '', customer: '', needDate: false }));
    $('#am-qadd', root).onclick = () => $('#am-qas', root).insertAdjacentHTML('beforeend', qaRow({ id: '', q: '', a: '' }));
    $('#am-radd', root).onclick = () => $('#am-rules', root).insertAdjacentHTML('beforeend', ruleRow({ id: '', company: '*', name: '', phone: '' }));
    root.onclick = async e => {
      const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; $$('#am-tabs [data-t]', root).forEach(b => b.classList.toggle('primary', b === t)); return pane(); }
      if (e.target.closest('#am-rf')) return load();
      const rtx = e.target.closest('.am-rtx'); if (rtx) return rtx.closest('.am-route').remove();
      const chx = e.target.closest('.am-chx'); if (chx) return chx.closest('.am-ch').remove();
      const qx = e.target.closest('.am-qx'); if (qx) return qx.closest('.am-qa').remove();
      const rx = e.target.closest('.am-rx'); if (rx) return rx.closest('.am-rule').remove();
      const card = e.target.closest('[data-p]');
      if (card && e.target.closest('.am-send')) { try { c = await api(`/automail/pending/${card.dataset.p}/send`, { method: 'POST', body: { text: $('textarea', card).value } }); toast('Reply sent'); draw(); } catch (er) { toast(er.message, true); } return; }
      if (card && e.target.closest('.am-dis')) { try { c = await api(`/automail/pending/${card.dataset.p}/discard`, { method: 'POST', body: {} }); draw(); } catch (er) { toast(er.message, true); } return; }
      const jc = e.target.closest('.am-jc'); if (jc) { try { c = await api(`/automail/jobs/${jc.dataset.j}/close`, { method: 'POST', body: {} }); draw(); } catch (er) { toast(er.message, true); } return; }
      if (e.target.closest('#amt-go')) { const out = $('#amt-out', root); out.textContent = 'Working…'; try { const r = await api('/automail/test', { method: 'POST', body: { from: $('#amt-from', root).value, subject: $('#amt-sub', root).value, text: $('#amt-txt', root).value } }); out.textContent = `${r.result}\n\nNumbers the AI found: ${(r.numbers || []).join(', ') || '—'}   Answered by: ${r.answeredBy || '—'}   Sender rule: ${r.route || '—'}   Sender company: ${r.company || '—'}   Looks like an enquiry: ${r.enquiry ? 'yes (' + r.enquiryWhy + ')' : 'no'}   Automatic mail: ${r.automatic ? 'yes' : 'no'}\n${(r.orders || []).map(o => `Order ${o.ref} (${o.company}) — ${o.status}${o.pending ? ' · pending → WhatsApp follow-up' : ''}`).join('\n')}${(r.whatsapp || []).length ? '\nWhatsApp: ' + r.whatsapp.join('; ') : ''}${r.reply ? `\n\n--- reply (${r.source}) ---\n${r.reply}` : ''}`; } catch (er) { out.textContent = er.message; } }
    };
  }
  load();
  if (!root._amT) root._amT = setInterval(() => { if (!root.isConnected) { clearInterval(root._amT); return; } if (!document.activeElement || !root.contains(document.activeElement) || !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) load(); }, 30000);
}

/* My auto reply (Mail -> sidebar): each person's own ON / OFF switch, the companies they answer for, and their drafts. The administrator decides who is allowed. */
async function amMyModal() {
  let c; try { c = await api('/me/automail'); } catch (e) { return toast(e.message, true); }
  modal(`<h3>My auto reply</h3><div id="amy"></div><div class="acts"><button class="btn" id="amy-x">Close</button></div>`, (bg, close) => {
    $('#amy-x', bg).onclick = close;
    const root = $('#amy', bg);
    const draw = () => {
      const scope = c.scope === null ? 'every company' : c.scope.length ? c.scope.map(esc).join(', ') : 'no company (none is assigned to you)';
      let head;
      if (!c.master) head = '<div class="hint">Auto reply is switched OFF by the administrator for the whole desk.</div>';
      else if (!c.perUser) head = '<div class="hint">The administrator runs auto reply for everybody; there is no personal setting right now.</div>';
      else if (!c.allowed) head = '<div class="hint">The administrator has not given you auto reply. Ask them to tick “Allowed” for you.</div>';
      else head = `<label class="chk" style="font-weight:800;font-size:15px"><input type="checkbox" id="amy-on" ${c.on ? 'checked' : ''}><span>My auto reply is ${c.on ? '<b style="color:var(--green,#188038)">ON</b>' : '<b>OFF</b>'}</span></label>
        <div class="hint" style="margin:8px 0">When ON, status / delivery e-mails from the companies below are answered ${c.mode === 'auto' ? 'automatically' : 'as a draft for you to approve'}, using only those companies' order data. Turn it OFF to answer everything yourself.</div>
        <div class="field"><label>Companies I answer for</label><div>${scope}</div></div>`;
      const dr = c.allowed && c.perUser ? (c.drafts.length ? c.drafts.map(p => `<div class="card" style="padding:10px;margin-bottom:8px" data-p="${esc(p.id)}"><b>${esc(p.subject)}</b><div class="hint">to ${esc(p.to.join(', '))} · ${esc(p.refs.join(', '))}</div><textarea rows="6" style="width:100%;margin:8px 0">${esc(p.text)}</textarea><div class="row" style="gap:8px"><button class="btn sm primary amy-send">Approve &amp; send</button><button class="btn sm amy-dis">Discard</button></div></div>`).join('') : '<div class="hint">No drafts waiting for you.</div>') : '';
      root.innerHTML = head + (dr ? `<div class="h3" style="margin:14px 0 6px">Drafts to approve</div>${dr}` : '');
      const on = $('#amy-on', root); if (on) on.onchange = async e => { const v = e.target.checked; try { c = await api('/me/automail', { method: 'PUT', body: { on: v } }); toast(v ? 'My auto reply is ON' : 'My auto reply is OFF'); draw(); } catch (er) { toast(er.message, true); e.target.checked = !v; } };
      root.onclick = async e => { const card = e.target.closest('[data-p]'); if (!card) return; const id = card.dataset.p;
        try { if (e.target.closest('.amy-send')) { c = await api(`/me/automail/pending/${id}/send`, { method: 'POST', body: { text: $('textarea', card).value } }); toast('Reply sent'); draw(); } else if (e.target.closest('.amy-dis')) { c = await api(`/me/automail/pending/${id}/discard`, { method: 'POST', body: {} }); draw(); } } catch (er) { toast(er.message, true); } };
    };
    draw();
  });
}
