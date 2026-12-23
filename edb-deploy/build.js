// Builds riotaverner.com into ./public (23 Dec 2026): EDB Builders case study follows the new site (edb-builders.vercel.app): link, screenshots, cover.
// Copies every file in the current production deployment's manifest exactly as served, then applies patches.json.
// Every text change must match exactly once (or the stated count) and every image must match its checksum.
// If anything fails, the build stops and the live site stays as it was.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const OLD = "https://rio-taverner-ns85ptqlu-rio-efba.vercel.app/";
const OUT = path.join(__dirname, "public");
const put = (rel, buf) => { const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, buf); };
async function get(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { redirect: "follow" }); if (!r.ok) throw new Error(r.status + " " + url.slice(0, 80)); return Buffer.from(await r.arrayBuffer()); }
    catch (e) { if (i === tries - 1) throw e; await new Promise(r => setTimeout(r, 1500 * (i + 1))); }
  }
}
const swap = (s, a, b, n, file) => { const c = s.split(a).length - 1; if (c !== n) throw new Error(file + ": expected " + n + " of " + a.slice(0, 50) + ", found " + c); return s.split(a).join(b); };
(async () => {
  const list = (await get(OLD + "manifest.txt")).toString().split("\n").map(s => s.trim()).filter(s => s && s !== "manifest.txt");
  if (list.length < 380 || !list.includes("edb-builders.html")) throw new Error("manifest looks wrong: " + list.length + " files");
  let i = 0, done = 0;
  const worker = async () => { while (i < list.length) { const f = list[i++]; put(f, await get(OLD + f.split("/").map(encodeURIComponent).join("/"))); done++; } };
  await Promise.all(Array.from({ length: 12 }, worker));
  const { patches, derive, fetch: extra } = JSON.parse(fs.readFileSync(path.join(__dirname, "patches.json"), "utf8"));
  for (const [file, [from, ps]] of Object.entries(derive)) {
    let s = fs.readFileSync(path.join(OUT, from), "utf8");
    for (const [a, b, n] of ps) s = swap(s, a, b, n, file);
    if (/edb/i.test(s.replace(/<style>[\s\S]*?<\/style>/, ""))) throw new Error(file + " still mentions EDB");
    put(file, s);
  }
  for (const [file, ps] of Object.entries(patches)) {
    let s = fs.readFileSync(path.join(OUT, file), "utf8");
    for (const [a, b] of ps) s = swap(s, a, b, 1, file);
    put(file, s);
  }
  for (const [file, [url, h]] of Object.entries(extra)) {
    const buf = await get(url);
    if (crypto.createHash("sha1").update(buf).digest("hex") !== h) throw new Error("image " + file + " does not match");
    put(file, buf);
  }
  // No page may still point at the old EDB address.
  for (const f of [...new Set([...list, ...Object.keys(derive)])]) {
    if (!/\.(html|js|json|xml|txt|css)$/.test(f)) continue;
    const s = fs.readFileSync(path.join(OUT, f), "utf8");
    if (s.includes("edbbuilders.vercel.app")) { console.log("old EDB address replaced in", f); put(f, s.split("edbbuilders.vercel.app").join("edb-builders.vercel.app")); }
  }
  const all = [...new Set([...list, ...Object.keys(derive), ...Object.keys(extra)])].sort();
  put("manifest.txt", all.join("\n") + "\n");
  console.log("copied", done, "files, added", all.length - list.length, "manifest", all.length);
})().catch(e => { console.error(e); process.exit(1); });
