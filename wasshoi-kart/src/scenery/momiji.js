// 3. もみじ温泉とうげ：夕日の秋の山、温泉、旅館、滝、赤い橋
import * as THREE from "three";
import * as P from "../props.js";
import { mix, shade } from "../geo.js";
import { fbm, smoothstep, lerp, TAU, clamp } from "../util.js";
import { startGate, grandstand, crowdAlong, cornerSigns, lanternString, mountains } from "./common.js";
import { fallField, mist, waterfall, kayabuki } from "./fxparts.js";

const G1 = new THREE.Color(0x8f9a3a), G2 = new THREE.Color(0xd9a03a), LE = new THREE.Color(0xc9552c), RK = new THREE.Color(0x8d8078), DK = new THREE.Color(0x6d6a3a);
const LEAF = [0xf04a24, 0xe5331f, 0xff7a1f, 0xffa51f, 0xffc530, 0xd9281f, 0xff8f2a];

export default {
  theme: {
    bgInt: 1.05,
    sky: { top: 0x3b78c4, mid: 0x9cc6dc, horizon: 0xffe0a6, low: 0xe9b878, clouds: 0.3, puffs: 0.9, cloudColor: 0xfff3dc, cloudShade: 0xd9b0a0, seed: 21, sunSize: 0.06, sunGlow: 1.6 },
    fog: [0xf3d6a8, 130, 760],
    far: 1000,
    sun: { color: 0xffdca4, intensity: 3.4, dir: [-0.55, 0.5, 0.52] },
    hemi: [0xd8dcf0, 0xa8784a, 1.35],
    env: { ground: 0x9a7a4a, boost: 1 },
    rim: 0xffd9a0,
    curb: [0xffffff, 0xc23a22],
    road: { asphalt: { tex: { base: 0x72707c } }, wood: { tex: { base: 0xa5683f } } },
    side: { grass: [0x9aa040, 0xd0a040] },
    under: 0x5d3a2a,
    cliffColor: 0x7d6a58,
    cliff: 0.8,
    thumb: { u: 6.55, d: 0, h: 5.6, look: 36, ly: 1, fov: 60 },
    intro: [{ u: -0.9, d: 0, side: 13, h: 7, go: 30, look: 46 }, { u: 6.4, side: -13, h: 9, go: 34, look: 50 }, { u: 1.2, side: 16, h: 14, go: 22, look: 36 }],
    terrain: {
      detail: "grass",
      under: 7,
      falloff: () => 16,
      h(x, z, e, ry) {
        const n = fbm(x * 0.02 + 13, z * 0.02 + 5, 4);
        const west = smoothstep(20, -230, x);
        let h = ry + (n - 0.45) * 13 * smoothstep(3, 34, e);
        h += smoothstep(16, 120, e) * (6 + west * 44 + n * 26);
        // 橋の下は谷
        const v = Math.hypot((x + 128) / 44, (z + 96) / 34);
        h = lerp(Math.min(h, ry + 2), h, smoothstep(0.6, 1.4, v));
        return h;
      },
      color(c, x, y, z, ny, e, n) {
        c.copy(G1).lerp(G2, clamp(n * 1.5 - 0.2, 0, 1));
        const f = fbm(x * 0.05 + 20, z * 0.05, 3);
        c.lerp(LE, smoothstep(0.5, 0.68, f) * 0.8);
        c.lerp(DK, smoothstep(0.42, 0.3, f) * 0.5);
        c.lerp(RK, smoothstep(0.78, 0.6, ny));
      },
    },
  },
  build(ctx) {
    const { d, r, anim, course, world } = ctx;
    const X = (x) => d.xz(x), m = course.main;
    startGate(ctx, { c1: 0xc9402c, c2: 0x3a2030, roof: 0x4a3a4a });
    grandstand(ctx, -0.44, 1, 2, { len: 22, roof: 0xc23a22 });
    crowdAlong(ctx, -0.95, -0.1, -1, { off: 1.2, skip: 0.4, step: 1.4 });
    for (const u of [-0.75, -0.3, 0.32, 11.4, 12.4]) lanternString(ctx, u, { h: 6.4, n: 8, cols: [0xffffff, 0xffe0b0] });

    // もみじ
    [3, 9, 14].forEach((s, i) => d.def("mo" + i, P.maple({ seed: s }), "leaf", { cell: 80 }));
    const put = (x, z, y, k = 1) => d.put("mo" + r.int(0, 2), x, y - 0.3, z, r() * TAU, (0.95 + r() * 0.6) * k, r.pick(LEAF));
    d.along(0.1, 13.0, 8.5, -2.6, (f) => {
      if (Math.abs(f.ty - f.y) < 5 && d.free(f.x, f.z, 1.6) && r() < 0.8) (d.take(f.x, f.z, 2.2), put(f.x, f.z, f.ty, 1.05));
    });
    d.along(0.1, 13.0, 9.5, 2.6, (f) => {
      if (Math.abs(f.ty - f.y) < 5 && d.free(f.x, f.z, 1.6) && r() < 0.75) (d.take(f.x, f.z, 2.2), put(f.x, f.z, f.ty, 1.05));
    });
    d.scatter(330, { min: 4, max: 110, r: 2.5 }, (x, z, y) => put(x, z, y, 1.1));
    d.def("pin", P.pine(0x3f7a4a, { h: 8 }), "leaf");
    d.scatter(130, { min: 9, max: 125, r: 2.2 }, (x, z, y) => d.put("pin", x, y - 0.4, z, r() * TAU, 1 + r() * 0.8));
    d.def("rkA", P.rock(0x9a8f86, { seed: 3, moss: true }));
    d.scatter(80, { min: 1.6, max: 60, r: 1.2 }, (x, z, y) => d.put("rkA", x, y - 0.2, z, r() * TAU, 0.6 + r() * 1.7));
    d.def("gr", P.grass(0xc9b04a), "leaf", { cast: false });
    d.def("higan", P.flower(0xf0402e), "leaf", { cast: false });
    d.scatter(460, { min: 0.6, max: 18, r: 0.3, keep: false }, (x, z, y) => d.put(r() < 0.7 ? "gr" : "higan", x, y, z, r() * TAU, 1 + r() * 0.8));

    // ---- 温泉 ----
    const water = new THREE.MeshStandardMaterial({ color: 0x5fd3cf, roughness: 0.08, envMapIntensity: 1.3, emissive: 0x1c7a80, emissiveIntensity: 0.45 });
    const steam = [];
    const saru = (g, c = 0xa87850) => {
      g.capsule(0.42, 0.4, { p: [0, 0.35, 0], c, c2: shade(c, -0.25), seg: 9 });
      g.sphere(0.42, { p: [0, 1.05, 0], c, seg: 11 });
      g.sphere(0.32, { p: [0, 1.0, 0.18], s: [1, 0.9, 0.72], c: 0xe8806a, seg: 10 });
      for (const s of [-1, 1]) {
        g.sphere(0.13, { p: [s * 0.4, 1.08, 0], c: 0xe8806a, seg: 7 });
        g.sphere(0.045, { p: [s * 0.12, 1.08, 0.42], c: 0x1a1530, seg: 5 });
      }
      g.box(0.5, 0.12, 0.42, { p: [0, 1.48, 0], c: 0xffffff });
    };
    d.def("saru", (g) => saru(g), "prop");
    const onsen = (cx, cz, R) => {
      const x = X(cx), y = d.h(x, cz) + 0.25;
      const p = d.mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), water, {});
      p.scale.set(R, 1, R * 0.8);
      p.position.set(x, y, cz);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        d.put("rkA", x + Math.cos(a) * R * 1.03, y - 0.45, cz + Math.sin(a) * R * 0.83, r() * TAU, 0.75 + r() * 0.5);
      }
      for (let i = 0; i < 3; i++) d.put("saru", x + (r() - 0.5) * R * 1.1, y - 0.45, cz + (r() - 0.5) * R * 0.8, r() * TAU, 1);
      steam.push([x, y, cz, R * 0.8, 7, 4.2, 12]);
      d.take(x, cz, R + 1.5);
    };
    for (const [x, z, R] of [[-76, 116, 6.5], [-70, 66, 6], [-172, 2, 6], [-12, 66, 5], [-90, 2, 6.5], [-44, 4, 5.5], [-60, -62, 6]]) if (ctx.terrain.dist(X(x), z) > R + 1.2) onsen(x, z, R);
    mist(ctx, steam, { alpha: 0.34, c: 0xfff6ea });

    // 旅館
    d.def("ryo", P.machiya({ w: 13, d: 8, floors: 3, wall: 0xf3e4c8, roof: 0x4a4654, noren: 0xc23a22, lit: 0.55 }));
    d.def("ryo2", P.machiya({ w: 8, d: 6.5, floors: 2, wall: 0xf3e4c8, roof: 0x5a4a4a, noren: 0x1f3f8c, lit: 0.55 }));
    d.def("kaya", kayabuki({ lit: 0.5, c: 0xa8804a }));
    for (const [n, x, z, s] of [["ryo", -58, 152, 11], ["ryo", 26, 100, 10], ["ryo2", 26, 60, 7], ["ryo2", -16, 152, 7], ["ryo", -84, -20, 10], ["ryo2", -30, -58, 7], ["kaya", 26, -8, 8], ["ryo2", -170, 66, 7], ["kaya", -230, 30, 8], ["ryo", -8, -120, 10], ["kaya", -70, -240, 8], ["ryo2", -110, -128, 7]]) {
      const x1 = X(x);
      if (ctx.terrain.dist(x1, z) < s * 0.62) continue;
      d.put(n, x1, d.h(x1, z) - 0.9, z, d.faceTo(x1, z), 1);
      d.take(x1, z, s);
    }
    d.def("toro", (g) => {
      const c = 0xa39c96;
      g.cyl(0.42, 0.5, 0.3, { p: [0, 0.15, 0], c, seg: 6 });
      g.cyl(0.18, 0.22, 1.1, { p: [0, 0.8, 0], c, seg: 8 });
      g.cyl(0.44, 0.3, 0.24, { p: [0, 1.45, 0], c, seg: 6 });
      g.cyl(0.3, 0.3, 0.46, { p: [0, 1.8, 0], c: 0xffc97a, glow: 1.1, seg: 6 });
      g.cone(0.66, 0.5, { p: [0, 2.26, 0], c: shade(c, -0.12), seg: 6 });
    });
    d.along(0.4, 6.9, 15, 1.1, (f) => Math.abs(f.ty - f.y) < 3 && d.put("toro", f.x, f.y - 0.15, f.z, f.face, 1.1));
    d.along(8.1, 13.3, 15, -1.1, (f) => Math.abs(f.ty - f.y) < 3 && d.put("toro", f.x, f.y - 0.15, f.z, f.face, 1.1));

    // 赤い橋の柱とアーチ
    const s0 = m.sOfU(7.2), s1 = m.sOfU(7.85);
    for (const t of [0.12, 0.88]) {
      const f = m.frame(lerp(s0, s1, t), 0, {});
      d.one((g) => {
        for (const s of [-1, 1]) {
          g.cyl(0.55, 0.75, 34, { p: [s * 6.6, -17.6, 0], c: 0xc9301f, c2: 0x7d1c14, seg: 10 });
          g.torus(0.62, 0.12, { p: [s * 6.6, -1.4, 0], r: [Math.PI / 2, 0, 0], c: 0xffc61a, metal: 0.5, seg: 12, tube: 5 });
        }
        for (const y of [-3, -10, -17]) g.box(14, 0.5, 0.6, { p: [0, y, 0], c: 0xc9301f });
      }, f.x, f.cy, f.z, f.yaw);
    }
    d.one((g) => {
      for (const s of [-1, 1]) {
        const pt = [];
        for (let i = 0; i <= 14; i++) {
          const t = i / 14, f = m.frame(lerp(s0 + 2, s1 - 2, t), s * 7.4, {});
          pt.push([f.x, f.cy - 9 + Math.sin(t * Math.PI) * 8, f.z]);
        }
        g.tube(pt, 0.42, { c: 0xd8351f, seg: 28, radial: 7 });
        for (let i = 2; i < 13; i++) g.tube([pt[i], [pt[i][0], m.frame(lerp(s0 + 2, s1 - 2, i / 14), 0, {}).cy - 0.7, pt[i][2]]], 0.16, { c: 0xd8351f, seg: 1, radial: 5 });
      }
    }, 0, 0, 0);

    // 滝
    const w = d.at(8.55, 20, { out: true });
    const wy = d.h(w.x, w.z);
    waterfall(ctx, w.x, Math.max(wy, w.y + 12) + 6, w.z, Math.atan2(m.frame(w.s, 0, {}).x - w.x, m.frame(w.s, 0, {}).z - w.z), 9, 24);
    d.one((g) => {
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) g.blob(3.2, { p: [s * (6.4 + r() * 1.4), 3 - i * 5, -1.6 + r()], c: 0x8d8078, c2: 0x5a504a, flat: true, bump: 0.4, seed: i + s * 7, detail: 2 });
      g.blob(4.4, { p: [0, 5.6, -3.4], s: [2, 0.8, 1], c: 0x8d8078, c2: 0x5a504a, flat: true, bump: 0.35, seed: 3, detail: 2 });
    }, w.x, Math.max(wy, w.y + 12) + 3, w.z, Math.atan2(m.frame(w.s, 0, {}).x - w.x, m.frame(w.s, 0, {}).z - w.z));

    // 五重塔と鳥居
    const pg = [-86, -190];
    if (ctx.terrain.dist(X(pg[0]), pg[1]) > 7) {
      d.one(P.pagoda({ lit: 0.4 }), X(pg[0]), d.h(X(pg[0]), pg[1]) - 0.8, pg[1], 0.3);
      d.take(X(pg[0]), pg[1], 9);
    }
    for (const u of [9.55, 9.7, 9.85]) {
      const f = m.frame(m.sOfU(u), 0, {});
      d.one(P.torii(0xd8351f, f.wl + f.wr + 1.6, 9.5), f.x, f.cy - 0.1, f.z, f.yaw);
    }

    // ---- ころがる大きな温泉まんじゅう ----
    const balls = [];
    for (const [ua, ub, ph] of [[10.75, 9.6, 0], [12.7, 11.9, 0.5]]) {
      const me = d.live((g) => {
        g.sphere(1.5, { s: [1, 0.92, 1], c: 0x9a5a34, c2: 0x7a4226, seg: 22, rough: 0.35 });
        for (let i = 0; i < 3; i++) g.torus(0.3 + i * 0.2, 0.05, { p: [0, 0, 1.36 - i * 0.05], c: 0x4a2414, seg: 14, tube: 4 });
        for (let i = 0; i < 3; i++) g.tube([[-0.4 + i * 0.4, 1.36, -0.3], [-0.3 + i * 0.4, 1.42, 0], [-0.4 + i * 0.4, 1.36, 0.3]], 0.06, { c: 0x4a2414, seg: 5, radial: 5 });
      });
      me.userData.live = true;
      const h = { x: 0, z: 0, y: 0, r: 1.35, h: 2.6, kind: "spin", s: 0, d: 0, path: m, off: false };
      h.onSmash = () => (h.gone = 2.2);
      world.hazards.push(h);
      balls.push({ me, h, a: m.sOfU(ua), b: m.sOfU(ub), ph, roll: 0 });
    }
    const f = {};
    anim.push((dt, t, race) => {
      for (const b of balls) {
        const T = 11, k = ((t / T + b.ph) % 1), s = lerp(b.a, b.b, k);
        const q = m.frame(s, Math.sin(t * 0.8 + b.ph * 9) * 3.6, f);
        const y = q.y + 1.3 + Math.abs(Math.sin(t * 3.4)) * 0.7;
        b.roll += dt * 8;
        b.me.position.set(q.x, y, q.z);
        b.me.rotation.set(-b.roll, q.yaw, 0, "YXZ");
        b.h.gone = Math.max(0, (b.h.gone ?? 0) - dt);
        const vis = k > 0.03 && k < 0.97 && b.h.gone <= 0;
        b.me.visible = vis;
        Object.assign(b.h, { x: q.x, z: q.z, y: q.y, s: m.wrapS(s), d: Math.sin(t * 0.8 + b.ph * 9) * 3.6, off: !vis });
      }
      void race;
    });
    cornerSigns(ctx, [[1, 1], [2, 1], [3, 1], [4, 1], [5, -1], [6, -1], [8, 1], [9, 1], [10, 1], [11, 1], [12, -1], [13, -1]].map(([u, k]) => [u, k, { ds: [-5, 3], off: 1.0 }]));
    mountains(ctx, { r: 640, h: 78, n: 26, y: -6, c: 0xb56a3a, c2: 0xf0cf98 });
    mountains(ctx, { r: 860, h: 150, n: 22, y: -10, c: 0xb59aa0, c2: 0xf6ddb2 });
    fallField(ctx, { kind: "leaf", n: 340, cols: LEAF, size: [0.22, 0.42], vel: [-1.3, -1.5, 0.6], sway: 1.3, spin: 1.2 });
    void mix;
  },
};
