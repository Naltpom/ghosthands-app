#!/usr/bin/env node
// Instruments de la vue parcours : node tools/ride/calques.mjs <clone de claude-cloud> <dossier de three> <sortie>
import { createRequire } from "module";
import { fileURLToPath } from "url";
import fs from "fs";
import http from "http";
import path from "path";

const ICI = path.dirname(fileURLToPath(import.meta.url)), [cloud, trois, sortie] = process.argv.slice(2).map((p) => path.resolve(p));
if (!sortie) { console.error("node calques.mjs <clone de claude-cloud> <dossier de three 0.171> <dossier de sortie>"); process.exit(2); }
let chromium; for (const b of [ICI + "/", "/opt/node22/lib/node_modules/", "/usr/lib/node_modules/"]) try { chromium = createRequire(b)("playwright").chromium; break; } catch { }
const GH = path.join(cloud, "src/comptes/ghost-hands"), RACINES = { three: trois, ride: ICI, parcours: path.join(GH, "parcours"), moteur3d: path.join(GH, "moteur3d"), public: path.join(cloud, "public") };
const srv = http.createServer((q, r) => { const [, tete, ...suite] = path.posix.normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)).split("/"), f = tete ? RACINES[tete] && path.join(RACINES[tete], ...suite) : path.join(ICI, "calques.html"); if (!f || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": f.endsWith(".js") ? "text/javascript" : "text/html" }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); fs.mkdirSync(sortie, { recursive: true });
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
await Promise.all(["batterie", "piano", "guitare", "violon"].map(async (nom) => {
  const p = await b.newPage(); p.on("pageerror", (e) => { console.error(nom, e.message); process.exit(1); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/?instrument=${nom}`); await p.waitForFunction("window.pret", null, { timeout: 90e3 });
  for (const c of [...(await p.evaluate("calques")), ""]) fs.writeFileSync(path.join(sortie, `${nom}-${c || "tout"}.png`), Buffer.from((await p.evaluate((c) => window.rend(c), c)).split(",")[1], "base64"));
  console.log(nom, JSON.stringify(await p.evaluate("[window.calques, window.cordes ?? null]")));
}));
await b.close(); srv.close();
