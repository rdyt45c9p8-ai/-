// 小物の図鑑。どれも基本の形を組み合わせて作る
import * as THREE from "three";
import { shade, mix, shape } from "./geo.js";
import { TAU, makeRng, lerp } from "./util.js";

// ---------- 植物 ----------
export const tree = (leaf = 0x5cae48, o = {}) => (g) => {
  const r = makeRng(o.seed ?? 3);
  const H = o.h ?? 4;
  g.tube([[0, -0.4, 0], [0.12, H * 0.35, 0.05], [-0.05, H * 0.72, -0.05]], 0.3, { c: o.trunk ?? 0x8a5a3a, c2: 0x5d3a26, taper: 0.45, seg: 5, radial: 6 });
  const n = o.n ?? 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.6, d = i === 0 ? 0 : 0.95 + r() * 0.45;
    const y = H * 0.82 + (i === 0 ? 1.25 : r() * 0.7);
    const R = (i === 0 ? 1.55 : 1.25 + r() * 0.3) * (o.fat ?? 1);
    g.blob(R, { p: [Math.cos(a) * d, y, Math.sin(a) * d], s: [1.06, 0.86, 1.06], c: shade(leaf, 0.16 + r() * 0.06), c2: shade(leaf, -0.42), seed: i + (o.seed ?? 0), detail: 2, bump: 0.2, sway: 1.1, rough: 0.9 });
  }
};
export const pine = (leaf = 0x3f8f5a, o = {}) => (g) => {
  const H = o.h ?? 6;
  g.cyl(0.16, 0.34, H * 0.6, { p: [0, H * 0.25, 0], c: 0x7a4f35, c2: 0x553624, seg: 7 });
  const n = o.n ?? 4;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), R = lerp(1.9, 0.75, t) * (o.fat ?? 1), h = lerp(2.3, 1.7, t);
    g.cone(R, h, { p: [0, H * 0.3 + t * H * 0.62 + h * 0.3, 0], c: shade(leaf, 0.12 + t * 0.12), c2: shade(leaf, -0.4), seg: 9, sway: 0.7 });
    if (o.snow) g.cone(R * 0.86, h * 0.72, { p: [0, H * 0.3 + t * H * 0.62 + h * 0.47, 0], c: 0xffffff, c2: 0xd6e9f8, seg: 9, sway: 0.7 });
  }
};
// 松
export const matsu = (leaf = 0x2f7a4d) => (g) => {
  g.tube([[0, -0.4, 0], [0.5, 1.4, 0.1], [0.15, 2.8, -0.1], [0.9, 4.2, 0.1]], 0.34, { c: 0x8b6047, c2: 0x5a3b2c, taper: 0.55, seg: 8, radial: 6 });
  const L = [[0.95, 4.6, 0.1, 1.5], [-0.75, 3.5, 0.35, 1.2], [1.7, 3.3, -0.3, 1.15], [0.2, 3.9, -0.9, 1.05]];
  L.forEach((q, i) => g.blob(q[3], { p: [q[0], q[1], q[2]], s: [1.15, 0.42, 1.15], c: shade(leaf, 0.2), c2: shade(leaf, -0.4), seed: i, detail: 2, bump: 0.3, sway: 0.5 }));
};
// もみじ（色は instanceColor で変える）
export const maple = (o = {}) => (g) => {
  const r = makeRng(o.seed ?? 9);
  g.tube([[0, -0.4, 0], [0.18, 1.2, 0], [0.0, 2.4, 0.1]], 0.27, { c: 0x6d4532, c2: 0x452a1e, taper: 0.5, seg: 5, radial: 6 });
  g.tube([[0.1, 1.5, 0], [0.9, 2.4, 0.3]], 0.13, { c: 0x6d4532, taper: 0.5, seg: 3, radial: 5 });
  g.tube([[0.05, 1.6, 0], [-0.9, 2.6, -0.3]], 0.13, { c: 0x6d4532, taper: 0.5, seg: 3, radial: 5 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * TAU + r() * 0.5, d = i === 6 ? 0 : 1.15 + r() * 0.35;
    const y = i === 6 ? 4.1 : 2.75 + (i % 2) * 0.55 + r() * 0.25;
    const R = i === 6 ? 1.3 : 1.05 + r() * 0.25;
    g.blob(R, { p: [Math.cos(a) * d, y, Math.sin(a) * d], s: [1.12, 0.62, 1.12], c: shade(0xffffff, 0), c2: 0x9a8f8f, seed: i, detail: 2, bump: 0.26, sway: 1.1 });
  }
};
export const palm = () => (g) => {
  g.tube([[0, -0.4, 0], [0.35, 2.2, 0], [1.0, 4.4, 0], [1.9, 6.2, 0]], 0.26, { c: 0xb08a5c, c2: 0x7f5d3b, taper: 0.4, seg: 9, radial: 7 });
  for (let k = 0; k < 6; k++) g.torus(0.24 - k * 0.012, 0.035, { p: [0.12 + k * 0.23, 0.9 + k * 0.9, 0], r: [Math.PI / 2, 0.2, 0], c: 0x8f6a43, seg: 8, tube: 4 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2, c = Math.cos(a), s = Math.sin(a);
    const pts = [[1.9, 6.2, 0], [1.9 + c * 1.1, 6.75, s * 1.1], [1.9 + c * 2.3, 6.2, s * 2.3], [1.9 + c * 3.0, 5.1, s * 3.0]];
    leafBlade(g, pts, 0.52, 0x54b04a, 0x2f8240, 1.6);
  }
  for (let i = 0; i < 3; i++) g.sphere(0.24, { p: [1.9 + Math.cos(i * 2.1) * 0.3, 5.95, Math.sin(i * 2.1) * 0.3], c: 0xf2a33a, seg: 8 });
};
function leafBlade(g, pts, w, c, c2, sway = 1) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const N = 6, geo = new THREE.BufferGeometry(), pos = [], idx = [];
  const up = new THREE.Vector3(0, 1, 0), t = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const k = i / N;
    curve.getPoint(k, p);
    curve.getTangent(k, t);
    b.crossVectors(t, up).normalize();
    const ww = w * Math.sin(Math.min(1, k * 1.25 + 0.12) * Math.PI) * 0.95 + 0.03;
    pos.push(p.x - b.x * ww, p.y - ww * 0.45, p.z - b.z * ww, p.x, p.y, p.z, p.x + b.x * ww, p.y - ww * 0.45, p.z + b.z * ww);
    if (i < N) {
      const a = i * 3;
      idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
    }
  }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  g.add(geo, { c, c2, sway });
  // うら面
  const back = geo.clone();
  const ix = [];
  for (let i = 0; i < idx.length; i += 3) ix.push(idx[i], idx[i + 2], idx[i + 1]);
  back.setIndex(ix);
  back.computeVertexNormals();
  g.add(back, { c: shade(c, -0.25), c2: shade(c2, -0.2), sway });
}
export const bush = (c = 0x5fae48) => (g) => {
  g.blob(0.8, { p: [0, 0.4, 0], s: [1.1, 0.8, 1], c: shade(c, 0.15), c2: shade(c, -0.4), detail: 2, seed: 1, sway: 0.3 });
  g.blob(0.55, { p: [0.75, 0.25, 0.2], c: shade(c, 0.1), c2: shade(c, -0.4), detail: 1, seed: 2, sway: 0.3 });
  g.blob(0.5, { p: [-0.7, 0.25, 0.1], c: shade(c, 0.05), c2: shade(c, -0.4), detail: 1, seed: 3, sway: 0.3 });
};
export const ajisai = (c = 0x7f8cff) => (g) => {
  bush(0x4f9a4a)(g);
  const r = makeRng(4);
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU, d = r() * 0.75;
    g.blob(0.26, { p: [Math.cos(a) * d * 1.2, 0.75 + r() * 0.35 - d * 0.35, Math.sin(a) * d], c: shade(c, r() * 0.4), c2: shade(c, -0.15), detail: 1, seed: i, bump: 0.4 });
  }
};
export const grass = (c = 0x79c04f) => (g) => {
  const r = makeRng(2);
  for (let i = 0; i < 7; i++) {
    const a = r() * TAU, l = 0.35 + r() * 0.4;
    g.cone(0.055, l, { p: [Math.cos(a) * 0.18, l * 0.45, Math.sin(a) * 0.18], r: [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4], c: shade(c, 0.2), c2: shade(c, -0.3), seg: 3, sway: 0.6 });
  }
};
export const flower = (c = 0xffffff) => (g) => {
  g.cyl(0.02, 0.025, 0.45, { p: [0, 0.2, 0], c: 0x5a9a40, seg: 4 });
  for (let i = 0; i < 5; i++) g.sphere(0.085, { p: [Math.cos((i / 5) * TAU) * 0.1, 0.46, Math.sin((i / 5) * TAU) * 0.1], s: [1, 0.5, 1], c, seg: 5, segH: 3 });
  g.sphere(0.06, { p: [0, 0.49, 0], c: 0xffc61a, seg: 5, segH: 3 });
};
export const sunflower = (o = {}) => (g) => {
  // lod: 遠くや奥の列に使う軽い形
  g.tube([[0, -0.1, 0], [0.04, 0.9, 0], [0, 1.75, 0.08]], 0.05, { c: 0x6bab45, c2: 0x4d8838, seg: o.lod ? 1 : 2, radial: o.lod ? 3 : 4 });
  for (const [y, a] of [[0.6, 0.3], [0.95, 2.6], [1.25, 4.4]]) {
    g.sphere(0.26, { p: [Math.cos(a) * 0.24, y, Math.sin(a) * 0.24], s: [1, 0.16, 0.7], r: [0, -a, 0.35], c: 0x6fb84a, c2: 0x4c8f3c, seg: o.lod ? 4 : 5, segH: o.lod ? 2 : 3 });
  }
  g.push({ p: [0, 1.82, 0.14], r: [0.25, 0, 0] });
  if (o.lod) {
    g.cone(0.58, 0.12, { r: [Math.PI / 2, 0, 0], c: 0xffc814, seg: 11, glow: 0.12 });
    g.cone(0.27, 0.2, { p: [0, 0, 0.04], r: [Math.PI / 2, 0, 0], c: 0x6a3a1c, seg: 7 });
  } else {
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      g.sphere(0.21, { p: [Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0], s: [1.15, 0.5, 0.2], r: [0, 0, a], c: i % 2 ? 0xffd21f : 0xffbe0b, seg: 5, segH: 3, glow: 0.12 });
    }
    g.sphere(0.27, { p: [0, 0, 0.03], s: [1, 1, 0.45], c: 0x7a4522, c2: 0x5a2f16, seg: 8, segH: 4 });
  }
  g.pop();
};
export const rice = () => (g) => {
  const r = makeRng(6);
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU, l = 0.6 + r() * 0.3, d = r() * 0.22;
    g.cone(0.035, l, { p: [Math.cos(a) * d, l * 0.45, Math.sin(a) * d], r: [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25], c: 0xa7dc5a, c2: 0x5da23e, seg: 3, sway: 0.9 });
  }
};
export const bambooTree = () => (g) => {
  const r = makeRng(8);
  for (let i = 0; i < 4; i++) {
    const x = (r() - 0.5) * 1.6, z = (r() - 0.5) * 1.6, h = 7 + r() * 3, lx = (r() - 0.5) * 1.6;
    g.tube([[x, -0.3, z], [x + lx * 0.2, h * 0.5, z], [x + lx, h, z]], 0.11, { c: 0x9fc75a, c2: 0x6d9a3d, seg: 5, radial: 6, taper: 0.4 });
    for (let k = 0; k < 4; k++) {
      const y = h * (0.55 + k * 0.13), a = r() * TAU;
      g.blob(0.75 - k * 0.08, { p: [x + lx * (0.3 + k * 0.18) + Math.cos(a) * 0.5, y, z + Math.sin(a) * 0.5], s: [1.1, 0.42, 1.1], c: 0xa4d158, c2: 0x5f9a3c, seed: k, detail: 1, bump: 0.5, sway: 1.6 });
    }
  }
};
export const rock = (c = 0x9a948f, o = {}) => (g) => {
  g.blob(1, { p: [0, 0.35, 0], s: [1.2, 0.85, 1], c: shade(c, 0.12), c2: shade(c, -0.4), detail: 2, bump: 0.45, freq: 1.1, seed: o.seed ?? 1, flat: true, ...(o.o ?? {}) });
  if (o.moss) g.blob(0.8, { p: [0, 0.85, 0], s: [1.1, 0.3, 0.9], c: 0x7fb85a, c2: 0x5a8f45, detail: 1, seed: 4 });
};

