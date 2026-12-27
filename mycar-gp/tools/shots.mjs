// 車とコースの写真を作りなおす。使い方: node tools/shots.mjs [cars|courses] [id ...]
import { build } from "esbuild";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assetsPlugin } from "../build.mjs";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), [kind = "cars", ...only] = process.argv.slice(2);
const font = (f) => fs.readFileSync(path.join(root, "assets/fonts", f)).toString("base64");
const r = await build({ entryPoints: [path.join(root, "tools/shots.page.js")], bundle: true, write: false, format: "iife", plugins: [assetsPlugin], logLevel: "error" });
const b = await chromium.launch(), g = await b.newPage({ viewport: { width: 800, height: 500 } });
g.on("pageerror", (e) => console.log("ERR", e.message));
g.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 400)));
await g.setContent(`<style>@font-face{font-family:"MG Sign";src:url(data:font/woff2;base64,${font("sign-900.woff2")})}@font-face{font-family:"MG Num";src:url(data:font/woff2;base64,${font("num-800.woff2")})}</style><body></body>`);
await g.evaluate(() => Promise.all([document.fonts.load('40px "MG Sign"', "道"), document.fonts.load('40px "MG Num"', "1")]));
await g.addScriptTag({ content: r.outputFiles[0].text });
await g.waitForFunction(() => window.ready);
const VIEW = {
  shiokaze: { u: 10.72, n: 2, a: 0.42, R: 11, h: 1.7, fov: 46, f: -5 },
  momiji: { u: 2.5, n: 1, a: 0.5, R: 11, h: 2.4, fov: 50, f: -4 },
  wangan: { u: 6.1, n: 3, a: 2.8, R: 9, h: 2.4, fov: 54, f: 12 },
  yukimi: { u: 10.4, n: 3, a: 2.75, R: 10, h: 2.4, fov: 50, f: 10 },
  misaki: { u: 5.4, n: 3, a: 2.6, R: 11, h: 3.2, fov: 52, f: 10 },
  inaho: { u: 2.3, n: 1, a: 0.6, R: 11, h: 2.2, fov: 48, f: -3 },
};
const save = (d, u) => fs.writeFileSync(path.join(root, d), Buffer.from(u.split(",")[1], "base64"));
if (kind === "cars") for (const id of (await g.evaluate(() => window.ids)).filter((i) => !only.length || only.includes(i))) save(`assets/thumbs/${id}.webp`, await g.evaluate((i) => window.thumb(i), id));
else for (const id of (await g.evaluate(() => window.tracks)).filter((i) => !only.length || only.includes(i))) {
  save(`assets/courses/${id}.webp`, await g.evaluate(([i, o]) => window.course(i, o), [id, VIEW[id]]));
  console.log(id);
}
await b.close();
