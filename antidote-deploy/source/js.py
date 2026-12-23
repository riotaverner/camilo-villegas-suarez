B='/home/user/ant/base/assets/js/';S='/home/user/ant/site/assets/js/'
t=open(B+'site.js').read()
def s(a,b):
    global t; assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
s("p: 'Cuatro suites sobre la bahía de Tangolunda, hasta ocho huéspedes. Reservas a través de My Huatulco Vacations: respondemos en menos de 24 horas.',","p: 'Cuatro suites para hasta ocho huéspedes. La página de reservas de My Huatulco Vacations muestra el total para tus fechas. Responden los mensajes en menos de 24 horas.',")
s("p: 'Four suites above Tangolunda Bay, for up to eight guests. Reservations through My Huatulco Vacations, we reply within 24 hours.',","p: 'Four suites for up to eight guests. The My Huatulco Vacations booking page shows the total for your dates. They reply to messages within 24 hours.',")
s("h: 'Tu estancia en The Antidote.'","h: 'Reserva The Antidote'"); s("h: 'Your stay at The Antidote.'","h: 'Book The Antidote'")
s("more: 'Cargar más'","more: 'Ver más fotos'"); s("more: 'Load More'","more: 'Show more photos'")
s("<span class=\"eyebrow\">The Antidote · Huatulco</span><h2>","<h2>")
# shared focus handling for menu and lightbox
s("  const menu = $('#mmenu'), hamb = $('.hamb');","""  // Overlays: everything behind is inert, focus moves in, and goes back to the opener on close
  const shield = (box, on) => { for (let n = box; n && n !== document.body; n = n.parentElement) [...n.parentElement.children].forEach((s) => { if (s !== n && s.tagName !== 'SCRIPT') s.inert = on; }); };
  const menu = $('#mmenu'), hamb = $('.hamb');""")
