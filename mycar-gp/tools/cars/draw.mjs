// 24番からの車を描いて、assets/cars に入れる。使い方: node tools/cars/draw.mjs [id ...]
import { build } from "esbuild";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url), { chromium } = require("playwright");
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "../.."), only = process.argv.slice(2).filter((a) => a[0] !== "-"), out = path.join(root, "assets/cars");
const r = await build({ entryPoints: [path.join(here, "draw/paint.js")], bundle: true, write: false, format: "iife", logLevel: "error" });
const b = await chromium.launch(), g = await b.newPage({ viewport: { width: 400, height: 300 } });
g.on("pageerror", (e) => console.log("ERR", e.message));
const num = fs.readFileSync(path.join(root, "assets/fonts/num-800.woff2")).toString("base64");
await g.setContent(`<style>@font-face{font-family:"MG Num";src:url(data:font/woff2;base64,${num})}</style><body></body>`);
await g.evaluate(() => document.fonts.load('40px "MG Num"', "0123456789"));
await g.addScriptTag({ content: r.outputFiles[0].text });
if (process.argv.includes("--room")) { console.log((await g.evaluate(() => window.room())).map((a) => a.join(" ")).join("\n")); await b.close(); process.exit(); }
for (const id of (await g.evaluate(() => window.ids)).filter((i) => !only.length || only.includes(i))) {
  const { webp, json } = await g.evaluate(async (i) => { const o = window.draw(i), im = new Image(); im.src = o.url; await im.decode(); const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d").drawImage(im, 0, 0); return { webp: c.toDataURL("image/webp", 0.84), json: o.json }; }, id);
  fs.writeFileSync(path.join(out, id + ".webp"), Buffer.from(webp.split(",")[1], "base64"));
  fs.writeFileSync(path.join(out, id + ".json"), JSON.stringify(json));
  console.log(id, json.size.join("x"), (fs.statSync(path.join(out, id + ".webp")).size / 1024).toFixed(0) + "KB");
}
await b.close();
