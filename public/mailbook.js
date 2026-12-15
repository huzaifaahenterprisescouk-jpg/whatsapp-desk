/* Address book for e-mail: save people (name, e-mail, company, phone, note). Everyone on the team sees the same list;
   saved people appear first when you type in To / Cc / Bcc and their name is shown on the address chip. */
S.mailBook = S.mailBook || { list: [], loaded: false };
async function bookLoad(force) { if (S.mailBook.loaded && !force) return S.mailBook.list; try { S.mailBook.list = (await api('/mailbook')).contacts || []; S.mailBook.loaded = true; if (typeof rcLearn === 'function') { rcLearn(); } } catch (e) { } return S.mailBook.list; }
function bookModal() {
  let edId = '', q = '';
  modal(`<h3>${ic('user')} Contacts</h3><div class="hint">People you save here are suggested when you write an e-mail and their name shows instead of the address. Everyone on the team sees this list.</div>
    <input type="search" id="bkq" placeholder="Search name, e-mail or company" style="width:100%;margin:8px 0">
    <div id="bkl" style="max-height:240px;overflow:auto;border:1px solid var(--line);border-radius:8px"></div>
    <div class="grid2" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">
      <input id="bkn" placeholder="Name *"><input id="bke" type="email" placeholder="E-mail address *">
      <input id="bkc" placeholder="Company / department"><input id="bkp" placeholder="Phone (optional)">
      <input id="bkt" placeholder="Note (optional)" style="grid-column:1/3"></div>
    <div class="acts"><button class="btn" id="bkx">Close</button><button class="btn" id="bkr" hidden>Cancel edit</button><button class="btn primary" id="bks">Add contact</button></div>`, (bg, close) => {
    const $b = s => $(s, bg), draw = () => {
      const k = q.toLowerCase(), rows = S.mailBook.list.filter(c => !k || (c.name + ' ' + c.email + ' ' + (c.company || '')).toLowerCase().includes(k)).sort((a, b) => a.name.localeCompare(b.name));
      $b('#bkl').innerHTML = rows.length ? rows.map(c => `<div class="bkr" data-id="${esc(c.id)}" style="display:flex;align-items:center;gap:8px;padding:7px 10px;border-bottom:1px solid var(--line)"><div style="flex:1;min-width:0"><b>${esc(c.name)}</b> <span style="color:var(--ink-3)">${esc(c.email)}</span><div style="font-size:12px;color:var(--ink-3)">${esc([c.company, c.phone, c.note].filter(Boolean).join(' · '))}</div></div><button class="ib sm" data-ed title="Edit">${ic('edit')}</button><button class="ib sm" data-rm title="Delete">${ic('trash')}</button></div>`).join('') : '<div class="hint" style="padding:12px">No contacts yet. Add the first one below.</div>';
    };
    const clear = () => { edId = ''; ['n', 'e', 'c', 'p', 't'].forEach(x => $b('#bk' + x).value = ''); $b('#bks').textContent = 'Add contact'; $b('#bkr').hidden = true; };
    bookLoad(true).then(draw); draw();
    $b('#bkq').oninput = e => { q = e.target.value; draw(); };
    $b('#bkx').onclick = close; $b('#bkr').onclick = clear;
    $b('#bkl').onclick = async e => {
      const row = e.target.closest('.bkr'); if (!row) return; const c = S.mailBook.list.find(x => x.id === row.dataset.id); if (!c) return;
      if (e.target.closest('[data-ed]')) { edId = c.id; $b('#bkn').value = c.name; $b('#bke').value = c.email; $b('#bkc').value = c.company || ''; $b('#bkp').value = c.phone || ''; $b('#bkt').value = c.note || ''; $b('#bks').textContent = 'Save changes'; $b('#bkr').hidden = false; $b('#bkn').focus(); }
      else if (e.target.closest('[data-rm]') && confirm('Delete ' + c.name + ' from contacts?')) { try { await api('/mailbook/' + c.id, { method: 'DELETE' }); await bookLoad(true); draw(); } catch (er) { toast(er.message, true); } }
    };
    $b('#bks').onclick = async () => {
      const body = { id: edId, name: $b('#bkn').value.trim(), email: $b('#bke').value.trim().toLowerCase(), company: $b('#bkc').value.trim(), phone: $b('#bkp').value.trim(), note: $b('#bkt').value.trim() };
      if (!body.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) return toast('Write the name and a correct e-mail address', true);
      try { await api('/mailbook', { method: 'POST', body }); await bookLoad(true); clear(); draw(); toast('Saved'); } catch (er) { toast(er.message, true); }
    };
  });
}
setTimeout(() => bookLoad(), 1500);

// pick several saved / known people at once (used by Forward)
function bookPick(done) {
  const all = mailContacts(); let q = '';
  modal(`<h3>${ic('user')} Choose people</h3><input type="search" id="bpq" placeholder="Search name or e-mail" style="width:100%;margin:6px 0"><div id="bpl" style="max-height:300px;overflow:auto;border:1px solid var(--line);border-radius:8px"></div>
    <div class="acts"><button class="btn" id="bpx">Cancel</button><button class="btn primary" id="bpo">Add selected</button></div>`, (bg, close) => {
    const sel = new Set(), draw = () => {
      const k = q.toLowerCase(), rows = all.filter(c => !k || (c.name + ' ' + c.email).toLowerCase().includes(k)).slice(0, 80);
      $('#bpl', bg).innerHTML = rows.map(c => `<label class="fchk" style="padding:6px 10px;border-bottom:1px solid var(--line);display:flex;gap:8px;align-items:center"><input type="checkbox" data-e="${esc(c.email)}" ${sel.has(c.email) ? 'checked' : ''}><span style="flex:1"><b>${esc(c.name || c.email)}</b> <span style="color:var(--ink-3)">${c.name ? esc(c.email) : ''}</span></span><small style="color:var(--ink-3)">${esc(c.tag || '')}</small></label>`).join('') || '<div class="hint" style="padding:12px">No one found. Add people in Contacts.</div>';
    };
    draw(); $('#bpq', bg).oninput = e => { q = e.target.value; draw(); };
    $('#bpl', bg).onchange = e => { const c = e.target.closest('[data-e]'); if (c) c.checked ? sel.add(c.dataset.e) : sel.delete(c.dataset.e); };
    $('#bpx', bg).onclick = close; $('#bpo', bg).onclick = () => { close(); done([...sel]); };
  });
}
