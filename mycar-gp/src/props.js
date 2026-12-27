// 景色の部品。建物、照明、電柱、観客席など（大きさの単位はm）
import * as THREE from "three";
import { facadeTex, signTex, FONT, FONT_N, memo, concreteTex } from "./textures.js";
import { clamp, lerp, TAU } from "./util.js";

// 窓のならんだ建物。w, h, d は大きさ。1つの窓がだいたい3〜4mになるように模様を合わせる
const facMat = (kind, night) => memo(`fm|${kind}|${night}`, () => {
  const f = facadeTex(kind, night);
  const m = new THREE.MeshLambertMaterial({ map: f.map, vertexColors: true });
  if (night) { m.emissiveMap = f.emissive; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 1.35; }
  m.userData.shared = true;
  m.userData.f = f;
  return m;
});
// 同じ種類の建物をひとつの形にまとめて描く
export class Blocks {
  constructor(d, night = false) { this.d = d; this.night = night; this.sets = new Map(); }
  add(kind, x, y, z, ry, w, h, dp, { col = [1, 1, 1], roof = [0.42, 0.42, 0.43], cw = 2.5, ch = 3.5 } = {}) {
    const key = `${kind}|${Math.floor(x / 300)}|${Math.floor(z / 300)}`;
    if (!this.sets.has(key)) this.sets.set(key, { kind, p: [], n: [], u: [], c: [], i: [] });
    const s = this.sets.get(key), f = facMat(kind, this.night).userData.f, c = Math.cos(ry), sn = Math.sin(ry);
    const P = (a, b, e) => [x + a * c + e * sn, y + b, z - a * sn + e * c], uo = Math.floor((x * 7 + z * 3) % 8) / f.cols, vo = Math.floor((x * 3 + z * 11) % 8) / f.rows;
    const quad = (v, n, us, vs, cl) => { const b = s.p.length / 3; for (const q of v) s.p.push(...q); for (let k = 0; k < 4; k++) { s.n.push(...n); s.c.push(...cl); } s.u.push(uo, vo, uo + us, vo, uo + us, vo + vs, uo, vo + vs); s.i.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const W = w / 2, D = dp / 2, nu = Math.max(1, Math.round(w / cw)) / f.cols, nd = Math.max(1, Math.round(dp / cw)) / f.cols, nv = Math.max(1, Math.round(h / ch)) / f.rows;
    quad([P(-W, 0, D), P(W, 0, D), P(W, h, D), P(-W, h, D)], [sn, 0, c], nu, nv, col);
    quad([P(W, 0, -D), P(-W, 0, -D), P(-W, h, -D), P(W, h, -D)], [-sn, 0, -c], nu, nv, col);
    quad([P(W, 0, D), P(W, 0, -D), P(W, h, -D), P(W, h, D)], [c, 0, -sn], nd, nv, col.map((v) => v * 0.92));
    quad([P(-W, 0, -D), P(-W, 0, D), P(-W, h, D), P(-W, h, -D)], [-c, 0, sn], nd, nv, col.map((v) => v * 0.92));
    this.d.one((g) => { g.box(w + 0.3, 0.5, dp + 0.3, { p: [0, h + 0.2, 0], c: new THREE.Color(...roof) }); if (h > 9) { g.box(w * 0.32, 2.6, dp * 0.4, { p: [w * 0.14, h + 1.6, -dp * 0.1], c: new THREE.Color(...roof).multiplyScalar(1.2) }); g.box(1.6, 1.4, 1.2, { p: [-w * 0.24, h + 1, dp * 0.2], c: 0x9a9c9d }); } }, x, y, z, ry);
  }
  flush() {
    for (const s of this.sets.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(s.p, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(s.n, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(s.u, 2));
      g.setAttribute("color", new THREE.Float32BufferAttribute(s.c, 3));
      g.setIndex(s.i);
      this.d.mesh(g, facMat(s.kind, this.night), { cast: true, receive: true });
    }
  }
}

// ---- くり返し置く物 ----
export const P = {
  // 街灯。+z の方（道の方）へうでがのびる
  lamp: (g, c = 0x9aa0a3, glow = 0, h = 9) => {
    g.cyl(0.07, 0.12, h, { p: [0, h / 2, 0], c, seg: 7 });
    g.tube([[0, h - 0.2, 0], [0, h + 0.5, 0.7], [0, h + 0.62, 2.1]], 0.055, { c, seg: 8, radial: 5 });
    g.rbox(0.26, 0.11, 0.8, 0.05, { p: [0, h + 0.6, 2.4], c: 0x7c8285 });
    g.box(0.2, 0.03, 0.66, { p: [0, h + 0.53, 2.42], c: glow ? 0xffe2ae : 0xe9eef0, glow: glow });
    g.box(0.3, 0.5, 0.3, { p: [0, 0.1, 0], c: 0x8d8d88 });
  },
  utility: (g) => {
    // 電柱
    g.cyl(0.13, 0.19, 11.4, { p: [0, 5.5, 0], c: 0x9b978c, seg: 9 });
    for (const [y, w] of [[10.4, 1.9], [9.5, 1.5]]) { g.box(w, 0.1, 0.1, { p: [0, y, 0], c: 0x6d6f6e }); for (const x of [-1, 0, 1]) g.cyl(0.05, 0.07, 0.2, { p: [(x * w) / 2.2, y + 0.16, 0], c: 0xe8e6de, seg: 6 }); }
    g.cyl(0.27, 0.27, 0.85, { p: [0.42, 7.9, 0], c: 0x8f9598, seg: 10 });
    g.box(0.05, 1.5, 0.24, { p: [0.19, 2.3, 0], c: 0xe6c52e });
    for (let i = 0; i < 6; i++) g.box(0.5, 0.03, 0.03, { p: [0, 3.6 + i * 0.7, 0], c: 0x55585a });
  },
  cone: (g) => { g.box(0.42, 0.04, 0.42, { p: [0, 0.02, 0], c: 0x1f1f20 }); g.cyl(0.03, 0.16, 0.7, { p: [0, 0.38, 0], c: 0xe2501d, seg: 10 }); g.cyl(0.075, 0.108, 0.14, { p: [0, 0.46, 0], c: 0xf0efe9, seg: 10 }); },
  pole: (g) => g.box(0.09, 0.9, 0.05, { p: [0, 0.42, 0], c: 0xe9e8e2 }),
  // 縁の目印（反射板つき）
  marker: (g) => { g.cyl(0.05, 0.05, 1, { p: [0, 0.45, 0], c: 0xeceae3, seg: 7 }); g.cyl(0.056, 0.056, 0.13, { p: [0, 0.8, 0], c: 0xff8a1c, seg: 7, glow: 0.3 }); },
  snowpole: (g) => { g.cyl(0.05, 0.05, 3.6, { p: [0, 1.8, 0], c: 0xe9e9e4, seg: 6 }); for (let i = 0; i < 4; i++) g.cyl(0.056, 0.056, 0.32, { p: [0, 1 + i * 0.72, 0], c: 0xc52a20, seg: 6 }); g.box(0.3, 0.46, 0.06, { p: [0, 3.5, 0.03], r: [0, 0, Math.PI], c: 0xffd23a, glow: 0.4 }); },
  rock: (g, r) => g.blob?.(1, { p: [0, 0.25, 0], c: 0x7d7a74, c2: 0x55534e, noise: 0.42, seg: 9, seed: 3 }) ?? g.sphere(1, { p: [0, 0.2, 0], s: [1.2, 0.8, 1], c: 0x7d7a74, seg: 9 }),
  hay: (g) => { for (let i = 0; i < 5; i++) g.box(0.5, 0.95, 0.12, { p: [0, 0.75, -1.2 + i * 0.6], r: [0.05, 0, 0], c: i % 2 ? 0xc9a24b : 0xb98f3c }); g.box(0.08, 0.08, 3.4, { p: [0, 1.18, 0], c: 0x7a5a38 }); for (const z of [-1.6, 1.6]) for (const s of [1, -1]) g.box(0.07, 1.4, 0.07, { p: [s * 0.3, 0.6, z], r: [0, 0, s * 0.4], c: 0x7a5a38 }); },
  bench: (g) => { g.box(1.8, 0.06, 0.45, { p: [0, 0.45, 0], c: 0x8a5f3c }); g.box(1.8, 0.4, 0.05, { p: [0, 0.75, -0.22], c: 0x8a5f3c }); for (const x of [-0.7, 0.7]) g.box(0.07, 0.45, 0.4, { p: [x, 0.22, 0], c: 0x3c3f41 }); },
  vending: (g) => { g.rbox(1, 1.85, 0.75, 0.04, { p: [0, 0.95, 0], c: 0xd8d9d6 }); g.box(0.86, 0.75, 0.02, { p: [0, 1.35, 0.38], c: 0xe9f3ff, glow: 0.5 }); for (let y = 0; y < 2; y++) for (let i = 0; i < 6; i++) g.cyl(0.035, 0.035, 0.18, { p: [-0.34 + i * 0.135, 1.2 + y * 0.33, 0.41], c: [0xb8322a, 0x2a5da8, 0x3f8f4c, 0xe0b23a, 0xdadada, 0x6b3f2a][i], seg: 7 }); g.box(0.86, 0.35, 0.02, { p: [0, 0.4, 0.38], c: 0x33363a }); },
};

// カーブの矢印の板（黒と黄）。dir は曲がる向き
export function arrowBoard(d, dir) {
  const name = "arrow" + dir, m = memo("arrowmat" + dir, () => new THREE.MeshLambertMaterial({ map: signTex(256, 256, (g) => { g.fillStyle = "#17181a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#f4c622"; g.save(); if (dir < 0) { g.translate(256, 0); g.scale(-1, 1); } for (const x of [18, 128]) { g.beginPath(); g.moveTo(x, 22); g.lineTo(x + 46, 22); g.lineTo(x + 112, 128); g.lineTo(x + 46, 234); g.lineTo(x, 234); g.lineTo(x + 62, 128); g.fill(); } g.restore(); }), emissive: 0xffffff, emissiveIntensity: 0.0, side: THREE.DoubleSide }));
  if (!d.kinds.has(name)) {
    const geo = new THREE.PlaneGeometry(0.95, 0.95).translate(0, 1.35, 0.05);
    d.kinds.set(name, { geo, mat: m, o: { cast: true }, list: [] });
    d.def("arrowpost", (g) => g.box(0.07, 1.8, 0.05, { p: [0, 0.85, 0], c: 0x8a8f92 }));
  }
  return (x, y, z, ry) => { d.put(name, x, y, z, ry); d.put("arrowpost", x, y, z, ry); };
}
// 文字の板。両面。w×h m
export function board(d, x, y, z, ry, w, h, draw, { glow = 0, legs = 2, legH = null, back = 0x55595c, px = 128 } = {}) {
  const t = signTex(Math.round(Math.min(1024, w * px)), Math.round(Math.min(1024, h * px)), draw);
  t.userData.shared = false;
  const m = new THREE.MeshLambertMaterial({ map: t });
  if (glow) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = t; m.emissiveIntensity = glow; }
  const q = d.mesh(new THREE.PlaneGeometry(w, h), m, { cast: false });
  q.position.set(x + Math.sin(ry) * 0.09, y, z + Math.cos(ry) * 0.09);
  q.rotation.y = ry;
  d.one((g) => { g.box(w + 0.1, h + 0.1, 0.12, { c: back }); const L = legH ?? 0; if (L) for (let i = 0; i < legs; i++) g.cyl(0.09, 0.11, L, { p: [legs > 1 ? (i / (legs - 1) - 0.5) * w * 0.8 : 0, -h / 2 - L / 2, -0.08], c: 0x8c9194, seg: 7 }); }, x, y, z, ry);
}
// 道路の案内標識（青または緑）
export const guideSign = (green, lines) => (g, w, h) => {
  g.fillStyle = green ? "#0b6b45" : "#1648a0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#f4f4ef"; g.lineWidth = h * 0.022; g.beginPath(); g.roundRect(h * 0.035, h * 0.035, w - h * 0.07, h - h * 0.07, h * 0.06); g.stroke();
  g.fillStyle = "#f6f6f2"; g.textBaseline = "middle";
  const n = lines.length, lh = (h * 0.86) / n;
  lines.forEach(([t, k, ar], i) => { const y = h * 0.07 + lh * (i + 0.5), fs = Math.min(lh * 0.62, (w * 0.62) / Math.max(3, t.length)); g.font = `800 ${fs}px ${FONT}`; g.textAlign = "left"; g.fillText(t, w * (ar ? 0.2 : 0.08), y); if (k) { g.font = `800 ${fs * 0.9}px ${FONT_N}`; g.textAlign = "right"; g.fillText(k, w * 0.94, y); } if (ar) { g.save(); g.translate(w * 0.11, y); g.rotate(ar === "l" ? -Math.PI / 2 : ar === "r" ? Math.PI / 2 : 0); const q = fs * 0.5; g.beginPath(); g.moveTo(0, -q); g.lineTo(q * 0.72, -q * 0.1); g.lineTo(q * 0.26, -q * 0.1); g.lineTo(q * 0.26, q); g.lineTo(-q * 0.26, q); g.lineTo(-q * 0.26, -q * 0.1); g.lineTo(-q * 0.72, -q * 0.1); g.fill(); g.restore(); } });
};
// 看板の絵（すべて架空の店）
export const AD = [
  ["ひなたタイヤ", "#d9301f", "#fff"], ["ミナト石油", "#0e4f8a", "#ffd84a"], ["すずらん牛乳", "#f3f1ea", "#1f6d4a"], ["山いち工務店", "#1d1f22", "#f1b51c"], ["かもめ信用金庫", "#0f7a72", "#fff"], ["たいよう自動車学校", "#f2c316", "#16181b"], ["おむすび一番", "#e8602a", "#fff"], ["ゆうひ電機", "#5a2a7d", "#fff"],
];
export const adDraw = (i) => (g, w, h) => { const [t, b, f] = AD[i % AD.length]; g.fillStyle = b; g.fillRect(0, 0, w, h); g.fillStyle = f; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 ${Math.min(h * 0.62, (w * 0.88) / t.length)}px ${FONT}`; g.fillText(t, w / 2, h * 0.53); };

// 観客席。前が +z。w は幅、n は段の数
export function grandstand(d, x, y, z, ry, w, n, roof = true) {
  d.one((g) => {
    for (let i = 0; i < n; i++) g.box(w, 0.5 + i * 0.42, 0.9, { p: [0, (0.5 + i * 0.42) / 2 + 0.6, -i * 0.9], c: i % 2 ? 0x9a9c9c : 0xa7a9a8 });
    g.box(w, 1.1, 0.12, { p: [0, 1.0, 0.6], c: 0x2a4f8c });
    if (roof) { const top = 0.6 + n * 0.42 + 5.2, dp = n * 0.9 + 1.6; for (let i = 0; i <= Math.round(w / 9); i++) { const px = -w / 2 + (i * w) / Math.round(w / 9); g.box(0.24, top, 0.3, { p: [px, top / 2, -n * 0.9 - 0.3], c: 0xdedfdc }); g.box(0.16, 0.36, dp, { p: [px, top - 0.05, -n * 0.45], r: [0.07, 0, 0], c: 0xdedfdc }); } g.box(w + 1, 0.12, dp + 0.6, { p: [0, top + 0.2, -n * 0.45], r: [0.07, 0, 0], c: 0xf0f1ee, c2: 0xa9b2b8 }); }
  }, x, y, z, ry);
  // 観客
  d.def("fan", (g) => { g.box(0.34, 0.52, 0.22, { p: [0, 0.42, 0], c: 0xffffff, c2: 0xc8c8c8 }); g.sphere(0.12, { p: [0, 0.82, 0], c: 0x2a211c, c2: 0xe8bf9d, seg: 5, metal: -1 }); }, "prop", { cast: false, cell: 260 });
  const c = Math.cos(ry), s = Math.sin(ry), COL = [0xd8483a, 0xf0efe8, 0x2f5f9e, 0xe9c23c, 0x3f8a57, 0x2b2d33, 0xe58ba0, 0x8ec1e0, 0xf08a35];
  for (let i = 0; i < n; i++) for (let k = 0; k < w / 0.62; k++) {
    if (d.r() < 0.26) continue;
    const a = -w / 2 + 0.3 + k * 0.62 + (d.r() - 0.5) * 0.2, b = -i * 0.9 + 0.05, h = 1.1 + i * 0.42 - (d.r() < 0.7 ? 0.24 : 0);
    d.put("fan", x + a * c + b * s, y + h, z - a * s + b * c, ry + (d.r() - 0.5) * 0.8, 0.95 + d.r() * 0.14, COL[Math.floor(d.r() * COL.length)]);
  }
}
// ピットの建物。前が +z
export function pitBuilding(d, x, y, z, ry, w, name) {
  d.one((g) => {
    const n = Math.round(w / 6);
    g.box(w, 0.5, 12, { p: [0, 4.3, -5], c: 0xe9eae7 }); g.box(w, 3.4, 9, { p: [0, 6.2, -6.4], c: 0xdfe1de }); g.box(w * 1.02, 0.4, 13, { p: [0, 8.2, -5], c: 0x2f3337 });
    g.box(w, 2.1, 0.1, { p: [0, 6.3, -1.85], c: 0x3f5566, metal: 0 });
    for (let i = 0; i <= n; i++) { const px = -w / 2 + (i * w) / n; g.box(0.4, 4.2, 11, { p: [px, 2.1, -5.4], c: 0xe4e5e2 }); g.box(0.12, 2.2, 0.16, { p: [px, 6.3, -1.8], c: 0xe9eae7 }); }
    g.box(w, 4.2, 0.2, { p: [0, 2.1, -10.8], c: 0xbfc2c0 });
    for (let i = 0; i < n; i++) { const px = -w / 2 + ((i + 0.5) * w) / n; g.box(4.9, 0.7, 0.12, { p: [px, 3.8, 0.1], c: [0x1d4e9e, 0xc3271e, 0xe3b51c, 0x1f7a55][i % 4] }); g.box(1, 1, 0.6, { p: [px - 1.4, 0.5, -8.5], c: 0xb03a2c }); g.box(1.8, 0.9, 0.7, { p: [px + 0.8, 0.45, -9.4], c: 0x5a6066 }); }
    // 管制塔
    g.box(7, 13, 8, { p: [w / 2 + 5, 6.5, -6], c: 0xe6e7e4 }); g.box(8.6, 2.6, 9.6, { p: [w / 2 + 5, 13.4, -6], c: 0x34495a }); g.box(9.2, 0.4, 10.2, { p: [w / 2 + 5, 14.9, -6], c: 0x2f3337 }); g.cyl(0.05, 0.08, 5, { p: [w / 2 + 5, 17.4, -6], c: 0xd0d2d2 });
  }, x, y, z, ry);
  const c = Math.cos(ry), s = Math.sin(ry);
  board(d, x + s * 0.7, y + 5.6, z + c * 0.7, ry, Math.min(26, w * 0.5), 1.5, (g, W, H) => { g.fillStyle = "#14406f"; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 ${H * 0.68}px ${FONT}`; g.fillText(name, W / 2, H * 0.54); }, { px: 40 });
}
// スタートの門と信号。道をまたぐ。lamps の光はレースの進み方で変わる
export function gantry(d, f, { title, night = false, col = 0xd9dbd8, band = "#123f73" }) {
  const w = f.wl + f.wr + 2.4, off = (f.wr - f.wl) / 2, ry = Math.atan2(-f.hx, -f.hz), cx = f.x - f.hz * off, cz = f.z + f.hx * off, y = f.cy;
  d.one((g) => {
    for (const s of [1, -1]) for (const z of [-0.45, 0.45]) g.box(0.18, 7.6, 0.18, { p: [(s * w) / 2, 3.6, z], c: col });
    for (const s of [1, -1]) for (let i = 0; i < 7; i++) g.box(0.07, 1.35, 0.07, { p: [(s * w) / 2, 0.7 + i, 0], r: [i % 2 ? 0.75 : -0.75, 0, 0], c: col });
    for (const yy of [6.1, 7.4]) for (const z of [-0.45, 0.45]) g.box(w, 0.16, 0.16, { p: [0, yy, z], c: col });
    for (let i = 0; i < w / 1.3; i++) for (const z of [-0.45, 0.45]) g.box(0.06, 1.75, 0.06, { p: [-w / 2 + 0.65 + i * 1.3, 6.75, z], r: [0, 0, i % 2 ? 0.78 : -0.78], c: col });
    g.rbox(4.6, 1.05, 0.35, 0.08, { p: [0, 5.35, 0.62], c: 0x18191b });
  }, cx, y, cz, ry);
  const draw = (g, W, H) => { g.fillStyle = band; g.fillRect(0, 0, W, H); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 ${Math.min(H * 0.7, (W * 0.9) / title.length)}px ${FONT}`; g.fillText(title, W / 2, H * 0.55); };
  const sx = Math.sin(ry), sz = Math.cos(ry), bw = Math.min(w * 0.82, 13);
  board(d, cx + sx * 0.62, y + 6.75, cz + sz * 0.62, ry, bw, 1.25, draw, { px: 72, glow: night ? 0.7 : 0 });
  board(d, cx - sx * 0.62, y + 6.75, cz - sz * 0.62, ry + Math.PI, bw, 1.25, draw, { px: 72, glow: night ? 0.7 : 0 });
  const lamps = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.MeshBasicMaterial({ color: 0x2a0806 }), q = d.mesh(memo("lampdisc", () => new THREE.CircleGeometry(0.33, 24)), m);
    const a = (i - 2) * 0.86;
    q.position.set(cx + Math.cos(ry) * a + sx * 0.81, y + 5.35, cz - Math.sin(ry) * a + sz * 0.81);
    q.rotation.y = ry;
    lamps.push(m);
  }
  return { set: (n) => lamps.forEach((m, i) => m.color.setRGB(...(i < n ? [3.2, 0.12, 0.06] : [0.09, 0.02, 0.016]))) };
}
// 日本の家。瓦屋根
export function house(d, x, y, z, ry, w = 11, dp = 8, h = 2.9, { wall = 0xd8cdb6, roof = 0x3f4246, two = false, snow = false, lit = 0 } = {}) {
  d.one((g) => {
    const rf = snow ? 0xeef2f6 : roof;
    const hip = (W, D, y0, rh, over) => {
      const a = W / 2 + over, b = D / 2 + over, r = W * 0.24;
      const poly = (v, c) => { const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(v.flat(), 3)); q.setIndex(v.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]); q.computeVertexNormals(); g.add(q, { c }); };
      poly([[-a, y0, b], [a, y0, b], [a - r, y0 + rh, 0], [-a + r, y0 + rh, 0]], rf); poly([[a, y0, -b], [-a, y0, -b], [-a + r, y0 + rh, 0], [a - r, y0 + rh, 0]], rf);
      poly([[a, y0, b], [a, y0, -b], [a - r, y0 + rh, 0]], rf); poly([[-a, y0, -b], [-a, y0, b], [-a + r, y0 + rh, 0]], rf);
      g.box(W + over * 2, 0.18, D + over * 2, { p: [0, y0 - 0.08, 0], c: 0x5a4636 }); g.box(W - r * 1.6 + over, 0.26, 0.4, { p: [0, y0 + rh + 0.06, 0], c: snow ? 0xf4f7fa : new THREE.Color(roof).multiplyScalar(0.8) });
    };
    g.box(w, h, dp, { p: [0, h / 2 + 0.3, 0], c: wall }); g.box(w + 0.2, 0.5, dp + 0.2, { p: [0, 0.1, 0], c: 0x8b8983 });
    const win = (a, b, W2, H2, zz) => { g.box(W2, H2, 0.08, { p: [a, b, zz], c: lit ? 0xffd79a : 0x4d6170, glow: lit }); g.box(W2 + 0.16, 0.08, 0.12, { p: [a, b + H2 / 2, zz], c: 0x4a3a2c }); g.box(W2 + 0.16, 0.08, 0.12, { p: [a, b - H2 / 2, zz], c: 0x4a3a2c }); g.box(0.06, H2, 0.12, { p: [a, b, zz], c: 0x4a3a2c }); };
    for (const s of [1, -1]) { win(-w * 0.24, 1.6, w * 0.32, 1.7, (s * dp) / 2 + 0.02); win(w * 0.24, 1.7, w * 0.26, 1.2, (s * dp) / 2 + 0.02); }
    if (two) { hip(w, dp, h + 0.3, 1.1, 0.9); g.box(w * 0.7, 2.6, dp * 0.72, { p: [0, h + 2.1, 0], c: wall }); win(0, h + 2.3, w * 0.36, 1.1, dp * 0.36 + 0.02); win(0, h + 2.3, w * 0.36, 1.1, -dp * 0.36 - 0.02); hip(w * 0.7, dp * 0.72, h + 3.4, 1.9, 0.8); }
    else hip(w, dp, h + 0.3, dp * 0.34, 0.9);
  }, x, y, z, ry);
}
// 電線
export function wires(d, pts) {
  const p = [];
  for (let i = 0; i < pts.length - 1; i++) for (const [o, h] of [[-0.85, 10.6], [0, 10.6], [0.85, 10.6], [-0.65, 9.7], [0.65, 9.7]]) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
    let q = null;
    for (let k = 0; k <= 8; k++) { const t = k / 8, v = [lerp(a[0], b[0], t) + nx * o, lerp(a[1], b[1], t) + h - Math.sin(t * Math.PI) * l * 0.018, lerp(a[2], b[2], t) + nz * o]; if (q) p.push(...q, ...v); q = v; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1d2022, transparent: true, opacity: 0.75 }));
  d.group.add(m);
}
export { concreteTex, clamp, TAU };
