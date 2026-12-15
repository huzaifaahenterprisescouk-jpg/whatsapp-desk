/* Floating windows (the "New Message" compose window, the Find PO / P.R window) belong to the section where you opened them:
   when you go to another section they are hidden, and they come back (with everything you typed) when you return to that section. */
(function () {
  const SEL = '#cwin,#powin', tagOf = el => el.dataset.vtag;
  const tag = el => { if (!el.dataset.vtag) el.dataset.vtag = (typeof S !== 'undefined' && S.view) || ''; };
  const sync = () => {
    const v = (typeof S !== 'undefined' && S.view) || '';
    document.querySelectorAll(SEL).forEach(el => { tag(el); const show = tagOf(el) === v; if (show && el.dataset.fh) { el.style.display = ''; delete el.dataset.fh; } else if (!show && !el.dataset.fh) { el.style.display = 'none'; el.dataset.fh = '1'; } });
  };
  new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.matches && n.matches(SEL)) { n.dataset.vtag = (typeof S !== 'undefined' && S.view) || ''; } }); sync(); }).observe(document.body, { childList: true });
  setInterval(sync, 200); window.addEventListener('hashchange', () => setTimeout(sync, 0));
})();
