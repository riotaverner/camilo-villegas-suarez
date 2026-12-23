/* Pieces — motion. The page is complete without this file; reduced-motion visitors get the static page. */
(function () {
  var html = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var section = $('#cards'), cards = $$('.card'), navH = 67, tops = [], stickH = 0;   /* stickH: how much of the header stays on screen (none on phones) */
  if (reduce) html.classList.add('static'); else html.classList.add('fx');

  function toCard(i) {
    if (i < 0) return;
    var ixh = $('#idx') ? $('#idx').offsetHeight : 0, y = (tops[i] !== undefined ? tops[i] : cards[i].getBoundingClientRect().top + window.scrollY) - stickH - ixh - 16;
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ───────── The rail ───────── */
  (function () {
    var sec = $('#railSec'); if (!sec) return;
    var scroller = $('#scroller'), strip = $('#strip'), top = $('.top', sec), stringEl = $('#string'), photo = $('#photo'), panel = $('#panel'), bar = $('#bar');
    var ropes = $$('#rope path'), hintT = $('#hintT'), hintDefault = hintT.textContent;
    var gs = $$('.g', sec).map(function (el, i) {
      return { el: el, gi: $('.gi', el), tag: $('.tag', el), i: i, piece: +el.dataset.piece, name: el.dataset.name, a: 0, v: 0, ta: 0, b: 0, bv: 0, inside: false, x: 0, y: 0, w: 0, h: 0,
        k: 9, c: 0.75 + (i % 3) * 0.08, kb: 5 + (i % 3) * 0.6, cb: 0.9, sx: 0, sy: 0, sc: 1, tr: parseFloat(getComputedStyle(el).getPropertyValue('--tr')) || 6 };
    });
    var panHold = 0, stepping = false, pending = 0;
    var mobile = false, W = 0, SH = 0, SW = 0, H = 0, cur = -1, hov = -1, lastFocus = null, byKey = false, ready = false, panT = null, dragging = false;
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function place(g) { g.el.style.transform = 'translate(' + g.sx.toFixed(1) + 'px,' + g.sy.toFixed(1) + 'px) scale(' + g.sc.toFixed(3) + ')'; }
    function curveY(x, y0, sag, ext) { var t = (x + ext) / (SW + 2 * ext); return y0 + 2 * t * (1 - t) * 2 * sag; }
    var Y0 = 0, SAG = 0, EXT = 60;

    function layout() {
      var wasMobile = mobile; mobile = window.innerWidth <= 820;
      var vw = $('#pViews'); if (mobile) { if (vw.parentNode !== panel) panel.insertBefore(vw, $('#pDesc')); } else if (vw.parentNode !== sec) sec.appendChild(vw);
      var first = gs[0].el; H = first.offsetHeight / (parseFloat(getComputedStyle(first).getPropertyValue('--h')) || 1);
      W = scroller.clientWidth; SH = scroller.clientHeight;
      gs.forEach(function (g) { g.w = g.el.offsetWidth; g.h = g.el.offsetHeight; });
      var hm = Math.max.apply(null, gs.map(function (g) { return g.h; }));
      gs.forEach(function (g) { g.k = 7.5 + 9 * (1 - g.h / hm); });           /* longer pieces swing slower: about 2.3s a swing for jeans, 1.6s for the caps */
      var gap = H * (mobile ? 0.08 : 0.03), total = gs.reduce(function (s, g) { return s + g.w; }, 0) + gap * (gs.length - 1);
      SW = mobile ? total + 48 : Math.max(W, total + W * 0.1);
      strip.style.width = SW + 'px';
      Y0 = mobile ? 34 : (top.offsetTop + top.offsetHeight + H * 0.03); SAG = 0; var lhs = gs.map(function (g) { return g.h * (parseFloat(g.el.dataset.lh) || 1.6) / 100; }).sort(function (p, q) { return p - q; }), PH = Math.max(8, Math.min(H * .04, Math.round(lhs[lhs.length >> 1] * 1.05))), pole = $('#pole');   /* the pole fills the loop of the hooks */ Y0 += PH / 2; if (pole) { pole.style.setProperty('--ph', PH + 'px'); pole.style.top = (Y0 - PH / 2) + 'px'; }
      var x = mobile ? 24 : (SW - total) / 2;
      gs.forEach(function (g) {
        g.x = x; g.y = Y0 - PH / 2 - g.h * (parseFloat(g.el.dataset.hy) || 1.5) / 100 + .5;   /* the inside of each hook rests on top of the pole */
        g.x = Math.round(g.x); g.y = Math.round(g.y); g.el.style.left = g.x + 'px'; g.el.style.top = g.y + 'px';
        x += g.w + gap;
      });
      var sw = Math.max(3, W * 0.0032);
      ropes.forEach(function (p, n) {
        var o = n === 1 ? sw * 0.36 : n === 2 ? -sw * 0.3 : 0;
        p.setAttribute('d', 'M' + (-EXT) + ' ' + (Y0 + o) + 'Q' + (SW / 2) + ' ' + (Y0 + 2 * SAG + o) + ' ' + (SW + EXT) + ' ' + (Y0 + o));
        if (n === 0) p.setAttribute('stroke-width', sw);
      });
      if (!ready || wasMobile !== mobile) { scroller.scrollLeft = mobile ? Math.min(120, gs[0].w * 0.35) : (SW - W) / 2; lx = scroller.scrollLeft; sec.style.setProperty('--wx', Math.round(-lx * 0.4)); }
      hintDefault = mobile ? 'Swipe, tap a piece' : 'Pick a piece';
      if (hov < 0) hintT.textContent = hintDefault;
      progress();
      if (cur >= 0) open(cur, true);
    }
    function progress() {
      var max = SW - W; bar.style.display = max > 4 ? '' : 'none';
      if (max > 4) bar.style.setProperty('--bx', ((scroller.scrollLeft / max) * 150) + '%');
    }

    /* Each garment is a small pendulum on its hook: a few degrees, slow, and it comes to rest. The swing tag trails it. */
    var running = false, last = 0, px = null, py = 0, push = 0;
    function frame(t) {
      var dt = Math.min(0.033, (t - last) / 1000 || 0.016); last = t;
      var p = clamp(push, -16, 16), busy = false, sr = scroller.getBoundingClientRect(), sl = scroller.scrollLeft; push = 0;
      if (panT !== null && cur < 0 && !dragging) {
        var d = panT - sl; if (Math.abs(d) > 0.5) { scroller.scrollLeft = sl + d * Math.min(1, dt * 3.2); busy = true; }
      }
      gs.forEach(function (g) {
        if (px !== null && cur < 0 && !mobile) {
          var cx = sr.left + g.x + g.w / 2 - sl, gy = sr.top + g.y;
          var inside = py > gy && py < gy + g.h && Math.abs(px - cx) < g.w * 0.46;
          if (inside && !g.inside && p) {                                        /* a hand brushing past: one small nudge, mostly a turn on the hook */
            var s = clamp(p, -10, 10) / 10;
            g.v += s * 1.8; g.bv += s * 15;
          }
          g.inside = inside;
        } else g.inside = false;
        g.v = clamp(g.v, -6, 6); g.bv = clamp(g.bv, -20, 20);
        g.v += (-g.k * g.a - g.c * g.v) * dt; g.a += g.v * dt;                   /* sideways swing: a degree or two, slow, dies away */
        g.bv += (-g.kb * g.b - g.cb * g.bv) * dt; g.b += g.bv * dt;              /* turn about the hook */
        g.ta += (g.a * 2.4 + g.b * 0.25 - g.ta) * Math.min(1, dt * 4);          /* the tag lags behind */
        if (Math.abs(g.a) < 0.006 && Math.abs(g.v) < 0.02 && Math.abs(g.b) < 0.03 && Math.abs(g.bv) < 0.05 && Math.abs(g.ta) < 0.04) { g.a = g.v = g.b = g.bv = g.ta = 0; } else busy = true;
        g.gi.style.transform = 'rotate(' + g.a.toFixed(3) + 'deg) scaleX(' + Math.cos(g.b * 0.0174533).toFixed(4) + ')';   /* the turn on the hook, drawn flat so nothing shimmers */
        g.tag.style.transform = 'rotate(' + (g.tr - g.ta).toFixed(2) + 'deg)';
      });
      if (busy) requestAnimationFrame(frame); else running = false;
    }
    function wake() { if (!running && !reduce) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
    function kick(g, v) { g.v += v * 0.3; g.bv += v * 2.2; wake(); }
    var idleT, lastMove = 0;
    sec.addEventListener('pointermove', function (e) {
      if (px !== null) push += e.clientX - px; px = e.clientX; py = e.clientY; lastMove = Date.now();
      if (!reduce && fine) { var rr = sec.getBoundingClientRect(), f = clamp((e.clientX - rr.left) / rr.width, 0, 1); sec.style.setProperty('--lx', (22 + f * 56).toFixed(1) + '%'); }
      if (fine && !mobile && cur < 0 && SW > W && Date.now() > panHold && !dragging) { var r = scroller.getBoundingClientRect(); panT = clamp((e.clientX - r.left) / r.width, 0, 1) * (SW - W); }
      wake();
    });
    sec.addEventListener('pointerleave', function () { px = null; panT = null; sec.style.setProperty('--lx', '50%'); });
    /* drag to slide the rail */
    var dx0 = 0, sl0 = 0, moved = 0;
    scroller.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || cur >= 0) return; dragging = true; moved = 0; dx0 = e.clientX; sl0 = scroller.scrollLeft; });
    window.addEventListener('pointermove', function (e) { if (!dragging) return; var d = e.clientX - dx0; moved = Math.max(moved, Math.abs(d)); if (moved > 4) { scroller.classList.add('drag'); scroller.scrollLeft = sl0 - d; } });
    window.addEventListener('pointerup', function () { if (dragging) { dragging = false; scroller.classList.remove('drag'); panT = null; if (moved > 4) panHold = Date.now() + 1800; } });
    var ly = window.scrollY, lx = 0;
    window.addEventListener('scroll', function () {
      var d = clamp(window.scrollY - ly, -30, 30); ly = window.scrollY;
      if (cur >= 0 || window.scrollY > sec.offsetTop + sec.offsetHeight) return;
    }, { passive: true });
    scroller.addEventListener('scroll', function () {
      var d = clamp(scroller.scrollLeft - lx, -24, 24); lx = scroller.scrollLeft; progress(); sec.style.setProperty('--wx', Math.round(-lx * 0.4));
      if (mobile && cur < 0 && ready) { var mid = scroller.scrollLeft + W / 2, bi = 0, bd = 1e9; gs.forEach(function (g, i) { var dd = Math.abs(g.x + g.w / 2 - mid); if (dd < bd) { bd = dd; bi = i; } }); tint(bi); }
      if (cur < 0) { gs.forEach(function (g, i) { g.v += d * 0.012; g.bv += d * 0.05 * (i % 2 ? 1 : 0.6); }); wake(); }
    }, { passive: true });
    if (!reduce) (function idle() {
      idleT = setTimeout(function () {
        var r = sec.getBoundingClientRect();
        if (cur < 0 && r.bottom > 120 && r.top < window.innerHeight && Date.now() - lastMove > 2500) kick(gs[Math.floor(Math.random() * gs.length)], (Math.random() < 0.5 ? -1 : 1) * 1.6);
        idle();
      }, 6000 + Math.random() * 3000);
    })();

    /* Hover: the piece steps forward; only its nearest neighbours make a little room. */
    var redT = null;
    var TONES = { hoodie: ['#18233A', 1], track: ['#C99A2E', 0], jblack: ['#AEBBCB', 0], caps: ['#4A0404', 1], jindigo: ['#D2A63A', 0], scarf: ['#141312', 1], jblue: ['#6B0F12', 1] }, tinted = -2;
    function tint(i) {
      if (!mobile) {   /* a short wait before the block goes home, so slipping between two pieces (or a piece swinging under a still cursor) doesn't send it flying back and forth */
        clearTimeout(redT);
        var rx = i >= 0 ? Math.round(gs[i].x + gs[i].w / 2 - scroller.scrollLeft - Math.min(420, Math.max(220, W * 0.25)) / 2 - (parseFloat(sec.style.getPropertyValue('--wx')) || 0) * 0.25) + 'px' : '14vw';
        if (i >= 0) sec.style.setProperty('--rx', rx); else redT = setTimeout(function () { sec.style.setProperty('--rx', rx); }, 1400);
      }   /* the red block slides in behind the piece you are on */
      return;
      if (i === tinted) return; tinted = i;
      if (i < 0) { sec.classList.remove('dark'); sec.style.removeProperty('--bg'); return; }
      var t = TONES[gs[i].el.dataset.key]; if (!t) return;
      sec.style.setProperty('--bg', t[0]); sec.classList.toggle('dark', !!t[1]);
    }
    function setHover(i) {
      if (cur >= 0 || mobile) return;
      tint(i, 0.2);
      hov = i;
      gs.forEach(function (g, j) {
        var dist = j - i;
        if (i < 0) { g.sx = 0; g.sy = 0; g.sc = 1; }
        else if (dist === 0) { g.sx = 0; g.sy = 0; g.sc = 1.035; }
        else if (Math.abs(dist) === 1) { g.sx = dist * H * 0.012; g.sy = 0; g.sc = 1; }
        else { g.sx = 0; g.sy = 0; g.sc = 1; }
        g.el.classList.toggle('hov', dist === 0 && i >= 0); place(g);
      });
      if (i >= 0) { hintT.innerHTML = '<b></b>Piece 0' + gs[i].piece; hintT.firstChild.textContent = gs[i].name; }
      else hintT.textContent = hintDefault;
    }
    gs.forEach(function (g) {
      g.el.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') setHover(g.i); });
      g.el.addEventListener('pointerleave', function () { setHover(-1); });
      g.el.addEventListener('focus', function () { if (g.el.matches(':focus-visible')) { setHover(g.i); if (!mobile && cur < 0) { panT = clamp(g.x + g.w / 2 - W / 2, 0, Math.max(0, SW - W)); wake(); } } });
      g.el.addEventListener('blur', function () { if (hov === g.i) setHover(-1); });
      g.el.addEventListener('click', function (e) {
        if (cur === g.i || moved > 6 || !g.el.classList.contains('in')) { moved = 0; return; }
        if (reduce) { toCard(g.piece - 1); return; }
        byKey = e.detail === 0; lastFocus = g.el; open(g.i);
      });
    });

    /* One piece, looked at closely: it leaves the rail and hangs alone on a line beside its story. */
    var hang = { x: 0, y: 0 };
    function target(g) {
      var sl = scroller.scrollLeft, tx = sl + W * 0.34;
      var s = Math.min(SH * 0.9 / g.h, W * 0.36 / g.w, 3), ty = Math.max(SH * 0.085, SH * 0.46 - g.h * s / 2);
      hang.x = tx; hang.y = ty;
      return { sx: tx - (g.x + g.w / 2), sy: ty - g.y, sc: s };
    }
    function showPhoto(src, crop, ratio, on) {
      if (!on) { photo.classList.remove('on'); return; }
      var ph = Math.min(SH * 0.8, W * 0.4 / ratio), pw = ph * ratio;
      photo.style.left = (hang.x - pw / 2) + 'px'; photo.style.top = Math.max(20, Math.min(hang.y, SH - ph - 24)) + 'px'; photo.style.width = pw + 'px'; photo.style.height = ph + 'px';
      var pi = photo.firstElementChild; pi.src = src; pi.style.cssText = crop || '';
      photo.classList.remove('cut'); void photo.offsetWidth; photo.classList.add('on');
    }
    function fill(g) {
      var card = $('#p' + g.piece); if (!card) return;
      $('#pCount').textContent = '';
      $('#pTitle').textContent = g.name;
      $('#pNo').textContent = $('.no', card).textContent;
      $('#pDesc').innerHTML = $('.txt p', card).innerHTML;
      $('#pGo').setAttribute('href', '#p' + g.piece);
      var prev = gs[(g.i - 1 + gs.length) % gs.length], next = gs[(g.i + 1) % gs.length];
      $('#pPrev').textContent = '← ' + prev.name; $('#pNext').textContent = next.name + ' →';
      var v = $('#pViews'); v.textContent = '';
      var r = (getComputedStyle(card).getPropertyValue('--r') || '4/5').split('/'), ratio = (+r[0] || 4) / (+r[1] || 5);
      var shots = [], view = null;
      function btn(src, alt, isHang, crop) {
        var k = shots.length; shots.push({ src: src, alt: isHang ? g.name : alt, no: k + 1, cap: g.name, w: 0, h: 0, paper: isHang });
        var b = document.createElement('button'); b.type = 'button'; if (isHang) b.className = 'hang';
        b.setAttribute('aria-pressed', isHang ? 'true' : 'false'); b.setAttribute('aria-label', isHang ? 'The piece on its hanger' : 'Photograph: ' + alt);
        var im = document.createElement('img'); im.src = src; im.alt = ''; if (crop) im.style.cssText = crop; b.appendChild(im);
        b.addEventListener('click', function () {
          if (mobile) { if (view) view.open(k); return; }
          $$('button', v).forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
          if (isHang) { showPhoto('', '', 1, false); g.el.classList.remove('dim'); }
          else { g.el.classList.add('dim'); showPhoto(src, crop, ratio, true); }
        });
        v.appendChild(b);
      }
      btn($('.gi > img', g.el).src, '', true, '');
      var own = { jblack: 'c784f47b', jindigo: '2a777601', jblue: 'ad23d076' }, key = g.el.dataset.key, ims = $$('.ph img', card);
      if (own[key]) {                                                  /* each pair shows its own back view first, then the two group shots */
        var mine = ims.filter(function (im) { return im.src.indexOf(own[key]) > -1; });
        var group = ims.filter(function (im) { return !Object.keys(own).some(function (k) { return im.src.indexOf(own[k]) > -1; }); });
        ims = mine.concat(group);
      }
      ims.forEach(function (im) { btn(im.currentSrc || im.src, im.alt, false, im.getAttribute('style') || ''); });
      if (mobile && window.Viewer) view = window.Viewer(shots);
    }
    function open(i, quiet, from) {
      var g = gs[i]; if (!g) return;
      setHover(-1);
      if (cur >= 0 && cur !== i) { var o = gs[cur]; o.el.classList.remove('sel', 'dim', 'jump'); o.sx = o.sy = 0; o.sc = 1; place(o); }
      cur = i; panT = null; tint(i, 0.34);
      photo.classList.add('cut'); photo.classList.remove('on');
      if (mobile) {
        sec.classList.add('detail'); g.el.classList.add('sel'); if (!quiet) { fill(g); cardOrder(g.piece); } html.style.overflow = 'hidden'; panel.scrollTop = 0; if (!quiet) window.scrollTo({ top: sec.getBoundingClientRect().top + window.scrollY - stickH, behavior: 'smooth' });
        g.el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); if (byKey) setTimeout(function () { $('#pTitle').focus({ preventScroll: true }); }, 450); return;
      }
      var t = target(g);
      stringEl.style.left = hang.x + 'px'; stringEl.style.height = (hang.y + 2) + 'px';
      g.el.classList.add('sel'); sec.classList.add('detail');
      if (from) {                                                       /* arriving from the side when stepping through */
        g.el.classList.add('jump'); g.sx = t.sx + from * W * 0.1; g.sy = t.sy; g.sc = t.sc; place(g); g.el.style.opacity = 0;
        void g.el.offsetWidth; g.el.classList.remove('jump'); g.el.style.opacity = '';
      }
      g.sx = t.sx; g.sy = t.sy; g.sc = t.sc; place(g);
      if (!quiet) { fill(g); cardOrder(g.piece); kick(g, (i % 2 ? 1 : -1) * 6); if (byKey) setTimeout(function () { $('#pTitle').focus({ preventScroll: true }); }, 450); }
      gs.forEach(function (o) { o.el.tabIndex = -1; });
      $('.more', sec).tabIndex = -1;
    }
    function close(silent) {
      if (cur < 0) return;
      var g = gs[cur]; cur = -1; html.style.overflow = ''; cardOrder(0); tint(-1);
      photo.classList.add('cut'); photo.classList.remove('on');
      g.el.classList.remove('sel', 'dim', 'jump'); sec.classList.remove('detail');
      g.sx = g.sy = 0; g.sc = 1; place(g); if (!mobile) kick(g, 5);
      gs.forEach(function (o) { o.el.tabIndex = 0; }); $('.more', sec).tabIndex = 0;
      if (!silent && byKey && lastFocus) lastFocus.focus({ preventScroll: true });
      setHover(-1); hintT.textContent = hintDefault;
    }
    function step(d) {
      if (cur < 0) return;
      if (stepping) { pending = d; return; }
      var n = (cur + d + gs.length) % gs.length, old = gs[cur];
      lastFocus = gs[n].el;
      if (mobile) { open(n); return; }
      stepping = true; panel.classList.add('swap'); photo.classList.remove('on');
      old.sx -= d * W * 0.1; place(old); old.el.style.opacity = 0;
      setTimeout(function () { old.el.style.opacity = ''; open(n, false, d); panel.classList.remove('swap'); stepping = false; if (pending) { var p = pending; pending = 0; step(p); } }, 240);
    }
    $('#back').addEventListener('click', function () { close(); });
    $('#veil').addEventListener('click', function () { close(true); });
    $('#sheetX').addEventListener('click', function () { close(true); });
    $('#pPrev').addEventListener('click', function () { step(-1); });
    $('#pNext').addEventListener('click', function () { step(1); });
    $('#pGo').addEventListener('click', function (e) { e.preventDefault(); var p = gs[cur] ? gs[cur].piece : 1; close(true); cardOrder(0); toCard(p - 1); });
    /* phones: swipe the sheet to step to the next garment */
    var tx = null, ty = 0;
    panel.addEventListener('touchstart', function (e) { tx = mobile && e.touches.length === 1 && !e.target.closest('.views') ? e.touches[0].clientX : null; ty = e.touches[0].clientY; }, { passive: true });
    panel.addEventListener('touchend', function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1); }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (cur < 0 || document.querySelector('.vw.open')) return;
      if (e.key === 'Escape') { close(); } else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
    });

    /* Entrance: the rail is drawn, then each garment comes into focus in turn, left to right. */
    function start() {
      if (ready) return; layout(); ready = true; html.classList.add('up');
      $$('h1 span', sec).forEach(function (s, i) { s.style.transitionDelay = (0.1 + i * 0.04) + 's'; });
      sec.classList.add('go');
      var order = gs.slice().sort(function (a, b) { return a.x - b.x; });
      order.forEach(function (g, i) {
        setTimeout(function () { g.el.classList.add('in'); if (!reduce) kick(g, (i % 2 ? -1 : 1) * (4 + (i * 3) % 4)); }, reduce ? 0 : 120 + i * 60);
      });
    }
    var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(layout, 100); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); });
    layout();
    if (document.readyState !== 'loading') requestAnimationFrame(start); else document.addEventListener('DOMContentLoaded', start);
  })();

  /* ───────── Cards ───────── */
  if (reduce) { cards.forEach(function (c) { c.classList.add('in'); }); }
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
    cards.forEach(function (c) { io.observe(c); });
  }
  var frames = $$('.ph'), queued = false, ord = cards.slice(), tail = cards.length ? cards[cards.length - 1].nextSibling : null, ordP = 0;
  function cardOrder(p) {
    if (p === ordP || !cards.length) return; ordP = p;
    ord = cards.slice(); if (p) ord.push(ord.splice(p - 1, 1)[0]);
    ord.forEach(function (c) { section.insertBefore(c, tail); });
    layoutCards();
  }
  function layoutCards() {
    var hd = $('header'); navH = hd ? hd.offsetHeight : 67; stickH = hd && getComputedStyle(hd).position === 'sticky' ? navH : 0;
    html.style.setProperty('--navh', navH + 'px'); html.style.setProperty('--stickh', stickH + 'px');
    section.classList.remove('stack');
    tops = cards.map(function (c) { return c.getBoundingClientRect().top + window.scrollY; });
    if (reduce) return;
    var ix = $('#idx'), ih = ix ? ix.offsetHeight : 0;
    cards.forEach(function (c) { c.style.setProperty('--stick', Math.min(stickH + ih + 16, window.innerHeight - c.offsetHeight - 16) + 'px'); });
    section.classList.add('stack'); tick();
  }
  function tick() {
    queued = false; var vh = window.innerHeight, curI = -1;
    var best = -1; tops.forEach(function (t, i) { if (window.scrollY + stickH + 120 >= t && t > best) { best = t; curI = i; } });
    $$('#idx a[href^="#p"]').forEach(function (a, i) { if (i === curI) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    ord.forEach(function (c, i) {
      var n = ord[i + 1]; if (!n) { c.style.setProperty('--dim-a', 0); return; }
      var a = c.getBoundingClientRect(), b = n.getBoundingClientRect();
      c.style.setProperty('--dim-a', ((1 - clamp((b.top - a.top) / a.height, 0, 1)) * 0.62).toFixed(3));
    });
  }
  window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(tick); } }, { passive: true });
  var rz2; window.addEventListener('resize', function () { clearTimeout(rz2); rz2 = setTimeout(layoutCards, 140); });
  window.addEventListener('load', layoutCards); layoutCards();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutCards);

  $$('#idx a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault(); var h = a.getAttribute('href');
      if (h === '#top') window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); else toCard(cards.indexOf($(h)));
    });
  });
  $$('a[href="#cards"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault(); var t = $('.head');
      window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - stickH, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
})();
