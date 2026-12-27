// 2. ひまわりふみきり街道：夏の田舎道、ひまわり畑、田んぼ、川、一両電車
import * as THREE from "three";
import * as P from "../props.js";
import { mix } from "../geo.js";
import { fbm, smoothstep, lerp, TAU, clamp } from "../util.js";
import { startGate, grandstand, crowdAlong, cornerSigns, bunting, mountains } from "./common.js";
import { fallField, utilityPoles, kayabuki, postbox, vending } from "./fxparts.js";

const G1 = new THREE.Color(0x5cb03e), G2 = new THREE.Color(0xa9d94f), DI = new THREE.Color(0xc09a5c), DK = new THREE.Color(0x3f8f3a), SA = new THREE.Color(0xd9c79a), RK = new THREE.Color(0x8f8a78);
const RX = 62;
const river = (x, z) => 1 - smoothstep(9, 23, Math.abs(x + 74 + Math.sin(z * 0.017) * 20));
const rail = (x) => 1 - smoothstep(3.2, 13, Math.abs(x - RX));

export default {
  theme: {
    bgInt: 1.1,
    sky: { top: 0x1467dc, mid: 0x4fb0f5, horizon: 0xd8f2ff, low: 0xb9dfa8, clouds: 0.22, puffs: 1.35, cloudShade: 0xa9cbef, seed: 11, sunSize: 0.05 },
    fog: [0xcfeaf6, 210, 980],
    far: 1150,
    sun: { color: 0xfff1cc, intensity: 3.35, dir: [0.42, 0.8, 0.38] },
    hemi: [0xc2e4ff, 0x98a858, 1.38],
    env: { ground: 0x8fa84a, boost: 1 },
    rim: 0xa8d0f0,
    curb: [0xffffff, 0xff9a1f],
    road: { farm: {}, dirt: {}, grass: {} },
    side: { grass: [0x63b041, 0xa2d650] },
    under: 0x7d5a40,
    cliffColor: 0x8f6b42,
    cliff: 0.5,
    water: { y: -1.6, deep: 0x1c86b8, shallow: 0x5fd0d2, foam: 0xffffff, shoreDepth: 2.6, foamAmt: 0.35 },
    thumb: { u: 5.86, d: 1, h: 5.4, look: 34, ly: 1.4, fov: 60 },
    intro: [{ u: -0.9, d: 0, side: 13, h: 7, go: 30, look: 46 }, { u: 3.6, side: -15, h: 12, go: 30, look: 44 }, { u: 5.6, side: 13, h: 8, go: 26, look: 40 }],
    terrain: {
      detail: "grass",
      falloff: () => 24,
      h(x, z, e, ry, ins) {
        const n = fbm(x * 0.012 + 3, z * 0.012 + 8, 4);
        let h = lerp(ry - 0.1, 1.2 + (n - 0.4) * 9 * smoothstep(20, 90, e), smoothstep(3, 42, e));
        h += smoothstep(70, 190, e) * n * 26 * (x > -20 ? 1 : 0.35);
        h = lerp(h, 1.05, rail(x) * smoothstep(1.5, 8, e));
        h = lerp(h, -5.2, river(x, z));
        void ins;
        return h;
      },
      color(c, x, y, z, ny, e, n) {
        c.copy(G1).lerp(G2, clamp(n * 1.3 - 0.15, 0, 1));
        // 畑のしま
        const f = smoothstep(0.55, 0.62, fbm(x * 0.013 + 40, z * 0.013, 2));
        if (e > 9) c.lerp(Math.sin(x * 0.55) > 0 ? DK : DI, f * 0.75 * smoothstep(9, 16, e));
        c.lerp(SA, smoothstep(0.6, -0.6, y));
        c.lerp(RK, smoothstep(0.8, 0.6, ny));
        c.lerp(RK, rail(x) * smoothstep(3.4, 2.4, Math.abs(x - RX)) * 0.85);
      },
    },
  },
  build(ctx) {
    const { d, r, anim, scene, course, world } = ctx;
    const X = (x) => d.xz(x);
    startGate(ctx, { c1: 0x2f9a4a, c2: 0x1f2a68, roof: 0xb98f4e });
    grandstand(ctx, -0.42, -1, 2, { len: 24, roof: 0xffb300 });
    crowdAlong(ctx, -0.95, -0.12, 1, { off: 1.6, skip: 0.45, step: 1.5 });
    for (const u of [-0.8, -0.62, -0.28]) bunting(ctx, u, { h: 6.4, cols: [0xffc61a, 0xffffff, 0x3fae5a, 0xff8a2a] });

    // ひまわり畑
    d.def("sun", P.sunflower(), "leaf", { cast: false, cell: 60 });
    d.def("sunL", P.sunflower({ lod: true }), "leaf", { cast: false, cell: 80 });
    const row = (u0, u1, side, from, n, gap = 1.35) => {
      for (let k = 0; k < n; k++) d.along(u0, u1, gap, side * (from + k * 1.5), (f) => {
        if (Math.abs(f.x - X(RX)) < 5 || r() < 0.06) return;
        const x = f.x + (r() - 0.5) * 0.6, z = f.z + (r() - 0.5) * 0.6;
        if (ctx.terrain.dist(x, z) < 1.2) return;
        const y = d.h(x, z);
        if (y < 0.4) return;
        d.put(k < 2 ? "sun" : "sunL", x, y - 0.1, z, f.face + (r() - 0.5) * 0.5, 1.15 + r() * 0.5);
      }, { off: r() });
    };
    row(3.45, 4.5, -1, 1.8, 6);
    row(4.35, 5.7, 1, 2.0, 5);
    row(5.2, 6.5, -1, 1.8, 6);
    row(6.3, 7.45, 1, 2.0, 5);
    row(6.9, 7.9, -1, 1.8, 4);
    row(1.1, 1.75, 1, 2.2, 5);
    row(9.4, 9.95, -1, 2.2, 5);
    d.scatter(520, { min: 13, max: 62, r: 0.4, keep: false, test: (x, z, y) => y > 0.7 && y < 11 && x * ctx.mx > 74 && fbm(x * 0.02 + 9, z * 0.02 + 1, 2) > 0.46 }, (x, z, y) => d.put("sunL", x, y - 0.1, z, r() * 0.8 - 0.4 + 0.5, 1.5 + r() * 0.5));

    // 一面の畑
    const fk = ctx.Q.fx > 0.9 ? 1.9 : ctx.Q.fx > 0.6 ? 2.4 : 3.1;
    for (const [px, pz, w, h] of [[150, 160, 34, 44], [160, 78, 26, 26], [120, 20, 34, 40], [112, -40, 26, 34], [226, 70, 26, 70], [222, -60, 30, 50], [130, -120, 34, 34], [100, 90, 30, 40], [60, -146, 34, 20], [140, 250, 60, 30]])
      for (let i = -w / 2; i <= w / 2; i += fk) for (let j = -h / 2; j <= h / 2; j += fk) {
        const x = X(px + i + (r() - 0.5) * 0.7), z = pz + j + (r() - 0.5) * 0.7, e = ctx.terrain.dist(x, z);
        if (e < 2.2 || Math.abs(x - X(RX)) < 6) continue;
        const y = d.h(x, z);
        if (y > 0.7) d.put("sunL", x, y - 0.1, z, (r() - 0.5) * 0.9 + 0.5 * ctx.mx, 1.35 + r() * 0.4);
      }
    // 田んぼ（水をはった四角）
    d.def("rice", P.rice(), "leaf", { cast: false, cell: 70 });
    const pad = new THREE.MeshStandardMaterial({ color: 0x6fa8a0, roughness: 0.12, metalness: 0, envMapIntensity: 1.2 });
    for (const [px, pz, w, h] of [[-26, 70, 34, 26], [-26, 36, 34, 34], [-28, -20, 30, 40], [-26, -66, 34, 34], [16, 60, 30, 44], [17, 2, 28, 52], [18, -60, 26, 50]]) {
      const y = Math.max(1.1, Math.max(...[[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => d.h(X(px + (a * w) / 2), pz + (b * h) / 2))) + 0.05);
      if (ctx.terrain.dist(X(px), pz) < 12) continue;
      const m = d.mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), pad, { receive: true });
      m.position.set(X(px), y, pz);
      d.one((g) => {
        for (const s of [-1, 1]) {
          g.box(w + 1.6, 1.4, 0.8, { p: [0, -0.45, (s * h) / 2], c: 0x8fbf4a, c2: 0x7d5a40 });
          g.box(0.8, 1.4, h, { p: [(s * w) / 2, -0.45, 0], c: 0x8fbf4a, c2: 0x7d5a40 });
        }
      }, X(px), y, pz);
      for (let i = -w / 2 + 1.4; i < w / 2 - 1; i += 1.7) for (let j = -h / 2 + 1.2; j < h / 2 - 0.9; j += 1.35) d.put("rice", X(px + i + (r() - 0.5) * 0.2), y - 0.05, pz + j, r() * 6, 1.25 + r() * 0.3);
      d.take(X(px), pz, Math.max(w, h) * 0.62);
    }
    // かかし
    const kaka = (g) => {
      g.cyl(0.06, 0.06, 2.6, { p: [0, 1.2, 0], c: 0x8a5a36, seg: 6 });
      g.box(2, 0.1, 0.1, { p: [0, 1.7, 0], c: 0x8a5a36 });
      g.capsule(0.3, 0.5, { p: [0, 1.5, 0], c: 0x2f5fb0, seg: 8 });
      for (const s of [-1, 1]) g.capsule(0.15, 0.55, { p: [s * 0.6, 1.7, 0], r: [0, 0, Math.PI / 2], c: 0x2f5fb0, seg: 6 });
      g.sphere(0.32, { p: [0, 2.2, 0], c: 0xf5e6c8, seg: 10 });
      g.cone(0.62, 0.42, { p: [0, 2.55, 0], c: 0xd9b36a, seg: 12 });
      for (const s of [-1, 1]) g.sphere(0.04, { p: [s * 0.11, 2.24, 0.3], c: 0x222233, seg: 5 });
    };
    for (const [x, z] of [[-26, 52], [16, 34], [-26, -44], [130, 90], [214, 60], [160, -110]]) d.one(kaka, X(x), Math.max(1.1, d.h(X(x), z)), z, r() * 6, 1.2);

    // かやぶきの家、町の小物
    d.def("kaya0", kayabuki({}), "prop");
    d.def("kaya1", kayabuki({ w: 9.5, c: 0xa67c42 }), "prop");
    for (const [x, z, a, k] of [[30, 146, 2.9, 0], [-20, 150, 3.0, 1], [142, 236, 3.3, 0], [170, 238, 3.0, 1], [212, 160, -1.7, 0], [140, 168, 0.6, 1], [100, -156, 0.3, 1], [38, -196, 0.1, 0], [-28, -190, 0.4, 1], [218, -92, -1.8, 0], [118, -24, 1.5, 1], [234, 26, -1.6, 0]]) {
      const x1 = X(x);
      if (ctx.terrain.dist(x1, z) < 6) continue;
      d.put("kaya" + k, x1, d.h(x1, z) - 0.4, z, a * ctx.mx, 1);
      d.take(x1, z, 8);
    }
    d.def("post", postbox());
    d.def("vend", vending());
    for (const [n, u, s] of [["post", 0.2, 1], ["vend", 0.34, 1], ["vend", 2.4, -1], ["post", 2.6, -1], ["vend", 9.9, 1]]) {
      const f = d.at(u, s * 1.6, { out: true });
      d.put(n, f.x, f.y - 0.05, f.z, Math.atan2(-s * ctx.mx * -f.hz, -s * ctx.mx * f.hx) , 1.25);
    }
    utilityPoles(ctx, 0.15, 3.3, -1, { off: 2.6 });
    utilityPoles(ctx, 7.8, 10.6, 1, { off: 3 });

    // 水車小屋
    const wx = X(-52), wz = 96, wy = Math.max(0.4, d.h(wx, wz));
    d.one(P.machiya({ w: 6, d: 6, floors: 1, wall: 0xc9a77a, roof: 0x7d5a3a, noren: 0x2f7fc1 }), wx + 3 * ctx.mx, wy - 0.4, wz, 0);
    const wheel = d.live((g) => {
      for (const s of [-1, 1]) g.torus(2.8, 0.16, { p: [s * 0.6, 0, 0], r: [0, Math.PI / 2, 0], c: 0x8a5a36, seg: 26, tube: 5 });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        g.box(0.12, 2.8, 0.14, { p: [0, Math.cos(a) * 1.4, Math.sin(a) * 1.4], r: [a, 0, 0], c: 0xa87447 });
        g.box(1.5, 0.1, 0.7, { p: [0, Math.cos(a) * 2.8, Math.sin(a) * 2.8], r: [a, 0, 0], c: 0x9a6b42 });
      }
    });
    wheel.position.set(wx - 1.6 * ctx.mx, wy + 1.4, wz);
    wheel.userData.live = true;
    anim.push((dt) => (wheel.rotation.x += dt * 0.8));

    // 木、草
    d.def("tr1", P.tree(0x4fa53c, { seed: 4, h: 4.4 }), "leaf");
    d.def("tr2", P.tree(0x74bd44, { seed: 8, h: 3.4, n: 4 }), "leaf");
    d.def("bamb", P.bambooTree(), "leaf");
    d.def("gr", P.grass(0x7fc84a), "leaf", { cast: false });
    d.def("fw", P.flower(0xffffff), "leaf", { cast: false });
    const okR = (x) => Math.abs(x - X(RX)) > 7;
    d.scatter(190, { min: 7, max: 120, r: 2.4, test: (x, z, y) => y > 0.8 && okR(x) && fbm(x * 0.02, z * 0.02, 2) > 0.42 }, (x, z, y) => d.put(r() < 0.55 ? "tr1" : "tr2", x, y - 0.2, z, r() * TAU, 0.95 + r() * 0.7, mix(0xffffff, 0xe3f5b0, r())));
    d.scatter(60, { min: 6, max: 70, r: 2, test: (x, z, y) => y > 1 && okR(x) && x * ctx.mx > 100 && z > 100 }, (x, z, y) => d.put("bamb", x, y - 0.2, z, r() * TAU, 0.9 + r() * 0.4));
    d.scatter(560, { min: 0.8, max: 18, r: 0.3, keep: false, test: (x, z, y) => y > 0.6 && okR(x) }, (x, z, y) => d.put(r() < 0.8 ? "gr" : "fw", x, y, z, r() * TAU, 1 + r() * 0.8));
    // 小さな神社の森
    const sh = d.at(7.9, 16, { out: true });
    d.one(P.torii(0xe0402c, 5, 5), sh.x, d.h(sh.x, sh.z) - 0.1, sh.z, Math.atan2(-(sh.x - course.main.frame(sh.s, 0, {}).x), -(sh.z - course.main.frame(sh.s, 0, {}).z)));

    // ---- 線路と一両電車 ----
    const rx = X(RX);
    d.def("sleeper", (g) => g.box(2.6, 0.16, 0.42, { p: [0, 0, 0], c: 0x6d4f3a }), "prop", { cast: false });
    for (let z = -420; z < 440; z += 1.25) if (ctx.terrain.dist(rx, z) > 0.4) d.put("sleeper", rx, 1.14, z, 0, 1);
    for (let z0 = -420; z0 < 440; z0 += 60) d.one((g) => {
      for (const s of [-1, 1]) g.box(0.12, 0.16, 60.2, { p: [s * 0.78, 0, 30], c: 0xc9ced8, metal: 0.7, rough: 0.3 });
    }, rx, 1.32, z0);
    // 踏切
    const cross = [];
    for (const uu of [0.6, 9.2]) {
      const p = course.main;
      // x = RX を横切る所を探す
      let bs = 0, bd = 1e9;
      const s0 = p.sOfU(uu);
      for (let s = s0 - 90; s < s0 + 90; s += 0.5) {
        const f = p.frame(s, 0, {});
        if (Math.abs(f.x - rx) < bd) {
          bd = Math.abs(f.x - rx);
          bs = f.s;
        }
      }
      const c = p.frame(bs, 0, {}), bars = [], lamps = [];
      d.one((g) => g.box(4.2, 0.1, (c.wl + c.wr) + 0.6, { p: [0, 0, 0], c: 0xd9c7a0, c2: 0xb9a57c }), rx, c.cy + 0.02, c.z);
      for (const s of [-1, 1]) {
        const f = p.frame(bs + s * 5, -s * (c.wr + 0.4), {});
        d.one((g) => {
          g.cyl(0.13, 0.15, 4.2, { p: [0, 2, 0], c: 0xffc61a, seg: 8 });
          for (let k = 0; k < 4; k++) g.cyl(0.155, 0.155, 0.42, { p: [0, 0.7 + k * 0.9, 0], c: 0x1a1530, seg: 8 });
          for (const a of [-1, 1]) g.box(1.7, 0.22, 0.08, { p: [0, 4.2, 0], r: [0, 0, a * 0.62], c: a > 0 ? 0xffc61a : 0x1a1530 });
          g.box(1.5, 0.5, 0.2, { p: [0, 3.1, 0], c: 0x1a1530 });
        }, f.x, f.y - 0.1, f.z, f.yaw + (s > 0 ? 0 : Math.PI));
        const L = [];
        for (const a of [-1, 1]) {
          const m = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), new THREE.MeshBasicMaterial({ color: 0x501010 }));
          const yaw = f.yaw + (s > 0 ? 0 : Math.PI);
          m.position.set(f.x + Math.cos(yaw) * a * 0.48, f.y + 3.0, f.z - Math.sin(yaw) * a * 0.48);
          m.userData.live = true;
          scene.add(m);
          const m2 = m.clone();
          m2.userData.live = true;
          L.push(m);
        }
        lamps.push(L);
        // さお
        const len = (c.wl + c.wr) * 0.94;
        const b = d.live((g) => {
          for (let k = 0; k < 9; k++) g.box(len / 9, 0.16, 0.12, { p: [((k + 0.5) / 9) * len * s * 1, 0, 0], c: k % 2 ? 0x1a1530 : 0xffc61a });
        });
        b.userData.live = true;
        b.position.set(f.x, f.y + 1.1, f.z);
        b.rotation.y = f.yaw + Math.PI;
        b.rotation.order = "YXZ";
        bars.push([b, s]);
      }
      cross.push({ z: c.z, s: bs, bars, lamps, k: 0 });
    }
    const TR = 17, train = d.live((g) => {
      const body = 0xff8a2a, cream = 0xfff3d6;
      g.rbox(2.9, 1.5, TR, 0.25, { p: [0, 1.55, 0], c: body, rough: 0.35 });
      g.rbox(2.86, 1.6, TR - 0.1, 0.3, { p: [0, 2.85, 0], c: cream, rough: 0.35 });
      g.rbox(2.7, 0.4, TR - 0.4, 0.18, { p: [0, 3.75, 0], c: 0x8a93a3 });
      g.box(2.4, 0.6, TR - 1, { p: [0, 0.62, 0], c: 0x2a2a38 });
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) g.box(0.06, 0.85, 1.25, { p: [s * 1.44, 2.85, (i - 4) * 1.72], c: 0x4a6f94, rough: 0.1, metal: 0.2 });
      for (const s of [-1, 1]) {
        g.box(2.2, 0.95, 0.06, { p: [0, 2.85, (s * TR) / 2], c: 0x35506e, rough: 0.08, metal: 0.3 });
        g.box(1.1, 0.36, 0.08, { p: [0, 3.6, (s * TR) / 2], c: 0xffffff, glow: 0.8 });
        for (const x of [-0.9, 0.9]) g.sphere(0.2, { p: [x, 1.6, (s * TR) / 2 + s * 0.02], c: 0xfff6d0, glow: 2.4, seg: 10 });
        for (let k = 0; k < 2; k++) for (const x of [-0.8, 0.8]) g.cyl(0.42, 0.42, 0.2, { p: [x, 0.42, s * (5.2 + k * 1.9)], r: [0, 0, Math.PI / 2], c: 0x3a3a48, seg: 14 });
      }
    });
    train.userData.live = true;
    const hz = { x: rx, z: -999, y: 1.2, h: 4, r: 3, kind: "tumble", box: [1.5, TR / 2], yaw: 0, solid: true, off: true };
    world.hazards.push(hz);
    const V = 36, T = 27, Z0 = 470;
    anim.push((dt, t, race) => {
      const k = (t + 13) % T, dir = Math.floor((t + 13) / T) % 2 ? 1 : -1;
      const z = dir * (-Z0 + k * V);
      train.position.set(rx, 1.4 + Math.sin(t * 21) * 0.015, z);
      train.visible = Math.abs(z) < Z0;
      hz.z = z;
      hz.off = !train.visible;
      for (const c of cross) {
        const eta = (c.z - z) * dir / V;
        const on = eta < 4.2 && eta > -0.5;
        c.k = clamp(c.k + (on ? dt * 1.3 : -dt * 1.1), 0, 1);
        for (const [b, s] of c.bars) b.rotation.z = -s * (1 - c.k) * 1.36;
        const bl = Math.floor(t * 3.2) % 2;
        for (const L of c.lamps) L.forEach((m, i) => m.material.color.setRGB(...(on && i === bl ? [4, 0.3, 0.2] : [0.25, 0.03, 0.03])));
        if (on && race?.sound) {
          const b = Math.floor(t * 3.2);
          if (b !== c.b) {
            c.b = b;
            race.sound("bell", { x: rx, z: c.z }, 0.8);
          }
          if (eta < 1.6 && !c.horn) {
            c.horn = true;
            race.sound("horn", { x: rx, z: c.z }, 1);
          }
        } else if (!on) c.horn = false;
        // CPUは、近づいてきたら手前で待つ
        c.on = eta < 1.9 && eta > -0.45;
      }
      world.stops = cross.filter((c) => c.on).map((c) => c.s);
    });
    cornerSigns(ctx, [[1, -1], [2, 1], [3, 1], [4, 1], [5, -1], [6, 1], [7, -1], [8, 1], [9, 1], [10, 1]].map(([u, k]) => [u, k, { ds: [-5, 3], off: 1.2 }]));
    mountains(ctx, { r: 800, h: 130, n: 24, y: -8, c: 0x5f9a78, c2: 0xa9cfe0 });
    mountains(ctx, { r: 1000, h: 190, n: 20, y: -10, c: 0x7fa9cc, c2: 0xbcd9ec });
    fallField(ctx, { kind: "petal", n: 90, cols: [0xffd21f, 0xffe680, 0xffffff], size: [0.12, 0.24], vel: [1.4, -0.5, 0.5], sway: 1.5 });
  },
};
