// レーサーとカートの立体
import * as THREE from "three";
import { Geo, shade, mix, shape } from "./geo.js";
import { toyMat } from "./materials.js";
import { TAU, clamp, damp, lerp, ease } from "./util.js";
import { charById } from "./characters.js";

const INK = 0x241a2e;
const cache = new Map();
const memo = (k, f) => {
  if (!cache.has(k)) cache.set(k, f());
  return cache.get(k);
};

// 楕円体の表面に部品を貼る
function on(rx, ry, rz, yaw, pitch, lift = 0) {
  const c = Math.cos(pitch);
  const n = [Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c];
  return { p: [n[0] * (rx + lift), n[1] * (ry + lift), n[2] * (rz + lift)], r: [-pitch, yaw, 0], order: "YXZ" };
}
function eyes(g, H, o = {}) {
  const { yaw = 0.36, pitch = 0.02, w = 0.075, h = 0.115, c = INK, shine = true, iris = null, lift = 0.0, tilt = 0 } = o;
  for (const s of [-1, 1]) {
    const q = on(...H, s * yaw, pitch, lift);
    g.group(q, () => {
      g.push({ r: [0, 0, s * tilt] });
      if (o.white) g.sphere(1, { s: [w * 1.5, h * 1.35, 0.035], c: 0xffffff, seg: 14, rough: 0.25 });
      const z = o.white ? 0.014 : 0;
      if (iris) g.sphere(1, { p: [0, 0, z], s: [w * 1.18, h * 1.14, 0.034], c: iris, seg: 14, rough: 0.2 });
      g.sphere(1, { p: [0, 0, z + 0.012], s: [w * (iris && o.slit ? 0.5 : 1), h, 0.034], c, seg: 14, rough: 0.12 });
      if (shine) {
        g.sphere(1, { p: [w * 0.32, h * 0.42, z + 0.042], s: [w * 0.36, h * 0.3, 0.01], c: 0xffffff, seg: 8, glow: 0.7 });
        g.sphere(1, { p: [-w * 0.3, -h * 0.42, z + 0.04], s: [w * 0.17, h * 0.14, 0.008], c: 0xffffff, seg: 6, glow: 0.5 });
      }
      g.pop();
    });
  }
}
function brows(g, H, o = {}) {
  for (const s of [-1, 1]) g.group(on(...H, s * (o.yaw ?? 0.36), o.pitch ?? 0.42, 0.005), () => g.capsule(o.r ?? 0.022, o.len ?? 0.09, { r: [0, 0, Math.PI / 2 + s * (o.tilt ?? -0.2)], c: o.c ?? INK, seg: 6, cap: 3 }));
}
function cheeks(g, H, o = {}) {
  for (const s of [-1, 1]) g.group(on(...H, s * (o.yaw ?? 0.68), o.pitch ?? -0.2, 0.0), () => g.sphere(1, { s: [o.w ?? 0.075, o.h ?? 0.048, 0.02], c: o.c ?? 0xff8f9c, seg: 10, rough: 0.9 }));
}
// にっこり口
function smile(g, p, o = {}) {
  const w = o.w ?? 0.07, c = o.c ?? 0x5a2430;
  if (o.open) {
    g.push({ p });
    g.extrude(shape([[-w, 0], [w, 0], [w * 1.0, -w * 1.5, 0, -w * 1.5], [-w * 1.0, -w * 1.5, -w, 0]]), 0.03, { c: 0x8e2338, curve: 8 });
    g.sphere(w * 0.6, { p: [0, -w * 0.85, 0.01], s: [1, 0.55, 0.3], c: 0xff7f8f, seg: 8 });
    g.pop();
    return;
  }
  if (o.cat) {
    for (const s of [-1, 1]) g.torus(w * 0.5, 0.012, { p: [p[0] + s * w * 0.5, p[1], p[2]], r: [0, 0, Math.PI], arc: Math.PI, c, seg: 8, tube: 5 });
    return;
  }
  g.torus(w, 0.013, { p, r: [0, 0, Math.PI], arc: Math.PI, c, seg: 10, tube: 5 });
}
// 腕（肩から先へ）
function arm(c1, c2, o = {}) {
  const g = new Geo();
  const L = o.len ?? 0.4, r = o.r ?? 0.095;
  g.capsule(r * 1.18, L * 0.46, { p: [0, -L * 0.24, 0], c: c1, seg: 9, cap: 3 });
  g.capsule(r * 0.86, L * 0.5, { p: [0, -L * 0.62, 0], c: c2, seg: 9, cap: 3 });
  g.sphere(r * 1.22, { p: [0, -L * 0.98, 0], c: o.hand ?? c2, seg: 9 });
  return g;
}
// 法被の胴
function happi(g, c, o = {}) {
  const k = o.fat ?? 1;
  g.lathe([[0, -0.32], [0.36 * k, -0.32], [0.39 * k, -0.2], [0.35 * k, 0.05], [0.26 * k, 0.26], [0.16, 0.34], [0, 0.35]], { c, c2: shade(c, -0.18), seg: 16, rough: 0.8 });
  // えり
  for (const s of [-1, 1]) g.tube([[s * 0.17, 0.33, 0.06], [s * 0.13 * k, 0.12, 0.27 * k], [s * 0.05, -0.3, 0.385 * k]], 0.036, { c: o.band ?? 0xffffff, seg: 8, radial: 6 });
  // 帯
  g.torus(0.375 * k, 0.05, { p: [0, -0.14, 0], r: [Math.PI / 2, 0, 0], c: o.obi ?? INK, seg: 18, tube: 6, s: [1, 1, 1.1] });
  // 背中の大紋
  g.group({ p: [0, 0.06, -0.33 * k], r: [0.28, Math.PI, 0] }, () => {
    g.disc(0.15, { c: 0xffffff, seg: 20 });
    g.torus(0.1, 0.02, { p: [0, 0, 0.004], c: o.crest ?? c, seg: 18, tube: 4 });
    g.disc(0.05, { p: [0, 0, 0.012], c: o.crest ?? c, seg: 12 });
  });
}

