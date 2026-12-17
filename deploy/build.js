// Builds riotaverner.com into ./public (17 Dec 2026)
// Copies every file in the current production deployment's /manifest.txt exactly as served, applies the tested
// changes in patches.json (Camilo case study: Pieces as the big live frame, clothes in the hero) and replaces
// the Camilo images, each checked against its checksum.
// If anything fails, the build stops and the live site stays as it was.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const OLD = "https://rio-taverner-r9f32xfst-rio-efba.vercel.app/";
const DROP = [];
const OUT = path.join(__dirname, "public");
const put = (rel, buf) => { const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, buf); };
async function get(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { redirect: "follow" }); if (!r.ok) throw new Error(r.status + " " + url.slice(0, 80)); return Buffer.from(await r.arrayBuffer()); }
    catch (e) { if (i === tries - 1) throw e; await new Promise(r => setTimeout(r, 1500 * (i + 1))); }
  }
}
(async () => {
  const list = (await get(OLD + "manifest.txt")).toString().split("\n").map(s => s.trim()).filter(s => s && s !== "manifest.txt");
  if (list.length !== 369) throw new Error("manifest looks wrong: " + list.length + " files");
  for (const f of DROP) if (!list.includes(f)) throw new Error("not in manifest: " + f);
  const keep = list.filter(f => !DROP.includes(f));
  let i = 0, done = 0;
  const worker = async () => { while (i < keep.length) { const f = keep[i++]; put(f, await get(OLD + f.split("/").map(encodeURIComponent).join("/"))); done++; } };
  await Promise.all(Array.from({ length: 12 }, worker));
  const { patches, sha, newtext, fetch: extra } = JSON.parse(fs.readFileSync(path.join(__dirname, "patches.json"), "utf8"));
  for (const [file, ps] of Object.entries(patches)) {
    let s = fs.readFileSync(path.join(OUT, file), "utf8");
    for (const [a, b] of ps) s = a === "__APPEND__" ? s + b : s.split(a).join(b);
    if (crypto.createHash("sha1").update(s).digest("hex") !== sha[file]) throw new Error("patched " + file + " does not match the tested file");
    put(file, s);
  }
  for (const [file, txt] of Object.entries(newtext)) {
    if (crypto.createHash("sha1").update(txt).digest("hex") !== sha[file]) throw new Error("new " + file + " does not match");
    put(file, txt);
  }
  for (const [file, [url, h]] of Object.entries(extra)) {
    const buf = await get(url);
    if (crypto.createHash("sha1").update(buf).digest("hex") !== h) throw new Error("image " + file + " does not match");
    put(file, buf);
  }
  const all = [...new Set([...keep, ...Object.keys(newtext), ...Object.keys(extra)])].sort();
  put("manifest.txt", all.join("\n") + "\n");
  console.log("copied", done, "files, patched", Object.keys(patches).length, "added", all.length - keep.length, "manifest", all.length);
})().catch(e => { console.error(e); process.exit(1); });
