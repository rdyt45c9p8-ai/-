// 5. こおり灯籠レイク：オーロラの夜、氷の湖、氷の灯籠、かまくら、雪だるま
import * as THREE from "three";
import * as P from "../props.js";
import { shade } from "../geo.js";
import { fbm, smoothstep, lerp, TAU, clamp } from "../util.js";
import { startGate, grandstand, crowdAlong, cornerSigns, lanternString, mountains } from "./common.js";
import { fallField, kayabuki, mist } from "./fxparts.js";

const S1 = new THREE.Color(0xf2f8ff), S2 = new THREE.Color(0xb4cdf2), RK = new THREE.Color(0x66709a), IC = new THREE.Color(0x7fc8ec);
const ICE = 0.3;
const lake = (x, z) => Math.hypot((x + 152) / 126, (z - 116) / 112);

export default {
  theme: {
    night: true,
    bgInt: 1.12,
    sky: { top: 0x06143c, mid: 0x123a78, horizon: 0x3f8fae, low: 0x2a5a80, clouds: 0.05, puffs: 0, seed: 8, stars: 1, moon: 0.9, aurora: 1.25, milky: 0.5, sunSize: 0, sunGlow: 0.4 },
    fog: [0x4f86ae, 120, 720],
    far: 960,
    sun: { color: 0xd4e4ff, intensity: 1.9, dir: [0.5, 0.66, -0.42] },
    hemi: [0x9cc0ff, 0x8898d8, 1.9],
    env: { ground: 0xa8c4e8, boost: 1.35 },
    envInt: 1.0,
    rim: 0x8ff0ff,
    shadow: 0.6,
    curb: [0xffffff, 0x2f8fd8],
    side: { snow: [0xe6f0ff, 0xffffff], ice: [0xa8dcf4, 0xd4f0ff] },
    under: 0x5a6a98,
    cliffColor: 0x8fa4d0,
    cliff: 0.6,
    pad: [0x1f8fff, 0x8ff4ff],
    thumb: { u: 1.35, d: 2, h: 5.4, look: 40, ly: 3.2, fov: 64 },
    intro: [{ u: -0.9, d: 0, side: 13, h: 7, go: 30, look: 46 }, { u: 1.6, side: -16, h: 10, go: 34, look: 52 }, { u: 7.4, side: 14, h: 9, go: 26, look: 40 }],
    terrain: {
      detail: "snow",
      falloff: () => 26,
      h(x, z, e, ry, ins) {
        const n = fbm(x * 0.014 + 7, z * 0.014 + 3, 4), q = lake(x, z);
        let h = lerp(ry - 0.05, 5 + (n - 0.4) * 14, smoothstep(4, 46, e));
        h += smoothstep(40, 170, e) * n * 42 * smoothstep(0.95, 1.4, q);
        h = lerp(ICE - 0.6, h, smoothstep(0.86, 1.12, q + (n - 0.5) * 0.12) * (e < 1 ? 1 : 1));
        if (e < 3) h = lerp(ry - 0.08, h, smoothstep(0, 3, e));
        void ins;
        return h;
      },
      color(c, x, y, z, ny, e, n) {
        c.copy(S1).lerp(S2, clamp((1 - ny) * 2.4 + (0.5 - n) * 0.5, 0, 0.8));
        c.lerp(RK, smoothstep(0.7, 0.5, ny));
        c.lerp(IC, smoothstep(1.0, 0.9, lake(x, z)) * 0.85);
      },
    },
  },
  build(ctx) {
    const { d, r, anim, course } = ctx;
    const X = (x) => d.xz(x), m = course.main;
    startGate(ctx, { c1: 0x2f6fd0, c2: 0x142a68, roof: 0xeaf4ff });
    grandstand(ctx, -0.44, 1, 3, { len: 24, roof: 0x3f8fd8 });
    crowdAlong(ctx, -0.95, -0.1, -1, { off: 1.4, skip: 0.45, step: 1.4 });
    const cold = [0x9fe8ff, 0xffffff, 0xb8b0ff, 0xffc0e8];
    for (const u of [-0.8, -0.62, -0.28, 0.3, 5.3, 6.4, 7.5, 9.8]) lanternString(ctx, u, { h: 6.6, n: 9, cols: [0xffffff, 0xffe2a8], pool: 0x6a4420 });

    // 氷の湖面
    const ice = d.mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x8fd6f2, roughness: 0.07, metalness: 0, envMapIntensity: 1.55, emissive: 0x1a6a98, emissiveIntensity: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }), { receive: true });
    ice.scale.set(130, 1, 116);
    ice.position.set(X(-152), ICE, 116);

    // 氷の灯籠
    const iceLamp = (c) => (g) => {
      for (const [y, R, h] of [[0.2, 0.62, 0.4], [1.35, 0.26, 1.9], [2.45, 0.56, 0.3]]) g.cyl(R, R * 1.06, h, { p: [0, y, 0], c: 0xc8f0ff, rough: 0.08, seg: 8, glow: 0.28 });
      g.cyl(0.42, 0.42, 0.72, { p: [0, 2.95, 0], c, glow: 1.9, seg: 8 });
      g.cone(0.82, 0.62, { p: [0, 3.6, 0], c: 0xe4f8ff, rough: 0.08, seg: 8, glow: 0.25 });
    };
    cold.forEach((c, i) => d.def("il" + i, iceLamp([0x7fe0ff, 0xffc070, 0xb8a0ff, 0xff9ad0][i])));
    let k = 0;
    const GC = [0x4fc8ff, 0xffa850, 0x9a80ff, 0xff7ac0], GP = [0x1a5a8a, 0x8a5420, 0x4a389a, 0x8a3068];
    for (const s of [-1, 1]) d.along(0.95, 4.45, 13, s * 1.0, (f) => {
      const i = k++ % 4;
      d.put("il" + i, f.x, f.y - 0.1, f.z, f.face, 1.1);
      d.glow(f.x, f.y + 3.2, f.z, GC[i], 6.4);
      d.pool(f.x, f.y + 0.07, f.z, GP[i], 12, f);
    });
    for (let i = 0; i < 46; i++) {
      const a = r() * TAU, R = Math.sqrt(r()) * 0.8, x = X(-152 + Math.cos(a) * 126 * R), z = 116 + Math.sin(a) * 112 * R;
      if (ctx.terrain.dist(x, z) < 4 || !d.free(x, z, 3)) continue;
      d.take(x, z, 3);
      const q = r.int(0, 3);
      d.put("il" + q, x, ICE, z, r() * TAU, 1 + r() * 0.8);
      d.glow(x, ICE + 3.4, z, GC[q], 7);
      d.pool(x, ICE + 0.06, z, GP[q], 13);
    }
    // 氷の彫刻：お城、くじら、とびら
    const iceO = { c: 0xb4e8ff, rough: 0.05, glow: 0.35 };
    d.one((g) => {
      for (const [x, z, h] of [[0, 0, 13], [-6, 2, 9], [6, 2, 9], [-3.4, 4.6, 7], [3.4, 4.6, 7]]) {
        g.cyl(1.9, 2.2, h, { p: [x, h / 2, z], ...iceO, seg: 8 });
        g.cone(2.6, 4.6, { p: [x, h + 2.2, z], c: 0xe8faff, rough: 0.05, glow: 0.45, seg: 8 });
        g.sphere(0.35, { p: [x, h + 4.8, z], c: 0xffe08a, glow: 1.6, seg: 8 });
      }
      g.box(11, 6, 5, { p: [0, 3, 1.4], ...iceO });
      g.cyl(1.7, 1.7, 0.6, { p: [0, 2, 4], r: [Math.PI / 2, 0, 0], c: 0xffc880, glow: 1.4, seg: 18 });
    }, X(-150), ICE - 0.1, 108, 0.4, 1.25);
    d.take(X(-150), 108, 13);
    d.glow(X(-150), 9, 108, 0x6fd0ff, 34);
    d.one((g) => {
      g.sphere(3, { p: [0, 2.6, 0], s: [1.6, 0.95, 1], ...iceO, seg: 22 });
      g.cone(1.7, 4.2, { p: [-5.6, 3.6, 0], r: [0, 0, 1.15], ...iceO, seg: 12 });
      for (const s of [-1, 1]) g.sphere(1.3, { p: [-7.6, 5.4, s * 1], s: [0.8, 0.24, 1.2], r: [s * 0.4, 0, 0.6], ...iceO, seg: 12 });
      g.tube([[1, 5, 0], [1, 7.6, 0], [0.1, 8.7, 0]], 0.3, { ...iceO, taper: 0.4 });
      g.tube([[1, 5, 0], [1.05, 7.6, 0], [2.1, 8.7, 0]], 0.3, { ...iceO, taper: 0.4 });
      for (const s of [-1, 1]) g.sphere(0.24, { p: [3.7, 3, s * 1.7], c: 0x1a3a68, seg: 8 });
    }, X(-196), ICE - 0.1, 156, 0.9, 1.3);
    d.take(X(-196), 156, 9);

    // かまくら
    d.def("kama", (g) => {
      g.dome(2.6, { p: [0, 0, 0], c: 0xffffff, c2: 0xc2d8f6, seg: 22, rough: 0.9 });
      g.cyl(1.2, 1.2, 0.5, { p: [0, 0.9, 2.2], r: [Math.PI / 2, 0, 0], c: 0xffb860, glow: 1.5, seg: 18 });
      g.torus(1.24, 0.28, { p: [0, 0.9, 2.36], c: 0xffffff, seg: 20, tube: 7, rough: 0.9 });
      g.box(0.9, 0.45, 0.6, { p: [0, 0.5, 2.6], c: 0x8a5a36 });
    });
    d.def("yuki", (g) => {
      g.sphere(1.0, { p: [0, 0.8, 0], c: 0xffffff, c2: 0xc6daf6, seg: 16, rough: 0.9 });
      g.sphere(0.72, { p: [0, 2.15, 0], c: 0xffffff, c2: 0xd0e2fa, seg: 14, rough: 0.9 });
      for (const s of [-1, 1]) g.sphere(0.085, { p: [s * 0.24, 2.26, 0.67], c: 0x1a1530, seg: 6 });
      g.cone(0.1, 0.42, { p: [0, 2.12, 0.86], r: [Math.PI / 2, 0, 0], c: 0xff8a2a, seg: 7 });
      g.cyl(0.52, 0.42, 0.62, { p: [0, 2.9, -0.04], r: [-0.12, 0, 0.1], c: 0xe5352b, seg: 12 });
      g.torus(0.68, 0.15, { p: [0, 1.62, 0], r: [Math.PI / 2, 0, 0], c: 0x2f7fe0, seg: 16, tube: 6 });
      for (const s of [-1, 1]) g.tube([[s * 0.8, 1.2, 0], [s * 1.5, 1.75, 0.1]], 0.07, { c: 0x6a4a34, seg: 2, radial: 5 });
    });
    d.def("kaya", kayabuki({ lit: 1.0, c: 0xeef4ff }));
    let kk = 0;
    for (const [u, s, n, o] of [[-0.2, 1, "kama", 6], [0.42, 1, "kama", 5], [0.5, -1, "kaya", 10], [4.7, 1, "kaya", 10], [5.25, -1, "kama", 5], [5.8, 1, "kaya", 11], [6.6, -1, "kaya", 11], [7.4, 1, "kama", 6], [7.8, -1, "kaya", 11], [8.5, 1, "kama", 5], [8.8, -1, "kaya", 11], [9.3, 1, "kaya", 11], [10.3, -1, "kama", 6], [10.6, 1, "kaya", 11]]) {
      const f = d.at(u, s * o, { out: true });
      if (ctx.terrain.dist(f.x, f.z) < o * 0.55 || !d.free(f.x, f.z, o * 0.6)) continue;
      const a = d.faceTo(f.x, f.z);
      d.put(n, f.x, f.ty - 0.35, f.z, a, 1.15);
      d.take(f.x, f.z, o * 0.8);
      d.glow(f.x + Math.sin(a) * 3, f.ty + 1.6, f.z + Math.cos(a) * 3, 0xffa850, 7);
      d.pool(f.x + Math.sin(a) * 4.4, f.ty + 0.1, f.z + Math.cos(a) * 4.4, 0x8a4c1c, 10);
      kk++;
    }
    d.scatter(34, { min: 1.6, max: 9, r: 1.4, test: (x, z) => lake(x, z) > 1.05 }, (x, z, y) => d.put("yuki", x, y - 0.1, z, d.faceTo(x, z), 0.9 + r() * 0.4));
    // 雪の木
    d.def("sp1", P.pine(0x4f86a0, { h: 7, snow: true }), "leaf");
    d.def("sp2", P.pine(0x3f7090, { h: 10, n: 5, snow: true, fat: 1.15 }), "leaf");
    d.scatter(300, { min: 5, max: 120, r: 2.3, test: (x, z) => lake(x, z) > 1.12 }, (x, z, y) => d.put(r() < 0.6 ? "sp1" : "sp2", x, y - 0.4, z, r() * TAU, 0.85 + r() * 0.75));
    d.def("rks", P.rock(0x8a94b8, { seed: 5 }));
    d.scatter(50, { min: 2, max: 50, r: 1.4, test: (x, z) => lake(x, z) > 1.05 }, (x, z, y) => d.put("rks", x, y - 0.3, z, r() * TAU, 0.7 + r() * 1.3));
    const pg = [X(-46), -60];
    d.one(P.pagoda({ lit: 0.9, roof: 0xeaf4ff, c: 0x9a3a3a }), pg[0], d.h(...pg) - 0.8, pg[1], 0.2);
    d.take(...pg, 9);
    d.glow(pg[0], d.h(...pg) + 9, pg[1], 0xffb060, 18);

    // ---- すべってくるペンギン型のそり ----
    const L = [];
    for (let i = 0; i < 6; i++) {
      const me = d.live((g) => {
        g.capsule(0.62, 1.1, { p: [0, 0.62, 0], r: [Math.PI / 2, 0, 0], c: 0x24386e, seg: 12 });
        g.capsule(0.5, 0.95, { p: [0, 0.48, 0.12], r: [Math.PI / 2, 0, 0], c: 0xffffff, seg: 12 });
        g.sphere(0.5, { p: [0, 0.95, 1.0], c: 0x24386e, seg: 12 });
        for (const s of [-1, 1]) {
          g.sphere(0.17, { p: [s * 0.2, 1.08, 1.36], s: [1, 1.2, 0.6], c: 0xffffff, seg: 8 });
          g.sphere(0.08, { p: [s * 0.2, 1.1, 1.46], c: 0x101428, seg: 6 });
          g.sphere(0.5, { p: [s * 0.72, 0.6, 0.1], s: [0.75, 0.16, 0.42], r: [0, 0, -s * 0.3], c: 0x24386e, seg: 8 });
        }
        g.cone(0.15, 0.36, { p: [0, 0.94, 1.58], r: [Math.PI / 2, 0, 0], c: 0xffb020, seg: 8 });
        g.torus(0.46, 0.1, { p: [0, 0.8, 0.72], r: [0.3, 0, 0], c: 0xe5352b, seg: 14, tube: 5 });
      });
      me.userData.live = true;
      const h = { x: 0, z: 0, y: 0, r: 0.75, h: 1.6, kind: "spin", s: 0, d: 0, path: m };
      h.onSmash = () => (h.gone = 3);
      h.me = me;
      ctx.world.hazards.push(h);
      L.push({ me, h, s: lerp(m.sOfU(1.35), m.sOfU(4.1), i / 5), p: r() * TAU, v: 0.5 + r() * 0.3 });
    }
    const f = {};
    anim.push((dt, t) => {
      for (const q of L) {
        const a = t * q.v + q.p, dd = Math.sin(a) * 9.4;
        m.frame(q.s + Math.sin(a * 2) * 3, dd, f);
        q.h.gone = Math.max(0, (q.h.gone ?? 0) - dt);
        q.me.visible = q.h.gone <= 0;
        q.me.position.set(f.x, f.y + 0.02, f.z);
        q.me.rotation.set(0, f.yaw - (Math.cos(a) > 0 ? 1 : -1) * Math.PI / 2 * clamp(Math.abs(Math.cos(a)) * 3, 0.2, 1), Math.sin(a * 3) * 0.08);
        Object.assign(q.h, { x: f.x, z: f.z, y: f.y, s: m.wrapS(q.s), d: dd, off: q.h.gone > 0 });
      }
    });
    cornerSigns(ctx, [[0, -1], [1, 1], [4, 1], [5, -1], [6, -1], [7, 1], [8, 1], [9, 1], [10, 1]].map(([u, q]) => [u, q, { ds: [-5, 3], off: 1.2 }]));
    mountains(ctx, { r: 650, h: 58, n: 30, y: -6, c: 0xcfe4fb, c2: 0x5f93bd });
    mountains(ctx, { r: 860, h: 112, n: 24, y: -10, c: 0x9fc4ea, c2: 0x4a8cb0 });
    fallField(ctx, { kind: "soft", n: 420, cols: [0xffffff, 0xe4f2ff], size: [0.09, 0.22], vel: [0.7, -1.9, 0.3], sway: 0.8, flutter: 0, alpha: 0.95 });
    mist(ctx, [[X(-152), 1, 116, 90, 3, 16, 26]], { alpha: 0.1, soft: true, c: 0xbfe8ff, speed: 0.05 });
    void shade;
    void kk;
  },
};