// それぞれ { body, head, armL, armR, extra } を返す。原点は座る所。顔は +z
const MAKE = {
  kohaku() {
    const fur = 0xf78d2d, wh = 0xfff7ec, dk = 0x51291f;
    const body = new Geo(), head = new Geo(), tail = new Geo();
    happi(body, 0xe5352b, { crest: 0xe5352b, obi: 0x1f2a68 });
    body.sphere(0.2, { p: [0, 0.28, 0.14], s: [1, 0.8, 0.8], c: wh, seg: 10 });
    const H = [0.5, 0.44, 0.45];
    head.sphere(1, { s: H, c: fur, c2: 0xf07a20, seg: 24, rough: 0.7 });
    for (const s of [-1, 1]) {
      head.sphere(0.27, { p: [s * 0.21, -0.14, 0.2], s: [1.05, 0.86, 1.02], c: wh, seg: 14, rough: 0.8 });
      head.group({ p: [s * 0.29, 0.34, -0.02], r: [0, s * 0.2, -s * 0.3] }, () => {
        head.cone(0.2, 0.46, { p: [0, 0.2, 0], s: [1, 1, 0.55], c: fur, seg: 12, rough: 0.7 });
        head.cone(0.105, 0.22, { p: [0, 0.335, 0], s: [1, 1, 0.58], c: dk, seg: 10 });
        head.cone(0.12, 0.3, { p: [0, 0.15, 0.06], s: [1, 1, 0.5], c: 0xffd9c4, seg: 10 });
      });
    }
    head.sphere(0.16, { p: [0, -0.12, 0.4], s: [1.05, 0.78, 1.12], c: wh, seg: 14, rough: 0.8 });
    head.sphere(0.055, { p: [0, -0.055, 0.575], s: [1.2, 0.85, 0.8], c: INK, seg: 10, rough: 0.15 });
    smile(head, [0, -0.15, 0.565], { w: 0.055, cat: true });
    eyes(head, H, { yaw: 0.42, pitch: 0.08, w: 0.07, h: 0.112, lift: -0.004 });
    brows(head, H, { yaw: 0.42, pitch: 0.46, tilt: 0.22, c: dk });
    cheeks(head, H, { yaw: 0.82, pitch: -0.14, c: 0xff9a80 });
    // はちまき
    head.torus(0.485, 0.05, { p: [0, 0.17, -0.015], r: [Math.PI / 2 + 0.16, 0, 0], s: [1, 0.93, 1.25], c: 0xffffff, seg: 26, tube: 6 });
    head.sphere(0.075, { p: [0, 0.095, -0.465], c: 0xffffff, seg: 8 });
    for (const s of [-1, 1]) head.capsule(0.04, 0.17, { p: [s * 0.1, -0.0, -0.5], r: [0.35, 0, s * 0.7], c: 0xffffff, seg: 6, cap: 2 });
    head.disc(0.072, { p: [0, 0.24, 0.452], r: [-0.4, 0, 0], c: 0xe5352b, seg: 14 });
    // しっぽ
    tail.tube([[0, 0, 0], [0, 0.16, -0.3], [0, 0.55, -0.45], [0, 0.92, -0.32]], 0.2, { c: fur, seg: 14, radial: 10, taper: (t) => 0.45 + Math.sin(Math.min(1, t * 1.05) * Math.PI) * 0.95 - t * 0.35, rough: 0.8 });
    tail.sphere(0.17, { p: [0, 0.9, -0.33], s: [0.95, 1.35, 0.95], r: [0.35, 0, 0], c: wh, seg: 12, rough: 0.8 });
    return { body, head, tail, tailP: [0, -0.12, -0.3], armL: arm(0xe5352b, fur, { hand: dk }), armR: arm(0xe5352b, fur, { hand: dk }), H };
  },
  mike() {
    const wh = 0xfffaf2, or = 0xf39a3c, bk = 0x3a2d33;
    const body = new Geo(), head = new Geo(), tail = new Geo();
    happi(body, 0xff7ba5, { crest: 0xff5f8f, obi: 0xffd34d, fat: 0.92 });
    const H = [0.5, 0.43, 0.44];
    head.sphere(1, { s: H, c: wh, seg: 24, rough: 0.7 });
    const patch = (yaw, pitch, th, c) => head.group({ s: H.map((v) => v * 1.012), r: [0, 0, 0] }, () => head.group({ r: [Math.PI / 2 - pitch, yaw, 0], order: "YXZ" }, () => head.dome(1, { theta: th, c, seg: 20, rough: 0.7 })));
    patch(0.95, 0.75, 0.62, or);
    patch(-0.95, 0.8, 0.58, bk);
    patch(3.0, 0.2, 0.6, or);
    for (const s of [-1, 1]) head.group({ p: [s * 0.29, 0.31, 0.0], r: [0, s * 0.25, -s * 0.36] }, () => {
      head.cone(0.18, 0.34, { p: [0, 0.14, 0], s: [1, 1, 0.55], c: s > 0 ? or : bk, seg: 12, rough: 0.7 });
      head.cone(0.105, 0.22, { p: [0, 0.11, 0.055], s: [1, 1, 0.5], c: 0xff9db4, seg: 10 });
    });
    head.sphere(0.1, { p: [-0.062, -0.135, 0.4], s: [1.1, 0.85, 0.8], c: wh, seg: 10 });
    head.sphere(0.1, { p: [0.062, -0.135, 0.4], s: [1.1, 0.85, 0.8], c: wh, seg: 10 });
    head.sphere(0.036, { p: [0, -0.075, 0.468], s: [1.25, 0.85, 0.8], c: 0xff7f95, seg: 8 });
    smile(head, [0, -0.135, 0.487], { w: 0.062, cat: true });
    eyes(head, H, { yaw: 0.44, pitch: 0.06, w: 0.082, h: 0.108, iris: 0x4fc47a, slit: true });
    cheeks(head, H, { yaw: 0.78, pitch: -0.26 });
    for (const s of [-1, 1]) for (const k of [-1, 0, 1]) head.cyl(0.006, 0.006, 0.26, { p: [s * 0.42, -0.12 + k * 0.05, 0.27], r: [0, s * -0.5, Math.PI / 2 + k * 0.16 * s], c: 0xd9ccc4, seg: 4 });
    // 首輪と鈴
    body.torus(0.2, 0.04, { p: [0, 0.33, 0.02], r: [Math.PI / 2, 0, 0], c: 0xe5352b, seg: 16, tube: 6 });
    body.sphere(0.085, { p: [0, 0.27, 0.23], c: 0xffc61a, metal: 0.75, rough: 0.22, seg: 12 });
    body.box(0.09, 0.014, 0.02, { p: [0, 0.255, 0.31], c: INK });
    tail.tube([[0, 0, 0], [0.05, 0.2, -0.28], [0.2, 0.6, -0.3], [0.12, 0.95, -0.2], [-0.08, 1.02, -0.18]], 0.06, { c: wh, seg: 16, radial: 8, rough: 0.8 });
    tail.sphere(0.075, { p: [-0.08, 1.02, -0.18], c: bk, seg: 8 });
    return { body, head, tail, tailP: [0, -0.14, -0.28], armL: arm(0xff7ba5, wh), armR: arm(0xff7ba5, wh), H };
  },
  ginji() {
    const nv = 0x27468c, wh = 0xffffff, yl = 0xffb21f;
    const body = new Geo(), head = new Geo();
    body.sphere(1, { p: [0, -0.02, 0], s: [0.38, 0.4, 0.35], c: nv, seg: 18, rough: 0.5 });
    body.sphere(1, { p: [0, -0.05, 0.06], s: [0.31, 0.36, 0.32], c: wh, seg: 16, rough: 0.6 });
    // 前掛け
    body.box(0.42, 0.34, 0.03, { p: [0, -0.18, 0.37], r: [-0.12, 0, 0], c: 0x1b2f6b });
    body.disc(0.09, { p: [0, -0.15, 0.392], r: [-0.12, 0, 0], c: wh, seg: 14 });
    body.torus(0.365, 0.03, { p: [0, 0.02, 0.01], r: [Math.PI / 2, 0, 0], c: 0xffffff, seg: 18, tube: 5 });
    const H = [0.47, 0.44, 0.44];
    head.sphere(1, { s: H, c: nv, seg: 24, rough: 0.5 });
    for (const s of [-1, 1]) head.sphere(0.3, { p: [s * 0.15, -0.02, 0.185], s: [0.94, 1.02, 0.95], c: wh, seg: 16, rough: 0.6 });
    head.sphere(0.27, { p: [0, -0.18, 0.17], s: [1.15, 0.72, 0.95], c: wh, seg: 14, rough: 0.6 });
    // くちばし
    head.sphere(0.12, { p: [0, -0.06, 0.47], s: [1.1, 0.45, 1.05], c: yl, seg: 12, rough: 0.4 });
    head.sphere(0.1, { p: [0, -0.105, 0.45], s: [1.0, 0.4, 0.9], c: 0xf08c1a, seg: 12, rough: 0.4 });
    eyes(head, H, { yaw: 0.36, pitch: 0.14, w: 0.062, h: 0.098, lift: 0.03 });
    cheeks(head, H, { yaw: 0.62, pitch: -0.14, w: 0.06, h: 0.04 });
    // ねじりはちまき
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU;
      head.capsule(0.05, 0.07, { p: [Math.sin(a) * 0.45, 0.24 + Math.cos(a) * 0.035, Math.cos(a) * 0.42], r: [0.9, a + Math.PI / 2, 0], order: "YXZ", c: i % 2 ? 0x2f86e8 : wh, seg: 7, cap: 3 });
    }
    head.group({ p: [0.16, 0.3, 0.42], r: [0, 0.3, 0] }, () => {
      for (const s of [-1, 1]) head.cone(0.06, 0.2, { p: [s * 0.07, 0.09, 0], r: [0, 0, -s * 0.7], c: s > 0 ? wh : 0x2f86e8, seg: 7 });
      head.sphere(0.06, { c: wh, seg: 8 });
    });
    const fl = () => {
      const g = new Geo();
      g.sphere(1, { p: [0, -0.2, 0], s: [0.075, 0.26, 0.14], c: nv, seg: 12, rough: 0.5 });
      return g;
    };
    return { body, head, armL: fl(), armR: fl(), H };
  },
  gorota() {
    const br = 0xa06c42, dk = 0x4b2f22, cr = 0xf3dfb8;
    const body = new Geo(), head = new Geo(), tail = new Geo();
    body.sphere(1, { p: [0, -0.03, 0], s: [0.44, 0.42, 0.4], c: br, seg: 18, rough: 0.8 });
    body.sphere(1, { p: [0, -0.06, 0.09], s: [0.36, 0.35, 0.35], c: cr, seg: 16, rough: 0.8 });
    body.torus(0.1, 0.018, { p: [0, -0.06, 0.435], c: br, seg: 14, tube: 5 });
    body.torus(0.24, 0.07, { p: [0, 0.31, 0.02], r: [Math.PI / 2 - 0.1, 0, 0], c: 0x3f8f4f, seg: 18, tube: 7, rough: 0.9 });
    body.capsule(0.06, 0.18, { p: [0.17, 0.2, 0.25], r: [-0.5, 0, 0.3], c: 0x3f8f4f, seg: 7, cap: 3 });
    const H = [0.52, 0.43, 0.44];
    head.sphere(1, { s: H, c: br, seg: 24, rough: 0.8 });
    for (const s of [-1, 1]) {
      head.sphere(0.17, { p: [s * 0.2, 0.0, 0.315], s: [1.08, 0.95, 0.75], r: [0, 0, s * 0.5], c: dk, seg: 14, rough: 0.8 });
      head.sphere(0.13, { p: [s * 0.35, 0.33, -0.02], s: [1, 1, 0.6], c: dk, seg: 12 });
      head.sphere(0.075, { p: [s * 0.35, 0.33, 0.045], s: [1, 1, 0.5], c: cr, seg: 10 });
    }
    head.sphere(0.2, { p: [0, -0.13, 0.33], s: [1.1, 0.75, 1], c: cr, seg: 14, rough: 0.8 });
    head.sphere(0.06, { p: [0, -0.055, 0.53], s: [1.25, 0.85, 0.8], c: INK, seg: 10, rough: 0.15 });
    smile(head, [0, -0.14, 0.525], { w: 0.075 });
    eyes(head, H, { yaw: 0.42, pitch: 0.03, w: 0.058, h: 0.085, lift: 0.045, white: false });
    // すげ笠
    head.group({ p: [0, 0.3, -0.06], r: [-0.16, 0, 0] }, () => {
      head.lathe([[0.74, -0.03], [0.72, 0.0], [0.42, 0.16], [0.08, 0.32], [0, 0.33]], { c: 0xf0c878, c2: 0xcf9a4a, seg: 24, rough: 0.9 });
      head.lathe([[0, 0.27], [0.4, 0.12], [0.73, -0.035]], { c: 0xa8763a, seg: 24 });
      for (const [R, y] of [[0.6, 0.066], [0.42, 0.166], [0.24, 0.252]]) head.torus(R, 0.012, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c: 0xa8763a, seg: 24, tube: 4 });
      head.sphere(0.05, { p: [0, 0.34, 0], c: 0xe5352b, seg: 8 });
    });
    tail.tube([[0, 0, 0], [0, 0.1, -0.28], [0, 0.42, -0.42], [0, 0.66, -0.34]], 0.17, { c: br, seg: 12, radial: 9, taper: (t) => 0.6 + Math.sin(t * Math.PI) * 0.7, rough: 0.9 });
    tail.sphere(0.13, { p: [0, 0.64, -0.36], c: dk, seg: 10 });
    return { body, head, tail, tailP: [0, -0.16, -0.32], armL: arm(br, dk, { r: 0.105 }), armR: arm(br, dk, { r: 0.105 }), H };
  },
  gen() {
    const sk = 0xec5140, hr = 0x2c2350, ye = 0xffd23a;
    const body = new Geo(), head = new Geo();
    body.sphere(1, { p: [0, 0.03, 0], s: [0.35, 0.36, 0.3], c: sk, seg: 18, rough: 0.6 });
    body.lathe([[0, -0.34], [0.37, -0.34], [0.39, -0.2], [0.35, -0.04], [0, -0.04]], { c: ye, seg: 18, rough: 0.8 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      body.cone(0.05, 0.2, { p: [Math.sin(a) * 0.385, -0.17, Math.cos(a) * 0.385], r: [i % 2 ? 0.0 : Math.PI, a, 0], s: [1, 1, 0.3], c: INK, seg: 6 });
    }
    body.tube([[-0.27, 0.27, 0.1], [0.0, 0.05, 0.31], [0.25, -0.12, 0.27]], 0.055, { c: ye, seg: 8, radial: 6 });
    body.tube([[-0.27, 0.27, -0.06], [0.0, 0.05, -0.31], [0.25, -0.12, -0.24]], 0.055, { c: ye, seg: 8, radial: 6 });
    const H = [0.47, 0.44, 0.44];
    head.sphere(1, { s: H, c: sk, seg: 24, rough: 0.55 });
    // 髪
    head.group({ s: H.map((v) => v * 1.05), r: [-0.32, 0, 0] }, () => head.dome(1, { theta: 1.32, c: hr, seg: 24, rough: 0.8 }));
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * TAU, back = Math.cos(a) < 0.2;
      const pit = back ? 0.05 : 0.62;
      const q = on(H[0] * 1.02, H[1] * 1.02, H[2] * 1.02, a, pit);
      head.sphere(back ? 0.15 : 0.11, { p: q.p, c: hr, seg: 9, rough: 0.8 });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.3;
      head.sphere(0.15, { p: [Math.sin(a) * 0.24, 0.39, Math.cos(a) * 0.2 - 0.08], c: hr, seg: 9, rough: 0.8 });
    }
    // 角
    for (const s of [-1, 1]) {
      head.group({ p: [s * 0.2, 0.42, 0.13], r: [0.22, 0, -s * 0.24] }, () => {
        head.cone(0.095, 0.32, { p: [0, 0.12, 0], c: 0xfff0b0, c2: ye, seg: 12, rough: 0.35 });
        head.torus(0.086, 0.014, { p: [0, 0.04, 0], r: [Math.PI / 2, 0, 0], c: 0xe0a21c, seg: 12, tube: 4 });
      });
      head.cone(0.09, 0.22, { p: [s * 0.5, -0.02, 0], r: [0, 0, -s * 1.3], c: sk, seg: 9 });
    }
    head.sphere(0.055, { p: [0, -0.075, 0.44], c: shade(sk, -0.16), seg: 8 });
    smile(head, [0, -0.17, 0.4], { w: 0.1, open: true });
    for (const s of [-1, 1]) head.cone(0.026, 0.07, { p: [s * 0.062, -0.195, 0.43], r: [Math.PI, 0, 0], c: 0xffffff, seg: 6 });
    eyes(head, H, { yaw: 0.4, pitch: 0.06, w: 0.058, h: 0.085, white: true, tilt: 0.1 });
    brows(head, H, { yaw: 0.42, pitch: 0.42, tilt: 0.42, r: 0.036, len: 0.13, c: hr });
    return { body, head, armL: arm(sk, sk), armR: arm(sk, sk), H };
  },
  kapa() {
    const gr = 0x72d068, dk = 0x2c7a56, be = 0xffd24a;
    const body = new Geo(), head = new Geo();
    body.sphere(1, { p: [0, -0.02, 0], s: [0.35, 0.38, 0.32], c: gr, seg: 18, rough: 0.45 });
    body.sphere(1, { p: [0, -0.05, 0.07], s: [0.28, 0.33, 0.28], c: 0xe9f8c9, seg: 16, rough: 0.5 });
    // 背中の甲ら
    body.group({ p: [0, -0.02, -0.22], r: [-0.12, 0, 0] }, () => {
      body.sphere(1, { s: [0.42, 0.45, 0.24], c: dk, c2: 0x1f5c41, seg: 18, rough: 0.4 });
      body.torus(0.42, 0.045, { s: [1, 1.07, 1], c: 0xe9dca0, seg: 20, tube: 6 });
      for (const [x, y] of [[0, 0], [0.2, 0.16], [-0.2, 0.16], [0.2, -0.16], [-0.2, -0.16], [0, 0.28], [0, -0.28]]) {
        const z = -0.24 * Math.sqrt(Math.max(0, 1 - (x / 0.42) ** 2 - (y / 0.45) ** 2)) - 0.004;
        body.cyl(0.075, 0.095, 0.03, { p: [x, y, z], r: [Math.PI / 2 - y * 0.8, 0, x * 1.2], c: 0x46a374, seg: 6 });
      }
    });
    body.torus(0.22, 0.06, { p: [0, 0.32, 0.02], r: [Math.PI / 2 - 0.1, 0, 0], c: 0x19b5b0, seg: 18, tube: 7, rough: 0.9 });
    const H = [0.48, 0.43, 0.43];
    head.sphere(1, { s: H, c: gr, c2: 0x5cc060, seg: 24, rough: 0.45 });
    // 葉っぱのような髪
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU;
      head.group({ r: [0, a, 0] }, () => head.group({ p: [0, 0.315, 0.27], r: [0.78, 0, 0] }, () => head.sphere(1, { p: [0, -0.02, 0.1], s: [0.1, 0.035, 0.2], c: i % 2 ? dk : 0x35906a, seg: 10, rough: 0.6 })));
    }
    // お皿
    head.lathe([[0, 0.36], [0.2, 0.36], [0.29, 0.44], [0.27, 0.455], [0.19, 0.395], [0, 0.39]], { c: 0xffffff, seg: 24, rough: 0.2 });
    head.disc(0.225, { p: [0, 0.425, 0], r: [-Math.PI / 2, 0, 0], c: 0x5fd4ff, seg: 22, rough: 0.05, glow: 0.25 });
    // くちばし
    head.sphere(1, { p: [0, -0.1, 0.4], s: [0.19, 0.075, 0.17], c: be, seg: 16, rough: 0.4 });
    head.sphere(1, { p: [0, -0.15, 0.385], s: [0.16, 0.06, 0.14], c: 0xf2b32a, seg: 14, rough: 0.4 });
    for (const s of [-1, 1]) head.sphere(0.014, { p: [s * 0.045, -0.05, 0.535], c: 0xb37d14, seg: 5 });
    eyes(head, H, { yaw: 0.44, pitch: 0.1, w: 0.068, h: 0.1 });
    cheeks(head, H, { yaw: 0.8, pitch: -0.14, c: 0xffa07a });
    return { body, head, armL: arm(gr, gr), armR: arm(gr, gr), H };
  },
  daigo() {
    const fu = 0x6b4636, lt = 0xe9c9a0, pu = 0x6a3fb5;
    const body = new Geo(), head = new Geo();
    body.sphere(1, { p: [0, 0.02, 0], s: [0.52, 0.48, 0.45], c: fu, seg: 20, rough: 0.8 });
    body.sphere(1, { p: [0, 0.0, 0.1], s: [0.4, 0.4, 0.38], c: lt, seg: 16, rough: 0.8 });
    // 綱
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU, k = 1 + 0.35 * Math.max(0, -Math.cos(a));
      body.sphere(0.085 * k, { p: [Math.sin(a) * 0.5, -0.2, Math.cos(a) * 0.45], c: i % 2 ? 0xffffff : 0xefe6d2, seg: 9 });
    }
    for (const x of [-0.24, 0, 0.24]) {
      const z = 0.5 - Math.abs(x) * 0.25;
      body.box(0.1, 0.13, 0.012, { p: [x, -0.33, z + 0.02], c: 0xffffff });
      body.box(0.1, 0.13, 0.012, { p: [x + 0.05, -0.43, z + 0.02], c: 0xffffff });
    }
    // 紫の羽織
    for (const s of [-1, 1]) body.sphere(1, { p: [s * 0.27, 0.1, -0.05], s: [0.3, 0.42, 0.42], c: pu, seg: 14, rough: 0.8 });
    const H = [0.52, 0.47, 0.47];
    head.sphere(1, { s: H, c: fu, seg: 24, rough: 0.8 });
    for (const s of [-1, 1]) {
      head.sphere(0.155, { p: [s * 0.37, 0.36, -0.02], s: [1, 1, 0.62], c: fu, seg: 14 });
      head.sphere(0.09, { p: [s * 0.37, 0.36, 0.06], s: [1, 1, 0.5], c: lt, seg: 10 });
    }
    head.sphere(0.23, { p: [0, -0.13, 0.34], s: [1.12, 0.82, 0.95], c: lt, seg: 16, rough: 0.8 });
    head.sphere(0.078, { p: [0, -0.03, 0.545], s: [1.3, 0.85, 0.8], c: INK, seg: 10, rough: 0.15 });
    smile(head, [0, -0.15, 0.55], { w: 0.07 });
    eyes(head, H, { yaw: 0.4, pitch: 0.12, w: 0.052, h: 0.072 });
    brows(head, H, { yaw: 0.4, pitch: 0.4, tilt: 0.3, r: 0.034, len: 0.11 });
    // まげ
    head.sphere(1, { p: [0, 0.47, -0.05], s: [0.13, 0.075, 0.2], c: INK, seg: 12, rough: 0.35 });
    head.sphere(1, { p: [0, 0.55, 0.05], s: [0.09, 0.055, 0.14], c: INK, seg: 12, rough: 0.35 });
    return { body, head, armL: arm(pu, fu, { r: 0.125, len: 0.44 }), armR: arm(pu, fu, { r: 0.125, len: 0.44 }), H, size: 1.13 };
  },
  bit() {
    const wo = 0x9c6638, iv = 0xf3e6c6, br = 0xd9a441, cy = 0x5cf2ff;
    const body = new Geo(), head = new Geo(), key = new Geo();
    body.lathe([[0, -0.34], [0.3, -0.34], [0.37, -0.1], [0.36, 0.14], [0.27, 0.3], [0, 0.3]], { c: wo, c2: 0x7a4c28, seg: 16, rough: 0.55 });
    for (const y of [-0.22, 0.12]) body.torus(y < 0 ? 0.35 : 0.365, 0.028, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c: br, metal: 0.8, rough: 0.28, seg: 20, tube: 6 });
    body.disc(0.12, { p: [0, -0.04, 0.378], c: iv, seg: 18 });
    for (let i = 0; i < 8; i++) body.box(0.035, 0.06, 0.02, { p: [Math.sin((i / 8) * TAU) * 0.1, -0.04 + Math.cos((i / 8) * TAU) * 0.1, 0.385], r: [0, 0, (-i / 8) * TAU], c: 0xe5352b });
    body.disc(0.06, { p: [0, -0.04, 0.39], c: 0xe5352b, seg: 12 });
    body.cyl(0.12, 0.16, 0.12, { p: [0, 0.34, 0], c: br, metal: 0.8, rough: 0.28, seg: 12 });
    const H = [0.45, 0.4, 0.4];
    head.rbox(0.92, 0.76, 0.76, 0.2, { c: iv, c2: 0xdcc797, rough: 0.35 });
    head.rbox(0.7, 0.46, 0.1, 0.05, { p: [0, 0.01, 0.36], c: 0x1b2440, rough: 0.12 });
    head.rbox(0.78, 0.54, 0.06, 0.03, { p: [0, 0.01, 0.345], c: br, metal: 0.8, rough: 0.28 });
    for (const s of [-1, 1]) {
      head.sphere(1, { p: [s * 0.165, 0.045, 0.408], s: [0.07, 0.1, 0.016], c: cy, glow: 1.6, seg: 14 });
      head.cyl(0.13, 0.13, 0.12, { p: [s * 0.48, 0, 0], r: [0, 0, Math.PI / 2], c: br, metal: 0.8, rough: 0.28, seg: 14 });
      head.cyl(0.07, 0.07, 0.15, { p: [s * 0.5, 0, 0], r: [0, 0, Math.PI / 2], c: 0xe5352b, seg: 12 });
    }
    head.torus(0.07, 0.014, { p: [0, -0.1, 0.415], r: [0, 0, Math.PI], arc: Math.PI, c: cy, glow: 1.4, seg: 10, tube: 5 });
    head.cyl(0.02, 0.028, 0.26, { p: [0, 0.48, 0], c: br, metal: 0.8, rough: 0.28, seg: 8 });
    head.sphere(0.075, { p: [0, 0.64, 0], c: 0xff4a3a, glow: 0.7, seg: 12 });
    head.rbox(0.5, 0.06, 0.5, 0.03, { p: [0, 0.38, 0], c: wo });
    // 背中のねじ
    key.cyl(0.035, 0.035, 0.26, { p: [0, 0, -0.1], r: [Math.PI / 2, 0, 0], c: br, metal: 0.8, rough: 0.28, seg: 8 });
    for (const s of [-1, 1]) key.torus(0.12, 0.034, { p: [s * 0.13, 0, -0.25], c: br, metal: 0.8, rough: 0.28, seg: 16, tube: 6 });
    return { body, head, key, keyP: [0, 0.02, -0.36], armL: arm(br, wo, { hand: iv }), armR: arm(br, wo, { hand: iv }), H };
  },
  omochi() {
    const wh = 0xfffaf0;
    const body = new Geo(), head = new Geo();
    body.sphere(1, { p: [0, -0.1, 0], s: [0.52, 0.3, 0.48], c: wh, c2: 0xefdcc6, seg: 24, rough: 0.5 });
    const H = [0.47, 0.35, 0.43];
    head.sphere(1, { p: [0, 0, 0], s: H, c: wh, c2: 0xf4e4d0, seg: 24, rough: 0.5 });
    eyes(head, H, { yaw: 0.42, pitch: 0.06, w: 0.052, h: 0.078 });
    cheeks(head, H, { yaw: 0.72, pitch: -0.12, w: 0.085, h: 0.05 });
    smile(head, [0, -0.045, 0.43], { w: 0.052, cat: true });
    // みかん
    head.sphere(1, { p: [0, 0.45, 0], s: [0.225, 0.18, 0.225], c: 0xff9a2a, c2: 0xf07d10, seg: 18, rough: 0.35 });
    head.sphere(0.035, { p: [0, 0.625, 0], c: 0x4f8f3a, seg: 7 });
    for (const [a, l] of [[0.4, 1], [2.6, 0.85]]) head.group({ p: [0, 0.63, 0], r: [0, a, 0] }, () => head.sphere(1, { p: [0.14, 0.03, 0], r: [0, 0, 0.35], s: [0.15 * l, 0.02, 0.075], c: 0x69b84a, seg: 10 }));
    // 紅白の飾り
    body.torus(0.45, 0.035, { p: [0, 0.1, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.93, 1], c: 0xe5352b, seg: 24, tube: 6 });
    for (const s of [-1, 1]) {
      body.torus(0.075, 0.026, { p: [s * 0.085, 0.09, 0.45], r: [0, s * 0.3, s * 0.4], c: 0xe5352b, seg: 12, tube: 5 });
      body.capsule(0.024, 0.1, { p: [s * 0.055, 0.0, 0.47], r: [0, 0, s * 0.4], c: 0xffffff, seg: 6, cap: 2 });
    }
    body.sphere(0.045, { p: [0, 0.09, 0.465], c: 0xffc61a, seg: 8 });
    const st = () => {
      const g = new Geo();
      g.capsule(0.085, 0.16, { p: [0, -0.16, 0], c: wh, seg: 9, cap: 4 });
      return g;
    };
    return { body, head, armL: st(), armR: st(), H, headY: 0.42, squishy: true };
  },
  hane() {
    const pk = 0xffc4d8, wh = 0xffffff, aq = 0x53c7f0;
    const body = new Geo(), head = new Geo(), tail = new Geo();
    happi(body, aq, { crest: 0xffc61a, obi: 0xff7ba5, fat: 0.94 });
    const H = [0.47, 0.43, 0.43];
    head.sphere(1, { s: H, c: pk, seg: 24, rough: 0.75 });
    for (const s of [-1, 1]) head.sphere(0.13, { p: [s * 0.075, -0.14, 0.35], s: [1.1, 0.85, 0.9], c: wh, seg: 12, rough: 0.8 });
    // 長い耳（片方は折れている）
    const ear = (s, bend) => head.group({ p: [s * 0.19, 0.34, -0.03], r: [-0.08, s * 0.12, -s * 0.16] }, () => {
      head.capsule(0.105, 0.42, { p: [0, 0.26, 0], s: [1, 1, 0.62], c: pk, seg: 12, cap: 5, rough: 0.75 });
      head.capsule(0.058, 0.36, { p: [0, 0.25, 0.048], s: [1, 1, 0.5], c: 0xff8fb2, seg: 10, cap: 4 });
      head.group({ p: [0, 0.52, 0], r: [0, 0, bend] }, () => {
        head.capsule(0.1, 0.26, { p: [0, 0.17, 0], s: [1, 1, 0.62], c: pk, seg: 12, cap: 5, rough: 0.75 });
        head.capsule(0.055, 0.2, { p: [0, 0.16, 0.048], s: [1, 1, 0.5], c: 0xff8fb2, seg: 10, cap: 4 });
      });
    });
    ear(1, -0.1);
    ear(-1, 1.75);
    head.sphere(0.04, { p: [0, -0.07, 0.445], s: [1.2, 0.85, 0.8], c: 0xff5f8f, seg: 9 });
    smile(head, [0, -0.13, 0.455], { w: 0.056, cat: true });
    head.box(0.062, 0.06, 0.02, { p: [0, -0.185, 0.43], c: wh });
    eyes(head, H, { yaw: 0.42, pitch: 0.05, w: 0.07, h: 0.112, c: 0x6b1f3c, iris: 0x93294f });
    cheeks(head, H, { yaw: 0.76, pitch: -0.2, c: 0xff7f9f });
    // 花かざり
    head.group({ p: [0.33, 0.3, 0.2], r: [-0.4, 0.8, 0] }, () => {
      for (let i = 0; i < 5; i++) head.sphere(0.055, { p: [Math.cos((i / 5) * TAU) * 0.062, Math.sin((i / 5) * TAU) * 0.062, 0], s: [1, 1, 0.5], c: 0xffe14a, seg: 8 });
      head.sphere(0.036, { p: [0, 0, 0.02], c: 0xff8a2a, seg: 7 });
    });
    tail.sphere(0.15, { p: [0, 0.05, -0.12], c: wh, seg: 12, rough: 0.9 });
    return { body, head, tail, tailP: [0, -0.16, -0.3], armL: arm(aq, pk), armR: arm(aq, pk), H };
  },
};

