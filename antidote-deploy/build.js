// Rebuilds The Antidote from its last release, with two photos re-cropped to remove a grey band baked into the files,
// then applies the Dec 2026 fixes in patches.json.
// The fixed photos get new names so browsers that cached the old ones (assets are cached for a year) load the new ones.
const fs = require('fs'), path = require('path'), sharp = require('sharp');
const OLD = 'https://antidote-site-6xexsou33-rio-efba.vercel.app/';
const FIX = { '87fb2c50a9': 990 / 1065, '3375bae8ed': 1488 / 1599 }; // share of height kept (above the band)
const OTHER = 'apple-touch-icon.png assets/css/hero.css assets/css/landing.css assets/css/site.css assets/css/wa.css assets/fonts/bodoni-moda-latin-400-italic.woff2 assets/fonts/bodoni-moda-latin-400-normal.woff2 assets/fonts/bodoni-moda-latin-ext-400-normal.woff2 assets/fonts/custom-5c94.woff2 assets/fonts/hanken-grotesk-medium.woff2 assets/fonts/inter-latin-400-normal.woff2 assets/img/flag-mx.png assets/img/flag-us.png assets/img/hx1house-1600.webp assets/img/hx1house-2048.webp assets/img/hx1house-960.webp assets/img/hx2sala-1600.webp assets/img/hx2sala-2048.webp assets/img/hx2sala-960.webp assets/img/hx3bed-1600.webp assets/img/hx3bed-2048.webp assets/img/hx3bed-960.webp assets/img/hx4well-1600.webp assets/img/hx4well-2048.webp assets/img/hx4well-960.webp assets/img/hx5deck-1600.webp assets/img/hx5deck-2048.webp assets/img/hx5deck-960.webp assets/js/landing.js assets/js/site.js assets/video/villa-poster.webp contact/index.html es/contact/index.html es/faq/index.html es/gallery/index.html es/home/index.html es/huatulco/index.html es/index.html es/origins/index.html es/reviews/index.html faq/index.html favicon.png gallery/index.html home/index.html huatulco/index.html index.html origins/index.html reviews/index.html robots.txt sitemap.xml';
const IMGS = '007158f6ad:1205,480,960 0335d7aec9:1600,2048,480,960 43c0589a86:1600,2048,480,960 03948619f0:1600,2400,480,960 0a0f19e656:1600,2342,480,960 0b369bacb7:1600,1800,480,960 11cd820b5f:1600,2048,480,960 12e4be47d6:1600,2400,480,960 15e2846c71:270 1cc1d2e851:1600,2048,480,960 1f7449c832:1200,480,960 2372d3d1e5:1600,2048,480,960 25c7940128:1066,480,960 28dd549069:1600,2400,480,960 2e138285d0:1600 3064a2927e:1600,2048,480,960 afbe49910e:1600,2048,480,960 3375bae8ed:1600,2400,480,960 35454dd7ff:1600,2048,480,960 88fe9cc7a3:1600,2048,480,960 3564f60bd7:1600,2048,480,960 35bb2deb10:1600,2048,480,960 3dd8693a55:1600,1706,480,960 3f080ba57e:1600,2400,480,960 4199cb9783:1600,2048,480,960 451d710b78:1600,2048,480,960 483c9ef000:1600,2048,480,960 487a39da06:1600,1706,480,960 496b37d92b:1600,480,960 76ce2c4b47:1600,480,960 499036d6f1:1120,480,960 4cfa5f3dac:1600,2048,480,960 5103122e7e:1600,1672,480,960 9d33e93757:1600,1672,480,960 5593f5f67a:1600,2048,480,960 5a4324f8c8:480,682 60282dd26f:1600,2048,480,960 69d7dcaced:1600,1672,480,960 6d6d9b9301:480,960,997 7633d45698:1600,2048,480,960 7a159efbee:1066,480,960 7bff6b0546:1600,2400,480,960 7e69ebb783:1600,2400,480,960 82f8c58180:1600,1822,480,960 87fb2c50a9:1600,2058,480,960 8ac50dfc54:1600,1672,480,960 907d305ddb:1600,2048,480,960 91d827a1f0:1600,2400,480,960 975f69b480:1600,2048,480,960 99737fa01b:1600,1706,480,960 9bc6d28d0d:1600,2048,480,960 a2106f67f1:1600,2161,480,960 a82a35b83b:1600,1706,480,960 cd1258dd8f:1600,1706,480,960 abdcceb5c1:1600,2048,480,960 aec350c3ea:480,670 af1264a084:1536,480,960 ba1aa034b8:1600,1672,480,960 bcd71b9a13:1413,480,960 bdeb7fe5b9:1600,2400,480,960 c824fbd693:1600,2048,480,960 cac3991561:1600,2048,480,960 d0e07761a7:1600,2400,480,960 d3b2a4080e:1600,2048,480,960 d4a459ff2f:1600,2126,480,960 d5b210794f:1600,2400,480,960 d98bca4f8c:1600,2048,480,960 f2274b96a7:1600,2048,480,960 ded0fa0e14:1333,480,960 e3c0c8d890:1098,480,960 e4402a8375:476 e9be005ef8:1600,2048,480,960 ed78a1d74e:1600,2048,480,960 f42791ebf2:1600,2048,480,960 f4e4b6cb10:480,736 f8cccab170:1600,2400,480,960 fc8d63dfda:1600,2400,480,960';
const paths = OTHER.split(' ').concat(...IMGS.split(' ').map((e) => { const [id, ws] = e.split(':'); return ws.split(',').map((w) => `assets/img/${id}-${w}.webp`); }));
if (paths.length !== 331) throw new Error('expected 331 paths, got ' + paths.length);
const url = (p) => OLD + (p.endsWith('index.html') ? p.slice(0, -10) : p);
async function get(p, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url(p)); if (r.ok) return Buffer.from(await r.arrayBuffer()); if (r.status < 500) throw new Error(r.status + ' ' + p); }
    catch (e) { if (i === tries - 1) throw e; }
    await new Promise((s) => setTimeout(s, 500 * (i + 1)));
  }
  throw new Error('failed ' + p);
}
(async () => {
  fs.rmSync('public', { recursive: true, force: true });
  let i = 0;
  const work = async () => { while (i < paths.length) { const p = paths[i++]; const b = await get(p); const out = path.join('public', p); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, b); } };
  await Promise.all(Array.from({ length: 12 }, work));
  let made = 0;
  for (const p of paths) {
    const m = p.match(/^assets\/img\/([0-9a-f]{10})-(\d+)\.webp$/);
    if (!m || !FIX[m[1]]) continue;
    const src = path.join('public', p), img = sharp(src), { width: w, height: h } = await img.metadata();
    const kh = Math.round(h * FIX[m[1]]), cw = Math.round(kh * w / h), left = Math.round((w - cw) / 2);
    await sharp(src).extract({ left, top: 0, width: cw, height: kh }).resize(w, h, { kernel: 'lanczos3' }).webp({ quality: 82 }).toFile(path.join('public/assets/img', `${m[1]}b-${m[2]}.webp`));
    made++;
  }
  if (made !== 8) throw new Error('expected 8 fixed photos, made ' + made);
  let refs = 0;
  for (const p of paths.filter((p) => /\.(html|css|js|json)$/.test(p))) {
    const f = path.join('public', p); let t = fs.readFileSync(f, 'utf8'); const before = t;
    for (const id of Object.keys(FIX)) t = t.split(`/assets/img/${id}-`).join(`/assets/img/${id}b-`);
    if (t !== before) { fs.writeFileSync(f, t); refs++; }
    for (const id of Object.keys(FIX)) if (t.includes(`${id}-`)) throw new Error('old name left in ' + p);
  }
  const n = paths.length + made;
  console.log('copied', paths.length, 'fixed', made, 'pages updated', refs);
  if (!refs) throw new Error('no references updated');
  // Dec 2026 fixes: splash legibility, panel overlaps, gallery hole, FAQ headings (each patched file must match its tested checksum)
  const crypto = require('crypto'); const { patches, sha } = JSON.parse(fs.readFileSync('patches.json', 'utf8'));
  for (const [file, ps] of Object.entries(patches)) {
    const f = path.join('public', file); let t = fs.readFileSync(f, 'utf8');
    for (const [a, b] of ps) { if (a === '__APPEND__') t += b; else { if (!t.includes(a)) throw new Error('patch target missing in ' + file); t = t.split(a).join(b); } }
    if (crypto.createHash('sha1').update(t).digest('hex') !== sha[file]) throw new Error('patched ' + file + ' does not match the tested file');
    fs.writeFileSync(f, t); console.log('patched', file);
  }
})().catch((e) => { console.error(e); process.exit(1); });
