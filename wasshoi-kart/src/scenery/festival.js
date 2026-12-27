// 4. 夜まつり大通り：ちょうちん、屋台、町家、千本鳥居、花火、みこし
import * as THREE from "three";
import * as P from "../props.js";
import { shade } from "../geo.js";
import { fbm, smoothstep, lerp, TAU, clamp } from "../util.js";
import { FIREWORK } from "../fx.js";
import { startGate, grandstand, crowdAlong, cornerSigns, lanternString, mountains } from "./common.js";
import { fallField, mist } from "./fxparts.js";

const ST = new THREE.Color(0x4a4668), S2 = new THREE.Color(0x6a6288), GR = new THREE.Color(0x2f5a4a), G2 = new THREE.Color(0x47784f);

export default {
  theme: {
    night: true,
    bgInt: 1.0,
    sky: { top: 0x070d33, mid: 0x1a2368, horizon: 0x8a4f98, low: 0x3a2558, clouds: 0.22, puffs: 0.35, cloudColor: 0x7a6ab8, cloudShade: 0x2c2a68, seed: 5, stars: 1, moon: 1, milky: 0.35, sunSize: 0, sunGlow: 0.5 },
    fog: [0x553a80, 110, 700],
    far: 900,
    sun: { color: 0xc4ccff, intensity: 1.5, dir: [-0.42, 0.72, -0.4] },
    hemi: [0x98a0f4, 0xc08070, 2.1],
    env: { ground: 0x4a3458, boost: 1.5 },
    envInt: 1.0,
    rim: 0x7a86ff,
    shadow: 0.6,
    curb: [0xffffff, 0xe5352b],
    road: { asphalt: { tex: { base: 0x5a5a78 } }, stone: { tex: { base: 0x8a83a0 } }, sand: { tex: { base: 0xa58a78 } } },
    side: { stone: [0x6c6688, 0x8078a0] },
    under: 0x3a3048,
    cliffColor: 0x5a5068,
    cliff: 0.6,
    pad: [0xff4a2a, 0xffe14a],
    thumb: { u: 3.42, d: 0, h: 4.6, look: 44, ly: 3, fov: 58 },
    intro: [{ u: -0.95, d: 0, side: 7, h: 6, go: 34, look: 46 }, { u: 5.35, side: 3, h: 6, go: 36, look: 40 }, { u: 7.4, side: -15, h: 12, go: 24, look: 44 }],
    terrain: {
      detail: "stone",
      falloff: () => 22,
      h(x, z, e, ry, ins) {
        const n = fbm(x * 0.015 + 4, z * 0.015 + 9, 4);
        let h = ry - 0.05;
        // 神社の池
        const pd = Math.hypot((x - 164) / 22, (z + 50) / 28);
        h = lerp(3.6, h, smoothstep(0.75, 1.05, pd));
        h += smoothstep(34, 130, e) * (n * 34 + 2) * (ins ? 0.2 : 1);
        return h;
      },
      color(c, x, y, z, ny, e, n) {
        c.copy(ST).lerp(S2, n);
        const g = smoothstep(18, 34, e);
        c.lerp(n > 0.5 ? G2 : GR, g);
        const pk = 1 - smoothstep(0.9, 1.5, Math.hypot((x - 164) / 30, (z + 50) / 38));
        c.lerp(GR, pk * 0.9);
      },
    },
  },
  build(ctx) {
    const { d, r, anim, course, world, scene } = ctx;
    const X = (x) => d.xz(x), m = course.main;
    startGate(ctx, { c1: 0xe0402c, c2: 0x1f1a4a, roof: 0x2a2a58 });
    grandstand(ctx, -0.45, 1, 3, { len: 26, roof: 0x7a2fb0 });

    // 屋台と町家を道の両側に
    const pal = [[0xe5352b, 0xffffff], [0x1f6fd1, 0xffffff], [0xffb300, 0xffffff], [0x19a88f, 0xffffff], [0xff5a8f, 0xffffff], [0x7a4fd0, 0xffe27a]];
    pal.forEach((q, i) => d.def("st" + i, P.stall({ a: q[0], b: q[1], seed: i, lamp: true, glow: 0.35, goods: [[0xffe27a, 0xff9a3a], [0xff5a4a, 0xffffff], [0xff9ad0, 0x9ad8ff], [0xffc61a, 0x7fd86a]][i % 4] })));
    [[7, 2], [6, 3], [8, 2], [6.5, 1], [9, 3]].forEach(([w, f], i) => d.def("mc" + i, P.machiya({ w, d: 7, floors: f, wall: [0x8a7a8c, 0x9a8478, 0x7c7a9a, 0x8c7468, 0x847a90][i], roof: [0x2c3058, 0x3a2c4a, 0x26365c, 0x40304a, 0x2e2e50][i], wood: 0x3a2430, noren: [0xe5352b, 0x2f7fff, 0xffb300, 0x19b5b0, 0xff5a8f][i], lit: 1.0 }), "prop", { cell: 80 }));
    const line = (u0, u1, side, seed) => {
      let k = seed;
      d.along(u0, u1, 5.4, side * 2.3, (f) => {
        if (ctx.terrain.dist(f.x, f.z) < 1.4 || r() < 0.12) return;
        d.put("st" + (k++ % 6), f.x, f.y - 0.12, f.z, f.face, 1.12);
        d.take(f.x, f.z, 2.6);
        d.glow(f.x + Math.sin(f.face) * 0.9, f.y + 2.3, f.z + Math.cos(f.face) * 0.9, 0xffb050, 4.6);
        d.pool(f.x + Math.sin(f.face) * 2.6, f.y + 0.05, f.z + Math.cos(f.face) * 2.6, 0xffa858, 8, f);
      });
      d.along(u0, u1, 9.6, side * 9.5, (f) => {
        if (ctx.terrain.dist(f.x, f.z) < 5.4 || !d.free(f.x, f.z, 4.6)) return;
        d.put("mc" + (k++ % 5), f.x, f.ty - 0.3, f.z, f.face, 1);
        d.take(f.x, f.z, 4.8);
      });
    };
    line(-0.98, -0.62, 1, 0);
    line(-0.98, 0.32, -1, 2);
    line(0.0, 0.8, 1, 3);
    line(1.2, 2.75, -1, 1);
    line(1.25, 1.8, 1, 2);
    line(2.2, 2.8, 1, 4);
    line(3.2, 3.8, -1, 0);
    line(3.2, 3.8, 1, 5);
    line(4.2, 4.8, -1, 3);
    line(9.2, 9.9, -1, 0);
    line(9.2, 9.85, 1, 2);
    line(10.2, 10.85, 1, 1);
    line(10.15, 10.9, -1, 4);
    line(11.15, 11.95, -1, 2);
    line(11.15, 11.6, 1, 3);
    // 奥の町なみ
    d.scatter(70, { min: 14, max: 70, r: 6, test: (x, z) => !(x * ctx.mx > 120 && z < 14 && z > -110) }, (x, z, y) => {
      const f = d.near(x, z);
      d.put("mc" + r.int(0, 4), x, y - 0.4, z, Math.round(Math.atan2(f.x - x, f.z - z) / (Math.PI / 2)) * (Math.PI / 2), 1 + r() * 0.15);
    });
    crowdAlong(ctx, -0.95, 0.75, -1, { off: 0.7, skip: 0.55 });
    crowdAlong(ctx, 1.2, 2.8, 1, { off: 0.7, skip: 0.6 });
    crowdAlong(ctx, 3.2, 3.85, -1, { off: 0.7, skip: 0.5 });
    crowdAlong(ctx, 9.15, 10.85, 1, { off: 0.7, skip: 0.6 });
    crowdAlong(ctx, 11.15, 11.9, 1, { off: 0.7, skip: 0.5 });
    // 頭上のちょうちん
    const strings = [-0.85, -0.68, -0.3, -0.14, 0.16, 0.34, 0.52, 0.7, 1.25, 1.45, 1.65, 1.85, 2.2, 2.4, 2.6, 2.8, 3.25, 3.45, 3.65, 3.85, 4.3, 4.7, 9.25, 9.5, 9.75, 10.2, 10.4, 10.6, 10.8, 11.2, 11.4, 11.6, 11.8];
    strings.forEach((u, i) => lanternString(ctx, u, { h: 6.6, n: 9, sag: 1.2, cols: i % 3 === 0 ? [0xffffff, 0xffe2a8] : i % 3 === 1 ? [0xffffff, 0xffb0c8] : [0xffffff, 0xffffff] }));

    // 千本鳥居
    let k = 0;
    for (let s = m.sOfU(5.3); s < m.sOfU(5.92); s += 6.2) {
      const f = m.frame(s, 0, {});
      d.one(P.torii(0xe8452c, f.wl + f.wr + 1.4, 8.6), f.x, f.cy - 0.1, f.z, f.yaw);
      for (const q of [-1, 1]) {
        const e = m.frame(s, q * (q > 0 ? f.wr : f.wl) * 0.98, {});
        d.glow(e.x, e.y + 1.2, e.z, 0xff7a3a, 5);
      }
      k++;
    }
    // 神社：五重塔、池、灯籠
    d.one(P.pagoda({ lit: 1.1, roof: 0x2c3460 }), X(164), 6.2, -56, 0);
    d.one((g) => g.cyl(8.5, 9.5, 4, { p: [0, -1.2, 0], c: 0x6a6480, c2: 0x3a3450, seg: 20 }), X(164), 5.4, -56);
    d.take(X(164), -56, 14);
    d.glow(X(164), 14, -56, 0xffb060, 16);
    d.def("toro", (g) => {
      const c = 0x8a84a0;
      g.cyl(0.42, 0.5, 0.3, { p: [0, 0.15, 0], c, seg: 6 });
      g.cyl(0.18, 0.22, 1.1, { p: [0, 0.8, 0], c, seg: 8 });
      g.cyl(0.3, 0.3, 0.5, { p: [0, 1.7, 0], c: 0xffc070, glow: 1.6, seg: 6 });
      g.cone(0.66, 0.5, { p: [0, 2.2, 0], c: shade(c, -0.12), seg: 6 });
    });
    for (const s of [-1, 1]) d.along(6.1, 8.35, 11, s * 1.2, (f) => (d.put("toro", f.x, f.y - 0.1, f.z, f.face, 1.15), d.glow(f.x, f.y + 1.9, f.z, 0xffa050, 3.6)));
    const pond = d.mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x24408c, roughness: 0.06, metalness: 0.1, envMapIntensity: 1.6 }), {});
    pond.scale.set(24, 1, 30);
    pond.position.set(X(164), 5.35, -50);
    // 池にうかぶ灯り
    const fl = [];
    for (let i = 0; i < 16; i++) {
      const a = r() * TAU, R = 0.55 + r() * 0.35, me = d.live((g) => (g.box(0.7, 0.8, 0.7, { p: [0, 0.4, 0], c: 0xffd890, glow: 1.5 }), g.box(1, 0.1, 1, { c: 0x6a4a3a })), "prop", { cast: false });
      me.userData.live = true;
      fl.push([me, X(164) + Math.cos(a) * 22 * R, -50 + Math.sin(a) * 28 * R, r() * 9]);
    }
    anim.push((dt, t) => fl.forEach(([q, x, z, p]) => (q.position.set(x + Math.sin(t * 0.2 + p) * 1.2, 5.45 + Math.sin(t + p) * 0.05, z), (q.rotation.y = t * 0.1 + p))));
    d.def("cedar", P.pine(0x2a5a4a, { h: 11, n: 5, fat: 1.2 }), "leaf");
    d.scatter(95, { min: 4, max: 60, r: 2.2, test: (x, z) => x * ctx.mx > 108 && z < 30 && z > -128 }, (x, z, y) => y > 5.6 && d.put("cedar", x, y - 0.4, z, r() * TAU, 0.9 + r() * 0.5));
    d.scatter(120, { min: 26, max: 120, r: 3 }, (x, z, y) => d.put("cedar", x, y - 0.4, z, r() * TAU, 0.9 + r() * 0.8));
    // やぐらと盆踊り
    const yx = X(44), yz = 60;
    d.one((g) => {
      for (const a of [-1, 1]) for (const b of [-1, 1]) g.cyl(0.2, 0.2, 7, { p: [a * 2.4, 3.5, b * 2.4], c: 0xe5352b, seg: 7 });
      for (const y of [2.6, 5.0]) g.box(6, 0.3, 6, { p: [0, y, 0], c: 0xc99a66 });
      for (let q = 0; q < 4; q++) g.group({ r: [0, (q * Math.PI) / 2, 0] }, () => {
        for (let i = 0; i < 6; i++) g.box(1, 1.1, 0.08, { p: [-2.5 + i, 1.9, 3], c: i % 2 ? 0xffffff : 0xe5352b, glow: 0.25 });
        for (let i = 0; i < 6; i++) g.box(1, 0.8, 0.08, { p: [-2.5 + i, 4.5, 3], c: i % 2 ? 0xffffff : 0x1f3f9c, glow: 0.25 });
      });
      P.roof4(g, 7, 8, 2.2, 0x2c3460, 0xe5352b);
    }, yx, d.h(yx, yz), yz);
    d.one(P.taiko(), yx, d.h(yx, yz) + 5.1, yz, 0.4, 1.4);
    d.take(yx, yz, 12);
    d.glow(yx, d.h(yx, yz) + 5, yz, 0xffb050, 16);
    for (const u of [10.5, 1.5, 4.5]) {
      const f = d.at(u, 3.4, { out: true });
      if (d.free(f.x, f.z, 1.6)) d.one(P.taiko(), f.x, f.y - 0.1, f.z, 0, 1.5);
    }

    // ---- 練り歩くみこし ----
    const mk = [];
    for (const [ua, ub, ph] of [[10.25, 10.9, 0], [3.2, 3.86, 0.4], [11.2, 11.62, 0.7]]) {
      const me = d.live((g) => {
        const gold = { c: 0xffc83a, metal: 0.85, rough: 0.22 };
        for (const s of [-1, 1]) g.box(0.2, 0.2, 6.4, { p: [s * 0.8, 1.7, 0], c: 0x6d2a1e });
        for (const s of [-1, 1]) g.box(4, 0.18, 0.2, { p: [0, 1.62, s * 1.5], c: 0x6d2a1e });
        g.box(2, 0.3, 2, { p: [0, 1.95, 0], ...gold });
        g.box(1.5, 1.3, 1.5, { p: [0, 2.7, 0], c: 0xd8301f, c2: 0x8a1c14 });
        for (const a of [-1, 1]) for (const b of [-1, 1]) g.cyl(0.09, 0.09, 1.4, { p: [a * 0.78, 2.7, b * 0.78], ...gold, seg: 7 });
        for (let q = 0; q < 4; q++) g.group({ r: [0, (q * Math.PI) / 2, 0] }, () => g.box(0.7, 0.8, 0.06, { p: [0, 2.7, 0.78], c: 0xffe08a, glow: 1.1 }));
        P.roof4(g, 3.35, 3, 0.95, 0x1a1530, 0xffc83a);
        g.sphere(0.2, { p: [0, 4.42, 0], ...gold, seg: 10 });
        g.tube([[0, 4.5, 0.1], [0, 4.95, 0.3], [0, 5.3, 0.05]], 0.12, { ...gold, seg: 5, radial: 6, taper: 0.4 });
        for (let i = 0; i < 8; i++) {
          const s = i % 2 ? 1 : -1, z = -2.7 + (i >> 1) * 1.8, c = [0xe5352b, 0xffffff, 0x2f6fe0, 0xffc61a][i % 4];
          g.capsule(0.3, 0.45, { p: [s * 1.25, 0.6, z], c, seg: 8 });
          g.sphere(0.34, { p: [s * 1.25, 1.35, z], c: 0xffe0bd, seg: 9 });
          g.torus(0.335, 0.06, { p: [s * 1.25, 1.45, z], r: [Math.PI / 2, 0, 0], c: 0xffffff, seg: 10, tube: 4 });
        }
      });
      me.userData.live = true;
      const lamp = new THREE.PointLight(0xffb050, 0, 1);
      void lamp;
      const h = { x: 0, z: 0, y: 0, r: 2.3, h: 4.6, kind: "spin", s: 0, d: 0, path: m, solid: true };
      h.me = me;
      world.hazards.push(h);
      mk.push({ me, h, a: m.sOfU(ua), b: m.sOfU(ub), ph });
    }
    const f = {};
    let bang = 0.6;
    anim.push((dt, t, race) => {
      for (const q of mk) {
        const k = (t * 0.032 + q.ph) % 1, go = k < 0.5, e = go ? k * 2 : 2 - k * 2;
        const s = lerp(q.a, q.b, e), dd = Math.sin(t * 0.42 + q.ph * 20) * 3.8;
        const p = m.frame(s, dd, f);
        q.me.position.set(p.x, p.y + Math.abs(Math.sin(t * 5.4)) * 0.28, p.z);
        q.me.rotation.set(0, p.yaw + (go ? 0 : Math.PI), Math.sin(t * 5.4) * 0.05);
        Object.assign(q.h, { x: p.x, z: p.z, y: p.y, s: m.wrapS(s), d: dd });
      }
      // 花火
      bang -= dt;
      if (bang <= 0 && race?.fx) {
        bang = 0.45 + r() * 0.9;
        const c = race.humans?.[0]?.kart ?? { x: X(80), z: 40, yaw: 0 };
        const a = (c.yaw ?? 0) + (r() - 0.5) * 1.8, R = 130 + r() * 90;
        const x = c.x + Math.sin(a) * R, z = c.z + Math.cos(a) * R, y = 46 + r() * 34;
        race.fx.firework(x, y, z, FIREWORK[Math.floor(r() * FIREWORK.length)], 2.6 + r() * 1.6, 60);
        race.sound?.("bang", { x: c.x + Math.sin(a) * 40, z: c.z + Math.cos(a) * 40 }, 0.42, 0.6 + r() * 0.35);
      }
    });
    cornerSigns(ctx, [[1, -1], [2, 1], [3, 1], [4, 1], [5, -1], [6, -1], [7, 1], [8, 1], [9, -1], [10, 1], [11, 1], [0, 1]].map(([u, q]) => [u, q, { ds: [-5, 3], off: 0.7 }]));
    mountains(ctx, { r: 620, h: 130, n: 22, y: -8, c: 0x1f2458, c2: 0x3f2f70 });
    fallField(ctx, { kind: "petal", n: 130, cols: [0xffb0cc, 0xffd0e0, 0xffe6b0], size: [0.14, 0.26], vel: [0.9, -0.8, 0.4], sway: 1.2, glow: 1.2 });
    mist(ctx, [[X(100), 2.5, 170, 6, 6, 3, 6], [X(30), 2.5, -160, 6, 6, 3, 6]], { alpha: 0.18, c: 0xffd0a0 });
    void clamp;
    void scene;
  },
};
