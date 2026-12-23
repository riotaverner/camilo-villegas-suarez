(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const es = document.documentElement.lang === 'es';
  const BOOK = 'https://www.explorehuatulco.com/Escapia/Details/2104-274364';
  const T = es ? {
    fab: 'Reservar', h: 'Reserva The Antidote',
    p: 'Cuatro suites para hasta ocho huéspedes. La página de reservas de My Huatulco Vacations muestra el total para tus fechas. Responden los mensajes en menos de 24 horas.',
    a: 'Ver disponibilidad', w: 'WhatsApp', m: 'Correo', more: 'Ver más fotos'
  } : {
    fab: 'Book your stay', h: 'Book The Antidote',
    p: 'Four suites for up to eight guests. The My Huatulco Vacations booking page shows the total for your dates. They reply to messages within 24 hours.',
    a: 'Check availability', w: 'WhatsApp', m: 'Email', more: 'Show more photos'
  };
  const hdr = $('.hdr');
  const hasHero = !!$('.hero, .hu-hero');
  if (hdr) {
    if (!hasHero) hdr.classList.add('always');
    const logo = $('.hdr-logo');
    if (logo) {
      logo.href = es ? '/es/' : '/';
      const svg = $('.ftr-logo svg');
      if (svg) { logo.innerHTML = ''; const c = svg.cloneNode(true); c.setAttribute('class', 'hdr-logo-svg'); logo.appendChild(c); }
    }
    const vv = window.visualViewport;
    if (vv && /iP(hone|ad|od)/.test(navigator.userAgent)) {
      const pin = () => { const o = Math.round(vv.offsetTop); hdr.style.transform = o > 0 ? `translateY(${o}px)` : ''; };
      vv.addEventListener('scroll', pin); vv.addEventListener('resize', pin); addEventListener('scroll', pin, { passive: true });
    }
    const onScroll = () => hdr.classList.toggle('solid', scrollY > 40);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
  // Overlays: everything behind is inert, focus moves in, and goes back to the opener on close
  const shield = (box, on) => { for (let n = box; n && n !== document.body; n = n.parentElement) [...n.parentElement.children].forEach((s) => { if (s !== n && s.tagName !== 'SCRIPT') s.inert = on; }); };
  const menu = $('#mmenu'), hamb = $('.hamb');
  if (menu && hamb) {
    menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-modal', 'true'); menu.setAttribute('aria-label', es ? 'Menú' : 'Menu');
    const set = (open) => {
      hamb.setAttribute('aria-expanded', open);
      if (open) { menu.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('open'))); document.body.style.overflow = 'hidden'; shield(menu, true); setTimeout(() => $('.mmenu-x', menu).focus(), 120); }
      else if (menu.classList.contains('open')) { shield(menu, false); hamb.focus(); menu.classList.remove('open'); document.body.style.overflow = ''; setTimeout(() => { if (!menu.classList.contains('open')) menu.hidden = true; }, 600); }
    };
    hamb.addEventListener('click', () => set(true));
    $('.mmenu-x', menu).addEventListener('click', () => set(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    $$('#mmenu ul li').forEach((li, i) => { const a = $('a', li); if (a) a.style.transitionDelay = (0.08 + i * 0.05) + 's'; });
  }
  const lang = $('.lang');
  if (lang) {
    document.addEventListener('click', (e) => { if (!lang.contains(e.target)) lang.open = false; });
    lang.addEventListener('keydown', (e) => { if (e.key === 'Escape' && lang.open) { lang.open = false; $('summary', lang).focus(); } });
  }
  const ftr = $('.ftr');
  if (ftr && !$('.bk')) {
    const bk = document.createElement('section');
    bk.className = 'bk';
    bk.innerHTML = `<h2>${T.h}</h2><p>${T.p}</p>
      <div class="bk-row"><a class="bk-btn solid" href="${BOOK}" target="_blank" rel="noopener">${T.a}</a>
      <a class="bk-btn" href="https://wa.me/529581448290" target="_blank" rel="noopener">${T.w}</a>
      <a class="bk-btn" href="mailto:reservations@myhuatulcovacation.com">${T.m}</a></div>`;
    ftr.before(bk);
  }
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const targets = $$('main h1, main h2, main .lead, main .stats, main .room, main .q-row figure, main .am-card, main .getting li, main .split-txt, main .g-txt, main .hu-why-card, main .rv, main .rv-a, main .qa, main .c-card, .bk > *, .mosaic, .strip, .map iframe');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    targets.forEach((t) => { if (t.getBoundingClientRect().top > innerHeight * 0.9) { t.classList.add('rv-in'); io.observe(t); } });
  }
  $$('[data-slider]').forEach((sl) => {
    const track = $('.sl-track', sl), prev = $('.prev', sl), next = $('.next', sl);
    if (!track || sl.classList.contains('gal')) return;
    const step = () => { const f = track.firstElementChild; const g = parseFloat(getComputedStyle(track).columnGap) || 0; return f ? f.getBoundingClientRect().width + g : track.clientWidth * 0.8; };
    const update = () => { if (!prev) return; const fits = track.scrollWidth <= track.clientWidth + 2; prev.hidden = next.hidden = fits; prev.setAttribute('aria-disabled', track.scrollLeft <= 2); next.setAttribute('aria-disabled', track.scrollLeft + track.clientWidth >= track.scrollWidth - 2); };
    prev && prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    next && next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    track.addEventListener('scroll', update, { passive: true }); addEventListener('resize', update); update();
  });
  const gal = $('.gal');
  if (gal) {
    const imgs = $$('img', gal), lb = $('.lightbox'), lbImg = $('img', lb);
    let i = 0;
    const show = (n) => { i = (n + imgs.length) % imgs.length; lbImg.src = imgs[i].srcset.split(',').pop().trim().split(' ')[0] || imgs[i].src; lbImg.alt = imgs[i].alt; };
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', es ? 'Foto ampliada' : 'Enlarged photo');
    let from = null;
    const openLb = (n) => { from = imgs[n]; show(n); lb.hidden = false; document.body.style.overflow = 'hidden'; shield(lb, true); $('.lb-x', lb).focus(); };
    imgs.forEach((im, n) => { im.tabIndex = 0; im.setAttribute('role', 'button'); im.addEventListener('click', () => openLb(n)); im.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(n); } }); });
    const close = () => { lb.hidden = true; document.body.style.overflow = ''; shield(lb, false); if (from) from.focus({ preventScroll: true }); };
    let tx = null;
    lb.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); });
    $('.lb-x', lb).addEventListener('click', close);
    $('.lb-p', lb).addEventListener('click', () => show(i - 1));
    $('.lb-n', lb).addEventListener('click', () => show(i + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    document.addEventListener('keydown', (e) => { if (lb.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
    if (matchMedia('(max-width: 767px)').matches) {
      let shown = 9;
      // stop on a full row: big photos take a whole row, small ones go in pairs
      const fill = () => { while (shown < imgs.length) { let k = 0; for (let n = shown - 1; n >= 0 && !imgs[n].classList.contains('big'); n--) k++; if (k % 2 === 0) break; shown++; } };
      const btn = document.createElement('button');
      btn.className = 'load-more'; btn.type = 'button'; btn.textContent = T.more;
      const render = () => { fill(); imgs.forEach((im, n) => im.classList.toggle('is-hidden', n >= shown)); btn.hidden = shown >= imgs.length; };
      btn.addEventListener('click', () => { shown += 10; render(); });
      gal.after(btn); render();
    }
  }
  const hero = $('section.hero');
  if (hero) {
    const lk = document.createElement('link'); lk.rel = 'stylesheet'; lk.href = '/assets/css/hero.css'; document.head.appendChild(lk);
    hero.classList.add('hx');
    const px = Math.max(innerWidth, innerHeight * 1.5) * (devicePixelRatio || 1);
    const ids = [['hx1house', 2048]];
    const hs = document.createElement('div'); hs.className = 'hs';
    ids.forEach(([id, max], i) => { const d = document.createElement('div'); d.dataset.src = `/assets/img/${id}-${px > 1600 ? max : px > 960 ? 1600 : 960}.webp`; if (i === 0) d.style.backgroundImage = `url(${d.dataset.src})`; hs.appendChild(d); });
    hero.prepend(hs);
    const intro = $('.intro');
    const cap = document.createElement('div'); cap.className = 'hero-cap';
    cap.innerHTML = `<div><span class="eyebrow">Tangolunda · Huatulco · ${es ? 'México' : 'Mexico'}</span><p class="hero-t">${es ? 'Villa privada de cuatro suites con piscina, a 200 m de la playa' : 'Private four-suite villa with a salt pool, 200 m from the beach'}</p></div>
      <div class="hero-acts"><a class="bk-btn solid" href="${BOOK}" target="_blank" rel="noopener">${T.a}</a><a class="hero-more" href="#main-intro">${es ? 'Ver la villa' : 'See the villa'}</a></div>`;
    hero.appendChild(cap);
    if (intro) intro.id = 'main-intro';
    requestAnimationFrame(() => setTimeout(() => hero.classList.add('in'), 150));
  }

  const v = $('.film video');
  if (v) {
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    const st = document.createElement('style');
    st.textContent = 'video::-webkit-media-controls,video::-webkit-media-controls-start-playback-button,video::-webkit-media-controls-overlay-play-button{display:none!important;-webkit-appearance:none;opacity:0!important}';
    document.head.appendChild(st);
  }
  if (v) {
    const CDN = 'https://ukrvdbg7hbhjkelm.public.blob.vercel-storage.com/hero/';
    v.poster = CDN + 'villa-poster-v6.webp';
    v.addEventListener('loadedmetadata', () => { try { v.currentTime = 38; } catch (e) {} }, { once: true });
    const fetchFilm = () => { if (v.src) return; v.src = CDN + (innerWidth <= 767 ? 'villa-m1080-v6.mp4' : 'villa-d2560-v6.mp4'); v.load(); };
    if ('IntersectionObserver' in window) { const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { fetchFilm(); near.disconnect(); } }, { rootMargin: '700px 0px' }); near.observe(v); } else fetchFilm();
  }
  if (v && 'IntersectionObserver' in window) {
    let vis = false;
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; vis && v.src ? v.play().catch(() => {}) : v.pause(); }, { threshold: 0.15 }).observe(v);
    const kick = () => { if (vis && v.paused) v.play().catch(() => {}); };
    v.addEventListener('canplay', kick);
    ['touchstart', 'pointerdown', 'scroll'].forEach((ev) => addEventListener(ev, kick, { passive: true }));
  }
})();

