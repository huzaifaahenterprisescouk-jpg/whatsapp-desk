/* Auto mail & dispatch follow-up: the Settings card.
   Layout: status bar + figures on top, a section menu on the left, one section at a time on the right, a Save bar that stays at the bottom.
   The ON / OFF switch at the top is saved at once. Everything else is saved with the Save button (the card does not refresh itself while there are unsaved changes).
   Companies are chosen with a searchable tick list (chips show the choice): for every team member AND for the administrator, for sender rules and for mailboxes. */
function amSettingsCard(root) {
  if (!root) return;
  let c = null, tab = 'drafts', sec = 'team', dirty = false;
  const fmt = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const ini = n => String(n || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const tg = (cls, on, id = '') => `<label class="am-tg"><input type="checkbox" ${id ? `id="${id}"` : ''} class="${cls}" ${on ? 'checked' : ''}><i></i></label>`;
  const sw = (id, on, label, hint = '') => `<div class="am-sw"><span class="am-swt"><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span>${tg('', on, id)}</div>`;
  const picker = (cls, opts, sel, emptyTxt, id = '') => { const set = new Set(sel || []); return `<div class="amp ${cls}" ${id ? `id="${id}"` : ''} data-empty="${esc(emptyTxt)}"><div class="amp-top"><div class="amp-chips"></div><button type="button" class="btn sm amp-btn">${ic('edit')} Choose</button></div>
    <div class="amp-pop" hidden><input type="search" class="amp-q" placeholder="Search…" autocomplete="off"><div class="amp-act"><button type="button" data-a="all">Select all</button><button type="button" data-a="none">Clear</button></div>
    <div class="amp-list">${opts.map(o => `<label class="amp-it"><input type="checkbox" value="${esc(o.id)}" data-n="${esc(o.name)}" ${set.has(o.id) ? 'checked' : ''}><span>${esc(o.name)}</span></label>`).join('') || '<div class="hint" style="padding:8px">Nothing to choose from yet.</div>'}</div></div></div>`; };
  const picked = el => el ? [...el.querySelectorAll('.amp-list input:checked')].map(i => i.value) : [];
  const ampSync = p => {
    const on = [...p.querySelectorAll('.amp-list input:checked')], ch = p.querySelector('.amp-chips');
    ch.innerHTML = on.length ? on.map(i => `<span class="amp-chip">${esc(i.dataset.n)}<button type="button" data-x="${esc(i.value)}" title="Remove">×</button></span>`).join('') : `<span class="amp-chip amp-all">${esc(p.dataset.empty)}</span>`;
    p.classList.toggle('has', !!on.length);
  };
  const syncAll = () => $$('.amp', root).forEach(ampSync);
  const load = async () => { try { c = await api('/automail'); draw(); } catch (e) { root.innerHTML = `<div class="hint">${esc(e.message)}</div>`; } };
  const ruleRow = r => `<div class="am-rule am-item" data-id="${esc(r.id || '')}"><input list="am-co" class="am-rc" placeholder="Company (or * for all)" value="${esc(r.company)}"><input class="am-rn" placeholder="Dispatch person" value="${esc(r.name)}"><input class="am-rp" placeholder="WhatsApp number e.g. 0300 1234567" value="${esc(r.phone)}"><button class="btn sm ghost danger am-rx" type="button" title="Remove">${ic('trash')}</button></div>`;
  const qaRow = q => `<div class="am-qa am-card2" data-id="${esc(q.id || '')}"><input class="am-qq" placeholder="When the mail contains (words, comma separated) e.g. timing, opening hours" value="${esc(q.q)}"><textarea class="am-qa-a" rows="2" placeholder="Then answer / use this information">${esc(q.a)}</textarea><div style="text-align:right"><button class="btn sm ghost danger am-qx" type="button">${ic('trash')} Remove</button></div></div>`;
  const personRow = u => {
    const adm = u.role === 'admin', opts = adm ? (c.orgs || []) : (u.assigned || []), none = !adm && !(u.assigned || []).length;
    return `<div class="am-person" data-u="${esc(u.id)}"><div class="am-who"><span class="am-av" style="${adm ? 'background:var(--brand);color:var(--brand-ink)' : ''}">${esc(ini(u.name))}</span><div style="min-width:0"><b>${esc(u.name)}</b><small>${adm ? 'Administrator' : 'Team member'}${adm ? '' : ' · ' + (none ? 'no company assigned yet' : esc(u.assigned.map(x => x.name).join(', ')))}</small></div></div>
      <div class="am-c" data-l="Allowed">${tg('am-ua', u.allowed)}</div><div class="am-c" data-l="Switch on">${tg('am-uo', u.on)}</div>
      <div class="am-cos" data-l="Answers for these companies">${none ? '<span class="hint">Assign a company to this person on the Organizations page first.</span>' : picker('am-uc', opts, u.companies, adm ? 'Every company' : 'All assigned companies')}</div></div>`;
  };
  const routeRow = r => `<div class="am-route am-card2" data-id="${esc(r.id || '')}"><div class="row" style="gap:8px;margin-bottom:8px"><input class="am-rm" placeholder="Address or domain, e.g. ali@bank.com or bank.com" value="${esc(r.match)}" style="flex:1"><button class="btn sm ghost danger am-rtx" type="button" title="Remove">${ic('trash')}</button></div>${picker('am-rco', c.orgs || [], r.companies, 'No company chosen yet')}</div>`;
  const chRow = x => `<div class="am-ch am-card2" data-id="${esc(x.id || '')}"><input class="am-chl" placeholder="Answer the dispatch person sees, e.g. Waiting for stock" value="${esc(x.label)}"><textarea class="am-chc" rows="3" placeholder="Reply for the customer, e.g. Your order {order} is waiting for stock. We expect to dispatch on {date}.">${esc(x.customer)}</textarea><div class="row" style="justify-content:space-between;gap:8px"><label class="chk"><input type="checkbox" class="am-chd" ${x.needDate ? 'checked' : ''}><span>Dispatch person must also type a date</span></label><button class="btn sm ghost danger am-chx" type="button">${ic('trash')} Remove</button></div></div>`;
  const head = (icn, t, s) => `<div class="am-ph2"><div class="am-pi">${ic(icn)}</div><div><h4>${t}</h4><p>${s}</p></div></div>`;
  function draw() {
    const w = c.wa, boxes = (c.boxes || []).map(b => ({ id: b.id, name: b.label })), team = c.team || [];
    const drafts = (c.pending || []).length, jobs = (c.jobs || []).filter(j => !j.closed).length, active = team.filter(u => u.allowed && u.on).length;
    const NAV = [['team', 'team', 'Team & companies', active ? `${active}` : ''], ['routes', 'mail', 'Sender rules', (c.routes || []).length || ''], ['reply', 'send', 'Replies', ''], ['trig', 'search', 'Which mails count', ''], ['know', 'spark', 'Knowledge & rules', ''], ['wa', 'phone', 'WhatsApp follow-up', ''], ['mon', 'inbox', 'Drafts & activity', drafts + jobs || '']];
    const P = (k, body) => `<section class="am-panel" data-s="${k}" ${sec === k ? '' : 'hidden'}>${body}</section>`;
    root.innerHTML = `
    <div class="am-status ${c.enabled ? 'on' : ''}">
      <div class="am-st-l"><span class="am-dot"></span><div><b>Auto mail is ${c.enabled ? 'ON' : 'OFF'}</b><small>${c.enabled ? 'New status / delivery e-mails are answered with the order details and pending dispatches are chased on WhatsApp.' : 'Switch it on to answer status e-mails and chase pending dispatches. Mail that arrived before you switch it on is never answered.'}</small></div></div>
      <div class="am-st-r"><span class="am-pill ${c.aiReady ? 'ok' : 'warn'}">${c.aiReady ? 'AI connected' : 'No AI key'}</span><span class="am-pill ${c.waReady ? 'ok' : 'warn'}">${c.waReady ? 'WhatsApp connected' : 'WhatsApp not connected'}</span><span class="am-pill">${c.mode === 'auto' ? 'Sends automatically' : 'Drafts need approval'}</span>${tg('', c.enabled, 'am-on')}</div>
    </div>
    <div class="am-kpis"><div class="am-k"><span>Drafts to approve</span><b>${drafts}</b></div><div class="am-k"><span>Open dispatch follow-ups</span><b>${jobs}</b></div><div class="am-k"><span>People answering</span><b>${active}<small>/ ${team.length}</small></b></div><div class="am-k"><span>Companies</span><b>${(c.orgs || []).length}</b></div></div>
    <div class="am-layout">
      <nav class="am-nav" id="am-nav">${NAV.map(([k, i, l, b]) => `<button type="button" data-amsec="${k}" class="${sec === k ? 'on' : ''}">${ic(i)}<span>${l}</span>${b !== '' ? `<em>${b}</em>` : ''}</button>`).join('')}</nav>
      <div class="am-main">
      ${P('team', `${head('team', 'Team & companies', 'Choose who answers, and for which companies. This is where you decide what the administrator and every team member answers.')}
        <div class="am-box">${sw('am-pu', c.perUser, 'Control auto reply per team member', 'ON: a mail is answered only by the person its company is assigned to (Organizations page), only if you allowed them and they have their own switch ON, and only from their companies\' order data. OFF: one setting for everybody.')}</div>
        <div class="am-people ${c.perUser ? '' : 'am-dim'}" id="am-team"><div class="am-pe-h"><span>Person</span><span>Allowed</span><span>Switch on</span><span>Answers for these companies</span></div>${team.map(personRow).join('')}</div>
        <div class="am-note ${c.perUser ? '' : 'am-dim'}"><b>Allowed</b> = you let this person use auto reply. <b>Switch on</b> = their own on / off (they can also change it in Mail → My auto reply). <b>Companies</b>: press <i>Choose</i> and tick the companies. Nothing ticked = a team member answers every company assigned to them, the administrator answers every company. A team member can only be narrowed inside their own assigned companies. If the person a company is assigned to has auto reply off, nobody else answers it.</div>`)}
      ${P('routes', `${head('mail', 'Mail from an address or domain', 'When a mail comes from this address or domain, the AI answers only from the order sheets of the companies you choose.')}
        <div class="am-note" style="margin-top:0">A domain such as <b>bank.com</b> covers anybody@bank.com and anybody@branch.bank.com. It works even when the sender is not registered under Organizations. An exact address wins over a domain.</div>
        <div id="am-routes">${(c.routes || []).map(routeRow).join('')}</div><button class="btn sm" id="am-rtadd" type="button">${ic('plus')} Add an address / domain</button>`)}
      ${P('reply', `${head('send', 'How replies are made', 'When a reply is sent, in which language, and what it may share.')}
        <div class="am-grid"><div class="field"><label>When a reply is ready</label><select id="am-mode"><option value="draft" ${c.mode === 'draft' ? 'selected' : ''}>Keep it as a draft: a person approves each one (recommended)</option><option value="auto" ${c.mode === 'auto' ? 'selected' : ''}>Send it automatically</option></select></div>
        <div class="field"><label>Whose mail is answered</label><select id="am-snd"><option value="known" ${c.senders === 'known' ? 'selected' : ''}>Only registered companies (Organizations): safest</option><option value="any" ${c.senders === 'any' ? 'selected' : ''}>Anyone (only the orders named in their mail)</option></select></div>
        <div class="field"><label>Language of replies</label><input id="am-lang" value="${esc(c.language)}" placeholder="English"></div>
        <div class="field"><label>Mailboxes it answers</label>${picker('', boxes, c.mailboxes, 'Every mailbox', 'am-box')}</div></div>
        <div class="am-box">${sw('am-cu', c.customerUpdates, 'Tell the customer by e-mail when the dispatch person answers and when it is dispatched', 'Follows the draft / automatic choice above.')}${sw('am-pr', c.includePrices, 'Allow prices, rates and amounts in replies', 'Off = columns whose name contains the words below are never shared.')}</div>
        <div class="am-grid"><div class="field"><label>Sheet columns it may share <small class="hint">(comma separated, empty = all except prices)</small></label><input id="am-sf" value="${esc(c.shareFields)}" placeholder="e.g. item, quantity, remarks"></div><div class="field"><label>Words that mark a price column</label><input id="am-pw" value="${esc(c.priceWords)}"></div></div>`)}
      ${P('trig', `${head('search', 'Which mails count as a status question', 'Decide when the desk reacts to an incoming mail.')}
        <div class="am-grid"><div class="field"><label>Mails it reacts to</label><select id="am-trg"><option value="keywords" ${c.triggerMode !== 'all' ? 'selected' : ''}>Only mails that contain a keyword (below)</option><option value="all" ${c.triggerMode === 'all' ? 'selected' : ''}>Track every mail (any mail that names an order number)</option></select></div>
        <div class="field"><label>Your keywords <small class="hint">(comma or new line; words or phrases)</small></label><textarea id="am-kw" rows="3" placeholder="e.g. kab milega, delivery date, material not received, dispatch kab">${esc(c.keywords || '')}</textarea></div></div>
        <div class="am-box">${sw('am-bk', c.builtinKeywords !== false, 'Also use the built-in words', 'status, deliver, dispatch, pending, track, CN, consignment, shipment, where, when, update, urgent, reminder, follow-up, not received, awaiting ...')}${sw('am-af', c.aiFind !== false, 'Let the AI read the mail and find the PO / P.R / DC / CN numbers', 'Any wording, any layout. Each number is looked up in the company order sheets. The normal number search always runs as well. Needs the AI key.')}${sw('am-ad', c.aiDetect, 'When no keyword matches, let the AI decide whether the customer wants a status', 'Needs the AI key. Catches questions worded in a way your keywords do not cover.')}</div>`)}
      ${P('know', `${head('spark', 'What it knows and what it may do', 'Add your own rules, company facts and ready answers.')}
        <div class="field"><label>Extra rules for the AI</label><textarea id="am-ins" rows="3" placeholder="e.g. Always greet with 'Dear Sir'. Dispatch happens Monday to Saturday before 5 pm.">${esc(c.instructions)}</textarea></div>
        <div class="field"><label>Extra data / company facts it can use</label><textarea id="am-kn" rows="5" placeholder="Paste anything it may quote: dispatch days, courier details, policies, contact person names, FAQ ...">${esc(c.knowledge)}</textarea></div>
        <div class="field"><label>Custom answers <small class="hint">(when a mail contains these words, the AI also gets this answer)</small></label><div id="am-qas">${(c.qa || []).map(qaRow).join('')}</div><button class="btn sm" id="am-qadd" type="button">${ic('plus')} Add an answer</button></div>`)}
      ${P('wa', `${head('phone', 'Dispatch follow-up on WhatsApp', 'Ask the dispatch person when a pending order will go out, and tell the customer.')}
        <div class="am-box">${sw('am-wa', w.enabled, 'When the order in the mail is still pending dispatch, ask the dispatch person on WhatsApp', 'Their answer ("tomorrow", "5 Dec", "dispatched CN 123") is saved and the customer is told by e-mail.')}</div>
        <div class="am-grid4"><div class="field"><label>Ask after (minutes)</label><input id="am-ask" type="number" min="0" value="${w.askDelayMin}"></div><div class="field"><label>Remind every (minutes)</label><input id="am-rem" type="number" min="5" value="${w.remindMin}"></div><div class="field"><label>Reminders before alerting you</label><input id="am-max" type="number" min="0" max="10" value="${w.maxReminders}"></div><div class="field"><label>Alert number (yours)</label><input id="am-alp" value="${esc(w.alertPhone)}" placeholder="WhatsApp number"></div></div>
        <div class="am-box">${sw('am-dg', (w.digest || {}).on, 'Every day, send each dispatch person ONE WhatsApp report of the orders still pending dispatch', 'Lists PO / DC / P.R, company, branch, address, who asked and since when. They reply with AM + number and a date, or “dispatched CN …”.')}
          <div class="am-inl"><label>Send at</label><input id="am-dgt" type="time" value="${esc((w.digest || {}).time || '10:00')}" style="width:130px"><button class="btn sm" id="am-dgnow" type="button">Send the report now</button><span class="hint" id="am-dgout"></span></div></div>
        <div class="field"><label>Ready-made answers for the dispatch person</label><div class="hint" style="margin-bottom:8px">Each answer gets a number in the WhatsApp question; the dispatch person types the number (e.g. <b>2</b>, or <b>1 tomorrow</b> when a date is needed) and the customer is mailed the reply you wrote. You can use <b>{order}</b> <b>{po}</b> <b>{dc}</b> <b>{company}</b> <b>{date}</b> <b>{name}</b>. A free-text answer still works.</div>
          <input id="am-pq" value="${esc(w.preQuestion || '')}" placeholder="Question shown above the numbered answers" style="margin-bottom:8px"><div id="am-chs">${(w.choices || []).map(chRow).join('')}</div><button class="btn sm" id="am-chadd" type="button">${ic('plus')} Add a ready-made answer</button>
          <div class="field" style="margin-top:10px"><label>Reply to the customer</label><select id="am-cm"><option value="ai" ${w.choiceMode !== 'exact' ? 'selected' : ''}>AI uses my text and may improve the wording (recommended)</option><option value="exact" ${w.choiceMode === 'exact' ? 'selected' : ''}>Send my text exactly as written</option></select></div></div>
        <div class="field"><label>Who handles dispatch</label><div id="am-rules">${(w.rules || []).map(ruleRow).join('')}</div><datalist id="am-co">${(c.companies || []).map(n => `<option value="${esc(n)}">`).join('')}</datalist><button class="btn sm" id="am-radd" type="button">${ic('plus')} Add a dispatch person</button><div class="hint" style="margin-top:6px">One line with * covers every company. A line for a specific company wins over *.</div></div>`)}
      ${P('mon', `${head('inbox', 'Drafts & activity', 'Approve drafts, watch dispatch follow-ups, read the log, or try a pretend mail.')}
        <div class="am-tabs" id="am-tabs">${[['drafts', `Drafts to approve (${drafts})`], ['jobs', `Dispatch follow-ups (${jobs})`], ['log', 'Activity'], ['test', 'Test']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" type="button" data-t="${k}">${l}</button>`).join('')}<button class="btn sm ghost" id="am-rf" type="button" title="Refresh">${ic('refresh')}</button></div><div id="am-pane"></div>`)}
      </div>
    </div>
    <div class="am-savebar"><span id="am-dirty" class="hint">All changes saved</span><button class="btn primary" id="am-save">Save auto-mail settings</button></div>`;
    syncAll(); pane(); wire(); dirty = false;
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
    perUser: $('#am-pu', root).checked, team: $$('#am-team .am-person', root).map(r => ({ id: r.dataset.u, allowed: $('.am-ua', r).checked, on: $('.am-uo', r).checked, companies: picked($('.am-uc', r)) })),
    routes: $$('.am-route', root).map(r => ({ id: r.dataset.id, match: $('.am-rm', r).value, companies: picked($('.am-rco', r)) })),
    mode: $('#am-mode', root).value, senders: $('#am-snd', root).value, language: $('#am-lang', root).value, mailboxes: picked($('#am-box', root)),
    customerUpdates: $('#am-cu', root).checked, includePrices: $('#am-pr', root).checked, instructions: $('#am-ins', root).value, knowledge: $('#am-kn', root).value, shareFields: $('#am-sf', root).value, priceWords: $('#am-pw', root).value,
    qa: $$('.am-qa', root).map(r => ({ id: r.dataset.id, q: $('.am-qq', r).value, a: $('.am-qa-a', r).value })),
    wa: { enabled: $('#am-wa', root).checked, askDelayMin: $('#am-ask', root).value, remindMin: $('#am-rem', root).value, maxReminders: $('#am-max', root).value, alertPhone: $('#am-alp', root).value, digest: { on: $('#am-dg', root).checked, time: $('#am-dgt', root).value }, preQuestion: $('#am-pq', root).value, choiceMode: $('#am-cm', root).value, choices: $$('.am-ch', root).map(r => ({ id: r.dataset.id, label: $('.am-chl', r).value, customer: $('.am-chc', r).value, needDate: $('.am-chd', r).checked })), rules: $$('.am-rule', root).map(r => ({ id: r.dataset.id, company: $('.am-rc', r).value.trim() || '*', name: $('.am-rn', r).value, phone: $('.am-rp', r).value })) },
  });
  const markDirty = () => { dirty = true; const d = $('#am-dirty', root); if (d) { d.textContent = 'Unsaved changes'; d.classList.add('am-unsaved'); } };
  function wire() {
    $('#am-on', root).onchange = async e => { const on = e.target.checked; try { c = await api('/automail', { method: 'PUT', body: { enabled: on } }); toast(on ? 'Auto mail is ON' : 'Auto mail is OFF'); draw(); } catch (er) { toast(er.message, true); e.target.checked = !on; } };
    $('#am-dgnow', root).onclick = async () => { const o = $('#am-dgout', root); o.textContent = 'Sending…'; try { await api('/automail', { method: 'PUT', body: collect() }); const r = await api('/automail/digest', { method: 'POST', body: {} }); o.textContent = r.messages ? `Sent to ${r.people} dispatch person(s): ${r.orders} pending order(s).` : r.people ? 'Not sent: is WhatsApp connected?' : 'Nothing is pending, nothing to send.'; } catch (e) { o.textContent = ''; toast(e.message, true); } };
    $('#am-save', root).onclick = async () => { try { const b = collect(); c = await api('/automail', { method: 'PUT', body: b }); toast('Auto-mail settings saved'); draw(); } catch (e) { toast(e.message, true); } };
    const add = (sel, html) => { $(sel, root).insertAdjacentHTML('beforeend', html); syncAll(); markDirty(); };
    $('#am-rtadd', root).onclick = () => add('#am-routes', routeRow({ id: '', match: '', companies: [] }));
    $('#am-chadd', root).onclick = () => add('#am-chs', chRow({ id: '', label: '', customer: '', needDate: false }));
    $('#am-qadd', root).onclick = () => add('#am-qas', qaRow({ id: '', q: '', a: '' }));
    $('#am-radd', root).onclick = () => add('#am-rules', ruleRow({ id: '', company: '*', name: '', phone: '' }));
    root.oninput = e => { if (e.target.closest('#am-pane') || e.target.classList.contains('amp-q')) { if (e.target.classList.contains('amp-q')) { const q = e.target.value.trim().toLowerCase(); e.target.closest('.amp-pop').querySelectorAll('.amp-it').forEach(l => { l.hidden = !!q && !l.textContent.toLowerCase().includes(q); }); } return; } markDirty(); };
    root.onchange = e => {
      if (e.target.closest('#am-pane') || e.target.id === 'am-on' || e.target.classList.contains('amp-q')) return;
      const p = e.target.closest('.amp'); if (p) ampSync(p);
      if (e.target.id === 'am-pu') $$('#am-team, .am-note', root).forEach(x => x.classList.toggle('am-dim', !e.target.checked));
      markDirty();
    };
    root.onclick = async e => {
      const sn = e.target.closest('[data-amsec]'); if (sn) { sec = sn.dataset.amsec; $$('#am-nav [data-amsec]', root).forEach(b => b.classList.toggle('on', b === sn)); $$('.am-panel', root).forEach(p => { p.hidden = p.dataset.s !== sec; }); return; }
      const pb = e.target.closest('.amp-btn'); if (pb) { const pop = pb.closest('.amp').querySelector('.amp-pop'); $$('.amp-pop', root).forEach(x => { if (x !== pop) x.hidden = true; }); pop.hidden = !pop.hidden; if (!pop.hidden) { const q = $('.amp-q', pop); if (q) q.focus(); } return; }
      const pa = e.target.closest('.amp-act [data-a]'); if (pa) { const p = pa.closest('.amp'); p.querySelectorAll('.amp-it:not([hidden]) input').forEach(i => { i.checked = pa.dataset.a === 'all'; }); ampSync(p); markDirty(); return; }
      const px = e.target.closest('.amp-chip [data-x]'); if (px) { const p = px.closest('.amp'); const i = [...p.querySelectorAll('.amp-list input')].find(x => x.value === px.dataset.x); if (i) i.checked = false; ampSync(p); markDirty(); return; }
      if (!e.target.closest('.amp')) $$('.amp-pop', root).forEach(x => { x.hidden = true; });
      const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; $$('#am-tabs [data-t]', root).forEach(b => b.classList.toggle('on', b === t)); return pane(); }
      if (e.target.closest('#am-rf')) return load();
      const rtx = e.target.closest('.am-rtx'); if (rtx) { rtx.closest('.am-route').remove(); return markDirty(); }
      const chx = e.target.closest('.am-chx'); if (chx) { chx.closest('.am-ch').remove(); return markDirty(); }
      const qx = e.target.closest('.am-qx'); if (qx) { qx.closest('.am-qa').remove(); return markDirty(); }
      const rx = e.target.closest('.am-rx'); if (rx) { rx.closest('.am-rule').remove(); return markDirty(); }
      const card = e.target.closest('[data-p]');
      if (card && e.target.closest('.am-send')) { try { c = await api(`/automail/pending/${card.dataset.p}/send`, { method: 'POST', body: { text: $('textarea', card).value } }); toast('Reply sent'); draw(); } catch (er) { toast(er.message, true); } return; }
      if (card && e.target.closest('.am-dis')) { try { c = await api(`/automail/pending/${card.dataset.p}/discard`, { method: 'POST', body: {} }); draw(); } catch (er) { toast(er.message, true); } return; }
      const jc = e.target.closest('.am-jc'); if (jc) { try { c = await api(`/automail/jobs/${jc.dataset.j}/close`, { method: 'POST', body: {} }); draw(); } catch (er) { toast(er.message, true); } return; }
      if (e.target.closest('#amt-go')) { const out = $('#amt-out', root); out.textContent = 'Working…'; try { const r = await api('/automail/test', { method: 'POST', body: { from: $('#amt-from', root).value, subject: $('#amt-sub', root).value, text: $('#amt-txt', root).value } }); out.textContent = `${r.result}\n\nNumbers the AI found: ${(r.numbers || []).join(', ') || '—'}   Answered by: ${r.answeredBy || '—'}   Sender rule: ${r.route || '—'}   Sender company: ${r.company || '—'}   Looks like an enquiry: ${r.enquiry ? 'yes (' + r.enquiryWhy + ')' : 'no'}   Automatic mail: ${r.automatic ? 'yes' : 'no'}\n${(r.orders || []).map(o => `Order ${o.ref} (${o.company}) — ${o.status}${o.pending ? ' · pending → WhatsApp follow-up' : ''}`).join('\n')}${(r.whatsapp || []).length ? '\nWhatsApp: ' + r.whatsapp.join('; ') : ''}${r.reply ? `\n\n--- reply (${r.source}) ---\n${r.reply}` : ''}`; } catch (er) { out.textContent = er.message; } }
    };
  }
  load();
  if (!root._amT) root._amT = setInterval(() => { if (!root.isConnected) { clearInterval(root._amT); return; } if (dirty) return; if (!document.activeElement || !root.contains(document.activeElement) || !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) load(); }, 30000);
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