// ---------- カート ----------
function wheelGeo(r, w, hub, o = {}) {
  const g = new Geo();
  g.lathe([[r * 0.55, -w / 2], [r * 0.86, -w / 2], [r, -w * 0.3], [r, w * 0.3], [r * 0.86, w / 2], [r * 0.55, w / 2]], { r: [0, 0, Math.PI / 2], c: 0x2a2838, seg: 20, rough: 0.85 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    g.box(w * 0.66, 0.018, 0.05, { p: [0, Math.cos(a) * r, Math.sin(a) * r], r: [a, 0, 0], c: 0x17151f, rough: 0.9 });
  }
  for (const s of [-1, 1]) {
    g.cyl(r * 0.6, r * 0.6, 0.03, { p: [s * w * 0.42, 0, 0], r: [0, 0, Math.PI / 2], c: hub, metal: o.metal ?? 0.3, rough: 0.3, seg: 18 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      g.box(0.03, r * 0.42, 0.07, { p: [s * w * 0.46, Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32], r: [a, 0, 0], c: shade(hub, 0.35), rough: 0.35 });
    }
    g.sphere(r * 0.17, { p: [s * w * 0.46, 0, 0], s: [0.6, 1, 1], c: 0xffc61a, metal: 0.6, rough: 0.25, seg: 10 });
  }
  return g;
}
const steering = (g, z = 0.34, y = 0.42) => {
  g.cyl(0.028, 0.028, 0.34, { p: [0, y - 0.1, z + 0.08], r: [0.95, 0, 0], c: 0x3a3a4e, seg: 7 });
  g.group({ p: [0, y, z], r: [-0.62, 0, 0] }, () => {
    g.torus(0.165, 0.032, { c: 0x2a2838, seg: 18, tube: 7, rough: 0.6 });
    g.sphere(0.055, { s: [1, 1, 0.5], c: 0xffc61a, seg: 9 });
    g.box(0.3, 0.035, 0.02, { c: 0x4a4a60 });
  });
};
const seat = (g, c) => {
  g.rbox(0.74, 0.6, 0.18, 0.08, { p: [0, 0.32, -0.5], r: [-0.18, 0, 0], c, rough: 0.7 });
  g.rbox(0.78, 0.16, 0.7, 0.07, { p: [0, 0.04, -0.16], c, rough: 0.7 });
};
const pipe = (g, x, y, z, o = {}) => {
  g.tube([[x * 0.6, y - 0.12, z + 0.35], [x, y - 0.08, z + 0.15], [x, y, z - 0.08]], 0.068, { c: 0xdfe4ee, metal: 0.9, rough: 0.18, seg: 8, radial: 9 });
  g.cyl(0.1, 0.085, 0.16, { p: [x, y + 0.025, z - 0.12], r: [-Math.PI / 2 + 0.25, 0, 0], c: 0xc9cfdd, metal: 0.9, rough: 0.2, seg: 12 });
  g.disc(0.07, { p: [x, y + 0.045, z - 0.202], r: [0.25, Math.PI, 0], c: 0x1a1822, seg: 12 });
  void o;
};
const crest = (g, p, r, c1, c2, s = 0.14) => {
  g.group({ p, r }, () => {
    g.cyl(s, s, 0.025, { r: [Math.PI / 2, 0, 0], c: c1, seg: 20, rough: 0.3 });
    g.torus(s * 0.72, s * 0.12, { p: [0, 0, 0.015], c: c2, seg: 20, tube: 5 });
    for (let i = 0; i < 3; i++) g.sphere(s * 0.26, { p: [Math.cos((i / 3) * TAU + 0.52) * s * 0.32, Math.sin((i / 3) * TAU + 0.52) * s * 0.32, 0.014], s: [1, 1, 0.3], c: c2, seg: 9 });
  });
};
// 原点は地面。戻り値: geo, 車輪の位置, 排気の位置, 座席の高さ
const KART = {
  hayate(m, s, a) {
    const g = new Geo();
    g.rbox(0.92, 0.17, 1.9, 0.07, { p: [0, 0.27, 0.0], c: 0x34324a, rough: 0.5 });
    // 鼻先
    g.sphere(1, { p: [0, 0.38, 0.78], s: [0.44, 0.2, 0.58], c: m, seg: 22, rough: 0.22 });
    g.sphere(1, { p: [0, 0.42, 0.66], s: [0.17, 0.205, 0.66], c: s, seg: 18, rough: 0.22 });
    g.capsule(0.095, 0.9, { p: [0, 0.27, 1.22], r: [0, 0, Math.PI / 2], c: s, seg: 12, cap: 5, rough: 0.25 });
    g.capsule(0.05, 0.94, { p: [0, 0.27, 1.27], r: [0, 0, Math.PI / 2], c: a, seg: 10, cap: 4, rough: 0.3 });
    // 横の箱
    for (const x of [-1, 1]) {
      g.sphere(1, { p: [x * 0.52, 0.4, -0.02], s: [0.2, 0.19, 0.55], c: m, seg: 18, rough: 0.22 });
      g.sphere(1, { p: [x * 0.6, 0.41, -0.02], s: [0.135, 0.075, 0.5], c: s, seg: 16, rough: 0.25 });
      g.sphere(0.075, { p: [x * 0.27, 0.47, 1.14], s: [1, 1, 0.6], c: 0xfff6c8, glow: 0.9, seg: 12 });
      g.box(0.07, 0.07, 0.16, { p: [x * 0.36, 0.34, 0.72], c: 0x5a5a72 });
    }
    // エンジン
    g.rbox(0.66, 0.34, 0.42, 0.08, { p: [0, 0.46, -0.84], c: 0x4a4a62, rough: 0.4 });
    for (let i = 0; i < 4; i++) g.box(0.7, 0.028, 0.3, { p: [0, 0.4 + i * 0.075, -0.92], c: 0x8a8ea6, metal: 0.7, rough: 0.3 });
    g.rbox(0.5, 0.1, 0.34, 0.05, { p: [0, 0.68, -0.8], c: a, rough: 0.3 });
    pipe(g, 0.3, 0.6, -1.06);
    pipe(g, -0.3, 0.6, -1.06);
    g.push({ p: [0, 0.4, 0] });
    seat(g, shade(m, -0.35));
    steering(g);
    g.pop();
    crest(g, [0, 0.565, 0.93], [-1.12, 0, 0], s, m, 0.12);
    return { geo: g, wf: [0.66, 0.29, 0.78, 0.29, 0.25], wr: [0.7, 0.34, -0.74, 0.34, 0.33], ex: [[0.3, 0.64, -1.28], [-0.3, 0.64, -1.28]], seatY: 0.56, seatZ: -0.14, hub: s };
  },
  korori(m, s, a) {
    const g = new Geo();
    g.sphere(1, { p: [0, 0.4, 0.05], s: [0.66, 0.34, 1.12], c: m, seg: 26, rough: 0.18 });
    g.sphere(1, { p: [0, 0.36, 0.05], s: [0.675, 0.13, 1.14], c: s, seg: 26, rough: 0.2 });
    g.lathe([[0.46, 0], [0.52, 0.05], [0.46, 0.1]], { p: [0, 0.62, -0.12], s: [1, 1, 1.2], c: a, seg: 24, rough: 0.3 });
    g.sphere(1, { p: [0, 0.63, -0.12], s: [0.45, 0.06, 0.55], c: 0x33304a, seg: 18 });
    for (const x of [-1, 1]) {
      for (const z of [0.74, -0.7]) g.sphere(1, { p: [x * 0.65, 0.4, z], s: [0.29, 0.3, 0.42], c: s, seg: 16, rough: 0.2 });
      g.sphere(0.125, { p: [x * 0.3, 0.5, 0.99], s: [1, 1, 0.55], c: 0xfff6c8, glow: 0.9, seg: 14 });
      g.torus(0.125, 0.024, { p: [x * 0.3, 0.5, 1.0], r: [0, x * 0.25, 0], c: a, metal: 0.5, rough: 0.25, seg: 18, tube: 6 });
    }
    g.torus(0.1, 0.018, { p: [0, 0.4, 1.165], r: [0, 0, Math.PI], arc: Math.PI, c: 0x33304a, seg: 12, tube: 5 });
    g.push({ p: [0, 0.4, 0] });
    seat(g, a);
    steering(g, 0.36, 0.44);
    g.pop();
    // 後ろの丸いエンジン
    g.sphere(0.3, { p: [0, 0.55, -0.9], s: [1.2, 0.9, 0.9], c: s, seg: 18, rough: 0.2 });
    pipe(g, 0.24, 0.58, -1.1);
    pipe(g, -0.24, 0.58, -1.1);
    crest(g, [0, 0.76, 0.52], [-1.05, 0, 0], s, m, 0.13);
    return { geo: g, wf: [0.64, 0.27, 0.74, 0.27, 0.26], wr: [0.66, 0.29, -0.7, 0.29, 0.3], ex: [[0.24, 0.62, -1.32], [-0.24, 0.62, -1.32]], seatY: 0.58, seatZ: -0.14, hub: a };
  },
  raiden(m, s, a) {
    const g = new Geo();
    g.rbox(0.86, 0.22, 2.0, 0.08, { p: [0, 0.33, 0.02], c: 0x302e44, rough: 0.5 });
    // 角ばった前
    g.rbox(0.7, 0.36, 0.95, 0.13, { p: [0, 0.46, 0.7], r: [0.1, 0, 0], c: m, rough: 0.22 });
    g.rbox(0.2, 0.05, 0.96, 0.02, { p: [0.2, 0.65, 0.7], r: [0.1, 0, 0], c: a, rough: 0.3 });
    g.rbox(0.2, 0.05, 0.96, 0.02, { p: [-0.2, 0.65, 0.7], r: [0.1, 0, 0], c: a, rough: 0.3 });
    g.rbox(0.6, 0.26, 0.1, 0.04, { p: [0, 0.45, 1.19], c: 0xcfd5e2, metal: 0.8, rough: 0.2 });
    for (let i = -2; i <= 2; i++) g.box(0.035, 0.22, 0.04, { p: [i * 0.11, 0.45, 1.25], c: 0x2a2838 });
    g.rbox(1.24, 0.16, 0.18, 0.07, { p: [0, 0.27, 1.26], c: 0xd6dbe7, metal: 0.8, rough: 0.2 });
    for (const x of [-1, 1]) {
      g.sphere(0.1, { p: [x * 0.44, 0.54, 1.1], c: 0xfff6c8, glow: 0.9, seg: 12 });
      g.rbox(0.24, 0.28, 0.85, 0.09, { p: [x * 0.52, 0.42, -0.1], c: m, rough: 0.22 });
      g.rbox(0.26, 0.08, 0.7, 0.03, { p: [x * 0.53, 0.44, -0.1], c: s, rough: 0.3 });
      // 縦の排気
      for (let i = 0; i < 2; i++) g.tube([[x * 0.3, 0.6, -0.72 - i * 0.2], [x * 0.52, 0.72, -0.8 - i * 0.2], [x * 0.58, 1.0, -0.98 - i * 0.2]], 0.07, { c: 0xe3e8f2, metal: 0.9, rough: 0.15, seg: 9, radial: 9 });
    }
    // 大きなエンジン
    g.rbox(0.62, 0.4, 0.62, 0.08, { p: [0, 0.62, -0.82], c: 0x4a4a62, rough: 0.35 });
    for (let i = 0; i < 3; i++) for (const x of [-1, 1]) g.cyl(0.075, 0.075, 0.22, { p: [x * 0.17, 0.88, -0.62 - i * 0.2], r: [0, 0, -x * 0.35], c: 0xd6dbe7, metal: 0.85, rough: 0.2, seg: 10 });
    g.rbox(0.3, 0.2, 0.6, 0.06, { p: [0, 0.98, -0.82], c: a, rough: 0.25 });
    g.push({ p: [0, 0.43, 0] });
    seat(g, shade(s, -0.1));
    steering(g, 0.34, 0.42);
    g.pop();
    crest(g, [0, 0.7, 0.86], [-1.45, 0, 0], s, m, 0.13);
    return { geo: g, wf: [0.67, 0.29, 0.82, 0.29, 0.27], wr: [0.74, 0.42, -0.74, 0.42, 0.42], ex: [[0.6, 1.02, -1.08], [-0.6, 1.02, -1.08]], seatY: 0.6, seatZ: -0.12, hub: 0xd6dbe7 };
  },
  tsubame(m, s, a) {
    const g = new Geo();
    // 細長い胴
    g.sphere(1, { p: [0, 0.38, 0.12], s: [0.4, 0.23, 1.38], c: m, seg: 24, rough: 0.18 });
    g.sphere(1, { p: [0, 0.41, 0.42], s: [0.13, 0.225, 1.08], c: s, seg: 18, rough: 0.2 });
    g.sphere(1, { p: [0, 0.42, -0.62], s: [0.46, 0.22, 0.5], c: m, seg: 20, rough: 0.2 });
    // 前の翼
    const w = shape([[-0.95, -0.02], [-0.72, 0.2], [0, 0.42], [0.72, 0.2], [0.95, -0.02], [0.6, 0.0], [0, 0.12], [-0.6, 0.0]]);
    g.extrude(w, 0.05, { p: [0, 0.24, 1.0], r: [Math.PI / 2, 0, 0], c: s, bevel: 0.012, rough: 0.25 });
    for (const x of [-1, 1]) {
      g.rbox(0.05, 0.2, 0.32, 0.02, { p: [x * 0.86, 0.3, 1.06], c: a, rough: 0.3 });
      g.sphere(0.065, { p: [x * 0.2, 0.46, 1.2], c: 0xfff6c8, glow: 0.9, seg: 10 });
      g.sphere(1, { p: [x * 0.47, 0.4, -0.1], s: [0.15, 0.15, 0.62], c: s, seg: 16, rough: 0.22 });
      // つばめの尾
      g.extrude(shape([[0, 0], [0.12, 0.62], [0.32, 0.86], [0.34, 0.6], [0.3, 0]]), 0.05, { p: [x * 0.36, 0.56, -1.22], r: [0, -Math.PI / 2 + x * 0.16, 0], c: m, bevel: 0.012, rough: 0.2 });
    }
    g.rbox(0.98, 0.05, 0.28, 0.02, { p: [0, 1.17, -1.4], r: [-0.12, 0, 0], c: a, rough: 0.25 });
    g.rbox(0.5, 0.26, 0.36, 0.08, { p: [0, 0.5, -0.92], c: 0x4a4a62, rough: 0.4 });
    pipe(g, 0.18, 0.56, -1.1);
    pipe(g, -0.18, 0.56, -1.1);
    g.push({ p: [0, 0.4, 0] });
    seat(g, shade(a, -0.05));
    steering(g, 0.36, 0.42);
    g.pop();
    crest(g, [0, 0.635, 0.72], [-1.32, 0, 0], s, m, 0.11);
    return { geo: g, wf: [0.68, 0.28, 0.76, 0.28, 0.23], wr: [0.72, 0.33, -0.76, 0.33, 0.32], ex: [[0.18, 0.6, -1.32], [-0.18, 0.6, -1.32]], seatY: 0.54, seatZ: -0.14, hub: a };
  },
};

// 和傘（大ジャンプで開く）
export const umbrellaGeo = () =>
  memo("umb", () => {
    const g = new Geo();
    const n = 16, R = 1.45, rib = 0.62;
    const geo = new THREE.BufferGeometry(), pos = [], idx = [], col = [];
    const cA = new THREE.Color(0xe5352b), cB = new THREE.Color(0xffffff), cC = new THREE.Color(0xffc61a);
    const rings = [0, 0.3, 0.52, 0.56, 0.78, 0.82, 1];
    for (let j = 0; j < rings.length; j++)
      for (let i = 0; i <= n * 2; i++) {
        const a = (i / (n * 2)) * TAU, t = rings[j];
        const rr = R * t * (i % 2 ? 0.985 : 1);
        pos.push(Math.cos(a) * rr, rib * (1 - t * t * 0.9) - (i % 2 ? 0.03 * t : 0), Math.sin(a) * rr);
        const c = j <= 1 ? cA : j <= 3 ? cB : j <= 4 ? cA : j === 5 ? cC : cA;
        col.push(c.r, c.g, c.b);
      }
    const w = n * 2 + 1;
    for (let j = 0; j < rings.length - 1; j++)
      for (let i = 0; i < n * 2; i++) {
        const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
        idx.push(a, b, c, b, d, c, a, c, b, b, c, d);
      }
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    const f = geo.toNonIndexed();
    f.computeVertexNormals();
    g.add(f, { c: 0xffffff, rough: 0.6 });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      g.tube([[0, rib, 0], [Math.cos(a) * R * 0.5, rib * 0.8, Math.sin(a) * R * 0.5], [Math.cos(a) * R, rib * 0.1, Math.sin(a) * R]], 0.018, { c: 0x4a2a1e, seg: 5, radial: 4 });
    }
    g.cyl(0.035, 0.035, 1.5, { p: [0, -0.1, 0], c: 0x4a2a1e, seg: 7 });
    g.sphere(0.09, { p: [0, rib + 0.03, 0], c: 0x241a2e, seg: 9 });
    return g.build();
  });

export function charGeo(id) {
  return memo("char" + id, () => {
    const d = MAKE[id]();
    const o = { ...d };
    for (const k of ["body", "head", "tail", "key", "armL", "armR"]) if (d[k]) o[k] = d[k].build();
    return o;
  });
}
export function kartGeo(kid, col) {
  return memo(`kart${kid}|${col.main}|${col.sub}|${col.acc}`, () => {
    const k = KART[kid](col.main, col.sub, col.acc);
    const wf = wheelGeo(k.wf[3], k.wf[4], k.hub), wr = wheelGeo(k.wr[3], k.wr[4], k.hub);
    return { ...k, geo: k.geo.build(), wfG: wf.build(), wrG: wr.build() };
  });
}

// 1人分の立体。update() に走りの状態を渡すと動く
export class RacerModel {
  constructor(charId, kartId, o = {}) {
    const ch = charById(charId);
    this.ch = ch;
    const mat = o.mat ?? toyMat();
    const G = (this.root = new THREE.Group());
    const tilt = (this.tilt = new THREE.Group());
    G.add(tilt);
    const mk = (geo, parent, cast = true) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = cast;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const k = (this.k = kartGeo(kartId, ch.col));
    this.body = new THREE.Group();
    tilt.add(this.body);
    this.chassis = mk(k.geo, this.body);
    this.wheels = [];
    for (const [x, front] of [[1, 1], [-1, 1], [1, 0], [-1, 0]]) {
      const c = front ? k.wf : k.wr;
      const piv = new THREE.Group();
      piv.position.set(x * c[0], c[1], c[2]);
      const w = mk(front ? k.wfG : k.wrG, piv);
      tilt.add(piv);
      this.wheels.push({ piv, w, front, r: c[3], y: c[1] });
    }
    const c = (this.c = charGeo(charId));
    const sz = (this.size = (c.size ?? 1) * 0.94);
    const D = (this.driver = new THREE.Group());
    D.position.set(0, k.seatY + 0.28 * sz, k.seatZ);
    D.scale.setScalar(sz);
    this.body.add(D);
    this.torso = new THREE.Group();
    D.add(this.torso);
    this.bodyM = mk(c.body, this.torso);
    this.headP = new THREE.Group();
    this.headY = c.headY ?? 0.7;
    this.headP.position.set(0, this.headY, 0.02);
    this.torso.add(this.headP);
    this.headM = mk(c.head, this.headP);
    this.arms = [];
    for (const s of [1, -1]) {
      const p = new THREE.Group();
      p.position.set(s * (charId === "daigo" ? 0.4 : charId === "omochi" ? 0.42 : 0.3), charId === "omochi" ? 0.06 : 0.18, 0.04);
      mk(s > 0 ? c.armL : c.armR, p);
      this.torso.add(p);
      this.arms.push(p);
    }
    if (c.tail) {
      this.tailP = new THREE.Group();
      this.tailP.position.set(...c.tailP);
      mk(c.tail, this.tailP);
      this.torso.add(this.tailP);
    }
    if (c.key) {
      this.keyP = new THREE.Group();
      this.keyP.position.set(...c.keyP);
      mk(c.key, this.keyP);
      this.torso.add(this.keyP);
    }
    this.umb = null;
    this.t = Math.random() * 10;
    this.st = { steer: 0, lean: 0, cheer: 0, hurt: 0, look: 0, bounce: 0 };
    this.mats = mat;
  }
  openUmbrella(k) {
    if (k > 0.01 && !this.umb) {
      this.umb = new THREE.Mesh(umbrellaGeo(), toyMat());
      this.umb.castShadow = true;
      this.umb.position.set(0, 2.5, -0.35);
      this.tilt.add(this.umb);
    }
    if (this.umb) {
      this.umb.visible = k > 0.01;
      const s = ease.outBack(clamp(k, 0, 1));
      this.umb.scale.set(0.15 + 0.85 * s, 0.5 + 0.5 * s, 0.15 + 0.85 * s);
      this.umb.rotation.y = this.t * 0.8;
    }
  }
  // s: {steer, speed, lean, wheel, squish, cheer, hurt, look, boost, drift, glide, idle}
  update(dt, s) {
    this.t += dt;
    const S = this.st, t = this.t;
    S.steer = damp(S.steer, s.steer ?? 0, 12, dt);
    S.lean = damp(S.lean, s.lean ?? 0, 10, dt);
    S.cheer = damp(S.cheer, s.cheer ?? 0, 8, dt);
    S.hurt = damp(S.hurt, s.hurt ?? 0, 14, dt);
    S.look = damp(S.look, s.look ?? 0, 9, dt);
    S.boost = damp(S.boost ?? 0, s.boost ?? 0, 10, dt);
    const spd = s.speed ?? 0;
    const shake = Math.sin(t * 38) * 0.006 * (0.4 + spd) + Math.sin(t * 61) * 0.004 * spd;
    this.body.position.y = shake - (s.squish ?? 0) * 0.25;
    this.body.scale.set(1 + (s.squish ?? 0) * 0.25, 1 - (s.squish ?? 0) * 0.42, 1 + (s.squish ?? 0) * 0.16);
    this.body.rotation.z = S.lean * 0.075;
    this.body.rotation.x = -S.boost * 0.055 + (s.brake ?? 0) * 0.05;
    for (const w of this.wheels) {
      w.w.rotation.x = s.wheel ?? 0;
      if (w.front) w.piv.rotation.y = -S.steer * 0.42;
    }
    // 体
    this.torso.rotation.z = -S.lean * 0.3 + Math.sin(t * 9) * 0.05 * S.cheer;
    this.torso.rotation.x = -S.boost * 0.12 + S.hurt * 0.2;
    this.torso.position.y = Math.abs(Math.sin(t * 7)) * 0.1 * S.cheer + Math.sin(t * 2.2) * 0.008;
    const jig = this.c.squishy ? 0.06 : 0.02;
    const q = 1 + Math.sin(t * 13) * jig * (0.3 + spd * 0.7) + (s.squish ?? 0) * -0.5;
    this.torso.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q));
    this.headP.rotation.y = -S.steer * 0.42 + S.look * Math.PI * 0.72 + Math.sin(t * 1.3) * 0.05 * (1 - spd);
    this.headP.rotation.z = S.lean * 0.16 + Math.sin(t * 8) * 0.12 * S.cheer + Math.sin(t * 30) * 0.18 * S.hurt;
    this.headP.rotation.x = S.boost * -0.1 + Math.sin(t * 17) * 0.02 * spd - S.cheer * 0.12;
    // 腕：ふだんはハンドルへ、うれしいと上へ
    for (let i = 0; i < 2; i++) {
      const a = this.arms[i], sd = i ? -1 : 1;
      const up = Math.max(S.cheer, S.hurt * 0.9, s.glide ?? 0);
      const wv = Math.sin(t * 13 + i * 2) * 0.3 * S.cheer;
      a.rotation.x = lerp(-1.28 - sd * S.steer * 0.22, -2.95 + wv, up);
      a.rotation.z = lerp(-sd * 0.24, sd * 0.42, up);
    }
    if (this.tailP) {
      this.tailP.rotation.z = Math.sin(t * 5.2) * 0.13 + S.lean * 0.35;
      this.tailP.rotation.x = Math.sin(t * 3.7) * 0.07 - spd * 0.24;
    }
    if (this.keyP) this.keyP.rotation.z -= dt * (1.4 + spd * 8);
    this.openUmbrella(s.glide ?? 0);
  }
}
export { mix };
