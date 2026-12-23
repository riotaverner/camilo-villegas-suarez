/* Liminal Threads: hanging cloth hero, cutting-mat collage, soft scraps on the scale */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  var C = window.Cloth;

  /* ───────────── 1. HERO: trousers hanging on a clip hanger ───────────── */
  (function hero() {
    var sec = document.getElementById('lth'), cv = document.getElementById('cloth'), svg = document.getElementById('hanger');
    if (!sec || !cv || !C) return;
    var R; try { R = C.Renderer(cv); } catch (e) { sec.classList.add('nogl'); return; }
    var img = new Image(); img.onload = function () { try { init(); } catch (e) { console.error(e); sec.classList.add('nogl'); } };
    img.onerror = function () { sec.classList.add('nogl'); }; img.src = cv.dataset.src;
    var cl, tex, pins = [], cam, scrollP = 0, visible = true, running = false, t0 = performance.now(), acc = 0, lt = 0;
    var world = false, fallV = 0, landed = false, stEl = null, statsEl = null, floorY = 1e9;
    function stageTop() { return stEl ? stEl.getBoundingClientRect().top : 0; }
    function viewOff() { return world ? -window.scrollY : stageTop(); }
    var mouse = { x: -1e4, y: -1e4, vx: 0, vy: 0, on: false, last: 0 }, grab = -1, patch = [], gox = 0, goy = 0, still = 0, asleep = false;
    function wake() { still = 0; if (asleep) { asleep = false; } go(); }
    var hTex = null, hanger = null, hangerBox = null;
    function makeHanger() { if (hanger) R.release(hanger); var b = hangerBox; hanger = C.quad(b[0], b[1], b[2], b[3], 7); R.attach(hanger, hTex); R.upload(hanger); sec.classList.add('ghanger'); }
    function init() {
      tex = R.texture(img); setup();
      var hi = new Image(); hi.onload = function () { hImg = hi; hTex = R.texture(hi); makeHanger(); wake(); }; hi.src = svg.getAttribute('src');
      sec.classList.add('gl');
      /* if the cloth never gets drawn (WebGL lost, or blocked inside an embedded frame), show the photograph instead of an empty stage */
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); fail(); });
      cv.addEventListener('webglcontextrestored', revive);
      setTimeout(function () { var r = sec.getBoundingClientRect(); if (!drew && r.top < innerHeight && r.bottom > 0) fail(); }, 3000);
      window.addEventListener('resize', deb(setup, 250));
      var st = stEl = sec.querySelector('.lth-stage'); statsEl = document.querySelector('.lti + .stats') || document.querySelector('.stats');
      window.addEventListener('pointermove', function (e) {
        if (!visible || !cl) return;
        var x = e.clientX, y = e.clientY - viewOff(), now = performance.now();
        if (mouse.on) { var dt = Math.max(8, now - mouse.last); mouse.vx = clamp((x - mouse.x) / dt * 16, -60, 60); mouse.vy = clamp((y - mouse.y) / dt * 16, -60, 60); }
        mouse.x = x; mouse.y = y; mouse.on = true; mouse.last = now; wake();
      }, { passive: true });
      document.addEventListener('mouseleave', function () { mouse.on = false; mouse.x = mouse.y = -1e4; release(); });
      window.addEventListener('pointerdown', function (e) {
        if (!visible || !cl || e.button || !e.target.closest || !e.target.closest('.lth')) return;
        if (e.pointerType === 'touch') { mouse.x = e.clientX; mouse.y = e.clientY - viewOff(); mouse.vx = mouse.vy = 0; mouse.on = true; mouse.last = performance.now(); gust(mouse.x, mouse.y); wake(); }
        var x = e.clientX, y = e.clientY - viewOff(), best = -1, bd = 34 * 34;
        for (var p = 0; p < cl.n; p++) { if (cl.layer[p] < 0) continue; var dx = cl.X[p] - x, dy = cl.Y[p] - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = p; } }
        if (best >= 0) {
          grab = best; gox = x - cl.X[best]; goy = y - cl.Y[best]; patch = [];
          for (var q = 0; q < cl.n; q++) { var ex = cl.X[q] - cl.X[best], ey = cl.Y[q] - cl.Y[best]; if (ex * ex + ey * ey < 48 * 48) patch.push(q); }
          sec.classList.add('grab'); hint(); wake(); e.preventDefault();
        }
      });
      var lift = function (e) { release(); if (e.pointerType === 'touch') { mouse.on = false; mouse.x = mouse.y = -1e4; } };
      window.addEventListener('pointerup', lift); window.addEventListener('pointercancel', lift);
      var seen = new Map(), io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { seen.set(en.target, en.isIntersecting); });
        visible = false; seen.forEach(function (v) { if (v) visible = true; }); if (visible) wake();
      });
      [sec, document.querySelector('.lti'), statsEl].forEach(function (el) { if (el) io.observe(el); });
      window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
      go();
    }
    var drew = false, hImg = null;
    /* the browser can take the graphics context away (too many open tabs with 3D, the computer sleeping); when it gives it back, rebuild and hang the trousers again */
    function revive() {
      try {
        R = C.Renderer(cv); tex = R.texture(img); hTex = hImg ? R.texture(hImg) : null; hanger = null;
        if (cl) { cl.bp = cl.bn = cl.bu = cl.bi = cl.be = null; }
        setup(); cl.alpha = 0;
        sec.classList.remove('nogl'); sec.classList.add('gl'); visible = true; drew = false; wake();
      } catch (e) { console.error(e); }
    }
    function fail() { if (sec.classList.contains('nogl')) return; sec.classList.remove('gl', 'ghanger'); sec.classList.add('nogl'); visible = false; running = false; }
    function release() { if (grab >= 0) { grab = -1; patch = []; sec.classList.remove('grab'); } }
    var hinted = false; function hint() { if (!hinted) { hinted = true; var h = document.getElementById('lthHint'); if (h) h.classList.add('done'); } }
    function deb(f, ms) { var t; return function () { clearTimeout(t); t = setTimeout(f, ms); }; }
    function onScroll() {
      var r = sec.getBoundingClientRect(), span = r.height - innerHeight;
      var np = span > 0 ? clamp(-r.top / span, 0, 1) : 0; scrollP = np; if (cl && visible) wake(); sec.style.setProperty('--p', scrollP.toFixed(4));
    }
    function setup() {
      world = false; fallV = 0; landed = false;
      R.resize(); var W = R.W, H = R.H, mob = W < 760, navh = 63, ar = img.naturalWidth / img.naturalHeight;
      var gh = mob ? H * .42 : (H - navh) * .64, gw = gh * ar;
      if (!mob && gw > W * .46) { gw = W * .46; gh = gw / ar; }
      var gx = (mob ? W * .5 : W * .68) - gw / 2, gy = mob ? H * .4 : navh + (H - navh) * .14;
      var A = C.alphaOf(img, null, 220);
      if (cl) R.release(cl);
      var QS = new URLSearchParams(location.search), two = QS.has('two'), fk = QS.has('fk') ? +QS.get('fk') : FK, fd = QS.has('fd') ? +QS.get('fd') : FD;
      var far = []; if (!two && fk > 0) { [5, 6, 8].forEach(function (s) { far.push([1, 0, s, fk], [0, 1, s, fk]); }); if (fd > 0) [2, 3, 4].forEach(function (s) { far.push([1, 1, s, fd], [1, -1, s, fd]); }); }
      cl = C.garment(A.a, A.w, A.h, gw, gh, gh / (mob ? 28 : 36), { bend: 1, bend2: 1, cov: .03, closeTop: true, single: !two, solid: !two, far: far, thick: .4, tmax: gh / (mob ? 28 : 36) * .72, kthick: .5 });
      if (QS.has('it')) opts.iters = +QS.get('it'); if (QS.has('dp')) opts.damp = +QS.get('dp'); if (QS.has('dh')) opts.dampH = +QS.get('dh'); cl.tSlack = 1.002; cl.gapMin = .8; var cellW = gw / (cl.nx - 1); cl.selfR = cellW * .72; cl.selfEx = cellW * 2.4; cl.selfR2x = true; cl.maxV = cellW * .55;
      var top = 1e9; for (var p = 0; p < cl.n; p++) top = Math.min(top, cl.gj[p]);
      // stiffen the waistband
      for (var q = 0; q < cl.ca.length; q++) if (cl.gj[cl.ca[q]] <= top + 4 && cl.gj[cl.cb[q]] <= top + 4) cl.ck[q] = 1;
      // the top row: pin both ends with clips
      var row = []; for (p = 0; p < cl.n; p++) if (cl.gj[p] === top && cl.layer[p] >= 0) row.push(p);
      var rowB = []; for (p = 0; p < cl.n; p++) if (cl.gj[p] === top && cl.layer[p] < 0) rowB.push(p);
      row.sort(function (a, b) { return cl.gi[a] - cl.gi[b]; });
      // clip positions come from the hanger photo: clips at x 176 and 1225, jaws at y 612 (of 1400 x 651)
      var xL = gx + cl.RX[row[0]], xR = gx + cl.RX[row[row.length - 1]], mid = (xL + xR) / 2, spc = (xR - xL) * .9,
        hs = spc / 1049, jaw = 46 * hs, ty = gy + cl.RY[row[0]];
      var cxs = [mid - spc / 2, mid + spc / 2];
      pins = cxs.map(function (cx, i) {
        var ids = row.concat(rowB).filter(function (p) { return Math.abs(gx + cl.RX[p] - cx) <= jaw; });
        if (ids.length < 2) ids = row.slice().sort(function (a, b) { return Math.abs(gx + cl.RX[a] - cx) - Math.abs(gx + cl.RX[b] - cx); }).slice(0, 2);
        return { ids: ids, thr: 9 };                                  // both clips hold: the jeans stay on the hanger
      });
      C.tether(cl);
      C.place(cl, function (rx, ry, p) { return [gx + rx, gy + ry, cl.RZ[p]]; });
      pins.forEach(function (pn) { pn.ax = pn.ids.map(function (p) { return cl.X[p]; }); pn.ay = pn.ids.map(function (p) { return cl.Y[p]; }); pn.az = pn.ids.map(function (p) { return 0; });
        pn.ids.forEach(function (p) { cl.IM[p] = 0; }); pn.on = true; });
      svg.style.width = (1400 * hs) + 'px'; svg.style.left = (cxs[0] - 176 * hs) + 'px'; svg.style.top = (ty + cl.h / (cl.ny - 1) * 1.35 - 606 * hs) + 'px';
      hangerBox = [cxs[0] - 176 * hs, ty + cl.h / (cl.ny - 1) * 1.35 - 606 * hs, 1400 * hs, 651 * hs];
      if (hTex) makeHanger();
      R.attach(cl, tex);
      cam = [W / 2, H / 2, 1900]; if (/dbg/.test(location.search)) window.__hero = { cl: cl, opts: opts }; if (/paint/.test(location.search)) R.dbg = true;
    }
    function gust(x, y) {
      for (var p = 0; p < cl.n; p++) { var dx = cl.X[p] - x, dy = cl.Y[p] - y, d = Math.sqrt(dx * dx + dy * dy); if (d < 220) cl.PZ[p] = cl.Z[p] + 10 * (1 - d / 220); }
    }
    function force(c) {
      var t = (performance.now() - t0) / 1000, X = c.X, Y = c.Y, Z = c.Z;
      var p;
      if (mouse.on && grab < 0) {
        var Rr = 240, R2 = Rr * Rr, sp = Math.sqrt(mouse.vx * mouse.vx + mouse.vy * mouse.vy);
        for (p = 0; p < c.n; p++) {
          var dx = X[p] - mouse.x, dy = Y[p] - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < R2 && c.IM[p]) { var f = 1 - Math.sqrt(d2) / Rr; X[p] += mouse.vx * .018 * f; Y[p] += mouse.vy * .006 * f; Z[p] -= sp * .03 * f; }
        }
        mouse.vx *= .8; mouse.vy *= .8;
      }
      if (grab >= 0) { var gdx = (mouse.x - gox) - X[grab], gdy = (mouse.y - goy) - Y[grab]; var gm = Math.sqrt(gdx * gdx + gdy * gdy) * .1, gl = cl.maxV * .8, gk = gm > gl ? gl / gm : 1; for (var gq = 0; gq < patch.length; gq++) { var pp = patch[gq]; X[pp] += gdx * .1 * gk; Y[pp] += gdy * .1 * gk; Z[pp] += (36 - Z[pp]) * .05; } }
      pins.forEach(function (pn) {
        var on = scrollP < pn.thr;
        pn.ids.forEach(function (p, i) {
          if (on) { c.IM[p] = 0; X[p] += (pn.ax[i] - X[p]) * .12; Y[p] += (pn.ay[i] - Y[p]) * .12; Z[p] += (pn.az[i] - Z[p]) * .12; c.PX[p] = X[p]; c.PY[p] = Y[p]; c.PZ[p] = Z[p]; }
          else if (p !== grab) c.IM[p] = 1;
        });
      });
    }
    var FK = .8, FD = .4;
    var opts = { gx: 0, gy: .55, gz: 0, damp: .955, dampH: .88, iters: 9, aero: 0, floor: null, force: force };
    function go() { if (running) return; running = true; lt = performance.now(); requestAnimationFrame(loop); }
    function loop(now) {
      if (!visible) { running = false; return; }
      if (world && scrollP < pins[1].thr) { setup(); cl.alpha = 0; }                     // scrolled back up: back on the hanger
      if (cl.alpha < 1) cl.alpha = Math.min(1, cl.alpha + .07);
      if (!world && pins.length && pins.every(function (pn) { return scrollP >= pn.thr; })) {
        var sh = stageTop() + window.scrollY; world = true; fallV = 0; landed = false;   // from the hero's frame into the page
        for (var q0 = 0; q0 < cl.n; q0++) { cl.Y[q0] += sh; cl.PY[q0] += sh; }
      }
      acc += Math.min(100, now - lt); lt = now; var ns = 0;
      while (acc >= 1000 / 60 && ns < 3) {
        if (landed) { acc -= 1000 / 60; ns++; continue; }          // fallen out of the page: nothing left to move
        if (world) {                                                // free fall: carry the whole garment, the sim keeps the flutter
          fallV = Math.min(fallV + .55, 34);
          var hi = 1e9; for (var q1 = 0; q1 < cl.n; q1++) { cl.Y[q1] += fallV; cl.PY[q1] += fallV; if (cl.Y[q1] < hi) hi = cl.Y[q1]; }
          if (hi - window.scrollY > R.H + 150) landed = true;      // past the bottom of the window: gone
        }
        C.step(cl, opts); acc -= 1000 / 60; ns++;
      }   // 60 steps a second on any screen
      if (ns === 3) acc = 0;
      var mv = 0; for (var q = 0; q < cl.n; q += 4) mv += Math.abs(cl.X[q] - cl.PX[q]) + Math.abs(cl.Y[q] - cl.PY[q]) + Math.abs(cl.Z[q] - cl.PZ[q]);
      still = (mv / (cl.n / 4) < .05 && grab < 0) ? still + 1 : 0;
      var vC = [0, viewOff()], vH = [0, stageTop()], camC = cam;
      R.gl.disable(R.gl.SCISSOR_TEST); R.clear(); R.upload(cl);
      var g = R.gl, sT = stageTop(), y0 = Math.max(0, -sT), y1 = Math.min(R.H, R.H - sT);
      g.enable(g.SCISSOR_TEST); g.scissor(0, Math.round(y0 * R.dpr), Math.round(R.W * R.dpr), Math.max(0, Math.round((y1 - y0) * R.dpr)));
      if (!landed) R.draw(cl, { cam: camC, light: [-.35, -.55, .78], view: vC }, { a: .55, floor: -70, k: [.18, .22], c: [18, 26] });
      if (hanger) R.draw(hanger, { cam: cam, light: [-.35, -.55, .78], view: vH }, { a: .5, floor: -70, k: [.18, .22], c: [10, 14] });
      if (!landed) R.draw(cl, { cam: camC, light: [-.35, -.55, .78], amb: .46, dif: .66, ccw: false, edgePass: true, off: [1.6, 2.8, -4], view: vC });
      if (!landed) R.draw(cl, { cam: camC, light: [-.35, -.55, .78], amb: .57, dif: .52, ccw: false, view: vC });
      if (hanger) R.draw(hanger, { cam: cam, light: [-.35, -.55, .78], amb: .62, dif: .45, ccw: false, view: vH });
      drew = true;
      if (still > 90) { asleep = true; running = false; return; }
      requestAnimationFrame(loop);
    }
  })();

  /* ───────────── 2. CUTTING MAT: put the prototype back together ───────────── */
  (function mat() {
    var box = document.getElementById('matBox'), mat = document.getElementById('mat'); if (!box) return;
    var pcs = [].slice.call(box.querySelectorAll('.pz')), done = document.getElementById('matDone'), z = 10;
    var stv = box.querySelector('.mat-st'), src = pcs[0] && pcs[0].querySelector('img'); if (stv && src) { var u = 'url("' + (src.currentSrc || src.getAttribute('src')) + '")'; stv.style.webkitMaskImage = u; stv.style.maskImage = u; stv.style.webkitMaskSize = stv.style.maskSize = '100% 100%'; }
    var S = pcs.map(function (el) { return { el: el, x: 0, y: 0, r: 0, base: 0, jit: 0, ok: false, inv: el.dataset.inv === '1' }; });
    function apply(s, anim) {
      s.el.classList.toggle('anim', !!anim);
      s.el.style.transform = 'translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px) rotate(' + (s.base + s.jit).toFixed(1) + 'deg)';
    }
    function scatter(anim) {
      var mb = mat.getBoundingClientRect(), bb = box.getBoundingClientRect(), bw = bb.width, bh = bb.height;
      var placed = [], mob = mb.width < 760;
      S.forEach(function (s, i) {
        var cx = +s.el.dataset.cx / 100 * bw, cy = +s.el.dataset.cy / 100 * bh, best = null;
        for (var k = 0; k < 80; k++) {
          var pw = bw * .27, ph = bh * .21, px = rnd(pw + 10, mb.width - pw - 10), py = rnd(ph + 24, mb.height - ph - 70);
          var tcx = bb.left - mb.left + bw / 2, tcy = bb.top - mb.top + bh / 2;
          var far = mob ? Math.abs(py - tcy) > bh * .5 + ph * .75 : (Math.abs(px - tcx) > bw * .62 || Math.abs(py - tcy) > bh * .6);
          var clear = placed.every(function (q) { return Math.hypot(q[0] - px, q[1] - py) > Math.min(mb.width, mb.height) * .2; });
          if (far && clear) { best = [px, py]; break; }
          if (!best && far) best = [px, py];
        }
        best = best || [rnd(20, mb.width - 20), rnd(20, mb.height - 20)]; placed.push(best);
        s.x = best[0] - (bb.left - mb.left + cx); s.y = best[1] - (bb.top - mb.top + cy);
        s.base = s.inv ? 180 : 0; s.jit = rnd(-16, 16); s.ok = false; s.el.classList.remove('ok');
        apply(s, anim);
      });
      mat.classList.remove('solved'); done.textContent = '';
    }
    function check(s) {
      var bh = box.getBoundingClientRect().height, tol = bh * .06;
      if (s.base % 360 === 0 && Math.abs(s.x) < tol && Math.abs(s.y) < tol) {
        s.x = 0; s.y = 0; s.jit = 0; s.ok = true; s.el.classList.add('ok'); apply(s, true);
        if (S.every(function (q) { return q.ok; })) solved();
      }
    }
    function solved() {
      mat.classList.add('solved');
      done.textContent = 'Prototype 04, bone brown cargo. Stitched back together.';
    }
    function place(s, delay) {
      setTimeout(function () { s.x = 0; s.y = 0; s.base = 0; s.jit = 0; s.ok = true; s.el.classList.add('ok'); apply(s, true);
        if (S.every(function (q) { return q.ok; })) solved(); }, delay || 0);
    }
    S.forEach(function (s) {
      var inner = s.el.querySelector('.pz-in'), sx, sy, ox, oy, moved, down = false;
      inner.addEventListener('pointerdown', function (e) {
        if (s.ok) return; down = true; moved = 0; sx = e.clientX; sy = e.clientY; ox = s.x; oy = s.y;
        inner.setPointerCapture(e.pointerId); s.el.style.zIndex = ++z; s.el.classList.add('lift'); e.preventDefault();
      });
      inner.addEventListener('pointermove', function (e) {
        if (!down) return; var dx = e.clientX - sx, dy = e.clientY - sy; moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
        s.x = ox + dx; s.y = oy + dy; s.jit *= .96; apply(s, false);
      });
      function up() {
        if (!down) return; down = false; s.el.classList.remove('lift');
        if (moved < 5) { s.base += 180; s.base %= 360; apply(s, true); }
        check(s);
      }
      inner.addEventListener('pointerup', up); inner.addEventListener('pointercancel', up);
      s.el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); place(s); } });
    });
    document.getElementById('matSolve').addEventListener('click', function () { S.forEach(function (s, i) { if (!s.ok) place(s, i * 140); }); });
    document.getElementById('matReset').addEventListener('click', function () { scatter(true); });
    var first = true;
    new IntersectionObserver(function (es) { if (es[0].isIntersecting && first) { first = false; scatter(false); } }, { threshold: .05 }).observe(mat);
    window.addEventListener('resize', deb(function () { if (!first && !mat.classList.contains('solved')) scatter(false); }, 300));
    function deb(f, ms) { var t; return function () { clearTimeout(t); t = setTimeout(f, ms); }; }
    scatter(false);
  })();

  /* ───────────── 2b. THE RACK: hooks rest on the pole, garments sway when brushed ───────────── */
  (function rack() {
    var rk = document.querySelector('.rack .rk'); if (!rk) return;
    var pole = rk.querySelector('.pole'), its = [].slice.call(rk.querySelectorAll('.pp')).map(function (el) {
      return { el: el, gi: el.querySelector('.gi'), hy: parseFloat(el.dataset.hy) || .5, lh: parseFloat(el.dataset.lh) || 1.6, a: 0, v: 0 };
    });
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, run = false, lx = null, lt = 0;
    function lay() {
      var hs = its.map(function (g) { return g.gi.offsetHeight; }), lhs = its.map(function (g, i) { return hs[i] * g.lh / 100; }).sort(function (p, q) { return p - q; });
      var ph = Math.max(6, Math.round(lhs[lhs.length >> 1] * 1.05)), pt = 18;
      rk.style.setProperty('--ph', ph + 'px'); rk.style.setProperty('--pt', pt + 'px');
      its.forEach(function (g, i) { g.el.style.marginTop = (-hs[i] * g.hy / 100 + .5) + 'px'; });   // the inside of each hook sits on top of the pole
    }
    function tick(t) {
      var dt = Math.min(.033, (t - lt) / 1000 || .016); lt = t; var busy = false;
      its.forEach(function (g, i) {
        var k = 7 + i % 3, c = .9; g.v += (-k * g.a - c * g.v) * dt * 6; g.a += g.v * dt * 6;
        if (Math.abs(g.a) < .004 && Math.abs(g.v) < .01) { g.a = g.v = 0; } else busy = true;
        g.gi.style.transform = 'rotate(' + g.a.toFixed(3) + 'deg)';
      });
      if (busy) requestAnimationFrame(tick); else run = false;
    }
    function kick() { if (!run && !reduce) { run = true; lt = performance.now(); requestAnimationFrame(tick); } }
    rk.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var x = e.clientX; if (lx === null) { lx = x; return; } var dx = x - lx; lx = x; if (!dx) return;
      its.forEach(function (g) {
        var r = g.el.getBoundingClientRect(); if (e.clientY < r.top + r.height * .1 || e.clientY > r.bottom) return;
        var cx = r.left + r.width / 2, d = Math.abs(x - cx) / (r.width * .5); if (d > 1) return;
        g.v += Math.max(-3, Math.min(3, -dx * .09)) * (1 - d * .6);
      });
      kick();
    });
    rk.addEventListener('pointerleave', function () { lx = null; });
    its.forEach(function (g) { g.el.addEventListener('click', function () { g.v += (g.a >= 0 ? 1 : -1) * 2.4; kick(); }); });
    its.forEach(function (g) { var im = g.gi.querySelector('img'); if (!im.complete) im.addEventListener('load', lay); });
    lay(); window.addEventListener('resize', lay);
  })();

  /* ───────────── 3. SCRAPS: soft fabric falling onto the scale ───────────── */
  (function scraps() {
    var bin = document.getElementById('ltaBin'), cv = document.getElementById('scrapc'); if (!bin || !cv || !C) return;
    var R; try { R = C.Renderer(cv); } catch (e) { return; }
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
    cv.addEventListener('webglcontextrestored', function () {
      try { R = C.Renderer(cv); R.resize(); atl = {}; list = []; queue = []; stack = 0; if (meta && visible) { drop(cur); go(); } } catch (e) { console.error(e); }
    });
    var tabs = [].slice.call(document.querySelectorAll('.lta .pp'));
    var meta = null, atl = {}, list = [], queue = [], cur = 0, stack = 0, visible = false, running = false, acc = 0, lt = 0;
    var grams = { t: 0, r: 0, n: 0 }, shown = 0, target = 0, grab = null, gi = -1, mouse = { x: 0, y: 0 };
    fetch('img/scraps/scraps.json').then(function (r) { return r.json(); }).then(function (j) {
      meta = j; R.resize(); bin.classList.add('live');
      var sel = tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; }); cur = sel < 0 ? 0 : sel;
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) { if (!list.length && !queue.length) drop(cur); go(); } }, { threshold: .25 }).observe(bin);
      window.addEventListener('resize', function () { R.resize(); });
    }).catch(function () {});
    document.addEventListener('proto', function (e) { if (meta) drop(e.detail); });
    var again = document.getElementById('ltaAgain'); if (again) again.addEventListener('click', function () { if (meta) drop(cur); });
    function atlas(i, cb) {
      if (atl[i] && atl[i].ready) return cb(atl[i]);
      if (!atl[i]) { var im = new Image(); atl[i] = { img: im, ready: false, cbs: [] }; im.onload = function () { atl[i].tex = R.texture(im); atl[i].ready = true; atl[i].cbs.forEach(function (f) { f(atl[i]); }); }; im.src = 'img/scraps/s' + i + '.webp'; }
      atl[i].cbs.push(cb);
    }
    function drop(i) {
      cur = i; var tab = tabs[i]; grams.t = +tab.dataset.t; grams.r = +tab.dataset.r; grams.n = +tab.dataset.n;
      list.forEach(function (c) { c.dying = true; c.sleep = false; }); queue.length = 0; shown = 0; target = 0; setNum(0);
      var items = meta[i + 1];
      atlas(i + 1, function (A) {
        if (cur !== i) return;
        var W = R.W, H = R.H, tot = items.reduce(function (a, m) { return a + m.a; }, 0);
        var s = clamp(Math.sqrt(.34 * W * H / tot), .12, 1.4), now = performance.now();
        items.slice().sort(function (a, b) { return b.a - a.a; }).forEach(function (m, k) {
          queue.push({ at: now + 200 + k * (reduce ? 0 : Math.min(170, 4200 / items.length)), m: m, s: s, A: A, g: grams.t * m.a / tot });
        });
        go();
      });
    }
    function spawn(q) {
      var m = q.m, r = m.r, w = r[2] * q.s, h = r[3] * q.s, aw = Math.max(8, Math.min(90, Math.round(r[2] / 3)));
      var AL = C.alphaOf(q.A.img, r, aw), iw = q.A.img.naturalWidth, ih = q.A.img.naturalHeight;
      var cell = clamp(Math.max(w, h) / 11, 6, 16);
      var c = C.build(AL.a, AL.w, AL.h, w, h, cell, [r[0] / iw, r[1] / ih, (r[0] + r[2]) / iw, (r[1] + r[3]) / ih], { bend: .85, bend2: .6, shear: 1, cov: .25 });
      if (c) c.th = rnd(2.2, 4.2);
      if (!c) { target += q.g; return; }
      var W = R.W, H = R.H, th = rnd(0, Math.PI * 2), cx = rnd(W * .22, W * .78), cy = rnd(H * .25, H * .72), z0 = rnd(220, 380),
        f1 = rnd(.01, .03), f2 = rnd(.01, .03), ph = rnd(0, 6), amp = rnd(3, 8), tx = rnd(-.06, .06), ty = rnd(-.06, .06);
      var cs = Math.cos(th), sn = Math.sin(th);
      C.place(c, function (rx, ry) {
        var lx = rx - w / 2, ly = ry - h / 2;
        return [cx + lx * cs - ly * sn, cy + lx * sn + ly * cs, z0 + amp * Math.sin(lx * f1 + ph) * Math.cos(ly * f2) + lx * tx + ly * ty];
      });
      var dvx = rnd(-.6, .6), dvy = rnd(-.6, .6);
      for (var p = 0; p < c.n; p++) { c.PX[p] = c.X[p] - dvx; c.PY[p] = c.Y[p] - dvy; c.PZ[p] = c.Z[p] + 1.5; }
      c.floor = (++stack) * .35; c.g = q.g; c.landed = false; c.still = 0;
      R.attach(c, q.A.tex); list.push(c);
    }
    function setNum(v) {
      var t = document.getElementById('aTot'); if (!t) return; t.textContent = Math.round(v);
      var k = grams.t ? v / grams.t : 0, r = document.getElementById('aR'), n = document.getElementById('aN');
      if (r && n && grams.t) { r.style.width = (grams.r / grams.t * 100 * k) + '%'; n.style.width = (grams.n / grams.t * 100 * k) + '%'; }
    }
    // picking and dragging
    function toWorld(e) { var b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
    cv.addEventListener('pointerdown', function (e) {
      var m = toWorld(e); mouse = m;
      for (var j = list.length - 1; j >= 0; j--) {
        var c = list[j]; if (c.dying) continue; var best = -1, bd = coarse ? 900 : 400;
        for (var p = 0; p < c.n; p++) { var dx = c.X[p] - m.x, dy = c.Y[p] - m.y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = p; } }
        if (best >= 0) {
          grab = c; gi = best; c.IM[best] = 0; c.sleep = false; list.splice(j, 1); list.push(c); c.floor = (++stack) * .35;
          cv.setPointerCapture(e.pointerId); bin.classList.add('grab', 'used'); e.preventDefault(); return;
        }
      }
    });
    cv.addEventListener('pointermove', function (e) { mouse = toWorld(e); });
    var up = function () { if (grab) { grab.IM[gi] = 1; grab = null; gi = -1; bin.classList.remove('grab'); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    if (coarse) {
      cv.addEventListener('click', function (e) {
        var m = toWorld(e); bin.classList.add('used');
        list.forEach(function (c) { if (c.dying) return; c.sleep = false; c.still = 0;
          for (var p = 0; p < c.n; p++) { var d = Math.hypot(c.X[p] - m.x, c.Y[p] - m.y); if (d < 160) c.PZ[p] = c.Z[p] - 9 * (1 - d / 160); } });
      });
    }
    function force(c) {
      if (c.landed && c !== grab) { var Zs = c.Z, fl = c.floor; for (var p = 0; p < c.n; p++) { var hz = Zs[p] - fl; if (hz > 4) Zs[p] -= Math.min(.35, hz * .02); } }   // fabric settles flat once it has landed
      if (c === grab) { var X = c.X, Y = c.Y, Z = c.Z; X[gi] += (mouse.x - X[gi]) * .45; Y[gi] += (mouse.y - Y[gi]) * .45; Z[gi] += (120 - Z[gi]) * .15; }
    }
    var opts = { gx: 0, gy: 0, gz: -.8, damp: .97, iters: 7, aero: .05, floor: 0, fric: .7, bounds: [4, 4, 4, 4], force: force };
    function go() { if (running) return; running = true; lt = performance.now(); requestAnimationFrame(loop); }
    function loop(now) {
      if (!visible && !queue.length) { running = false; return; }
      while (queue.length && queue[0].at <= now) spawn(queue.shift());
      acc += Math.min(50, now - lt); lt = now; var steps = 0;
      opts.bounds[2] = R.W - 4; opts.bounds[3] = R.H - 4;
      while (acc >= 16.6 && steps < 2) {
        for (var i = 0; i < list.length; i++) {
          var c = list[i];
          if (c.dying) { c.alpha -= .045; for (var p = 0; p < c.n; p++) c.X[p] += 7; continue; }
          if (c.sleep) continue;
          C.step(c, opts);
          if (!c.landed) { for (p = 0; p < c.n; p++) if (c.Z[p] <= c.floor + .01) { c.landed = true; target += c.g; break; } }
          if (c !== grab) {
            var mv = 0; for (p = 0; p < c.n; p += 3) mv += Math.abs(c.X[p] - c.PX[p]) + Math.abs(c.Y[p] - c.PY[p]) + Math.abs(c.Z[p] - c.PZ[p]);
            var top = 0; for (p = 0; p < c.n; p += 2) if (c.Z[p] - c.floor > top) top = c.Z[p] - c.floor;
            if (top > 24 && mv / (c.n / 3) < .05) { for (p = 0; p < c.n; p++) c.X[p] += (Math.random() - .5) * .6; }   // nudge anything balanced on an edge so it tips over
            c.still = (mv / (c.n / 3) < .02 && top < 24) ? c.still + 1 : 0; if (c.still > 40) c.sleep = true;
          }
        }
        acc -= 16.6; steps++;
      }
      if (steps === 2) acc = 0;
      list = list.filter(function (c) { if (c.dying && c.alpha <= 0) { R.release(c); return false; } return true; });
      if (!queue.length && list.length && list.every(function (c) { return c.dying || c.landed; }) && list.some(function (c) { return !c.dying; })) target = grams.t;
      shown += (target - shown) * .12; if (Math.abs(target - shown) < .5) shown = target; setNum(shown);
      R.clear();
      var cam = [R.W / 2, R.H * .45, 1500], L = [-.3, -.45, .85];
      for (i = 0; i < list.length; i++) {
        c = list[i]; R.upload(c);
        R.draw(c, { cam: cam, light: L }, { a: .42, floor: c.floor, k: [.4, .55], c: [3, 4] });
        for (var e = 3; e >= 1; e--) R.draw(c, { cam: cam, light: L, amb: .56, dif: .5, edgePass: true, off: [c.th * .45 * e / 3, c.th * e / 3, -e] });   // the cut edge: a clean, fixed-direction extrusion
        R.draw(c, { cam: cam, light: L, amb: .56, dif: .52 });
      }
      requestAnimationFrame(loop);
    }
  })();
})();
