// アイテムの名前、説明、立体、出やすさ
import { Geo, shade } from "./geo.js";
import { TAU, clamp } from "./util.js";

export const ITEMS = {
  chili: { name: "激辛トウガラシ", desc: "口から火をふいて急加速する", col: "#e5352b" },
  chili3: { name: "激辛トウガラシ ×3", desc: "急加速を3回まで使える", col: "#e5352b", geo: "chili", n: 3 },
  suika: { name: "ころころスイカ", desc: "まっすぐ転がり、壁ではね返る。後ろにも投げられる", col: "#2f9e4f" },
  nezumi: { name: "ねずみ花火", desc: "1つ前の相手を追いかける", col: "#ff7a2a" },
  mochi: { name: "とりもち", desc: "道に置く。ふんだ相手はくっついて遅くなる", col: "#f3e6d0" },
  kemuri: { name: "けむり玉", desc: "前にいる全員の目の前をけむりでふさぐ", col: "#5a4f8a" },
  shabon: { name: "シャボンバリア", desc: "攻撃を1回だけふせぐ", col: "#7fe0ff" },
  taiko: { name: "どどん太鼓", desc: "音の波で、近くの相手とアイテムをはじき飛ばす", col: "#c8352b" },
  daruma: { name: "だるま変化", desc: "しばらく無敵。ふれた相手を転ばせる", col: "#e5352b" },
  hanabi: { name: "大玉花火", desc: "1位をねらって飛び、頭の上で大爆発", col: "#ffb300" },
  ryu: { name: "昇り龍", desc: "龍の背に乗って、いっきに前へ進む", col: "#1fae7a" },
  neko: { name: "まねきネコ", desc: "まわりのこんぺいとうを引き寄せる", col: "#ffd34d" },
};
// 順位（0=先頭、1=最後）ごとの出やすさ
const TABLE = [
  [0.0, { mochi: 30, suika: 22, neko: 18, shabon: 20, taiko: 7, nezumi: 3 }],
  [0.2, { suika: 20, nezumi: 20, mochi: 14, chili: 16, shabon: 14, kemuri: 5, taiko: 7, neko: 6 }],
  [0.45, { nezumi: 22, chili: 24, chili3: 10, kemuri: 11, suika: 9, taiko: 9, daruma: 5, hanabi: 5, shabon: 5 }],
  [0.72, { chili3: 26, chili: 12, daruma: 18, nezumi: 14, hanabi: 9, kemuri: 9, ryu: 8 }],
  [1.0, { ryu: 26, daruma: 26, chili3: 28, hanabi: 11, chili: 9 }],
];
export function rollItem(pos, rng, ban = {}) {
  let i = 0;
  while (i < TABLE.length - 2 && pos > TABLE[i + 1][0]) i++;
  const t = clamp((pos - TABLE[i][0]) / (TABLE[i + 1][0] - TABLE[i][0]), 0, 1);
  const w = {};
  for (const [k, v] of Object.entries(TABLE[i][1])) w[k] = (w[k] ?? 0) + v * (1 - t);
  for (const [k, v] of Object.entries(TABLE[i + 1][1])) w[k] = (w[k] ?? 0) + v * t;
  let sum = 0;
  for (const k in w) {
    if (ban[k]) w[k] = 0;
    sum += w[k];
  }
  let r = rng() * sum;
  for (const k in w) {
    r -= w[k];
    if (r <= 0 && w[k] > 0) return k;
  }
  return "chili";
}

