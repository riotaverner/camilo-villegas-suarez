// Builds The Antidote: unchanged files are copied from the last live release, changed ones come from this branch.
// BASE is an immutable deployment URL; every file from the branch must match its checksum in manifest.json.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const BASE = 'https://antidote-site-61sja2c04-rio-efba.vercel.app/';
module.exports = async (RAW) => {
  const get = async (u) => {
    for (let i = 0; ; i++) {
      try { const r = await fetch(u); if (r.ok) return Buffer.from(await r.arrayBuffer()); throw new Error(r.status + ' ' + u); }
      catch (e) { if (i === 3) throw e; await new Promise((s) => setTimeout(s, 500 * (i + 1))); }
    }
  };
  const put = (p, b) => { const o = path.join('public', p); fs.mkdirSync(path.dirname(o), { recursive: true }); fs.writeFileSync(o, b); };
  const m = JSON.parse(await get(RAW + 'manifest.json'));
  const jobs = [
    ...m.copy.map((p) => async () => put(p, await get(BASE + (p.endsWith('index.html') ? p.slice(0, -10) : p)))),
    ...Object.entries(m.sha).map(([p, sha]) => async () => {
      const b = await get(RAW + 'files/' + p);
      if (crypto.createHash('sha1').update(b).digest('hex') !== sha) throw new Error('checksum mismatch ' + p);
      put(p, b);
    }),
  ];
  let i = 0;
  await Promise.all(Array.from({ length: 12 }, async () => { while (i < jobs.length) await jobs[i++](); }));
  console.log('copied', m.copy.length, 'changed', Object.keys(m.sha).length);
};
