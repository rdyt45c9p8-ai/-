// 1つのHTMLファイルにまとめる
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.dirname(fileURLToPath(import.meta.url));
const p = (...a) => path.join(root, ...a);
const MIME = { ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2" };
const uri = (f) => `data:${MIME[path.extname(f)]};base64,${fs.readFileSync(f).toString("base64")}`;
export const assetsPlugin = {
  name: "assets",
  setup(b) {
    b.onResolve({ filter: /^virtual:assets$/ }, () => ({ path: "assets", namespace: "assets" }));
    b.onLoad({ filter: /.*/, namespace: "assets" }, () => {
      const out = {};
      for (const k of ["chars", "karts", "items", "thumbs"]) {
        out[k] = {};
        const d = p("assets/img", k);
        if (fs.existsSync(d)) for (const f of fs.readdirSync(d).sort()) if (MIME[path.extname(f)]) out[k][path.parse(f).name] = uri(path.join(d, f));
      }
      return { contents: `export const ASSETS=${JSON.stringify(out)};`, loader: "js" };
    });
  },
};
async function main() {
  const dev = process.argv.includes("--dev");
  const r = await build({ entryPoints: [p("src/main.js")], bundle: true, write: false, format: "iife", minify: !dev, target: ["es2022", "safari16"], legalComments: "none", plugins: [assetsPlugin], define: { __DEV__: String(dev) }, logLevel: "warning" });
  const css = await build({ entryPoints: [p("src/style.css")], bundle: false, write: false, minify: !dev, loader: { ".css": "css" } });
  const fonts = [["WK Display", "display.woff2", 400], ["WK Body", "body.woff2", 800]]
    .filter(([, f]) => fs.existsSync(p("assets/fonts", f)))
    .map(([n, f, w]) => `@font-face{font-family:"${n}";src:url(${uri(p("assets/fonts", f))}) format("woff2");font-weight:${w};font-display:block}`)
    .join("\n");
  const js = r.outputFiles[0].text.replace(/<\/script/g, "<\\/script").replace(/<!--/g, "<\\!--");
  const lic = fs.readFileSync(p("LICENSES.txt"), "utf8");
  let html = fs.readFileSync(p("src/index.html"), "utf8");
  html = html.replace("/*FONTS*/", () => fonts).replace("/*CSS*/", () => css.outputFiles[0].text).replace("/*JS*/", () => js);
  html = html.replace("</body>", () => `<!--\n${lic}\n-->\n</body>`);
  fs.mkdirSync(p("dist"), { recursive: true });
  fs.writeFileSync(p("dist/wasshoi-kart.html"), html);
  console.log(`dist/wasshoi-kart.html ${(html.length / 1e6).toFixed(2)} MB`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
