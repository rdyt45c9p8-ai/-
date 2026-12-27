// ゲームの3Dモデルそのものから、アイコンとコースの写真を作る
// 使い方: node tools/render-assets.mjs icons | thumbs [コースid...]
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { assetsPlugin } from "../build.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(process.env.PW ?? "/opt/node-tools/node_modules/");
const { chromium } = require("playwright");
const [mode = "icons", ...only] = process.argv.slice(2);
const r = await build({ entryPoints: [path.join(root, "tools/render-page.js")], bundle: true, write: false, format: "iife", target: "es2022", plugins: [assetsPlugin], logLevel: "warning" });
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const pg = await b.newPage();
pg.on("pageerror", (e) => console.log("ERR", e.message));
pg.on("console", (m) => ["error", "warning"].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && console.log(m.type(), m.text()));
const font = (n, f) => `@font-face{font-family:"${n}";src:url(data:font/woff2;base64,${fs.readFileSync(path.join(root, "assets/fonts", f)).toString("base64")})}`;
await pg.setContent(`<style>${font("WK Display", "display.woff2")}${font("WK Body", "body.woff2")}</style><canvas></canvas>`);
await pg.evaluate(() => Promise.all([document.fonts.load('20px "WK Display"', "祭"), document.fonts.load('20px "WK Body"', "祭")]));
await pg.addScriptTag({ content: r.outputFiles[0].text });
const save = (dir, id, uri) => {
  fs.mkdirSync(path.join(root, "assets/img", dir), { recursive: true });
  const f = path.join(root, "assets/img", dir, id + (uri.startsWith("data:image/webp") ? ".webp" : ".jpg"));
  fs.writeFileSync(f, Buffer.from(uri.split(",")[1], "base64"));
};
if (mode === "icons") {
  const o = await pg.evaluate(() => globalThis.renderIcons());
  for (const d in o) for (const id in o[d]) save(d, id, o[d][id]);
  for (const d in o) console.log(d, Object.keys(o[d]).length, Object.values(o[d]).reduce((a, u) => a + u.length, 0));
} else {
  const ids = only.length ? only : await pg.evaluate(() => globalThis.trackIds());
  for (const id of ids) {
    const u = await pg.evaluate((i) => globalThis.renderThumb(i), id);
    save("thumbs", id, u);
    console.log(id, u.length);
  }
}
await b.close();