/* Contact: dates and guests are written into the WhatsApp message or email */
(() => {
  const f = document.getElementById('wa-box'); if (!f) return;
  const es = document.documentElement.lang === 'es', q = (s) => f.querySelector(s);
  const ta = q('textarea'), a = q('#wa-in'), d = q('#wa-out'), g = q('#wa-guests'), fl = q('#wa-flex'), chips = [...f.querySelectorAll('.wa-chips button')];
  const note = document.createElement('p'); note.className = 'wa-note'; note.setAttribute('role', 'status'); q('.wa-dates').after(note);
  let picked = false;
  const check = () => { const bad = a.value && d.value && d.value <= a.value; const m = bad ? (es ? 'La salida debe ser después de la llegada.' : 'Departure must be after arrival.') : ''; d.setCustomValidity(m); note.textContent = m; };
  const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  a.min = d.min = iso(new Date());
  a.addEventListener('change', () => { if (!a.value) return; const n = new Date(a.value + 'T12:00'); n.setDate(n.getDate() + 1); d.min = iso(n); check(); });
  d.addEventListener('change', check); g.addEventListener('change', () => { picked = true; });
  chips.forEach((b) => b.addEventListener('click', () => { chips.forEach((x) => x.setAttribute('aria-pressed', x === b)); ta.value = b.dataset.msg.trim(); ta.focus(); }));
  const nice = (v) => new Date(v + 'T12:00').toLocaleDateString(es ? 'es-MX' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  const text = () => {
    const L = [ta.value.trim() || (a.value || d.value ? (es ? 'Hola, ¿The Antidote está disponible para estas fechas?' : 'Hi! Is The Antidote available for these dates?') : (es ? 'Hola, tengo una pregunta sobre The Antidote.' : 'Hi, I have a question about The Antidote.'))];
    if (a.value) L.push((es ? 'Llegada: ' : 'Arrival: ') + nice(a.value));
    if (d.value) L.push((es ? 'Salida: ' : 'Departure: ') + nice(d.value));
    if (a.value || d.value || picked || fl.checked) L.push((es ? 'Huéspedes: ' : 'Guests: ') + g.value);
    if (fl.checked) L.push(es ? 'Mis fechas son flexibles.' : 'My dates are flexible.');
    return L.join('\n');
  };
  f.addEventListener('submit', (e) => { e.preventDefault(); window.open('https://wa.me/529581448290?text=' + encodeURIComponent(text()), '_blank', 'noopener'); });
  q('.wa-mail').addEventListener('click', () => { if (!f.reportValidity()) return; location.href = 'mailto:reservations@myhuatulcovacation.com?subject=' + encodeURIComponent('The Antidote') + '&body=' + encodeURIComponent(text()); });
})();

/* Analytics: Vercel Web Analytics + click tracking */
(function(){if(window.__antTrack)return;window.__antTrack=1;
window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};
if(!document.querySelector('script[src*="/_vercel/insights/script.js"]')){var s=document.createElement("script");s.defer=true;s.src="/_vercel/insights/script.js";document.head.appendChild(s)}
function t(n,d){try{window.va("event",{name:n,data:d})}catch(e){}}
var p=location.pathname,lang=p.indexOf("/es/")===0?"es":"en";
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href")||"",l=(a.textContent||a.getAttribute("aria-label")||"").replace(/\s+/g," ").trim().slice(0,40),d={page:p,lang:lang,label:l};
if(/explorehuatulco\.com\/Escapia/.test(h))t("Book click",d);
else if(/wa\.me/.test(h))t("WhatsApp click",d);
else if(/^mailto:/.test(h))t("Email click",d);
else if(/^tel:/.test(h)){d.number=h.slice(4);t("Phone click",d)}
else if(/instagram\.com/.test(h))t("Instagram click",d);
else if(/maps\.app|google\.[a-z.]+\/maps/.test(h))t("Map click",d);
else if(/luxuo\.com/.test(h))t("Press click",d);
},true);
document.addEventListener("submit",function(e){if(e.target&&e.target.id==="wa-box")t("WhatsApp message sent",{page:p,lang:lang})},true);
})();