const INK = 0x241a2e;
export const ITEM_GEO = {
  chili(g) {
    g.tube([[0, 0.42, 0], [0.02, 0.1, 0.02], [-0.08, -0.32, 0.05], [-0.34, -0.72, 0.06]], 0.27, { c: 0xe8281e, seg: 18, radial: 14, taper: (t) => Math.pow(1 - t, 0.62) * (0.8 + 0.35 * Math.sin(Math.min(1, t * 2.4) * Math.PI)) + 0.03, rough: 0.18 });
    g.sphere(0.24, { p: [0, 0.42, 0], s: [1.05, 0.5, 1.05], c: 0x3f9a3a, seg: 12, rough: 0.5 });
    for (let i = 0; i < 5; i++) g.cone(0.075, 0.24, { p: [Math.sin((i / 5) * TAU) * 0.18, 0.36, Math.cos((i / 5) * TAU) * 0.18], r: [Math.PI * 0.86, (i / 5) * TAU, 0], c: 0x3f9a3a, seg: 6 });
    g.tube([[0, 0.45, 0], [0.03, 0.62, 0], [0.12, 0.76, 0]], 0.06, { c: 0x4fae44, seg: 6, radial: 7 });
  },
  suika(g) {
    g.sphere(0.68, { s: [1, 0.95, 1], c: 0xffffff, seg: 28, rough: 0.25, colorFn: (v, n, x, y, z) => {
      const a = Math.atan2(z, x), w = Math.sin(a * 8 + Math.sin(y * 9 + a * 3) * 0.55);
      return w > 0.35 ? "#14532d" : "#58b84f";
    } });
    g.tube([[0, 0.62, 0], [0.02, 0.76, 0.02], [0.14, 0.84, 0.05]], 0.045, { c: 0x6a7a2f, seg: 6, radial: 6 });
  },
  nezumi(g) {
    const pts = [];
    for (let i = 0; i <= 46; i++) {
      const t = i / 46, a = t * TAU * 2.7, r = 0.16 + t * 0.44;
      pts.push([Math.cos(a) * r, Math.sin(a) * r, 0]);
    }
    g.tube(pts, 0.085, { c: 0xff5a2a, seg: 60, radial: 8, rough: 0.5 });
    for (let i = 0; i < 10; i++) {
      const p = pts[Math.floor((i + 0.5) * 4.5)];
      g.torus(0.09, 0.02, { p, r: [Math.PI / 2, 0, Math.atan2(p[1], p[0])], c: i % 2 ? 0xffe14a : 0x2fb8d8, seg: 10, tube: 5 });
    }
    g.tube([pts[46], [0.62, -0.36, 0.02], [0.72, -0.18, 0.04]], 0.035, { c: 0xf2e8d0, seg: 6, radial: 5 });
    g.sphere(0.09, { p: [0.73, -0.13, 0.04], c: 0xfff0a0, glow: 2.4, seg: 8 });
  },
  mochi(g) {
    g.sphere(1, { p: [0, 0.02, 0], s: [0.78, 0.26, 0.72], c: 0xfff6e6, c2: 0xe6cfa6, seg: 22, rough: 0.12 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.3, r = 0.62 + (i % 3) * 0.1;
      g.sphere(1, { p: [Math.cos(a) * r, -0.08, Math.sin(a) * r], s: [0.27, 0.13, 0.25], c: 0xfbedd2, c2: 0xe0c69a, seg: 12, rough: 0.12 });
    }
    g.sphere(1, { p: [0.08, 0.27, 0.02], s: [0.36, 0.22, 0.34], c: 0xfffaf0, seg: 14, rough: 0.1 });
    for (const s of [-1, 1]) g.sphere(0.05, { p: [s * 0.13 + 0.08, 0.33, 0.33], c: INK, seg: 8 });
    g.torus(0.05, 0.013, { p: [0.08, 0.25, 0.355], r: [0, 0, Math.PI], arc: Math.PI, c: INK, seg: 8, tube: 4 });
  },
  kemuri(g) {
    g.sphere(0.56, { c: 0x3a3268, c2: 0x251e48, seg: 22, rough: 0.35 });
    g.torus(0.56, 0.06, { r: [Math.PI / 2 + 0.2, 0, 0.2], c: 0xe5352b, seg: 24, tube: 6 });
    g.disc(0.26, { p: [0, 0, 0.552], c: 0xffffff, seg: 18 });
    g.torus(0.11, 0.035, { p: [-0.03, 0.02, 0.56], arc: 4.6, c: 0x3a3268, seg: 16, tube: 5 });
    g.cyl(0.11, 0.14, 0.14, { p: [0, 0.57, 0], c: 0xffc61a, metal: 0.4, rough: 0.35, seg: 10 });
    g.tube([[0, 0.6, 0], [0.05, 0.8, 0], [0.2, 0.9, 0]], 0.03, { c: 0xf2e8d0, seg: 6, radial: 5 });
    g.sphere(0.08, { p: [0.22, 0.92, 0], c: 0xffd070, glow: 2.2, seg: 8 });
  },
  shabon(g) {
    g.torus(0.36, 0.07, { p: [-0.1, 0.3, 0], c: 0xff7ba5, seg: 24, tube: 8, rough: 0.25 });
    g.capsule(0.06, 0.7, { p: [-0.3, -0.38, 0], r: [0, 0, -0.32], c: 0xffc61a, seg: 8, cap: 4, rough: 0.3 });
    g.sphere(0.4, { p: [0.2, 0.42, 0.18], c: 0xaeeaff, seg: 22, rough: 0.05, glow: 0.25 });
    g.sphere(0.09, { p: [0.34, 0.6, 0.5], c: 0xffffff, glow: 1, seg: 8 });
    g.sphere(0.17, { p: [0.5, -0.12, 0.1], c: 0xc6f2ff, seg: 14, rough: 0.05, glow: 0.25 });
    g.sphere(0.1, { p: [0.22, -0.3, 0.2], c: 0xc6f2ff, seg: 10, rough: 0.05, glow: 0.25 });
  },
  taiko(g) {
    g.lathe([[0.44, -0.42], [0.58, -0.22], [0.62, 0], [0.58, 0.22], [0.44, 0.42]], { r: [Math.PI / 2, 0, 0], c: 0xc8352b, c2: 0x96231b, seg: 28, rough: 0.35 });
    for (const s of [-1, 1]) {
      g.cyl(0.48, 0.48, 0.05, { p: [0, 0, s * 0.42], r: [Math.PI / 2, 0, 0], c: 0xfbf0d8, seg: 26, rough: 0.7 });
      g.torus(0.47, 0.055, { p: [0, 0, s * 0.42], c: 0x3a2a2a, seg: 26, tube: 6 });
      for (let i = 0; i < 14; i++) g.sphere(0.034, { p: [Math.cos((i / 14) * TAU) * 0.52, Math.sin((i / 14) * TAU) * 0.52, s * 0.36], c: 0xffc61a, metal: 0.6, rough: 0.3, seg: 6 });
    }
    // 三つどもえの代わりに、波のもよう
    for (let i = 0; i < 3; i++) g.torus(0.1 + i * 0.09, 0.022, { p: [0, -0.06, 0.45], arc: Math.PI, c: 0x1f2a68, seg: 14, tube: 4 });
    for (const s of [-1, 1]) g.capsule(0.05, 0.62, { p: [s * 0.36, 0.42, 0.62], r: [0.5, 0, s * 0.7], c: 0xf3dfb0, seg: 8, cap: 4 });
  },
  daruma(g) {
    darumaShape(g);
  },
  hanabi(g) {
    g.sphere(0.62, { c: 0xe5352b, seg: 26, rough: 0.35, colorFn: (v, n, x, y) => (Math.abs(y) < 0.13 ? "#ffc61a" : Math.abs(y) < 0.2 ? "#ffffff" : y > 0 ? "#e5352b" : "#1f3f9c") });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      g.sphere(0.075, { p: [Math.sin(a) * 0.6, 0, Math.cos(a) * 0.6], c: 0xffffff, seg: 8 });
    }
    g.cyl(0.13, 0.16, 0.15, { p: [0, 0.64, 0], c: 0xffc61a, metal: 0.4, rough: 0.3, seg: 12 });
    g.tube([[0, 0.7, 0], [0.03, 0.88, 0], [-0.1, 1.0, 0]], 0.035, { c: 0xf2e8d0, seg: 6, radial: 5 });
    g.sphere(0.1, { p: [-0.12, 1.02, 0], c: 0xffe08a, glow: 2.4, seg: 8 });
    for (const s of [-1, 1]) g.cone(0.18, 0.4, { p: [s * 0.52, -0.42, 0], r: [0, 0, s * 0.9 + Math.PI], s: [1, 1, 0.4], c: 0xffc61a, seg: 8 });
  },
  ryu(g) {
    dragonHead(g, 0.62);
  },
  neko(g) {
    const w = 0xfffaf2;
    g.sphere(1, { p: [0, -0.34, 0], s: [0.46, 0.44, 0.4], c: w, seg: 20, rough: 0.25 });
    g.sphere(1, { p: [0, 0.28, 0.02], s: [0.44, 0.37, 0.38], c: w, seg: 22, rough: 0.25 });
    for (const s of [-1, 1]) {
      g.cone(0.15, 0.26, { p: [s * 0.27, 0.6, 0], r: [0, 0, -s * 0.32], s: [1, 1, 0.6], c: s > 0 ? w : 0xf39a3c, seg: 10 });
      g.cone(0.08, 0.15, { p: [s * 0.265, 0.58, 0.05], r: [0, 0, -s * 0.32], s: [1, 1, 0.5], c: 0xff8fa6, seg: 8 });
      g.torus(0.07, 0.016, { p: [s * 0.17, 0.28, 0.375], r: [0, s * 0.35, 0], arc: Math.PI, c: INK, seg: 10, tube: 4 });
      g.sphere(0.06, { p: [s * 0.27, 0.19, 0.325], s: [1, 0.6, 0.4], c: 0xff9aa8, seg: 8 });
      g.sphere(1, { p: [s * 0.24, -0.72, 0.2], s: [0.17, 0.1, 0.2], c: w, seg: 10 });
      g.torus(0.035, 0.012, { p: [s * 0.035, 0.165, 0.395], r: [0, 0, Math.PI], arc: Math.PI, c: INK, seg: 8, tube: 4 });
    }
    g.sphere(0.028, { p: [0, 0.2, 0.4], c: 0xff7f95, seg: 6 });
    g.torus(0.33, 0.05, { p: [0, 0.0, 0.03], r: [Math.PI / 2, 0, 0], c: 0xe5352b, seg: 20, tube: 6 });
    g.sphere(0.1, { p: [0, -0.06, 0.37], c: 0xffc61a, metal: 0.7, rough: 0.2, seg: 12 });
    // あげた手と小判
    g.capsule(0.12, 0.32, { p: [0.45, 0.24, 0.08], r: [0, 0, -0.22], c: w, seg: 10, cap: 4, rough: 0.25 });
    g.sphere(0.15, { p: [0.5, 0.53, 0.1], c: w, seg: 12 });
    g.sphere(1, { p: [-0.14, -0.36, 0.38], r: [0, -0.2, 0.15], s: [0.19, 0.27, 0.05], c: 0xffc61a, metal: 0.8, rough: 0.2, seg: 16 });
    for (const y of [-0.08, 0.02, 0.12]) g.box(0.17, 0.02, 0.02, { p: [-0.14 - y * 0.15, -0.36 + y, 0.43], c: 0xb37a10 });
  },
};
export function darumaShape(g, k = 1) {
  g.push({ s: k });
  g.lathe([[0, -0.66], [0.34, -0.64], [0.58, -0.46], [0.68, -0.14], [0.66, 0.18], [0.52, 0.48], [0.28, 0.66], [0, 0.7]], { c: 0xe5352b, c2: 0xb81f1c, seg: 28, rough: 0.28 });
  g.sphere(1, { p: [0, 0.14, 0.3], s: [0.46, 0.38, 0.38], c: 0xfbeed8, seg: 22, rough: 0.5 });
  for (const s of [-1, 1]) {
    g.sphere(0.115, { p: [s * 0.18, 0.19, 0.6], s: [1, 1, 0.5], c: 0xffffff, seg: 14 });
    g.sphere(0.062, { p: [s * 0.18, 0.19, 0.645], s: [1, 1, 0.6], c: INK, seg: 10 });
    g.tube([[s * 0.07, 0.35, 0.6], [s * 0.2, 0.42, 0.57], [s * 0.36, 0.33, 0.5]], 0.045, { c: INK, seg: 8, radial: 6 });
    g.tube([[s * 0.06, 0.02, 0.66], [s * 0.2, -0.06, 0.62], [s * 0.34, 0.02, 0.52]], 0.036, { c: INK, seg: 8, radial: 6 });
    g.tube([[s * 0.36, -0.2, 0.56], [s * 0.5, -0.34, 0.42], [s * 0.42, -0.52, 0.36]], 0.035, { c: 0xffc61a, metal: 0.5, rough: 0.3, seg: 8, radial: 6 });
  }
  g.box(0.13, 0.025, 0.03, { p: [0, -0.02, 0.685], c: 0xc02a2a });
  for (let i = 0; i < 3; i++) g.torus(0.09 + i * 0.06, 0.02, { p: [0, -0.4, 0.61], r: [0.35, 0, 0], arc: Math.PI, c: 0xffc61a, metal: 0.5, rough: 0.3, seg: 14, tube: 4 });
  // 後ろの金もよう
  for (let i = 0; i < 3; i++) g.torus(0.1 + i * 0.1, 0.022, { p: [0, -0.04, -0.7], r: [0, Math.PI, 0], c: 0xffc61a, metal: 0.5, rough: 0.3, seg: 20, tube: 4 });
  g.pop();
}
export function dragonHead(g, k = 1) {
  const gr = 0x1fae7a, be = 0xffe9a8, go = 0xffc61a;
  g.push({ s: k });
  g.sphere(1, { p: [0, 0.12, 0], s: [0.62, 0.54, 0.62], c: gr, c2: 0x14805c, seg: 20, rough: 0.35 });
  g.sphere(1, { p: [0, -0.04, 0.66], s: [0.42, 0.3, 0.55], c: gr, c2: 0x178f66, seg: 18, rough: 0.35 });
  g.sphere(1, { p: [0, -0.24, 0.56], s: [0.38, 0.17, 0.5], c: be, seg: 16, rough: 0.4 });
  for (const s of [-1, 1]) {
    g.sphere(0.12, { p: [s * 0.17, 0.12, 1.1], c: gr, seg: 10, rough: 0.35 });
    g.sphere(0.045, { p: [s * 0.18, 0.13, 1.2], c: 0x0d4a36, seg: 6 });
    g.sphere(0.17, { p: [s * 0.34, 0.36, 0.42], c: 0xffffff, seg: 14, rough: 0.2 });
    g.sphere(0.09, { p: [s * 0.37, 0.38, 0.56], c: INK, seg: 10, rough: 0.1 });
    g.sphere(0.03, { p: [s * 0.4, 0.42, 0.635], c: 0xffffff, glow: 0.8, seg: 6 });
    g.tube([[s * 0.16, 0.5, 0.55], [s * 0.36, 0.62, 0.5], [s * 0.56, 0.54, 0.34]], 0.065, { c: go, seg: 8, radial: 7 });
    // 角とひげ
    g.tube([[s * 0.26, 0.5, 0.05], [s * 0.4, 0.95, -0.25], [s * 0.34, 1.25, -0.62]], 0.095, { c: be, seg: 10, radial: 8, taper: (t) => 1 - t * 0.75 });
    g.tube([[s * 0.37, 0.86, -0.2], [s * 0.62, 1.02, -0.3]], 0.055, { c: be, seg: 5, radial: 6, taper: (t) => 1 - t * 0.6 });
    g.tube([[s * 0.3, -0.02, 1.05], [s * 0.75, 0.12, 1.0], [s * 1.0, -0.12, 0.62], [s * 1.18, 0.08, 0.3]], 0.04, { c: go, seg: 14, radial: 6, taper: (t) => 1 - t * 0.7 });
    g.cone(0.045, 0.14, { p: [s * 0.2, -0.27, 1.02], r: [Math.PI, 0, 0], c: 0xffffff, seg: 6 });
    for (let i = 0; i < 4; i++) g.cone(0.17, 0.6, { p: [s * (0.5 + (i % 2) * 0.06), 0.3 - i * 0.2, -0.36 - (i % 2) * 0.1], r: [-1.9, 0, s * (0.5 + i * 0.1)], c: i % 2 ? 0xff6a3a : 0xffb13a, seg: 7 });
  }
  for (let i = 0; i < 4; i++) g.cone(0.13, 0.42, { p: [0, 0.68 - i * 0.05, -0.05 - i * 0.22], r: [-0.8, 0, 0], s: [0.5, 1, 1], c: 0xff6a3a, seg: 7 });
  g.pop();
}
export function dragonSegment(g, r = 0.62) {
  g.sphere(r, { s: [1, 0.95, 1.25], c: 0x1fae7a, c2: 0x14805c, seg: 16, rough: 0.35 });
  g.sphere(r * 0.86, { p: [0, -r * 0.25, 0], s: [0.9, 0.9, 1.2], c: 0xffe9a8, seg: 14, rough: 0.4 });
  g.cone(r * 0.28, r * 0.85, { p: [0, r * 1.02, -0.05], r: [-0.55, 0, 0], s: [0.45, 1, 1], c: 0xff8a2a, seg: 7 });
}
const cache = new Map();
export function itemGeo(id) {
  const key = ITEMS[id]?.geo ?? id;
  if (!cache.has(key)) {
    const g = new Geo();
    ITEM_GEO[key](g);
    cache.set(key, g.build());
  }
  return cache.get(key);
}
export { shade };