s("if (menu && hamb) {\n","if (menu && hamb) {\n    menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-modal', 'true'); menu.setAttribute('aria-label', es ? 'Menú' : 'Menu');\n")
s("document.body.style.overflow = 'hidden'; }\n      else { menu.classList.remove('open');","document.body.style.overflow = 'hidden'; shield(menu, true); setTimeout(() => $('.mmenu-x', menu).focus(), 120); }\n      else if (menu.classList.contains('open')) { shield(menu, false); hamb.focus(); menu.classList.remove('open');")
s("if (lang) document.addEventListener('click', (e) => { if (!lang.contains(e.target)) lang.open = false; });","if (lang) {\n    document.addEventListener('click', (e) => { if (!lang.contains(e.target)) lang.open = false; });\n    lang.addEventListener('keydown', (e) => { if (e.key === 'Escape' && lang.open) { lang.open = false; $('summary', lang).focus(); } });\n  }")
s("prev.disabled = track.scrollLeft <= 2; next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;","const fits = track.scrollWidth <= track.clientWidth + 2; prev.hidden = next.hidden = fits; prev.setAttribute('aria-disabled', track.scrollLeft <= 2); next.setAttribute('aria-disabled', track.scrollLeft + track.clientWidth >= track.scrollWidth - 2);")
s("main .stats, main .room,","main .stats, main .room, main .q-row figure,")
# gallery
s("let shown = 9;","let shown = 9;\n      // stop on a full row: big photos take a whole row, small ones go in pairs\n      const fill = () => { while (shown < imgs.length) { let k = 0; for (let n = shown - 1; n >= 0 && !imgs[n].classList.contains('big'); n--) k++; if (k % 2 === 0) break; shown++; } };")
s("const render = () => { imgs","const render = () => { fill(); imgs")
s("lbImg.src = imgs[i].srcset.split(',').pop().trim().split(' ')[0] || imgs[i].src; };","lbImg.src = imgs[i].srcset.split(',').pop().trim().split(' ')[0] || imgs[i].src; lbImg.alt = imgs[i].alt; };\n    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', es ? 'Foto ampliada' : 'Enlarged photo');\n    let from = null;\n    const openLb = (n) => { from = imgs[n]; show(n); lb.hidden = false; document.body.style.overflow = 'hidden'; shield(lb, true); $('.lb-x', lb).focus(); };")
s("imgs.forEach((im, n) => im.addEventListener('click', () => { show(n); lb.hidden = false; document.body.style.overflow = 'hidden'; }));","imgs.forEach((im, n) => { im.tabIndex = 0; im.setAttribute('role', 'button'); im.addEventListener('click', () => openLb(n)); im.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(n); } }); });")
s("const close = () => { lb.hidden = true; document.body.style.overflow = ''; };","const close = () => { lb.hidden = true; document.body.style.overflow = ''; shield(lb, false); if (from) from.focus({ preventScroll: true }); };\n    let tx = null;\n    lb.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });\n    lb.addEventListener('touchend', (e) => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); });")
# hero caption
a=t.index("    cap.innerHTML = `<span class=\"eyebrow\">Huatulco"); b=t.index("    if (intro) intro.id = 'main-intro';")
t=t[:a]+"""    cap.innerHTML = `<div><span class="eyebrow">Tangolunda · Huatulco · ${es ? 'México' : 'Mexico'}</span><p class="hero-t">${es ? 'Villa privada de cuatro suites con piscina, a 200 m de la playa' : 'Private four-suite villa with a salt pool, 200 m from the beach'}</p></div>
      <div class="hero-acts"><a class="bk-btn solid" href="${BOOK}" target="_blank" rel="noopener">${T.a}</a><a class="hero-more" href="#main-intro">${es ? 'Ver la villa' : 'See the villa'}</a></div>`;
    hero.appendChild(cap);
"""+t[b:]
# the hero shows one photo: drop the four slides that were loaded but never shown
a=t.index("    const ids = [['hx1house', 2048]"); b=t.index("\n",a); t=t[:a]+"    const ids = [['hx1house', 2048]];"+t[b:]
a=t.index("    const slides = [...hs.children];"); b=t.index("  const v = $('.film video');"); 
t=t[:a]+"    requestAnimationFrame(() => setTimeout(() => hero.classList.add('in'), 150));\n  }\n\n"+t[b:]
# film video: fetch only when it is near the screen
a=t.index("  if (v) {\n    const CDN"); b=t.index("  if (v && 'IntersectionObserver' in window) {")
t=t[:a]+"""  if (v) {
    const CDN = 'https://ukrvdbg7hbhjkelm.public.blob.vercel-storage.com/hero/';
    v.poster = CDN + 'villa-poster-v6.webp';
    v.addEventListener('loadedmetadata', () => { try { v.currentTime = 38; } catch (e) {} }, { once: true });
    const fetchFilm = () => { if (v.src) return; v.src = CDN + (innerWidth <= 767 ? 'villa-m1080-v6.mp4' : 'villa-d2560-v6.mp4'); v.load(); };
    if ('IntersectionObserver' in window) { const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { fetchFilm(); near.disconnect(); } }, { rootMargin: '700px 0px' }); near.observe(v); } else fetchFilm();
  }
"""+t[b:]
s("vis ? v.play().catch(() => {}) : v.pause(); }","vis && v.src ? v.play().catch(() => {}) : v.pause(); }")
# contact form
s("\n/* Analytics:","""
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
    return L.join('\\n');
  };
  f.addEventListener('submit', (e) => { e.preventDefault(); window.open('https://wa.me/529581448290?text=' + encodeURIComponent(text()), '_blank', 'noopener'); });
  q('.wa-mail').addEventListener('click', () => { if (!f.reportValidity()) return; location.href = 'mailto:reservations@myhuatulcovacation.com?subject=' + encodeURIComponent('The Antidote') + '&body=' + encodeURIComponent(text()); });
})();

/* Analytics:""")
open(S+'site.js','w').write(t)
t=open(B+'landing.js').read()
s("  let current = null;\n","""  let current = null, opener = null;
  // while a panel is open, everything behind it except the corner controls is inert
  const back = $('.ln-center');
  $$('.ln-panel').forEach((p) => { p.setAttribute('role', 'dialog'); p.inert = true; });
""")
s("    current = p;\n","    current = p; p.inert = false; back.inert = true;\n    ln.classList.toggle('panel-photos', name === 'photos');\n")
s("requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('open')));","requestAnimationFrame(() => requestAnimationFrame(() => { p.classList.add('open'); void p.offsetWidth; $('.ln-x', p).focus({ preventScroll: true }); }));")
s("    const p = current;\n    p.classList.remove('open');","    const p = current;\n    p.inert = true;\n    p.classList.remove('open');")
s("if (!swap) { ln.classList.remove('panel-open');","if (!swap) { back.inert = false; if (opener && opener.isConnected && !opener.closest('[inert]')) opener.focus({ preventScroll: true }); ln.classList.remove('panel-open', 'panel-photos');")
s("    const n = b.dataset.open;\n","    const n = b.dataset.open;\n    if (!b.closest('.ln-panel')) opener = b;\n")
open(S+'landing.js','w').write(t)