// ---------- お祭り ----------
// 赤ちょうちん
export const lantern = (c = 0xf0402e, o = {}) => (g) => {
  const gl = o.glow ?? 0.9;
  g.lathe([[0.0, -0.4], [0.17, -0.4], [0.3, -0.3], [0.36, -0.1], [0.36, 0.1], [0.3, 0.3], [0.17, 0.4], [0.0, 0.4]], { c, c2: mix(c, 0xffb03a, 0.35), glow: gl, seg: 10, rough: 0.6 });
  g.cyl(0.18, 0.18, 0.1, { p: [0, 0.43, 0], c: 0x1a1530, seg: 10 });
  g.cyl(0.18, 0.18, 0.1, { p: [0, -0.43, 0], c: 0x1a1530, seg: 10 });
  g.cyl(0.02, 0.02, 0.2, { p: [0, 0.57, 0], c: 0x1a1530, seg: 4 });
};
export const lanternPole = (c = 0xf0402e, o = {}) => (g) => {
  g.cyl(0.09, 0.12, 4.4, { p: [0, 2, 0], c: 0x3a2a4a, c2: 0x241a33, seg: 7 });
  g.box(1.5, 0.1, 0.1, { p: [0, 4.05, 0], c: 0x3a2a4a });
  g.sphere(0.13, { p: [0, 4.28, 0], c: 0xffc61a, seg: 8 });
  for (const x of [-0.6, 0.6]) g.group({ p: [x, 3.4, 0], s: 0.95 }, () => lantern(c, o)(g));
};
// 屋台
export const stall = (o = {}) => (g) => {
  const a = o.a ?? 0xe5352b, b = o.b ?? 0xffffff, W = o.w ?? 3.6;
  const wood = 0xa87447;
  for (const x of [-W / 2, W / 2]) for (const z of [-1.1, 1.1]) g.box(0.12, 2.7, 0.12, { p: [x, 1.35, z], c: 0x8a5a36 });
  g.box(W, 0.95, 1.5, { p: [0, 0.5, 0.35], c: wood, c2: 0x7a4f30 });
  g.box(W + 0.15, 0.1, 1.7, { p: [0, 1.0, 0.35], c: 0xc99a66 });
  // しましまの屋根
  const n = 9;
  for (let i = 0; i < n; i++) {
    const x = -W / 2 - 0.25 + ((W + 0.5) * (i + 0.5)) / n;
    const c = i % 2 ? b : a;
    g.box((W + 0.5) / n, 0.08, 1.75, { p: [x, 2.78, 0.72], r: [0.36, 0, 0], c, glow: o.glow ?? 0 });
    g.box((W + 0.5) / n, 0.08, 1.3, { p: [x, 2.86, -0.7], r: [-0.42, 0, 0], c, glow: o.glow ?? 0 });
    g.sphere((W + 0.5) / n / 2, { p: [x, 2.44, 1.55], s: [1, 1, 0.2], c, seg: 8, segH: 5, glow: o.glow ?? 0 });
  }
  // 品物
  const r = makeRng(o.seed ?? 1);
  const goods = o.goods ?? [0xff7a2a, 0xe5352b, 0xffc61a, 0x7fc24a];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) {
    const c = goods[(i >> 1) % goods.length];
    g.sphere(0.15, { p: [-W / 2 + 0.35 + i * ((W - 0.7) / 8), 1.17, 0.15 + j * 0.42], c: shade(c, r() * 0.2 - 0.05), seg: 7, segH: 5, rough: 0.4, glow: o.glow ? 0.25 : 0 });
  }
  if (o.lamp) for (const x of [-1.2, 0, 1.2]) {
    g.sphere(0.13, { p: [x, 2.35, 0.9], c: 0xfff0b8, glow: 3, seg: 7, segH: 5 });
  }
};
// のぼり旗
export const nobori = (c = 0xe5352b, c2 = 0xffffff) => (g) => {
  g.cyl(0.04, 0.05, 4.4, { p: [0, 2.1, 0], c: 0xe8e2d4, seg: 5 });
  g.box(0.95, 0.06, 0.06, { p: [0.44, 4.15, 0], c: 0xe8e2d4 });
  const n = 6;
  for (let i = 0; i < n; i++) g.box(0.84, 0.52, 0.03, { p: [0.47, 3.86 - i * 0.5, 0], c: i === 0 || i === n - 1 ? c2 : c, sway: 0.25 + i * 0.12 });
  g.sphere(0.24, { p: [0.47, 2.65, 0], s: [1, 1, 0.12], c: c2, seg: 10, sway: 0.6 });
};
export const torii = (c = 0xe0402c, W = 9, H = 7.5) => (g) => {
  for (const x of [-W / 2, W / 2]) {
    g.cyl(0.36, 0.44, H, { p: [x, H / 2, 0], c, c2: shade(c, -0.18), seg: 12 });
    g.cyl(0.56, 0.62, 0.7, { p: [x, 0.3, 0], c: 0x2a2436, seg: 12 });
  }
  g.box(W * 1.06, 0.46, 0.4, { p: [0, H * 0.78, 0], c });
  // そった笠木
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8 - 0.5;
    pts.push([t * W * 1.42, H + 0.12 + t * t * 2.4, 0]);
  }
  for (let i = 0; i < 8; i++) {
    const a = pts[i], b = pts[i + 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]);
    g.box(l + 0.05, 0.5, 0.62, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], r: [0, 0, an], c });
    g.box(l + 0.05, 0.22, 0.86, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.34, 0], r: [0, 0, an], c: 0x2a2436 });
  }
  g.box(0.8, 1.0, 0.24, { p: [0, H * 0.9, 0], c: 0x2a2436 });
  g.box(0.56, 0.74, 0.3, { p: [0, H * 0.9, 0], c: 0xffc61a, metal: 0.3, rough: 0.4 });
};
export const taiko = () => (g) => {
  g.group({ p: [0, 1.5, 0], r: [Math.PI / 2, 0, 0] }, () => {
    g.lathe([[0, -0.75], [0.72, -0.75], [0.78, -0.7], [0.95, 0], [0.78, 0.7], [0.72, 0.75], [0, 0.75]], { c: 0xb63322, seg: 18, rough: 0.35 });
    for (const y of [-0.77, 0.77]) {
      g.cyl(0.7, 0.7, 0.04, { p: [0, y, 0], c: 0xf5e8cf, seg: 18 });
      for (let i = 0; i < 14; i++) g.sphere(0.055, { p: [Math.cos((i / 14) * TAU) * 0.79, y * 0.88, Math.sin((i / 14) * TAU) * 0.79], c: 0xffc61a, metal: 0.6, rough: 0.3, seg: 5, segH: 4 });
    }
  });
  for (const z of [-0.45, 0.45]) {
    g.box(0.14, 1.5, 0.14, { p: [-0.55, 0.55, z], r: [0, 0, -0.5], c: 0x5a3a26 });
    g.box(0.14, 1.5, 0.14, { p: [0.55, 0.55, z], r: [0, 0, 0.5], c: 0x5a3a26 });
  }
};
// 応援する人形（丸い動物たち）
export const fan = (kind = 0) => (g) => {
  // metal:1 は「色を染めない」しるし
  const face = [0xffe0bd, 0xffffff, 0xc98f5f][kind], N = { metal: 1 };
  g.capsule(0.3, 0.36, { p: [0, 0.5, 0], c: 0xffffff, c2: 0xb9b9c6, seg: 8, cap: 3 });
  g.sphere(0.34, { p: [0, 1.08, 0], c: face, c2: shade(face, -0.12), seg: 9, segH: 7, ...N });
  g.sphere(0.045, { p: [-0.12, 1.1, 0.31], c: 0x241a33, seg: 5, segH: 4, ...N });
  g.sphere(0.045, { p: [0.12, 1.1, 0.31], c: 0x241a33, seg: 5, segH: 4, ...N });
  if (kind === 0) {
    g.torus(0.335, 0.05, { p: [0, 1.2, 0], r: [Math.PI / 2 - 0.15, 0, 0], c: 0xe5352b, seg: 10, tube: 4, ...N });
    g.dome(0.3, { p: [0, 1.2, -0.03], c: 0x3b2a3a, seg: 8, ...N });
  } else if (kind === 1) {
    for (const s of [-1, 1]) g.cone(0.13, 0.3, { p: [s * 0.2, 1.42, 0], r: [0, 0, -s * 0.35], c: 0xffd0d8, seg: 5, ...N });
  } else {
    for (const s of [-1, 1]) g.sphere(0.12, { p: [s * 0.24, 1.36, 0], c: 0xb0784c, seg: 6, segH: 5, ...N });
    g.sphere(0.14, { p: [0, 1.0, 0.28], s: [1, 0.8, 0.6], c: 0xf6e3c8, seg: 6, segH: 5, ...N });
  }
  g.capsule(0.08, 0.3, { p: [-0.34, 0.86, 0.04], r: [0, 0, 0.6], c: 0xffffff, seg: 5, cap: 2 });
  g.capsule(0.08, 0.3, { p: [0.34, 0.86, 0.04], r: [0, 0, -0.6], c: 0xffffff, seg: 5, cap: 2 });
};
// ---------- 町 ----------
// 町家。front は +z
export const machiya = (o = {}) => (g) => {
  const W = o.w ?? 6, D = o.d ?? 6, F = o.floors ?? 2, wall = o.wall ?? 0xf3e7d0, wood = o.wood ?? 0x5d3a28, roof = o.roof ?? 0x3e4560;
  const lit = o.lit ?? 0;
  const fh = 2.7;
  for (let f = 0; f < F; f++) {
    const w = W - f * 0.5, d = D - f * 0.9, y = f * fh;
    g.box(w, fh, d, { p: [0, y + fh / 2, -f * 0.2], c: wall, c2: shade(wall, -0.22) });
    for (const x of [-w / 2, w / 2]) g.box(0.2, fh, 0.2, { p: [x, y + fh / 2, d / 2 - f * 0.2], c: wood });
    g.box(w + 0.1, 0.22, 0.16, { p: [0, y + fh - 0.3, d / 2 - f * 0.2 + 0.03], c: wood });
    // 格子窓
    const n = Math.max(1, Math.floor(w / 1.9));
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * w * 0.92;
      const door = f === 0 && i === (n >> 1);
      const hh = door ? 1.95 : 1.25;
      const cy = y + (door ? 1.0 : 1.35);
      g.box(1.25, hh, 0.08, { p: [x, cy, d / 2 - f * 0.2 + 0.03], c: lit ? 0xffd27a : door ? 0x4a5a86 : 0x5b7090, glow: lit });
      for (let k = -2; k <= 2; k++) g.box(0.06, hh, 0.06, { p: [x + k * 0.26, cy, d / 2 - f * 0.2 + 0.1], c: wood });
      if (door && o.noren !== undefined) for (let k = 0; k < 3; k++) g.box(0.4, 0.7, 0.05, { p: [x + (k - 1) * 0.43, cy + 0.72, d / 2 + 0.24], c: o.noren, glow: lit * 0.2 });
    }
    // ひさしと屋根
    const rw = w + 1.3, rd = d + 1.7, ry = y + fh;
    const last = f === F - 1;
    const rh = last ? 1.7 : 0.75;
    const sh = shape([[-rd / 2, 0], [0, rh], [rd / 2, 0], [rd / 2, -0.16], [-rd / 2, -0.16]]);
    if (last) {
      g.extrude(sh, rw, { p: [0, ry + 0.06, -f * 0.2], r: [0, Math.PI / 2, 0], c: roof, c2: shade(roof, -0.25), curve: 1 });
      const m = Math.round(rw / 0.55);
      const an = Math.atan2(rh, rd / 2), l = Math.hypot(rh, rd / 2);
      for (let i = 0; i <= m; i++) for (const s of [-1, 1]) g.box(0.12, 0.1, l, { p: [((i / m) - 0.5) * rw, ry + rh / 2 + 0.12, -f * 0.2 + (s * rd) / 4], r: [s * an, 0, 0], c: shade(roof, 0.14) });
      g.box(rw + 0.1, 0.34, 0.4, { p: [0, ry + rh + 0.12, -f * 0.2], c: shade(roof, 0.2) });
    } else {
      const an = 0.33;
      g.box(rw, 0.14, 1.5, { p: [0, ry + 0.02, d / 2 + 0.35 - f * 0.2], r: [an, 0, 0], c: roof });
      const m = Math.round(rw / 0.55);
      for (let i = 0; i <= m; i++) g.box(0.1, 0.09, 1.5, { p: [((i / m) - 0.5) * rw, ry + 0.12, d / 2 + 0.35 - f * 0.2], r: [an, 0, 0], c: shade(roof, 0.14) });
    }
  }
};
// 五重塔
export const pagoda = (o = {}) => (g) => {
  const c = o.c ?? 0xc9402c, wall = 0xf5ead6, roof = o.roof ?? 0x3f4a63, lit = o.lit ?? 0;
  const n = o.n ?? 5;
  g.box(9, 1, 9, { p: [0, 0.5, 0], c: 0x9a95a2, c2: 0x6f6a78 });
  let y = 1;
  for (let i = 0; i < n; i++) {
    const w = 6.2 - i * 0.62, h = 2.5 - i * 0.1;
    g.box(w, h, w, { p: [0, y + h / 2, 0], c: wall, c2: shade(wall, -0.18), glow: lit * 0.25 });
    for (const a of [0, 1, 2, 3]) g.group({ r: [0, (a * Math.PI) / 2, 0], p: [0, y, 0] }, () => {
      for (const x of [-0.5, -0.17, 0.17, 0.5]) g.box(0.2, h, 0.2, { p: [x * w, h / 2, w / 2], c });
      g.box(w * 0.3, h * 0.7, 0.1, { p: [0, h * 0.4, w / 2 + 0.02], c: lit ? 0xffcf70 : 0x7d2f22, glow: lit });
      g.box(w + 0.9, 0.14, 0.5, { p: [0, 0.1, w / 2 + 0.25], c });
    });
    y += h;
    roof4(g, y, w + 3.4, 1.15, roof, c);
    y += 0.75;
  }
  g.cyl(0.1, 0.16, 4.2, { p: [0, y + 2, 0], c: 0xd9a83a, metal: 0.6, rough: 0.35, seg: 8 });
  for (let i = 0; i < 7; i++) g.torus(0.42 - i * 0.035, 0.05, { p: [0, y + 0.9 + i * 0.36, 0], r: [Math.PI / 2, 0, 0], c: 0xd9a83a, metal: 0.6, rough: 0.35, seg: 12, tube: 4 });
  g.sphere(0.2, { p: [0, y + 4.1, 0], c: 0xffd75a, seg: 8 });
};
// そりのある四角い屋根
export function roof4(g, y, W, H, c, trim = 0xc9402c, D = W) {
  const N = 6, geo = new THREE.BufferGeometry(), pos = [], idx = [];
  const ring = (t) => {
    const k = 1 - t, h = H * (1 - Math.pow(1 - t, 1.7));
    const w = lerp(0.18, 1, k), out = [];
    for (let s = 0; s < 4; s++)
      for (let i = 0; i < N; i++) {
        const u = i / N - 0.5;
        const lift = Math.pow(Math.abs(u) * 2, 3) * 0.55 * k * k;
        const p = [[u, 0.5], [0.5, -u], [-u, -0.5], [-0.5, u]][s];
        out.push([p[0] * W * w, y + h + lift, p[1] * D * w]);
      }
    return out;
  };
  const M = 5, C = 4 * N;
  for (let j = 0; j <= M; j++) for (const q of ring(j / M)) pos.push(...q);
  for (let j = 0; j < M; j++) for (let i = 0; i < C; i++) {
    const a = j * C + i, b = j * C + ((i + 1) % C), d = a + C, e = b + C;
    idx.push(a, b, d, b, e, d);
  }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const flat = geo.toNonIndexed();
  flat.computeVertexNormals();
  g.add(flat, { c: shade(c, 0.12), c2: shade(c, -0.12) });
  // 軒うら
  const eave = new THREE.BufferGeometry(), ep = [];
  const r0 = ring(0);
  for (let i = 0; i < C; i++) {
    const a = r0[i], b = r0[(i + 1) % C];
    ep.push(...a, 0, y - 0.05, 0, ...b);
  }
  eave.setAttribute("position", new THREE.Float32BufferAttribute(ep, 3));
  eave.computeVertexNormals();
  g.add(eave, { c: shade(trim, -0.3) });
  for (let i = 0; i < C; i++) {
    const a = r0[i], b = r0[(i + 1) % C];
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    g.box(0.16, 0.16, l + 0.06, { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], r: [Math.atan2(a[1] - b[1], l), Math.atan2(b[0] - a[0], b[2] - a[2]), 0], order: "YXZ", c: trim });
  }
}
// 倉庫
export const warehouse = (c = 0xd9564a, o = {}) => (g) => {
  const W = o.w ?? 12, D = o.d ?? 9, H = o.h ?? 5;
  g.box(W, H, D, { p: [0, H / 2, 0], c: shade(c, 0.05), c2: shade(c, -0.25) });
  for (let i = 0; i <= 10; i++) g.box(0.14, H, D + 0.1, { p: [(i / 10 - 0.5) * W, H / 2, 0], c: shade(c, -0.12) });
  g.extrude(shape([[-D / 2 - 0.4, 0], [0, 1.9], [D / 2 + 0.4, 0]]), W + 0.8, { p: [0, H, 0], r: [0, Math.PI / 2, 0], c: 0xe9edf3, c2: 0xa7b0c2, curve: 1 });
  for (const x of [-W * 0.25, W * 0.25]) {
    g.box(3.6, 3.6, 0.1, { p: [x, 1.8, D / 2 + 0.06], c: 0x56617d });
    for (let k = 0; k < 6; k++) g.box(3.6, 0.06, 0.06, { p: [x, 0.4 + k * 0.6, D / 2 + 0.13], c: 0x3f485f });
  }
  g.cyl(1.1, 1.1, 0.12, { p: [0, H + 0.55, D / 2 + 0.32], r: [Math.PI / 2, 0, 0], c: 0xffffff, seg: 18 });
};
export const container = (c = 0xffffff) => (g) => {
  g.box(2.4, 2.5, 6, { p: [0, 1.25, 0], c, c2: shade(c, -0.3) });
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) g.box(0.07, 2.2, 0.24, { p: [s * 1.22, 1.25, -2.6 + i * 0.52], c: shade(c, -0.14) });
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    g.box(0.16, 2.54, 0.16, { p: [s * 1.17, 1.25, e * 2.96], c: shade(c, 0.2) });
    g.box(0.05, 2.1, 0.05, { p: [s * 0.35, 1.25, e * 3.04], c: 0xe9edf3 });
  }
  g.box(2.5, 0.12, 6.08, { p: [0, 2.48, 0], c: shade(c, 0.12) });
};
export const crane = (c = 0xff7a2a) => (g) => {
  for (const x of [-4, 4]) for (const z of [-3, 3]) {
    g.box(0.7, 15, 0.7, { p: [x, 7.5, z], c, c2: shade(c, -0.25) });
    g.box(1.2, 1, 1.6, { p: [x, 0.5, z], c: 0x3f485f });
  }
  for (const z of [-3, 3]) g.box(8.6, 0.6, 0.6, { p: [0, 9, z], c });
  g.box(2.6, 1.3, 32, { p: [0, 15.4, 5], c, c2: shade(c, -0.2) });
  for (let i = 0; i < 9; i++) g.box(0.24, 2.1, 0.24, { p: [0, 16.9, -8 + i * 3.2], r: [0.5 * (i % 2 ? 1 : -1), 0, 0], c });
  g.box(0.4, 0.4, 28, { p: [0, 17.9, 5], c });
  g.box(3, 2.2, 3.4, { p: [0, 14, -4], c: 0xf4f6fb });
  g.box(2.6, 1, 0.1, { p: [0, 14.1, -2.25], c: 0x5fb4dd, rough: 0.2 });
  g.cyl(0.06, 0.06, 7, { p: [0, 11.4, 14], c: 0x3f485f, seg: 5 });
  g.box(2.2, 0.5, 4, { p: [0, 7.8, 14], c: 0xffc61a });
};
export const lighthouse = () => (g) => {
  g.lathe([[0, 0], [4.6, 0], [4.6, 0.8], [3.4, 0.9], [2.0, 13], [2.7, 13.2], [2.7, 13.7], [0, 13.7]], { c: 0xffffff, c2: 0xd8dde8, seg: 22, rough: 0.4 });
  for (const [y, r0, r1] of [[3.4, 3.12, 2.86], [8.2, 2.56, 2.3]]) g.cyl(r1 + 0.03, r0 + 0.03, 2.3, { p: [0, y + 1.15, 0], c: 0xe5352b, seg: 22, open: true });
  g.cyl(1.5, 1.5, 2.2, { p: [0, 14.7, 0], c: 0xfff2b8, glow: 1.5, seg: 14 });
  for (let i = 0; i < 8; i++) g.box(0.12, 2.3, 0.12, { p: [Math.cos((i / 8) * TAU) * 1.55, 14.7, Math.sin((i / 8) * TAU) * 1.55], c: 0x2c3454 });
  g.cone(2.1, 1.7, { p: [0, 16.7, 0], c: 0xe5352b, seg: 18 });
  g.sphere(0.32, { p: [0, 17.8, 0], c: 0xffc61a, seg: 10 });
  for (let i = 0; i < 18; i++) g.box(0.06, 0.9, 0.06, { p: [Math.cos((i / 18) * TAU) * 2.55, 14.1, Math.sin((i / 18) * TAU) * 2.55], c: 0xffffff });
  g.torus(2.55, 0.06, { p: [0, 14.55, 0], r: [Math.PI / 2, 0, 0], c: 0xffffff, seg: 24, tube: 5 });
  g.box(1.4, 2.4, 0.3, { p: [0, 1.6, 3.5], r: [-0.1, 0, 0], c: 0x2c6e9e });
  for (const y of [6.6, 11.2]) g.box(0.6, 0.9, 0.3, { p: [0, y, 3.24 - y * 0.085], c: 0x4d78a5 });
};
export const boat = (c = 0x2f7fc1, o = {}) => (g) => {
  const hull = shape([[-1.15, 0.9], [-0.95, -0.2], [0, -0.55], [0.95, -0.2], [1.15, 0.9]]);
  void hull;
  g.group({ s: o.s ?? 1 }, () => {
    const L = 3.6;
    const geo = new THREE.BufferGeometry(), pos = [], idx = [];
    const N = 10;
    for (let i = 0; i <= N; i++) {
      const t = i / N, z = lerp(-L, L * 1.1, t);
      const w = 1.25 * Math.pow(Math.sin(Math.min(1, (1 - t) * 1.25 + 0.05) * Math.PI * 0.5), 0.8);
      const top = 0.95 + Math.pow(t, 3) * 0.95, bot = -0.4 + Math.pow(t, 5) * 0.9;
      pos.push(-w, top, z, -w * 0.72, bot * 0.4, z, 0, bot, z, w * 0.72, bot * 0.4, z, w, top, z);
      if (i < N) for (let k = 0; k < 4; k++) {
        const a = i * 5 + k, b = a + 1, c2 = a + 5, d = b + 5;
        idx.push(a, b, c2, b, d, c2);
      }
    }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    g.add(geo, { c, c2: 0xd8452f, rough: 0.4 });
    const bk = geo.clone();
    const ix = [];
    for (let i = 0; i < idx.length; i += 3) ix.push(idx[i], idx[i + 2], idx[i + 1]);
    bk.setIndex(ix);
    bk.computeVertexNormals();
    g.add(bk, { c: 0xf4f0e6 });
    g.box(2.2, 0.1, 6.0, { p: [0, 0.62, -0.5], c: 0xc99a66 });
    g.box(2.3, 1.1, 0.14, { p: [0, 0.5, -L], c: shade(c, -0.1) });
    g.box(1.5, 1.35, 1.7, { p: [0, 1.4, -0.9], c: 0xffffff, c2: 0xdfe4ee });
    g.box(1.56, 0.55, 1.3, { p: [0, 1.62, -0.85], c: 0x3f86b0, rough: 0.2 });
    g.box(1.8, 0.14, 2.0, { p: [0, 2.14, -0.9], c: 0xe5352b });
    g.cyl(0.05, 0.06, 2.6, { p: [0, 3.3, -0.9], c: 0x9a6a40, seg: 6 });
    // 大漁旗
    const cols = [0xffc61a, 0xe5352b, 0x19b5b0, 0xffffff];
    for (let i = 0; i < 4; i++) g.box(0.03, 0.9, 0.42, { p: [0, 3.7, -1.14 - i * 0.42], c: cols[i], sway: 0.6 + i * 0.3 });
    for (let i = 0; i < 4; i++) g.torus(0.24, 0.09, { p: [i % 2 ? 1.18 : -1.18, 0.6, -1.8 + i * 1.1], r: [0, Math.PI / 2, 0], c: 0x33364a, seg: 10, tube: 5 });
  });
};
export const crate = (c = 0xc48d55) => (g) => {
  g.box(1, 1, 1, { p: [0, 0.5, 0], c, c2: shade(c, -0.25) });
  for (const s of [-1, 1]) for (const e of [0.12, 0.88]) {
    g.box(1.06, 0.14, 0.06, { p: [0, e, s * 0.5], c: shade(c, 0.18) });
    g.box(0.06, 0.14, 1.06, { p: [s * 0.5, e, 0], c: shade(c, 0.18) });
  }
};
export const barrel = (c = 0xb06b38) => (g) => {
  g.lathe([[0, 0], [0.4, 0], [0.52, 0.55], [0.4, 1.1], [0, 1.1]], { c, c2: shade(c, -0.3), seg: 12 });
  for (const [y, R] of [[0.2, 0.46], [0.9, 0.46]]) g.torus(R, 0.035, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c: 0x4a5064, metal: 0.5, rough: 0.4, seg: 14, tube: 4 });
};
export const signArrow = (dir = 1, c = 0xe5352b) => (g) => {
  // 曲がり角の矢印板。+z を向く
  for (const x of [-1.3, 1.3]) g.cyl(0.07, 0.07, 2.2, { p: [x, 0.9, -0.05], c: 0x9aa3b5, seg: 6 });
  g.box(3.4, 1.15, 0.1, { p: [0, 1.6, 0], c: 0xffffff });
  for (let i = -1; i <= 1; i++) for (const s of [1, -1]) g.box(0.85, 0.27, 0.06, { p: [i * 1.02 + dir * 0.0, 1.6 + s * 0.24, 0.06], r: [0, 0, -s * dir * 0.72], c });
};
export const cloudPuff = (o = {}) => (g) => {
  const r = makeRng(o.seed ?? 1), n = o.n ?? 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5, R = (1 - Math.abs(t) * 1.1) * 1.5 + 0.6 + r() * 0.4;
    g.sphere(R, { p: [t * 5.2, R * 0.45 + r() * 0.3, (r() - 0.5) * 1.6], c: o.c ?? 0xffffff, c2: o.c2 ?? 0xc3d3f2, seg: o.seg ?? 12, glow: o.glow ?? 0.1 });
  }
};
export { shape, shade, mix };
