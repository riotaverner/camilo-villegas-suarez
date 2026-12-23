(() => {
  const ln = document.querySelector('.ln');
  if (!ln) return;
  const $ = (s, r = ln) => r.querySelector(s);
  const $$ = (s, r = ln) => [...r.querySelectorAll(s)];

  const tag = $('.ln-tag');
  tag.innerHTML = tag.textContent.trim().split(/\s+/).map((w, i) => `<span class="w" style="transition-delay:${0.5 + i * 0.09}s">${w}</span>`).join(' ');
  const video = $('.ln-video');
  video.muted = true; video.defaultMuted = true; video.playsInline = true;
  video.setAttribute('muted', ''); video.setAttribute('playsinline', ''); video.removeAttribute('controls');
  const st = document.createElement('style');
  st.textContent = 'video::-webkit-media-controls,video::-webkit-media-controls-start-playback-button,video::-webkit-media-controls-overlay-play-button{display:none!important;-webkit-appearance:none;opacity:0!important}';
  document.head.appendChild(st);
  if (matchMedia('(max-width: 767px)').matches) {
    video.querySelectorAll('source').forEach((s) => s.remove());
    video.src = 'https://ukrvdbg7hbhjkelm.public.blob.vercel-storage.com/hero/villa-m1080-v6.mp4#t=4.4';
    video.style.scale = '1';
    video.load();
  } else {
    video.querySelectorAll('source').forEach((s) => s.remove());
    video.src = 'https://ukrvdbg7hbhjkelm.public.blob.vercel-storage.com/hero/villa-d2560-v9.mp4#t=2.07';
    video.load();
  }
  const MOB = matchMedia('(max-width: 767px)').matches;
  const RATE = MOB ? 0.7 : 0.4;
  const calm = () => { video.defaultPlaybackRate = RATE; video.playbackRate = RATE; };
  calm(); ['loadedmetadata', 'play', 'seeked'].forEach((ev) => video.addEventListener(ev, calm));
  const kick = () => { if (video.paused) video.play().catch(() => {}); };
  video.addEventListener('canplay', kick);
  ['touchstart', 'pointerdown', 'scroll'].forEach((ev) => addEventListener(ev, kick, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  const go = () => ln.classList.add('ready');
  const START = MOB ? 4.4 : 2.07;
  const seek = () => { try { if (video.currentTime < START - 0.2) video.currentTime = START; else go(); } catch (e) {} };
  video.addEventListener('seeked', go, { once: true });
  if (video.readyState >= 1) seek(); else video.addEventListener('loadedmetadata', seek, { once: true });
  setTimeout(go, 1800);
  video.play && video.play().catch(() => {});

  let current = null, opener = null;
  // while a panel is open, everything behind it except the corner controls is inert
  const back = $('.ln-center');
  $$('.ln-panel').forEach((p) => { p.setAttribute('role', 'dialog'); p.inert = true; });
  const open = (name) => {
    const p = $(`[data-panel="${name}"]`);
    if (!p) return;
    if (current && current !== p) close(true);
    p.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => { p.classList.add('open'); void p.offsetWidth; $('.ln-x', p).focus({ preventScroll: true }); }));
    current = p; p.inert = false; back.inert = true;
    ln.classList.toggle('panel-photos', name === 'photos');
    ln.classList.add('panel-open');
    if (name === 'photos') show(idx);
    history.replaceState(null, '', '#' + name);
  };
  const close = (swap) => {
    if (!current) return;
    const p = current;
    p.inert = true;
    p.classList.remove('open');
    setTimeout(() => { if (!p.classList.contains('open')) p.hidden = true; }, 700);
    current = null;
    preview.classList.remove('on');
    if (!swap) { back.inert = false; if (opener && opener.isConnected && !opener.closest('[inert]')) opener.focus({ preventScroll: true }); ln.classList.remove('panel-open', 'panel-photos'); history.replaceState(null, '', location.pathname); }
  };
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => {
    const n = b.dataset.open;
    if (!b.closest('.ln-panel')) opener = b;
    current && current.dataset.panel === n ? close() : open(n);
  }));
  $$('[data-close]').forEach((b) => b.addEventListener('click', () => close()));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (current && current.dataset.panel === 'photos') {
      if (e.key === 'ArrowRight') show(idx + step());
      if (e.key === 'ArrowLeft') show(idx - step());
    }
  });
  const hash = location.hash.slice(1);
  if (hash && $(`[data-panel="${hash}"]`)) setTimeout(() => open(hash), 600);

  const preview = $('.ln-room-preview');
  $$('.ln-rooms li').forEach((li) => {
    const img = new Image(); img.src = li.dataset.img;
    li.addEventListener('mouseenter', () => { preview.style.backgroundImage = `url(${li.dataset.img})`; preview.classList.add('on'); });
    li.addEventListener('mouseleave', () => preview.classList.remove('on'));
  });

  const slides = JSON.parse(document.getElementById('ln-slides').textContent);
  const [ia, ib] = $$('.ln-slides img');
  const counter = $('.ln-count span');
  const step = () => (matchMedia('(max-width: 767px)').matches ? 1 : 2);
  let idx = 0;
  const swap = (el, src) => { el.classList.remove('on'); const i = new Image(); i.onload = () => { el.src = src; el.classList.add('on'); }; i.src = src; };
  function show(n) {
    const len = slides.length;
    idx = ((n % len) + len) % len;
    swap(ia, slides[idx]);
    swap(ib, slides[(idx + 1) % len]);
    counter.textContent = String(idx + 1).padStart(2, '0');
  }
  $('.ln-next').addEventListener('click', () => show(idx + step()));
  $('.ln-prev').addEventListener('click', () => show(idx - step()));
  let sx = null;
  const ph = $('.ln-photos');
  ph.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  ph.addEventListener('touchend', (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) show(idx + (dx < 0 ? step() : -step())); sx = null; });

  const cur = $('.ln-cursor');
  if (cur) cur.remove();
})();

(() => {
  const list = document.querySelector('.ln-booklist');
  if (!list || list.querySelector('.ln-copy')) return;
  const es = (document.querySelector('.ln') || {}).dataset && document.querySelector('.ln').dataset.lang === 'es';
  const mail = 'reservations@myhuatulcovacation.com';
  const li = document.createElement('li');
  li.innerHTML = '<div><b>' + (es ? 'Correo' : 'Email') + '</b><span class="ln-mail">' + mail.replace('@', '@<wbr>') + '</span></div><button type="button" class="ln-copy">' + (es ? 'Copiar' : 'Copy') + '</button>';
  list.appendChild(li);
  const b = li.querySelector('.ln-copy'), label = b.textContent, done = es ? 'Copiado' : 'Copied';
  const ok = () => { b.textContent = done; setTimeout(() => { b.textContent = label; }, 1800); };
  const fallback = () => { const t = document.createElement('textarea'); t.value = mail; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); ok(); } catch (e) {} t.remove(); };
  b.addEventListener('click', () => { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mail).then(ok, fallback); else fallback(); });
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
