// 道、草、壁、木などの模様。すべてその場で計算して描く
import * as THREE from "three";
import { makeRng, clamp, lerp, TAU } from "./util.js";

let aniso = 4;
export const setAniso = (v) => (aniso = v);
export const FONT = '"MG Sign", "Hiragino Sans", "Noto Sans JP", sans-serif', FONT_N = '"MG Num", "MG Sign", sans-serif';
export function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}
export function tex(c, { repeat = true, srgb = true, mip = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.userData = { shared: true };
  if (!mip) {
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
  }
  return t;
}
const store = new Map();
export const memo = (k, f) => {
  if (!store.has(k)) store.set(k, f());
  return store.get(k);
};
// くり返しても継ぎ目の出ないノイズ
function noise(size, cells, seed) {
  const r = makeRng(seed), g = new Float32Array(cells * cells), out = new Float32Array(size * size);
  for (let i = 0; i < g.length; i++) g[i] = r();
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cells, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), r0 = (y0 % cells) * cells, r1 = ((y0 + 1) % cells) * cells;
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), a = x0 % cells, b = (x0 + 1) % cells;
      out[y * size + x] = lerp(lerp(g[r0 + a], g[r0 + b], sx), lerp(g[r1 + a], g[r1 + b], sx), sy);
    }
  }
  return out;
}
export function fbmTile(size, cells, oct, seed, gain = 0.55) {
  const out = new Float32Array(size * size);
  let a = 1, n = 0;
  for (let o = 0; o < oct && cells <= size; o++) {
    const l = noise(size, cells, seed + o * 17);
    for (let i = 0; i < out.length; i++) out[i] += l[i] * a;
    n += a;
    a *= gain;
    cells *= 2;
  }
  for (let i = 0; i < out.length; i++) out[i] /= n;
  return out;
}
// 点ごとに色を決めて画像にする
function pixels(size, fn) {
  const [c, g] = canvas(size, size), d = g.createImageData(size, size), o = [0, 0, 0];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    fn(y * size + x, x, y, o);
    const k = (y * size + x) * 4;
    d.data[k] = o[0];
    d.data[k + 1] = o[1];
    d.data[k + 2] = o[2];
    d.data[k + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  return [c, g];
}

// ---- 路面 ----
// 横方向が道幅いっぱい、縦方向は12m分。線は kind で変える
export const roadTex = (kind) => memo("road|" + kind, () => {
  const S = 1024, r = makeRng(77), n1 = fbmTile(S, 8, 5, 3), n2 = fbmTile(S, 256, 2, 9), snow = kind === "snow", dark = kind === "highway" ? 56 : kind === "mountain" ? 66 : 72;
  const [c, g] = pixels(S, (k, x, y, o) => {
    const u = x / S, a = n1[k] - 0.5, b = n2[k] - 0.5, s = r();
    if (snow) {
      // わだち。タイヤの通る所は少し黒い
      const w = [0.18, 0.36, 0.64, 0.82].reduce((m, q) => Math.max(m, Math.exp(-Math.pow((u - q + a * 0.03) / 0.035, 2))), 0);
      const v = 214 + a * 38 + b * 26 + s * 8 - w * (58 + b * 60);
      o[0] = v - 5; o[1] = v; o[2] = v + 9;
      return;
    }
    // 小石まじりのアスファルト。走る線はタイヤで黒ずむ
    const st = n1[y * S + ((x * 8) % S)] - 0.5;
    let v = dark + 6 + a * 12 + st * 15 + b * 34 + (s > 0.9 ? 34 * r() : s < 0.1 ? -20 * r() : 0);
    o[0] = v + 2; o[1] = v + 1; o[2] = v - 1;
  });
  const wear = (x, w, y0, y1, col) => {
    g.save();
    g.beginPath(); g.rect(x, y0, w, y1 - y0); g.clip();
    g.fillStyle = col; g.fillRect(x, y0, w, y1 - y0);
    // はがれた線
    for (let i = 0; i < ((y1 - y0) * w) / 60; i++) { const v = dark + r() * 20; g.fillStyle = `rgba(${v},${v},${v},${0.25 + r() * 0.5})`; g.fillRect(x + r() * w, y0 + r() * (y1 - y0), 1 + r() * 2.5, 1 + r() * 3); }
    g.restore();
  };
  const m = kind === "circuit" ? 14 : kind === "highway" ? 16.6 : kind === "country" ? 11.2 : kind === "coast" ? 12 : 10, px = S / m;
  if (kind === "circuit") { wear(0.18 * px, 0.16 * px, 0, S, "#e9e9e4"); wear(S - 0.34 * px, 0.16 * px, 0, S, "#e9e9e4"); }
  else if (kind === "highway") {
    wear(0.5 * px, 0.2 * px, 0, S, "#ecece6"); wear(S - 0.7 * px, 0.2 * px, 0, S, "#ecece6");
    for (const q of [1 / 3, 2 / 3]) wear(lerp(0.6 * px, S - 0.6 * px, q) - 0.08 * px, 0.16 * px, 0, S * 0.45, "#ecece6");
  } else if (!snow) {
    wear(0.35 * px, 0.15 * px, 0, S, "#e4e3dc"); wear(S - 0.5 * px, 0.15 * px, 0, S, "#e4e3dc");
    if (kind === "mountain") wear(S / 2 - 0.08 * px, 0.16 * px, 0, S, "#d9942e");
    else for (const q of [0, 0.5]) wear(S / 2 - 0.08 * px, 0.16 * px, S * q, S * (q + 0.25), "#e4e3dc");
  }
  // ひび割れと補修のあと
  if (!snow) for (let i = 0; i < (kind === "circuit" || kind === "highway" ? 4 : 12); i++) {
    let x = r() * S, y = r() * S, a = r() * TAU;
    g.strokeStyle = `rgba(22,22,22,${0.25 + r() * 0.35})`; g.lineWidth = 1 + r() * 1.6; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 14; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); }
    g.stroke();
  }
  return tex(c);
});
// 細かい凹凸（近くで見たときのざらつき）。灰色の明暗
export const detailTex = (kind) => memo("det|" + kind, () => {
  const S = 512, r = makeRng(kind.length * 31 + 5);
  if (kind === "grass") {
    const n = fbmTile(S, 6, 4, 11), [c, g] = pixels(S, (k, x, y, o) => { const v = 104 + (n[k] - 0.5) * 90; o[0] = v; o[1] = v; o[2] = v; });
    for (let i = 0; i < 15000; i++) {
      const x = r() * S, y = r() * S, v = 70 + r() * 130, l = 4 + r() * 9, a = -Math.PI / 2 + (r() - 0.5) * 1.5;
      g.strokeStyle = `rgba(${v},${v},${v * 0.92},.6)`; g.lineWidth = 0.7 + r();
      for (const ox of [0, S, -S]) { g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    }
    return tex(c, { srgb: false });
  }
  if (kind === "gravel") {
    const [c, g] = pixels(S, (k, x, y, o) => (o[0] = o[1] = o[2] = 86 + r() * 26));
    for (let i = 0; i < 7000; i++) { const x = r() * S, y = r() * S, q = 1.6 + r() * 3.6, v = 92 + r() * 110; g.fillStyle = "rgba(30,30,30,.45)"; g.beginPath(); g.ellipse(x + 0.8, y + 1.2, q, q * 0.75, r() * 3, 0, TAU); g.fill(); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x, y, q, q * 0.75, r() * 3, 0, TAU); g.fill(); }
    return tex(c, { srgb: false });
  }
  if (kind === "leaves") {
    const n = fbmTile(S, 6, 4, 21), [c, g] = pixels(S, (k, x, y, o) => (o[0] = o[1] = o[2] = 96 + (n[k] - 0.5) * 70));
    for (let i = 0; i < 6500; i++) { const x = r() * S, y = r() * S, v = 80 + r() * 140, q = 2 + r() * 3.4; g.fillStyle = `rgba(${v},${v * 0.94},${v * 0.86},.85)`; g.save(); g.translate(x, y); g.rotate(r() * TAU); g.fillRect(-q, -q * 0.45, q * 2, q * 0.9); g.restore(); }
    return tex(c, { srgb: false });
  }
  const n = fbmTile(S, kind === "snow" ? 5 : 10, 6, 31), f = fbmTile(S, 128, 2, 5), k1 = kind === "snow" ? 26 : kind === "rock" ? 130 : 60;
  return tex(pixels(S, (k, x, y, o) => (o[0] = o[1] = o[2] = clamp(128 + (n[k] - 0.5) * k1 * 1.6 + (f[k] - 0.5) * 46 + (r() - 0.5) * 16, 0, 255)))[0], { srgb: false });
});
// ---- 壁 ----
export const concreteTex = () => memo("conc", () => {
  const S = 512, n = fbmTile(S, 4, 6, 41), f = fbmTile(S, 64, 3, 43), r = makeRng(6);
  const [c, g] = pixels(S, (k, x, y, o) => { const v = 158 + (n[k] - 0.5) * 70 + (f[k] - 0.5) * 30 + r() * 6; o[0] = v; o[1] = v - 2; o[2] = v - 7; });
  // 雨だれのよごれ
  for (let i = 0; i < 46; i++) { const x = r() * S, h = 60 + r() * 260, q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, `rgba(50,48,42,${0.12 + r() * 0.2})`); q.addColorStop(1, "rgba(50,48,42,0)"); g.fillStyle = q; g.fillRect(x, 0, 2 + r() * 9, h); }
  g.fillStyle = "rgba(30,30,28,.55)"; g.fillRect(0, 0, 3, S);
  return tex(c);
});
export const blockTex = () => memo("block", () => {
  // 山道の石の壁
  const S = 512, r = makeRng(12), n = fbmTile(S, 8, 5, 47), [c, g] = pixels(S, (k, x, y, o) => { const v = 66 + (n[k] - 0.5) * 40; o[0] = v; o[1] = v; o[2] = v - 4; });
  const q = S / 6;
  for (let y = -1; y < 13; y++) for (let x = -1; x < 7; x++) {
    const cx = x * q + (y % 2 ? q / 2 : 0), cy = (y * q) / 2, v = 118 + r() * 46;
    g.fillStyle = `rgb(${v},${v - 2},${v - 9})`; g.beginPath(); g.moveTo(cx, cy - q / 2 + 3); g.lineTo(cx + q / 2 - 3, cy); g.lineTo(cx, cy + q / 2 - 3); g.lineTo(cx - q / 2 + 3, cy); g.fill();
    g.fillStyle = `rgba(255,255,255,.10)`; g.beginPath(); g.moveTo(cx, cy - q / 2 + 3); g.lineTo(cx + q / 2 - 3, cy); g.lineTo(cx, cy); g.lineTo(cx - q / 2 + 3, cy); g.fill();
  }
  const d = g.getImageData(0, 0, S, S); for (let i = 0; i < d.data.length; i += 4) { const e = 0.78 + n[i >> 2] * 0.45; d.data[i] *= e; d.data[i + 1] *= e * (n[i >> 2] > 0.58 ? 1.05 : 1); d.data[i + 2] *= e * (n[i >> 2] > 0.58 ? 0.86 : 1); } g.putImageData(d, 0, 0);
  return tex(c);
});
export const curbTex = (a = "#e8e6e0", b = "#c22a22") => memo("curb" + a + b, () => {
  const [c, g] = canvas(64, 256), r = makeRng(8);
  g.fillStyle = a; g.fillRect(0, 0, 64, 256); g.fillStyle = b; g.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(20,20,20,${r() * 0.22})`; g.fillRect(r() * 64, r() * 256, 1 + r() * 6, 1 + r() * 9); }
  return tex(c);
});
export const fenceTex = () => memo("fence", () => {
  const [c, g] = canvas(128, 128);
  g.clearRect(0, 0, 128, 128); g.strokeStyle = "rgba(168,174,178,.9)"; g.lineWidth = 2;
  for (let i = -128; i <= 256; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); g.beginPath(); g.moveTo(i, 0); g.lineTo(i - 128, 128); g.stroke(); }
  return tex(c);
});
export const softTex = () => memo("soft", () => {
  const [c, g] = canvas(64, 64), q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(0.35, "rgba(255,255,255,.55)"); q.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  return tex(c, { repeat: false });
});
export const smokeTex = () => memo("smoke", () => {
  const S = 128, n = fbmTile(S, 5, 4, 61), [c, g] = canvas(S, S), d = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = y * S + x, e = Math.hypot(x - 63.5, y - 63.5) / 63.5, a = clamp((1 - e) * 1.6 - (1 - n[k]) * 0.95 + 0.12, 0, 1); d.data.set([255, 255, 255, a * 255], k * 4); }
  g.putImageData(d, 0, 0);
  return tex(c, { repeat: false });
});
// ---- 看板 ----
export function signTex(w, h, draw) {
  const [c, g] = canvas(w, h);
  draw(g, w, h);
  return tex(c, { repeat: false });
}
// 建物の窓。夜は窓が光る
export const facadeTex = (kind, night = false) => memo(`fac|${kind}|${night}`, () => {
  const W = 1024, H = 1024, r = makeRng(kind.length * 13 + kind.charCodeAt(0)), [c, g] = canvas(W, H), [e, h] = canvas(W, H);
  h.fillStyle = "#000"; h.fillRect(0, 0, W, H);
  // 壁の色、横の窓の数、階の数、窓の幅、窓の高さ
  const S = { office: ["#8b9298", 14, 14, 0.86, 0.52], glass: ["#2f3d49", 16, 14, 0.95, 0.84], flat: ["#c4bdb0", 10, 12, 0.62, 0.5], hotel: ["#cfc9be", 14, 14, 0.46, 0.55] }[kind];
  g.fillStyle = S[0]; g.fillRect(0, 0, W, H);
  const n = fbmTile(256, 4, 5, 91), cw = W / S[1], ch = H / S[2];
  for (let i = 0; i < 1600; i++) { const x = r() * W, y = r() * H; g.fillStyle = `rgba(${n[(((y >> 2) * 256) + (x >> 2)) % 65536] > 0.5 ? "255,255,255" : "0,0,0"},.035)`; g.fillRect(x, y, 6 + r() * 30, 3 + r() * 40); }
  for (let y = 0; y < S[2]; y++) {
    const busy = r() < 0.16 ? 0.85 : r() < 0.3 ? 0.04 : 0.26;
    let run = 0, on = false, col = null;
    for (let x = 0; x < S[1]; x++) {
      const w = cw * S[3], q = ch * S[4], x0 = x * cw + (cw - w) / 2, y0 = y * ch + (ch - q) * 0.42, b = 34 + r() * 34;
      const gr = g.createLinearGradient(0, y0, 0, y0 + q); gr.addColorStop(0, `rgb(${b + 52},${b + 72},${b + 92})`); gr.addColorStop(0.55, `rgb(${b + 14},${b + 26},${b + 38})`); gr.addColorStop(1, `rgb(${b},${b + 9},${b + 18})`);
      g.fillStyle = gr; g.fillRect(x0, y0, w, q);
      if (r() < 0.4 && kind !== "glass") { g.fillStyle = "rgba(214,210,200,.55)"; g.fillRect(x0, y0, w, q * (0.2 + r() * 0.5)); }
      g.fillStyle = "rgba(12,14,17,.7)"; g.fillRect(x0 + w / 2 - 1, y0, 2, q); g.strokeStyle = "rgba(16,18,20,.65)"; g.lineWidth = 2; g.strokeRect(x0, y0, w, q);
      if (kind === "flat") { g.fillStyle = "rgba(232,228,218,.95)"; g.fillRect(x * cw + 3, y0 + q * 0.72, cw - 6, q * 0.5); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x * cw + 3, y0 + q * 0.7, cw - 6, 3); }
      if (run-- <= 0) { run = r() * 4; on = r() < busy; const k = r(); col = k < 0.55 ? [255, 208, 148] : k < 0.92 ? [214, 230, 255] : [255, 168, 96]; }
      if (on || r() < 0.04) {
        // 天井の明かりが上にあり、下は家具で暗い
        const a = 0.28 + r() * 0.5, q2 = h.createLinearGradient(0, y0, 0, y0 + q); q2.addColorStop(0, `rgba(${col},${a})`); q2.addColorStop(0.25, `rgba(${col},${a * 0.72})`); q2.addColorStop(1, `rgba(${col},${a * 0.3})`); h.fillStyle = q2; h.fillRect(x0 + 2, y0 + 2, w - 4, q - 4);
        h.fillStyle = `rgba(${col},${Math.min(1, a * 1.7)})`; for (let i = 0; i < 3; i++) h.fillRect(x0 + w * (0.12 + i * 0.3), y0 + 4, w * 0.18, 2.5);
        if (r() < 0.45) { h.fillStyle = "rgba(0,0,0,.5)"; h.fillRect(x0 + r() * w * 0.7, y0 + q * (0.3 + r() * 0.3), w * (0.1 + r() * 0.3), q); }
        h.fillStyle = "#000"; h.fillRect(x0 + w / 2 - 1, y0, 2, q);
      }
    }
    g.fillStyle = "rgba(0,0,0,.24)"; g.fillRect(0, y * ch, W, 3); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(0, y * ch + 3, W, 2);
  }
  return { map: tex(c), emissive: night ? tex(e) : null, cols: S[1], rows: S[2] };
});

// ---- 木 ----
// 枝と葉を1枚ずつ描いて、木の写真のような板を作る。明るさだけを描き、色は置くときに決める
//   赤=葉の明るさ、緑=幹の明るさ、青=葉か幹か、不透明度=形
export const treeTex = (kind) => memo("tree|" + kind, () => {
  const W = 512, H = 640, r = makeRng(kind.length * 97 + kind.charCodeAt(0) * 3 + kind.charCodeAt(kind.length - 1)), [c, g] = canvas(W, H);
  const leaf = (x, y, s, l, a = 1, hue = 0.5) => { g.save(); g.translate(x, y); g.rotate(r() * TAU); g.fillStyle = `rgba(${clamp(l * 255, 0, 255) | 0},${clamp(hue * 255, 0, 255) | 0},255,${a})`; g.beginPath(); g.ellipse(0, 0, s, s * (0.45 + r() * 0.3), 0, 0, TAU); g.fill(); g.restore(); };
  const wood = (x0, y0, x1, y1, w0, w1) => { const q = g.createLinearGradient(x0 - w0, 0, x0 + w0, 0); q.addColorStop(0, "rgb(0,170,0)"); q.addColorStop(0.45, "rgb(0,120,0)"); q.addColorStop(1, "rgb(0,48,0)"); g.fillStyle = q; const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, cx = Math.cos(a), sy = Math.sin(a); g.beginPath(); g.moveTo(x0 + cx * w0, y0 + sy * w0); g.lineTo(x1 + cx * w1, y1 + sy * w1); g.lineTo(x1 - cx * w1, y1 - sy * w1); g.lineTo(x0 - cx * w0, y0 - sy * w0); g.fill(); };
  if (kind.startsWith("broad")) {
    const tips = [], cx = W / 2, cy = H * 0.37, RX = W * 0.43, RY = H * 0.345;
    const grow = (x, y, a, l, w, d) => { const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; if (d > 3 || Math.hypot((x1 - cx) / RX, (y1 - cy) / RY) < 0.9) wood(x, y, x1, y1, w, w * 0.66); if (d === 0 || l < 14) return tips.push([x1, y1]); if (d < 4) tips.push([x1, y1]); const n = d > 3 ? 3 : 2 + (r() < 0.5 ? 1 : 0); for (let i = 0; i < n; i++) grow(x1, y1, a + (i - (n - 1) / 2) * (0.62 + r() * 0.3) + (r() - 0.5) * 0.3, l * (0.66 + r() * 0.16), w * 0.6, d - 1); };
    grow(cx, H - 2, -Math.PI / 2 + (r() - 0.5) * 0.1, 150, 14, 5);
    // 樹形の輪かくに合わせて、葉のかたまりを置く。奥の暗いかたまりから手前の明るいかたまりへ
    const cl = tips.filter(([x, y]) => Math.hypot((x - cx) / RX, (y - cy) / RY) < 0.86).map(([x, y]) => [x, y, 20 + r() * 26, r()]);
    for (let i = 0; i < 46; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 0.84; cl.push([cx + Math.cos(a) * q * RX, cy + Math.sin(a) * q * RY, 17 + r() * 27, r()]); }
    cl.sort((a, b) => a[3] - b[3]);
    const n = cl.length;
    cl.forEach(([x, y, s, k], ci) => {
      const front = ci / n;
      const hu = 0.25 + r() * 0.5;
      for (let i = 0; i < 96; i++) {
        const a = r() * TAU, q = Math.pow(r(), 0.6) * s * (1 + (r() < 0.12 ? 0.4 : 0)), px = x + Math.cos(a) * q * 1.2, py = y + Math.sin(a) * q * 0.8;
        if (px < 5 || px > W - 5 || py < 5 || (r() < 0.35 && Math.hypot((px - cx) / RX, (py - cy) / RY) > 1)) continue;
        const up = clamp(0.5 - (py - y) / (s * 1.9) - (px - x) / (s * 4), 0, 1), gl = clamp(1 - (py - 20) / (H * 0.66), 0, 1);
        leaf(px, py, 1.9 + r() * 2.9, 0.03 + front * 0.1 + up * (0.2 + front * 0.26) + gl * 0.17 + r() * 0.2, 1, hu + (r() - 0.5) * 0.4);
      }
      void k;
    });
  } else if (kind.startsWith("cedar") || kind.startsWith("snowy")) {
    wood(W / 2, H, W / 2, 30, 11, 2);
    const snow = kind.startsWith("snowy"), n = 21;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), y = 22 + t * (H - 150), w = 9 + Math.pow(t, 0.8) * W * 0.35 * (0.78 + r() * 0.34), m = 3 + Math.round(t * 9);
      for (let k = 0; k < m; k++) {
        const f = m > 1 ? (k / (m - 1)) * 2 - 1 + (r() - 0.5) * 0.25 : 0, bx = W / 2 + f * w, by = y + Math.abs(f) * w * 0.32 + (r() - 0.5) * 16, sx = 15 + t * 24 * (0.8 + r() * 0.5), sy = 11 + t * 11, hu = 0.3 + r() * 0.4;
        if (r() < 0.06 && t > 0.15) continue;
        for (let q = 0; q < 58; q++) {
          const a = r() * TAU, z = Math.sqrt(r()), px = bx + Math.cos(a) * z * sx, py = by + Math.sin(a) * z * sy, up = clamp(0.5 - (py - by) / (sy * 2), 0, 1), l = 0.05 + up * 0.3 + (1 - Math.abs(f)) * 0.07 + (f < 0 ? 0.08 : 0) + r() * 0.15;
          const sn = snow && up > 0.48 && r() < 0.8;
          g.strokeStyle = `rgba(${(sn ? 225 + r() * 30 : l * 255) | 0},${(hu * 255) | 0},255,1)`; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (f + (r() - 0.5) * 0.8) * 9, py + 4 + r() * 8); g.stroke();
        }
      }
    }
  } else if (kind === "pine") {
    // 海辺の松。幹がまがり、葉は平たいかたまり
    let x = W / 2 - 30, y = H; const pts = [[x, y]]; for (let i = 0; i < 7; i++) { x += (r() - 0.38) * 46; y -= 72; pts.push([x, y]); }
    pts.forEach((p, i) => i && wood(...pts[i - 1], ...p, 15 - i * 1.6, 13.4 - i * 1.6));
    const cl = []; for (let i = 2; i < pts.length; i++) for (const s of [-1, 1]) { const l = 60 + r() * 100, cx = pts[i][0] + s * l, cy = pts[i][1] - 20 - r() * 40; wood(...pts[i], cx, cy, 6, 2); cl.push([cx, cy, 62 + r() * 34]); } cl.push([x, y - 8, 80]);
    for (const [cx, cy, s] of cl) for (let i = 0; i < 620; i++) { const a = r() * TAU, q = Math.sqrt(r()), px = cx + Math.cos(a) * q * s * 1.3, py = cy + Math.sin(a) * q * s * 0.5; const l = 0.16 + clamp((cy + s * 0.3 - py) / s, 0, 1) * 0.42 + r() * 0.16; g.strokeStyle = `rgba(${(l * 255) | 0},0,255,.9)`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (r() - 0.5) * 12, py - 3 - r() * 9); g.stroke(); }
  } else if (kind === "palm") {
    let x = W / 2 + 26, y = H; const top = [W / 2 - 8, 200]; for (let i = 1; i <= 9; i++) { const t = i / 9, nx = lerp(W / 2 + 26, top[0], t) + Math.sin(t * 3) * 16, ny = lerp(H, top[1], t); wood(x, y, nx, ny, 11 - t * 3, 10.6 - t * 3); x = nx; y = ny; }
    for (let k = 0; k < 17; k++) { const a = (k / 17) * TAU + r() * 0.2, L = 150 + r() * 50, s = Math.cos(a), up = 0.5 + 0.5 * Math.sin(a * 2 + 1); for (let i = 0; i < 40; i++) { const t = i / 40, px = x + s * L * t, py = y - Math.sin(t * Math.PI * 0.62) * (70 + up * 40) + t * t * (120 + up * 50), l = 0.2 + (1 - t) * 0.12 + up * 0.26 + r() * 0.12; g.strokeStyle = `rgba(${(l * 255) | 0},0,255,.95)`; g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + s * 10, py + 20 + r() * 14 * (1 - t * 0.4)); g.stroke(); } }
  } else if (kind === "bare") {
    const grow = (x, y, a, l, w, d) => { const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; wood(x, y, x1, y1, w, w * 0.66); g.strokeStyle = "rgba(240,0,255,.9)"; g.lineWidth = Math.max(1, w * 0.5); g.beginPath(); g.moveTo(x, y - w); g.lineTo(x1, y1 - w * 0.66); g.stroke(); if (d) for (const s of [-1, 1]) grow(x1, y1, a + s * (0.3 + r() * 0.35), l * (0.7 + r() * 0.16), w * 0.62, d - 1); };
    grow(W / 2, H - 4, -Math.PI / 2, 130, 13, 6);
  } else if (kind === "bush") {
    for (const pass of [0, 1, 2]) for (let i = 0; i < 1500; i++) { const a = -Math.PI * r(), q = Math.sqrt(r()), px = W / 2 + Math.cos(a) * q * 232, py = H - 8 + Math.sin(a) * q * (330 - Math.abs(Math.cos(a * 3)) * 60) * (1 - pass * 0.1); leaf(px, py, 6 + r() * 7, 0.12 + pass * 0.12 + clamp((H - py) / 420, 0, 1) * 0.36 + r() * 0.14); }
  } else if (kind === "rice") {
    for (let i = 0; i < 620; i++) {
      const x = r() * W, h = 380 + r() * 200, b = (r() - 0.5) * 80, l = 0.16 + r() * 0.34, hu = 0.35 + r() * 0.5;
      for (const o of [0, W, -W]) {
        if (x + o < -60 || x + o > W + 60) continue;
        g.strokeStyle = `rgba(${(l * 255) | 0},${(hu * 255) | 0},255,1)`; g.lineWidth = 1.6 + r() * 1.4; g.beginPath(); g.moveTo(x + o, H); g.quadraticCurveTo(x + o, H - h, x + o + b, H - h + 24); g.stroke();
        // 穂はたれる
        if (i % 2) { const sg = b < 0 ? -1 : 1; for (let k = 0; k < 11; k++) { g.fillStyle = `rgba(${((0.42 + r() * 0.36) * 255) | 0},${(0.35 * 255) | 0},255,1)`; g.beginPath(); g.ellipse(x + o + b + sg * k * 2.4 + (r() - 0.5) * 5, H - h + 20 + k * 7 + k * k * 0.3, 2.6, 5, sg * 0.4, 0, TAU); g.fill(); } }
      }
    }
  } else if (kind === "grass") {
    for (let i = 0; i < 380; i++) { const o = (r() - 0.5), x = W / 2 + o * W * 0.86, h = (0.25 + Math.pow(r(), 1.5) * 0.72) * H * (1 - Math.abs(o) * 0.9), b = o * W * 0.3 + (r() - 0.5) * 150, l = 0.12 + r() * 0.46, w = 1.1 + r() * 1.7; g.fillStyle = `rgba(${(l * 255) | 0},${((0.3 + r() * 0.5) * 255) | 0},255,1)`; g.beginPath(); g.moveTo(x - w, H); g.quadraticCurveTo(x - w * 0.7, H - h * 0.62, clamp(x + b, 6, W - 6), H - h); g.quadraticCurveTo(x + w * 1.5, H - h * 0.56, x + w, H); g.fill(); }
  }
  const t = rawTex(g, W, H);
  if (kind === "rice") t.wrapS = THREE.RepeatWrapping;
  return t;
});
// すける所にも近くの葉の色を入れてから、画素のまま渡す（ふちが黒くならない）
function rawTex(g, W, H, srgb = false, def = [70, 0, 255]) {
  const D = g.getImageData(0, 0, W, H).data, w = W >> 3, h = H >> 3, sum = new Float32Array(w * h * 4), out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, k = ((y >> 3) * w + (x >> 3)) * 4, a = D[i + 3] / 255; sum[k] += D[i] * a; sum[k + 1] += D[i + 1] * a; sum[k + 2] += D[i + 2] * a; sum[k + 3] += a; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, o = ((H - 1 - y) * W + x) * 4, al = D[i + 3];
    out[o + 3] = al;
    if (al > 60) { out[o] = D[i]; out[o + 1] = D[i + 1]; out[o + 2] = D[i + 2]; continue; }
    let r = 0, gg = 0, b = 0, n = 0;
    const cx = x >> 3, cy = y >> 3;
    for (let j = -1; j <= 1; j++) for (let q = -1; q <= 1; q++) { const X = cx + q, Y = cy + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const k = (Y * w + X) * 4; r += sum[k]; gg += sum[k + 1]; b += sum[k + 2]; n += sum[k + 3]; }
    if (n > 0.5) { out[o] = r / n; out[o + 1] = gg / n; out[o + 2] = b / n; } else { out[o] = def[0]; out[o + 1] = def[1]; out[o + 2] = def[2]; }
  }
  const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.userData = { shared: true, src: g.canvas };
  t.needsUpdate = true;
  return t;
}
// 遠くの林。何本もの木を1枚にまとめて描いておく
export const groveTex = (key, kinds, cols, { snow = false, n = 40, asp = 0.8 } = {}) => memo("grove|" + key, () => {
  const W = 1024, H = 320, [c, g] = canvas(W, H), r = makeRng(key.length * 7 + key.charCodeAt(0)), lin = (v) => Math.pow(v / 255, 2.2), out = (v) => Math.pow(clamp(v, 0, 1), 1 / 2.2) * 255;
  const pick = new Map();
  const tint = (k, col, sh) => {
    const id = `${k}|${col}|${sh}`;
    if (pick.has(id)) return pick.get(id);
    const h = 260, w = 208, [q, e] = canvas(w, h);
    e.drawImage(treeTex(k).userData.src, 0, 0, w, h);
    const d = e.getImageData(0, 0, w, h), D = d.data, R = lin((col >> 16) & 255), G = lin((col >> 8) & 255), B = lin(col & 255), s = 0.5 + sh * 0.17;
    for (let i = 0; i < D.length; i += 4) {
      if (!D[i + 3]) continue;
      const m = D[i] / 255, lf = D[i + 2] > 128, l = (0.14 + Math.pow(m, 1.3) * 2) * s, wd = (0.02 + (D[i + 1] / 255) * 0.24) * s, sn = snow && m > 0.8;
      const hv = lf ? D[i + 1] / 255 - 0.5 : 0; D[i] = out(lf ? (sn ? 0.78 * s : R * l * (1 - hv * 0.3)) : wd); D[i + 1] = out(lf ? (sn ? 0.84 * s : G * l * (1 + hv * 0.5)) : wd * 0.86); D[i + 2] = out(lf ? (sn ? 0.95 * s : B * l) : wd * 0.72);
    }
    e.putImageData(d, 0, 0);
    pick.set(id, q);
    return q;
  };
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), k = kinds[Math.floor(r() * kinds.length)], h = lerp(300, 190, t) * (0.8 + r() * 0.22), w = h * asp * (/cedar|snowy/.test(k) ? 0.66 : 1.05), x = ((i * 0.618 + r() * 0.1) % 1) * W, im = tint(k, cols[Math.floor(r() * cols.length)], Math.round(t * 3));
    for (const o of [0, W, -W]) if (x + o > -w && x + o < W + w) g.drawImage(im, x + o - w / 2, H - h + (1 - t) * -6 + 4, w, h);
  }
  void c;
  return rawTex(g, W, H, true, [60, 60, 40]);
});
