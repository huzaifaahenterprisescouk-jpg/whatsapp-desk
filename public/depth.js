/* Ripple on 3D buttons (press feedback). Safe: only adds a short-lived <span>, never changes handlers. */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('pointerdown', function (e) {
    var t = e.target.closest && e.target.closest('.btn:not(.ghost),.seg button,.an-t1,.an-look'); if (!t || t.disabled) return;
    var r = t.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement('span');
    s.className = 'rip'; s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
    if (getComputedStyle(t).position === 'static') t.style.position = 'relative';
    t.appendChild(s); setTimeout(function () { s.remove(); }, 650);
  }, true);
})();
