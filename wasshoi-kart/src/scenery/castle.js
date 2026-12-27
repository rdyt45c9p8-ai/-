// 7. からくり忍者城：夕やみの城、石垣、堀、夜桜、歯車、ふりこ丸太、こま
import * as THREE from "three";
import * as P from "../props.js";
import { shade } from "../geo.js";
import { fbm, smoothstep, lerp, TAU, clamp } from "../util.js";
import { startGate, grandstand, crowdAlong, cornerSigns, lanternString, mountains } from "./common.js";
import { fallField, mist } from "./fxparts.js";

const ST = new THREE.Color(0x8a86a0), S2 = new THREE.Color(0xa8a2b8), G1 = new THREE.Color(0x4f7a50), G2 = new THREE.Color(0x7a9a58), RK = new THREE.Color(0x77728c), PK = new THREE.Color(0xe8a8c0);
const CX = -38, CZ = -22;
const boxD = (x, z) => Math.max(Math.abs(x - CX), Math.abs(z - CZ) * 0.86);

export default {
  theme: {
    night: true,
    bgInt: 1.08,
    sky: { top: 0x1a2468, mid: 0x6a58b8, horizon: 0xffa088, low: 0x8a5a90, clouds: 0.34, puffs: 0.8, cloudColor: 0xffc8c0, cloudShade: 0x6a58a8, seed: 14, stars: 0.55, sunSize: 0.05, sunGlow: 1.5 },
    fog: [0xb088b0, 120, 680],
    far: 900,
    sun: { color: 0xffd0b8, intensity: 2.5, dir: [-0.62, 0.44, -0.5] },
    hemi: [0xb4b4ff, 0xc08a88, 1.75],
    env: { ground: 0x7a6a80, boost: 1.2 },
    envInt: 0.95,
    rim: 0xffb8c8,
    shadow: 0.7,
    curb: [0xffffff, 0x3a3f78],
    road: { stone: { tex: { base: 0x9a94a8 } }, floor: { tex: { base: 0xa8713f } } },
    side: { stone: [0x8a849c, 0xa8a0b4], floor: [0xc9b070, 0xdcc88a] },
    under: 0x5a5070,
    cliffColor: 0x77728c,
    cliff: 0.9,
    water: { y: 0.9, deep: 0x1f4a7a, shallow: 0x3f8a9c, foam: 0xffe0e8, shoreDepth: 1.8, foamAmt: 0.25 },
    thumb: { p: [17, 10, 68], t: [-30, 15, -20], fov: 56, u: -0.38 },
    intro: [{ u: -0.95, d: 0, side: -4, h: 9, go: 30, look: 40, ly: 6 }, { u: 4.35, side: 3, h: 6, go: 34, look: 44 }, { u: 8.2, side: -15, h: 11, go: 26, look: 44 }],
    terrain: {
      detail: "stone",
      falloff: () => 18,
      h(x, z, e, ry, ins) {
        const n = fbm(x * 0.016 + 1, z * 0.016 + 7, 4);
        let h = ry - 0.08 + smoothstep(12, 60, e) * (n - 0.35) * 14;
        h += smoothstep(40, 150, e) * n * 36 * (ins ? 0.2 : 1);
        const q = boxD(x, z);
        if (q < 40) h = lerp(h, q < 16.5 ? 3 : -3.4, smoothstep(28.5, 25, q));
        // 外の堀
        const o = 1 - smoothstep(6, 14, Math.abs(x - 42 + Math.sin(z * 0.02) * 6));
        h = lerp(h, -4, o * smoothstep(5, 12, e));
        return h;
      },
      color(c, x, y, z, ny, e, n) {
        c.copy(ST).lerp(S2, n);
        c.lerp(n > 0.5 ? G2 : G1, smoothstep(5, 14, e) * 0.92);
        c.lerp(PK, smoothstep(0.52, 0.66, fbm(x * 0.06 + 5, z * 0.06, 2)) * 0.45);
        c.lerp(RK, smoothstep(0.8, 0.6, ny));
      },
    },
  },
  build(ctx) {
    const { d, r, anim, course, world } = ctx;
    const X = (x) => d.xz(x), m = course.main;
    startGate(ctx, { c1: 0x2a2a48, c2: 0x7a1f2a, roof: 0x2f3350, h: 9 });
    grandstand(ctx, -0.44, -1, 3, { len: 24, roof: 0x3a3f78 });
    crowdAlong(ctx, -0.95, -0.1, 1, { off: 0.8, skip: 0.4, step: 1.4 });
    for (const u of [-0.8, -0.3, 0.4, 8.2, 9.4, 10.6]) lanternString(ctx, u, { h: 6.8, n: 9 });

    // ---- 天守閣 ----
    const wall = 0xfffaf2, tile = 0x3a4468, trim = 0xf4f0f8, gold = { c: 0xffc83a, metal: 0.85, rough: 0.2 };
    const ishi = (g, w, h, dp, b = 2.2) => {
      // 反りのある石垣
      for (let i = 0; i < 6; i++) {
        const t = i / 6, k = Math.pow(1 - t, 1.8) * b * 2;
        g.box(w + k, h / 6 + 0.03, dp + k, { p: [0, (i + 0.5) * (h / 6), 0], c: shade(0x8d879c, (i % 2 ? 0.05 : -0.05)), c2: 0x6f6a80 });
      }
    };
    d.one((g) => {
      ishi(g, 29, 9, 27, 2.4);
      let y = 9;
      for (const [w, dp, h] of [[25, 23, 5.4], [20.5, 18.5, 5], [16.5, 14.5, 4.8], [12.5, 11, 4.4], [9, 8, 4.2]]) {
        g.box(w, h, dp, { p: [0, y + h / 2, 0], c: wall, c2: 0xe0d0dc });
        const n = Math.floor(w / 3);
        for (let q = 0; q < 4; q++) g.group({ r: [0, (q * Math.PI) / 2, 0] }, () => {
          const D = q % 2 ? w : dp, W = q % 2 ? dp : w, k = Math.max(2, Math.floor(W / 3.2));
          for (let i = 0; i < k; i++) g.box(1.15, 1.5, 0.12, { p: [((i + 0.5) / k - 0.5) * W * 0.9, y + h * 0.52, D / 2 + 0.04], c: 0xffc878, glow: 1.25 });
          for (let i = 0; i <= k * 2; i++) g.box(0.1, 1.6, 0.16, { p: [(i / (k * 2) - 0.5) * W * 0.9, y + h * 0.52, D / 2 + 0.08], c: 0x3a2f48 });
          g.box(W, 0.8, 0.14, { p: [0, y + 0.5, D / 2 + 0.05], c: 0x2f2a3c });
          // 破風
          if (y > 9 && y < 26) g.group({ p: [0, y - 0.1, D / 2 + 1.2] }, () => {
            for (const s of [-1, 1]) g.box(3.6, 0.3, 2.4, { p: [s * 1.45, 1.05, 0], r: [0, 0, -s * 0.62], c: tile });
            g.cone(1.9, 1.7, { p: [0, 0.9, 0.7], r: [0, Math.PI / 4, 0], s: [1, 1, 0.3], c: wall, seg: 4 });
            g.sphere(0.24, { p: [0, 2.3, 1.1], ...gold, seg: 8 });
          });
        });
        void n;
        y += h;
        P.roof4(g, y - 0.3, w + 5.4, 2.4, tile, trim, dp + 5.4);
        y += 0.7;
      }
      P.roof4(g, y - 0.7, 14, 4.4, tile, trim, 13);
      for (const s of [-1, 1]) g.group({ p: [s * 1.5, y + 3.4, 0], r: [0, s > 0 ? 0 : Math.PI, 0] }, () => {
        g.tube([[0, 0, 0], [0.5, 0.7, 0], [0.4, 1.6, 0], [-0.1, 2.5, 0]], 0.42, { ...gold, taper: 0.5, seg: 10 });
        for (const q of [-1, 1]) g.sphere(0.5, { p: [-0.2, 2.7, q * 0.32], s: [0.9, 0.8, 0.22], r: [q * 0.4, 0, 0], ...gold, seg: 8 });
      });
    }, X(CX), 0.4, CZ, 0);
    d.take(X(CX), CZ, 34);
    d.glow(X(CX), 28, CZ, 0xffb060, 46);

    // やぐら（すみの小さな塔）
    const yag = (g) => {
      ishi(g, 9, 4.4, 9, 1.2);
      let y = 4.4;
      for (const [w, h] of [[7.6, 3.6], [5.6, 3.2]]) {
        g.box(w, h, w, { p: [0, y + h / 2, 0], c: wall, c2: 0xe0d0dc });
        for (let q = 0; q < 4; q++) g.group({ r: [0, (q * Math.PI) / 2, 0] }, () => {
          for (const s of [-1, 1]) g.box(1.1, 1.2, 0.1, { p: [s * w * 0.22, y + h * 0.5, w / 2 + 0.03], c: 0xffc878, glow: 1.2 });
          g.box(w, 0.6, 0.12, { p: [0, y + 0.35, w / 2 + 0.03], c: 0x2f2a3c });
        });
        y += h;
        P.roof4(g, y - 0.2, w + 3.4, 1.7, tile, trim);
        y += 0.7;
      }
    };
    d.def("yag", yag);
    for (const [x, z] of [[26, 128], [-34, 140], [26, -104], [-34, -172], [-176, -170], [-184, 158], [-262, 156], [-262, -84], [-188, 60], [-190, -14], [-112, -100], [-110, 66], [24, 20]]) {
      const x1 = X(x);
      if (ctx.terrain.dist(x1, z) < 5.5) continue;
      d.put("yag", x1, d.h(x1, z) - 0.6, z, 0, 1);
      d.take(x1, z, 7);
      d.glow(x1, d.h(x1, z) + 7, z, 0xffb060, 14);
    }

    // ---- 城の中（柱、はり、ふすま） ----
    d.def("hasira", (g) => {
      g.box(0.62, 8.4, 0.62, { p: [0, 4.2, 0], c: 0x7a3f2a, c2: 0x4a241a });
      g.box(0.95, 0.5, 0.95, { p: [0, 0.2, 0], c: 0x8a849c });
      g.box(0.72, 0.3, 0.72, { p: [0, 7.4, 0], ...gold });
    }, "prop", { cell: 70 });
    const fu = [
      (g) => { // 金のふすま：松
        g.box(6.7, 5.4, 0.16, { p: [0, 2.8, 0], c: 0xe8b43a, c2: 0xc88a28, glow: 0.22 });
        for (const [x, y, w] of [[-1.7, 3.4, 1.3], [-0.6, 2.7, 1], [1.6, 3.8, 1.2], [0.6, 4.3, 0.9]]) g.sphere(w, { p: [x, y, 0.1], s: [1, 0.36, 0.06], c: 0x2f7a4d, seg: 12 });
        g.tube([[-0.4, 0.3, 0.1], [0.1, 1.8, 0.1], [-0.5, 3, 0.1]], 0.16, { c: 0x5a3426, seg: 5, radial: 4 });
        g.sphere(0.8, { p: [2.2, 4.6, 0.1], s: [1, 1, 0.06], c: 0xe5352b, seg: 16 });
      },
      (g) => { // 明かりのついた障子
        g.box(6.7, 5.4, 0.14, { p: [0, 2.8, 0], c: 0xffe6b8, glow: 0.85 });
        for (let i = 0; i <= 8; i++) g.box(0.1, 5.4, 0.2, { p: [(i / 8 - 0.5) * 6.6, 2.8, 0.02], c: 0x5a3426 });
        for (let i = 0; i <= 5; i++) g.box(6.7, 0.1, 0.2, { p: [0, 0.2 + i * 1.05, 0.02], c: 0x5a3426 });
      },
      (g) => { // 藍の波
        g.box(6.7, 5.4, 0.16, { p: [0, 2.8, 0], c: 0x24408c, c2: 0x162a66, glow: 0.12 });
        for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - (j % 2); i++) for (const R of [0.95, 0.62, 0.3]) g.torus(R, 0.06, { p: [-2.6 + i * 1.75 + (j % 2) * 0.88, 0.5 + j * 1.0, 0.1], arc: Math.PI, c: 0xffffff, seg: 12, tube: 3 });
        g.sphere(0.9, { p: [1.8, 4.3, 0.1], s: [1, 1, 0.06], c: 0xffd76a, glow: 0.5, seg: 16 });
      },
    ];
    fu.forEach((q, i) => d.def("fu" + i, (g) => {
      q(g);
      for (const y of [0.05, 5.55]) g.box(6.9, 0.3, 0.4, { p: [0, y, 0], c: 0x3a2430 });
      g.box(6.9, 1.5, 0.14, { p: [0, 6.4, 0], c: 0xfff4e4, c2: 0xe8d0c8 });
      g.box(6.9, 0.4, 0.5, { p: [0, 7.2, 0], c: 0x5a3426 });
    }, "prop", { cell: 70 }));
    const U0 = 1.52, U1 = 7.32;
    let c = 0;
    for (const s of [-1, 1]) {
      d.along(U0, U1, 6.3, s * 0.75, (f) => d.put("fu" + ((Math.floor(f.k / 2) + (s > 0 ? 1 : 0)) % 3), f.x, f.y - 0.2, f.z, f.face, 1));
      d.along(U0, U1, 6.3, s * 0.55, (f) => d.put("hasira", f.x, f.y - 0.2, f.z, f.face, 1), { off: 0 });
    }
    // 天井のはりと、つり灯籠
    for (let s = m.sOfU(U0); s < m.sOfU(U1); s += 12.6) {
      const f = m.frame(s, 0, {});
      const W = f.wl + f.wr + 2;
      d.one((g) => {
        g.box(W, 0.7, 0.6, { p: [0, 8.1, 0], c: 0x7a3f2a, c2: 0x5a2c20 });
        g.box(W * 0.62, 0.5, 0.5, { p: [0, 9.6, 0], c: 0x7a3f2a });
        for (const q of [-1, 1]) g.box(0.4, 1.6, 0.4, { p: [q * W * 0.28, 8.9, 0], c: 0x7a3f2a });
      }, f.x, f.cy, f.z, f.yaw);
      if (c++ % 2 === 0) for (const q of [-0.45, 0.45]) {
        const e = m.frame(s, q * f.hw, {});
        d.def("turi", (g) => {
          g.cyl(0.03, 0.03, 1.2, { p: [0, 1.1, 0], c: 0x1a1530, seg: 4 });
          g.cyl(0.5, 0.5, 0.9, { p: [0, 0, 0], c: 0xffc070, glow: 1.5, seg: 6 });
          g.cone(0.75, 0.42, { p: [0, 0.65, 0], c: 0x2a2430, seg: 6 });
        });
        d.put("turi", e.x, e.y + 6.4, e.z, 0, 1);
        d.glow(e.x, e.y + 6.4, e.z, 0xffa850, 5);
        d.pool(e.x, e.y + 0.07, e.z, 0xffa050, 13, e);
      }
    }
    // 出入り口の門
    for (const u of [1.46, 7.4]) {
      const f = m.frame(m.sOfU(u), 0, {}), W = f.wl + f.wr + 3;
      d.one((g) => {
        for (const s of [-1, 1]) {
          g.box(4, 9.6, 4, { p: [(s * W) / 2 + s, 4.6, 0], c: 0x8d879c, c2: 0x6a6580 });
          g.box(1, 9.2, 1, { p: [(s * W) / 2 - s * 1.3, 4.6, 0], c: 0x4a241a });
        }
        g.box(W + 8, 3.6, 4.4, { p: [0, 11, 0], c: wall, c2: 0xe0d0dc });
        for (let i = 0; i < 6; i++) for (const q of [-1, 1]) g.box(1.4, 1.5, 0.1, { p: [(i - 2.5) * W * 0.17, 11, q * 2.24], c: 0xffc878, glow: 1.2 });
        P.roof4(g, 12.8, W + 13, 3.4, tile, trim, 9);
        g.box(W + 2, 1, 1.4, { p: [0, 8.8, 0], c: 0x4a241a });
      }, f.x, f.cy - 0.2, f.z, f.yaw);
    }

    // ---- 大きな歯車 ----
    const gear = (R, n, col) => (g) => {
      g.torus(R * 0.8, R * 0.13, { c: col, seg: 34, tube: 7 });
      g.cyl(R * 0.24, R * 0.24, 0.9, { r: [Math.PI / 2, 0, 0], c: 0x4a2a20, seg: 14 });
      for (let i = 0; i < 6; i++) g.box(R * 0.13, R * 1.5, 0.34, { r: [0, 0, (i / 6) * Math.PI], c: shade(col, -0.15) });
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        g.box(R * 0.2, R * 0.24, 0.6, { p: [Math.cos(a) * R * 0.98, Math.sin(a) * R * 0.98, 0], r: [0, 0, a - Math.PI / 2], c: col });
      }
      g.sphere(R * 0.14, { p: [0, 0, 0.5], ...gold, seg: 12 });
    };
    const gs = [];
    for (const [u, s, y, R, v] of [[2.3, -1, 9.5, 4.2, 0.5], [2.42, -1, 14, 2.8, -0.75], [3.4, 1, 10, 4.6, -0.4], [4.35, -1, 9, 3.8, 0.6], [4.48, -1, 13.5, 3, -0.76], [5.35, 1, 10, 5.4, 0.35], [5.62, 1, 12, 3.6, -0.52], [5.5, -1, 10, 4.4, -0.45], [6.5, 1, 10, 4.2, 0.5]]) {
      const f = d.at(u, s * 1.6, { out: true });
      const me = d.live(gear(R, Math.round(R * 4.2), [0xb87a3a, 0xc9943a, 0x9a6238][gs.length % 3]));
      me.userData.live = true;
      const c0 = m.frame(f.s, 0, {});
      me.position.set(f.x, f.y + y, f.z);
      me.rotation.order = "YXZ";
      me.rotation.y = Math.atan2(c0.x - f.x, c0.z - f.z);
      gs.push([me, v]);
    }
    anim.push((dt) => gs.forEach(([q, v]) => (q.rotation.z += dt * v)));

    // ---- ふりこ丸太 ----
    const logs = [];
    for (const [u, ph] of [[3.55, 0], [5.3, 1.4], [5.7, 3.1], [6.45, 0.7]]) {
      const f = m.frame(m.sOfU(u), 0, {}), Lr = 9;
      const grp = new THREE.Group();
      const me = d.live((g) => {
        for (const s of [-1, 1]) g.tube([[0, 0, s * 1.4], [0, -Lr, s * 1.4]], 0.09, { c: 0xe8d8a8, seg: 2, radial: 5 });
        g.cyl(0.85, 0.85, 4.6, { p: [0, -Lr, 0], r: [Math.PI / 2, 0, 0], c: 0xa8713f, c2: 0x8a5a34, seg: 16 });
        for (const s of [-1, 1]) {
          g.cyl(0.9, 0.9, 0.4, { p: [0, -Lr, s * 1.4], r: [Math.PI / 2, 0, 0], c: 0xe5352b, seg: 16 });
          g.cyl(0.7, 0.7, 0.08, { p: [0, -Lr, s * 2.32], r: [Math.PI / 2, 0, 0], c: 0xe8c890, seg: 16 });
        }
      });
      me.userData.live = true;
      me.removeFromParent();
      grp.add(me);
      grp.position.set(f.x, f.cy + Lr + 1.15, f.z);
      grp.rotation.y = f.yaw;
      grp.userData.live = true;
      ctx.scene.add(grp);
      d.one((g) => g.box(f.wl + f.wr + 2, 0.8, 0.8, { p: [0, Lr + 1.4, 0], c: 0x5a2c20 }), f.x, f.cy, f.z, f.yaw);
      const h = { x: 0, z: 0, y: f.cy, r: 1.5, h: 3, kind: "spin", s: f.s, d: 0, path: m, solid: true };
      h.me = me;
      world.hazards.push(h);
      logs.push({ me, h, f, ph, Lr });
    }
    anim.push((dt, t) => {
      for (const q of logs) {
        const a = Math.sin(t * 1.5 + q.ph) * 0.86;
        q.me.rotation.z = a;
        const x = Math.sin(a) * q.Lr;
        q.h.x = q.f.x + Math.cos(q.f.yaw) * x;
        q.h.z = q.f.z - Math.sin(q.f.yaw) * x;
        q.h.d = Math.cos(q.f.yaw) * x * -q.f.hz - Math.sin(q.f.yaw) * x * q.f.hx;
        q.h.y = q.f.cy + q.Lr * (1 - Math.cos(a));
      }
    });
    // ---- 回るこま ----
    const tops = [], f = {};
    for (const [u, ph, col] of [[2.5, 0, 0xe5352b], [4.55, 2, 0x2f7fe0], [6.8, 4, 0x19a88f]]) {
      const me = d.live((g) => {
        g.lathe([[0, 0], [0.18, 0.1], [0.3, 0.5], [1.35, 1.25], [1.45, 1.5], [1.3, 1.7], [0.5, 1.85], [0.22, 2.0], [0.16, 2.6], [0, 2.65]], { c: col, seg: 26, rough: 0.28 });
        for (const [R, y, k] of [[1.2, 1.74, 0xffffff], [0.85, 1.81, 0xffc61a], [0.55, 1.87, 0xffffff]]) g.torus(R, 0.07, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c: k, seg: 24, tube: 4 });
        g.box(0.5, 0.12, 0.2, { p: [1.0, 1.72, 0], c: 0x1a1530 });
      });
      me.userData.live = true;
      const h = { x: 0, z: 0, y: 0, r: 1.3, h: 2.5, kind: "spin", s: m.sOfU(u), d: 0, path: m };
      h.onSmash = () => (h.gone = 3);
      h.me = me;
      world.hazards.push(h);
      tops.push({ me, h, ph, s: m.sOfU(u) });
    }
    anim.push((dt, t) => {
      for (const q of tops) {
        const dd = Math.sin(t * 0.7 + q.ph) * 4.4, s = q.s + Math.cos(t * 0.45 + q.ph) * 16;
        m.frame(s, dd, f);
        q.h.gone = Math.max(0, (q.h.gone ?? 0) - dt);
        q.me.visible = q.h.gone <= 0;
        q.me.position.set(f.x, f.y, f.z);
        q.me.rotation.set(Math.sin(t * 2.4) * 0.12, t * 16, Math.cos(t * 2.4) * 0.12, "XZY");
        Object.assign(q.h, { x: f.x, z: f.z, y: f.y, s: m.wrapS(s), d: dd, off: q.h.gone > 0 });
      }
    });

    // 夜桜と松、ぼんぼり
    d.def("saku", P.maple({ seed: 21 }), "leaf", { cell: 80 });
    const SK = [0xffc4dc, 0xffb0d0, 0xffd8e8, 0xff9fc6];
    d.scatter(210, { min: 3.4, max: 80, r: 2.8, test: (x, z, y) => y > 1.4 && boxD(x * ctx.mx, z) > 29 }, (x, z, y) => d.put("saku", x, y - 0.3, z, r() * TAU, 1.1 + r() * 0.75, r.pick(SK)));
    for (const s of [-1, 1]) d.along(7.6, 13.3, 12, s * 2.6, (q) => {
      if (Math.abs(q.ty - q.y) > 3 || !d.free(q.x, q.z, 1.8)) return;
      d.take(q.x, q.z, 2.6);
      d.put("saku", q.x, q.ty - 0.3, q.z, r() * TAU, 1.25 + r() * 0.4, r.pick(SK));
    });
    d.def("matu", P.matsu(0x2f7058), "leaf");
    d.scatter(60, { min: 3, max: 60, r: 2.6, test: (x, z, y) => y > 1.4 && boxD(x * ctx.mx, z) > 29 }, (x, z, y) => d.put("matu", x, y - 0.3, z, r() * TAU, 1 + r() * 0.5));
    d.def("bonb", (g) => {
      g.cyl(0.08, 0.1, 2.2, { p: [0, 1.0, 0], c: 0x1a1530, seg: 6 });
      g.cyl(0.42, 0.3, 0.8, { p: [0, 2.4, 0], c: 0xffd0a0, glow: 1.5, seg: 6 });
      g.cyl(0.5, 0.46, 0.1, { p: [0, 2.84, 0], c: 0xe5352b, seg: 6 });
    });
    for (const s of [-1, 1]) d.along(7.6, 13.35, 13, s * 0.8, (q) => {
      d.put("bonb", q.x, q.y - 0.1, q.z, 0, 1.15);
      d.glow(q.x, q.y + 2.7, q.z, 0xffa868, 4.4);
      d.pool(q.x, q.y + 0.07, q.z, 0xff9a58, 9, q);
    });
    d.def("rk7", P.rock(0x8a849c, { seed: 6 }));
    d.scatter(50, { min: 2, max: 60, r: 1.4 }, (x, z, y) => d.put("rk7", x, y - 0.3, z, r() * TAU, 0.7 + r() * 1.5));

    cornerSigns(ctx, [[0, -1], [1, 1], [8, 1], [9, 1], [10, -1], [11, 1]].map(([u, q]) => [u, q * -1 * -1, { ds: [-5, 3], off: 0.6 }]));
    mountains(ctx, { r: 620, h: 120, n: 24, y: -8, c: 0x5a4a90, c2: 0xd890a8 });
    fallField(ctx, { kind: "petal", n: 320, cols: SK, size: [0.14, 0.28], vel: [1.1, -1.0, 0.7], sway: 1.3, glow: 1.05 });
    mist(ctx, [[X(CX), 1, CZ, 26, 3, 9, 16]], { alpha: 0.12, soft: true, c: 0xffd0d8, speed: 0.06 });
    void clamp;
  },
};
