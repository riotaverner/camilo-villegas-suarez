/* One photo viewer for every page: previous, next, close, arrow keys, Escape and swipe.
   Viewer([{src, w, h, alt, no, cap, paper}], {onshow}) returns {open(i)}. */
window.Viewer = function (items, opt) {
  opt = opt || {};
  var root = document.documentElement, el = window.Viewer.el, cur = 0, back = null;
  if (!el) {
    el = window.Viewer.el = document.createElement('div'); el.className = 'vw';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Photograph');
    el.innerHTML = '<img alt=""><div class="vw-bar"><p class="vw-c" aria-live="polite"></p><div class="vw-nav"><button type="button" data-d="-1">Previous</button><button type="button" data-d="1">Next</button><button type="button" data-x>Close</button></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) { var t = e.target; if (t.dataset.d) el.api.show(+t.dataset.d); else if (t.hasAttribute('data-x') || t === el) el.api.close(); });
    var x0 = null, y0 = 0;
    el.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) el.api.show(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (!el.classList.contains('open')) return;
      if (e.key === 'Escape') el.api.close(); else if (e.key === 'ArrowRight') el.api.show(1); else if (e.key === 'ArrowLeft') el.api.show(-1);
      else if (e.key === 'Tab') {
        var b = [].slice.call(el.querySelectorAll('button')), k = b.indexOf(document.activeElement);
        if (e.shiftKey && k <= 0) { e.preventDefault(); b[b.length - 1].focus(); } else if (!e.shiftKey && (k < 0 || k === b.length - 1)) { e.preventDefault(); b[0].focus(); }
      }
    });
  }
  var im = el.querySelector('img'), cap = el.querySelector('.vw-c');
  function put(i) {
    cur = (i + items.length) % items.length; var p = items[cur];
    im.removeAttribute('width'); im.removeAttribute('height'); if (+p.w) { im.width = p.w; im.height = p.h; }
    im.src = p.src; im.alt = p.alt || ''; im.className = p.paper ? 'paper' : '';
    cap.textContent = ''; var b = document.createElement('b'); b.textContent = p.no; cap.appendChild(b); cap.appendChild(document.createTextNode(p.cap));
    if (opt.onshow) opt.onshow(cur);
  }
  var api = {
    show: function (d) { put(cur + d); },
    close: function () { el.classList.remove('open'); root.style.overflow = api.was || ''; if (back) back.focus({ preventScroll: true }); }
  };
  return {
    open: function (i) { el.api = api; back = document.activeElement; api.was = root.style.overflow; put(i); el.classList.add('open'); root.style.overflow = 'hidden'; el.querySelector('[data-x]').focus({ preventScroll: true }); }
  };
};
