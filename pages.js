/* Shared motion for Home, Liminal Threads, Editorial and About. Every page is complete without it. */
(function () {
  var html = document.documentElement; html.classList.add('js');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(function () { html.classList.add('go'); });

  /* very wide screens: the wall of tiny type needs more words to fill its columns */
  if (window.innerWidth > 1900) $$('.micro').forEach(function (m) { m.textContent += ' ' + m.textContent; });

  /* things arrive as they enter the screen; photographs develop from photocopy to colour */
  var seen = $$('.rv, .dev, .fr');
  if (reduce || !('IntersectionObserver' in window)) seen.forEach(function (e) { e.classList.add('in'); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target; io.unobserve(t);
        setTimeout(function () { t.classList.add('in'); }, t.classList.contains('dev') ? 500 : 0);
        if (t.querySelector && t.querySelector('[data-count]')) count(t.querySelector('[data-count]'));
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    seen.forEach(function (e) { io.observe(e); });
  }

  /* collage layers drift at their own speeds as the page scrolls */
  var layers = $$('[data-sp]').map(function (el) { return { el: el, sp: parseFloat(el.dataset.sp) || 0, base: getComputedStyle(el).transform === 'none' ? '' : getComputedStyle(el).transform }; });
  var tick = false;
  function par() {
    tick = false; var vh = window.innerHeight;
    layers.forEach(function (l) {
      var r = l.el.parentNode.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var y = (r.top + r.height / 2 - vh / 2) * l.sp;
      l.el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0) ' + l.base;
    });
  }
  if (!reduce && layers.length) { window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(par); } }, { passive: true }); par(); }

  /* numbers count up once */
  function fmt(v, el) {
    var neg = v < 0, n = Math.abs(Math.round(v)), s = String(n);
    if (el.dataset.pad) while (s.length < +el.dataset.pad) s = '0' + s;
    if (el.dataset.sep) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var u = (el.dataset.suf || '').trim();
    return (neg ? '−' : '') + s + (u ? '<span class="u">' + u + '</span>' : '');
  }
  function count(el, from, to, ms) {
    to = to === undefined ? parseFloat(el.dataset.count) : to; from = from || 0; ms = ms || 1300;
    if (reduce) { el.innerHTML = fmt(to, el); return; }
    var t0 = performance.now();
    (function step(t) {
      var p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      el.innerHTML = fmt(from + (to - from) * e, el);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* Home: the roles turn over one at a time */
  var role = $('#role');
  if (role && !reduce) {
    var roles = ['Fashion designer', 'Upcycler & seamster', 'Creator', 'Tailor', 'Stylist'], ri = 0;
    setInterval(function () {
      role.classList.add('out');
      setTimeout(function () {
        ri = (ri + 1) % roles.length; role.textContent = roles[ri];
        role.classList.remove('out'); role.classList.add('pre'); void role.offsetWidth; role.classList.remove('pre');
      }, 380);
    }, 3200);
  }

  /* Editorial: a loupe over the proof print */
  $$('.proof .pf').forEach(function (pf) {
    var lp = pf.querySelector('.loupe'), im = pf.querySelector('img'), Z = 2.6;
    lp.style.backgroundImage = 'url(' + im.getAttribute('src') + ')';
    function at(e) {
      var r = pf.getBoundingClientRect(), ir = im.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      // undo the print's tilt so the loupe sits under the pointer
      var cx = r.width / 2, cy = r.height / 2, a = -2.2 * Math.PI / 180, dx = x - cx, dy = y - cy;
      var lx = cx + dx * Math.cos(a) - dy * Math.sin(a), ly = cy + dx * Math.sin(a) + dy * Math.cos(a);
      var ox = im.offsetLeft, oy = im.offsetTop, w = im.offsetWidth, h = im.offsetHeight, s = lp.offsetWidth;
      lp.style.left = lx + 'px'; lp.style.top = ly + 'px';
      lp.style.backgroundSize = (w * Z) + 'px ' + (h * Z) + 'px';
      lp.style.backgroundPosition = (-(lx - ox) * Z + s / 2 - parseFloat(getComputedStyle(lp).borderLeftWidth)) + 'px ' + (-(ly - oy) * Z + s / 2 - parseFloat(getComputedStyle(lp).borderTopWidth)) + 'px';
    }
    pf.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { pf.classList.add('on'); at(e); } });
    pf.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') at(e); });
    pf.addEventListener('pointerleave', function () { pf.classList.remove('on'); });
  });

  /* Contact line: typed out by hand, letter by letter */
  $$('.typed .tw').forEach(function (tw) {
    var txt = tw.textContent, h = tw.parentNode; tw.textContent = '';
    var chs = [];
    txt.split(/( )/).forEach(function (w) {                                   // words never break while they're being typed
      var box = w === ' ' ? tw : tw.appendChild(document.createElement('span')); if (w !== ' ') box.className = 'wd';
      w.split('').forEach(function (c) { var s = document.createElement('span'); s.className = 'ch'; s.textContent = c; box.appendChild(s); chs.push(s); });
    });
    var caret = document.createElement('i'); caret.className = 'caret'; tw.appendChild(caret);
    if (reduce) { chs.forEach(function (s) { s.classList.add('on'); }); h.classList.add('done'); return; }
    chs[0].parentNode.insertBefore(caret, chs[0]);
    function type(i) {
      if (i >= chs.length) { h.classList.add('done'); return; }
      chs[i].classList.add('on'); chs[i].parentNode.insertBefore(caret, chs[i].nextSibling);
      var c = chs[i].textContent, d = 55 + Math.random() * 70;                          // a person, not a metronome
      if (c === ' ') d += 70 + Math.random() * 120; if (/[’,.]/.test(c)) d += 120;
      if (Math.random() < .06) d += 180 + Math.random() * 220;                           // the odd hesitation
      setTimeout(function () { type(i + 1); }, d);
    }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); setTimeout(function () { type(0); }, 350); } }, { threshold: .5 });
    io.observe(h);
  });

  /* Liminal Threads: pick a prototype, read its waste */
  var tabs = $$('.pp');
  if (tabs.length) {
    var cols = $$('.bcol'), red = $('#auditRed'), fig = $('.ascrap') || $('.lta-bin'), tot = $('#aTot'), last = 0, curI = -1, sent = 0;
    function pick(i, focus) {
      if (i === curI) return; curI = i;
      var b = tabs[i], t = +b.dataset.t, r = +b.dataset.r, n = +b.dataset.n;
      tabs.forEach(function (o, j) { o.setAttribute('aria-selected', j === i ? 'true' : 'false'); o.tabIndex = j === i ? 0 : -1; });
      cols.forEach(function (c, j) { c.classList.toggle('on', j === i); });
      $('#aNo').textContent = 'Prototype 0' + (i + 1); $('#aName').textContent = b.dataset.name; $('#aMade').textContent = b.dataset.made;
      var live = document.querySelector('.lta-bin.live');
      if (!live) { count(tot, last, t, 800); $('#aR').style.width = (r / t * 100) + '%'; $('#aN').style.width = (n / t * 100) + '%'; }
      last = t;
      if (i !== sent) { sent = i; document.dispatchEvent(new CustomEvent('proto', { detail: i })); }
      $('#aRv').textContent = r + ' g'; $('#aNv').textContent = n + ' g'; $('#aPct').textContent = Math.round(r / t * 100) + '%';
      fig.classList.add('sw');
      setTimeout(function () { var im = $('#aScrap'); im.src = b.dataset.scrap; im.alt = b.dataset.alt; fig.classList.remove('sw'); }, reduce ? 0 : 320);
      if (red) {                                                          /* the red block sits behind the chosen prototype */
        var pr = b.getBoundingClientRect(), sr = red.parentNode.getBoundingClientRect();
        red.style.left = (pr.left - sr.left + pr.width * 0.08) + 'px'; red.style.top = (pr.top - sr.top + pr.height * 0.12) + 'px';
        red.style.width = (pr.width * 0.84) + 'px'; red.style.height = (pr.height * 0.6) + 'px';
      }
      if (focus) b.focus();
    }
    /* on a phone the result sits below the rail: bring it up so the pick is seen to do something */
    function reveal() {
      if (window.innerWidth > 760) return; var gr = $('.lta-grid'), y = gr.getBoundingClientRect().top;
      if (y > window.innerHeight * .45) window.scrollBy({ top: y - window.innerHeight * .18, behavior: reduce ? 'auto' : 'smooth' });
    }
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { pick(i); reveal(); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') pick((i + 1) % tabs.length, true); else if (e.key === 'ArrowLeft') pick((i + tabs.length - 1) % tabs.length, true);
      });
    });
    cols.forEach(function (c, i) { c.addEventListener('click', function () { pick(i); }); });
    pick(0);
    window.addEventListener('resize', function () { var k = curI; curI = -1; pick(k); });
    window.addEventListener('load', function () { var k = curI; curI = -1; pick(k); });
  }

  /* Editorial: drag the contact sheet; click a frame to enlarge it */
  var strip = $('#strip');
  if (strip) {
    var down = false, x0 = 0, s0 = 0, moved = 0;
    strip.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = 0; x0 = e.clientX; s0 = strip.scrollLeft; });
    window.addEventListener('pointermove', function (e) { if (!down) return; var d = e.clientX - x0; moved = Math.max(moved, Math.abs(d)); if (moved > 4) { strip.classList.add('drag'); strip.scrollLeft = s0 - d; } });
    window.addEventListener('pointerup', function () { down = false; strip.classList.remove('drag'); });
    strip.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') strip.scrollBy({ left: 420, behavior: 'smooth' }); else if (e.key === 'ArrowLeft') strip.scrollBy({ left: -420, behavior: 'smooth' }); });
    var frs = $$('.fr', strip), view = window.Viewer(frs.map(function (f) { var im = $('img', f); return { src: f.dataset.full, w: im.getAttribute('width'), h: im.getAttribute('height'), alt: im.alt, no: $('.fnum', f).textContent, cap: 'Metro and street shoot, Madrid' }; }));
    frs.forEach(function (f, i) { f.addEventListener('click', function () { if (moved > 4) return; view.open(i); }); });
    /* the red block follows the film you point at */
    var fr = $('#filmRed');
    if (fr) $$('.film').forEach(function (a) {
      function on() {                                                      /* tucked behind the still, clear of the words */
        var r = $('figure', a).getBoundingClientRect(), s = fr.parentNode.getBoundingClientRect(), o = 12;
        fr.style.opacity = .9; fr.style.width = (r.width * .72) + 'px'; fr.style.height = (r.height * .8) + 'px'; fr.style.transform = 'translate(' + (r.left - s.left - o) + 'px,' + (r.top - s.top - o) + 'px)';
      }
      a.addEventListener('pointerenter', on); a.addEventListener('focus', on);
    });
  }

  /* Styling: a compact camera. Arrows flick through the photos, OK and the round button toggle the info,
     the red button takes a photo (flash), the play button runs a slideshow, the dial changes the look. */
  var cam = $('#cam');
  if (cam) {
    var shots = $$('.shot', cam), ci = 0, timer = null, mode = 0, modes = ['AUTO', 'PORTRAIT', 'B&W', 'MOVIE'], rot = 0;
    var cap = $('#camCap'), led = $('#camLed'), fl = $('#camFlash');
    function press(id) { var b = id && $(id); if (!b) return; b.classList.add('press'); setTimeout(function () { b.classList.remove('press'); }, 140); }
    function show(i) {
      ci = (i + shots.length) % shots.length;
      shots.forEach(function (s, k) { s.classList.toggle('on', k === ci); });
      $('#camNo').textContent = '100-000' + (ci + 1); $('#camCt').textContent = (ci + 1) + '/' + shots.length;
    }
    function nav(d, id) { press(id); stop(); show(ci + d); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function play() { press('#camPlay'); if (timer) { stop(); return; } timer = setInterval(function () { show(ci + 1); }, 2600); }
    function info(id) { press(id); cam.classList.toggle('nohud'); }
    function shoot() {
      press('#camShoot'); led.classList.remove('busy'); void led.offsetWidth; led.classList.add('busy');
      setTimeout(function () { fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }, 160);
      setTimeout(function () { led.classList.remove('busy'); }, 900);
    }
    var drot = 0; function dial() { mode = (mode + 1) % modes.length; cam.dataset.mode = mode; drot -= 40; var di = document.getElementById('dialImg'); if (di) di.style.setProperty('--rot', drot + 'deg'); $('#camMode').textContent = modes[mode]; }
    $('#camNext').addEventListener('click', function () { nav(1, '#camNext'); });
    $('#camDn').addEventListener('click', function () { nav(1, '#camDn'); });
    $('#camPrev').addEventListener('click', function () { nav(-1, '#camPrev'); });
    $('#camUp').addEventListener('click', function () { nav(-1, '#camUp'); });
    $('#camDel').addEventListener('click', function () { nav(-1, '#camDel'); });
    $('#camOk').addEventListener('click', function () { info('#camOk'); });
    $('#camMenu').addEventListener('click', function () { press('#camMenu'); dial(); });
    $('#camShoot').addEventListener('click', shoot);
    var s2 = document.getElementById('camShoot2'); if (s2) s2.addEventListener('click', shoot);
    var dl = document.getElementById('camDial'); if (dl) dl.addEventListener('click', function () { dial(); });
    $('#camPlay').addEventListener('click', play);

    var lcd = $('#lcd'), sx = null;
    lcd.addEventListener('click', function () { nav(1); });
    lcd.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); nav(1, '#camNext'); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); nav(-1, '#camPrev'); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); info('#camOk'); }
    });
    lcd.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lcd.addEventListener('touchend', function (e) { if (sx === null) return; var d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 30) { e.preventDefault(); nav(d < 0 ? 1 : -1); } sx = null; });
    [['#mPrev', function () { nav(-1); }], ['#mNext', function () { nav(1); }], ['#mPlay', play], ['#mShoot', shoot], ['#mMode', dial]].forEach(function (m) { $(m[0]).addEventListener('click', m[1]); });
    if (!reduce && 'IntersectionObserver' in window) {                      /* starts flicking through on its own once you reach it */
      var cio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { $$('.shot img', cam).forEach(function (m) { m.loading = 'eager'; }); if (!timer) timer = setInterval(function () { show(ci + 1); }, 2600); cio.disconnect(); } }); }, { threshold: .5 });
      cio.observe(cam);
    }
  }
})();
