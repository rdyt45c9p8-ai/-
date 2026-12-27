// 1. みなと朝市サーキット：朝の港町、市場、灯台、桟橋、コンテナ埠頭
import * as THREE from "three";
import * as P from "../props.js";
import { mix, shade } from "../geo.js";
import { fbm, smoothstep, lerp, TAU } from "../util.js";
import { startGate, grandstand, crowdAlong, cornerSigns, bunting, mountains, signTex } from "./common.js";

const G1 = new THREE.Color(0x5fb04a), G2 = new THREE.Color(0x9fd45a), SA = new THREE.Color(0xf3dda2), SA2 = new THREE.Color(0xc9a86c), RK = new THREE.Color(0xa39a8e), CO = new THREE.Color(0xb9bcc6);
const bay = (x, z) => 1 - smoothstep(0.75, 1.1, Math.hypot((x + 178) / 74, (z - 12) / 62));

export default {
  theme: {
    bgInt: 1.12,
    sky: { top: 0x1f74d8, mid: 0x5fb6f2, horizon: 0xd6f1fb, low: 0x9fd0e6, clouds: 0.35, puffs: 1, cloudShade: 0xb5d2ee, seed: 3, sunSize: 0.05 },
    fog: [0xc4e6f5, 190, 900],
    far: 1100,
    sun: { color: 0xfff0d0, intensity: 3.1, dir: [0.55, 0.72, -0.42] },
    hemi: [0xbfe2ff, 0x8a9a60, 1.35],
    env: { ground: 0x7d8a5c, boost: 1 },
    rim: 0x9cc8f0,
    curb: [0xffffff, 0xe5352b],
    road: { asphalt: { tex: { base: 0x767b8c } }, wood: { tex: { base: 0xb9875a } }, sand: {} },
    side: { grass: [0x5fae48, 0x93cf57] },
    under: 0x7d5a40,
    cliffColor: 0x8a6240,
    cliff: 0.6,
    water: { y: 0, deep: 0x0b6fa8, shallow: 0x35c6cf, foam: 0xffffff, shoreDepth: 4.2, foamAmt: 0.5 },
    terrain: {
      detail: "grass",
      falloff: (x, z, ins) => (x > 0 && z > -140 && z < 108 ? 7 : ins ? 26 : 20),
      h(x, z, e, ry, ins) {
        const n = fbm(x * 0.018 + 5, z * 0.018 + 2, 4);
        let land = 2.2 + n * 9 * smoothstep(8, 60, e);
        const outD = smoothstep(4, 34, e);
        let h = ins ? land : lerp(ry, -7, outD) + (n - 0.5) * 5 * (1 - outD);
        // 灯台の岬
        const cape = 1 - smoothstep(10, 40, Math.hypot(x + 118, (z - 268) * 0.9));
        h = lerp(h, 9.4 + n * 2, cape);
        // 湾
        h = lerp(h, -6, bay(x, z));
        // 埠頭は平ら
        if (z < -92 && ins) h = lerp(h, 1.2, smoothstep(-92, -112, z));
        return h;
      },
      color(c, x, y, z, ny, e, n) {
        c.copy(G1).lerp(G2, n * 1.2 - 0.1);
        const beach = smoothstep(2.6, 1.0, y + (n - 0.5) * 1.6);
        c.lerp(SA, beach);
        if (y < 0) c.lerp(SA2, smoothstep(0, -3, y));
        c.lerp(RK, smoothstep(0.82, 0.62, ny));
        if (z < -96) c.lerp(CO, smoothstep(-96, -108, z) * smoothstep(0.4, 1.0, y));
      },
    },
  },
  build(ctx) {
    const { d, r, anim, scene, course } = ctx;
    const X = (x) => d.xz(x);
    startGate(ctx);
    // 岸壁の側（海）と市場の側
    grandstand(ctx, -0.42, 1, 3, { len: 30 });
    crowdAlong(ctx, -0.36, -0.1, 1, { off: 1.4 });
    crowdAlong(ctx, -0.95, -0.6, 1, { off: 1.4, skip: 0.4 });
    for (const u of [-0.85, -0.68, -0.3, -0.14]) bunting(ctx, u, { h: 6.4 });

    // 市場の屋台
    const goods = [[0xff6a3a, 0xff9a5a], [0x5fb4dd, 0x9fd8f0], [0xe5352b, 0xff6b5a], [0x7fc24a, 0xb7e06a], [0xffc61a, 0xffe27a]];
    const roofs = [[0xe5352b, 0xffffff], [0x1f6fd1, 0xffffff], [0x19a88f, 0xffffff], [0xffb300, 0xffffff], [0xff6f91, 0xffffff]];
    roofs.forEach((q, i) => d.def("stall" + i, P.stall({ a: q[0], b: q[1], goods: goods[i], seed: i }), "prop"));
    let k = 0;
    d.along(-0.98, -0.62, 4.9, 5.2, (f) => {
      d.put("stall" + (k++ % 5), f.x, f.y - 0.1, f.z, f.face, 1.15);
      d.take(f.x, f.z, 3);
    });
    d.along(-0.2, 0.35, 5.2, 5.4, (f) => {
      d.put("stall" + (k++ % 5), f.x, f.y - 0.1, f.z, f.face, 1.15);
      d.take(f.x, f.z, 3);
    });
    [0xe5352b, 0x1f6fd1, 0xffb300, 0x19a88f].forEach((c, i) => d.def("nob" + i, P.nobori(c), "leaf"));
    d.along(-0.98, 0.5, 9, 2.4, (f) => d.put("nob" + r.int(0, 3), f.x, f.y - 0.1, f.z, f.face + Math.PI / 2, 1.1));
    // 岸壁の漁船
    [0x2f7fc1, 0xffffff, 0x19a88f, 0xf0b429].forEach((c, i) => d.def("boat" + i, P.boat(c), "leaf"));
    const boats = [];
    for (let i = 0; i < 9; i++) {
      const z = -118 + i * 26, x = 34 + r() * 7;
      const m = d.live((g) => P.boat([0x2f7fc1, 0xf4f6fb, 0x19a88f, 0xf0b429][i % 4], { s: 1.25 })(g), "leaf");
      m.userData.live = true;
      m.position.set(X(x), 0.1, z);
      m.rotation.y = (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.3;
      boats.push([m, r() * 9]);
    }
    for (const [x, z, a] of [[-240, 60, 1], [-262, -40, 2], [-60, 286, 0.4], [40, 200, 2.4], [62, 60, 0.2]]) {
      const m = d.live((g) => P.boat(0x2f7fc1, { s: 1.5 })(g), "leaf");
      m.userData.live = true;
      m.position.set(X(x), 0.1, z);
      m.rotation.y = a;
      boats.push([m, r() * 9]);
    }
    anim.push((dt, t) => {
      for (const [m, p] of boats) {
        m.position.y = 0.15 + Math.sin(t * 1.1 + p) * 0.14;
        m.rotation.z = Math.sin(t * 0.9 + p) * 0.05;
        m.rotation.x = Math.sin(t * 0.7 + p * 2) * 0.03;
      }
    });
    // 係留のくい
    d.def("bollard", (g) => {
      g.lathe([[0, 0], [0.34, 0], [0.26, 0.4], [0.42, 0.62], [0.3, 0.75], [0, 0.78]], { c: 0xffc61a, c2: 0x3a3f55, seg: 10, rough: 0.4 });
    });
    d.along(-0.98, 0.1, 11, -0.9, (f) => d.put("bollard", f.x, f.y - 0.1, f.z, 0, 1));

    // 灯台
    d.one(P.lighthouse(), X(-118), d.h(X(-118), 274) - 0.3, 274, Math.PI);
    d.take(X(-118), 274, 8);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(5, 60, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.045, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    beam.geometry.translate(0, -30, 0);
    beam.geometry.rotateX(-Math.PI / 2);
    beam.userData.live = true;
    beam.position.set(X(-118), d.h(X(-118), 274) + 14.4, 274);
    scene.add(beam);
    anim.push((dt, t) => (beam.rotation.y = t * 0.6));
    // 岬の岩
    d.def("rockA", P.rock(0xb0a493, { seed: 2, moss: true }));
    d.def("rockB", P.rock(0x9c938a, { seed: 5 }));
    d.scatter(46, { min: 3, max: 46, r: 1.6, test: (x, z, y) => z > 150 && y > -0.6 && y < 11 }, (x, z, y) => d.put(r() < 0.5 ? "rockA" : "rockB", x, y - 0.3, z, r() * TAU, 0.8 + r() * 1.8));
    d.scatter(40, { min: 6, max: 60, r: 1.2, test: (x, z, y) => y > -1.6 && y < 0.7 }, (x, z, y) => d.put("rockB", x, y - 0.2, z, r() * TAU, 0.7 + r() * 1.5));

    // 桟橋の柱
    d.def("pile", (g) => {
      g.cyl(0.42, 0.42, 9, { p: [0, -4.4, 0], c: 0x8a6240, c2: 0x4c3626, seg: 8 });
      g.torus(0.45, 0.07, { p: [0, -0.7, 0], r: [Math.PI / 2, 0, 0], c: 0xeadfc6, seg: 10, tube: 4 });
    });
    for (const s of [-1, 1]) d.along(5.3, 7.25, 8, s * 0.1, (f) => d.put("pile", f.x, f.y - 0.3, f.z));
    d.def("buoy", (g) => {
      g.sphere(0.8, { p: [0, 0.2, 0], c: 0xe5352b, c2: 0xffffff, seg: 12, rough: 0.35 });
      g.cyl(0.05, 0.05, 1.8, { p: [0, 1.6, 0], c: 0xffffff, seg: 5 });
      g.sphere(0.18, { p: [0, 2.5, 0], c: 0xffe27a, glow: 1.5, seg: 7 });
    });
    for (let i = 0; i < 14; i++) d.put("buoy", X(-235 - r() * 60), 0, -80 + i * 14 + r() * 6, 0, 1);

    // コンテナ埠頭
    d.def("cont", P.container(0xffffff), "prop", { cell: 120 });
    const cc = [0xe5533c, 0x2f7fc1, 0x19a88f, 0xf0b429, 0xf4f6fb, 0x7d5fc9, 0xff8a3d];
    const stack = (x, z, a, n) => {
      for (let i = 0; i < n; i++) d.put("cont", X(x), 1.2 + i * 2.5, z, (a + (r() - 0.5) * 0.02) * ctx.mx, 1, r.pick(cc));
      d.take(X(x), z, 3.6);
    };
    for (const [x, z, a, n] of [[-78, -128, 0, 3], [-75.4, -128, 0, 2], [-72.8, -128, 0, 3], [-62, -118, 1.57, 2], [-62, -121, 1.57, 1], [-46, -124, 0.0, 3], [-43.4, -124, 0, 2], [-28, -118, 1.57, 2], [-24, -124, 0, 3], [-21.4, -124, 0, 1], [-72, -78, 0.4, 2], [-50, -70, 0.2, 2], [-47.3, -69.5, 0.2, 3], [-24, -66, 1.4, 2]]) stack(x, z, a, n);
    for (const [x, z, a, n] of [[-122, -170, 0, 2], [-119.4, -170, 0, 3], [-96, -178, 1.57, 2], [-84, -178, 1.57, 3], [-60, -180, 1.57, 2], [-48, -180, 1.57, 3], [-20, -178, 1.57, 2], [22, -172, 0, 2], [24.6, -172, 0, 3]]) stack(x, z, a, n);
    for (const [x, z, a] of [[-34, -190, Math.PI], [-104, -192, Math.PI]]) {
      const y = Math.max(0.4, d.h(X(x), z));
      d.one(P.crane(x < -90 ? 0xff7a2a : 0x2f7fc1), X(x), y - 0.6, z, a);
    }
    d.one(P.warehouse(0xd9564a), X(-124), 1.4, -112, Math.PI / 2 * ctx.mx, 1.1);
    d.take(X(-124), -112, 9);

    // 町なみ（輪の内側）
    const walls = [0xf7ead0, 0xffffff, 0xf6d9c0, 0xe4eef2];
    const rf = [0x35609c, 0xc4553d, 0x3e4560, 0x2f8f86];
    for (let i = 0; i < 6; i++) d.def("house" + i, P.machiya({ w: 5 + (i % 3), d: 5.5, floors: 1 + (i % 2), wall: walls[i % 4], roof: rf[i % 4], noren: [0xe5352b, 0x1f6fd1, 0x19a88f][i % 3] }), "prop");
    d.scatter(34, { min: 9, max: 80, r: 5.2, test: (x, z, y) => y > 2.0 && ctx.terrain.inside(x, z) && z > -84 && z < 110 }, (x, z, y) => {
      const toC = Math.atan2(X(-30) - x, 40 - z);
      d.put("house" + r.int(0, 5), x, y - 0.5, z, Math.round((toC / Math.PI) * 4) * Math.PI / 4, 1);
    });
    // 木々
    d.def("palm", P.palm(), "leaf");
    d.def("tree1", P.tree(0x58ae46, { seed: 3 }), "leaf");
    d.def("tree2", P.tree(0x79bd4a, { seed: 7, h: 3.4, n: 4 }), "leaf");
    d.def("bush", P.bush(0x5fae48), "leaf", { cast: false });
    d.def("grass", P.grass(0x7cc34f), "leaf", { cast: false });
    d.def("flowerW", P.flower(0xffffff), "leaf", { cast: false });
    d.along(0.62, 1.9, 13, -3.4, (f) => d.put("palm", f.x, f.ty - 0.2, f.z, r() * TAU, 0.95 + r() * 0.3));
    d.along(3.2, 5.1, 12, 3.2, (f) => d.put("palm", f.x, f.ty - 0.2, f.z, r() * TAU, 0.95 + r() * 0.3));
    d.scatter(130, { min: 4, max: 90, r: 2, test: (x, z, y) => y > 1.9 && z > -86 }, (x, z, y) => d.put(r() < 0.6 ? "tree1" : "tree2", x, y - 0.2, z, r() * TAU, 0.8 + r() * 0.6, mix(0xffffff, 0xdff2b0, r())));
    d.scatter(120, { min: 1.2, max: 30, r: 1, test: (x, z, y) => y > 1.6 && z > -86 }, (x, z, y) => d.put("bush", x, y - 0.1, z, r() * TAU, 0.6 + r() * 0.7));
    d.scatter(420, { min: 0.6, max: 22, r: 0.3, keep: false, test: (x, z, y) => y > 1.7 && z > -86 }, (x, z, y) => d.put(r() < 0.75 ? "grass" : "flowerW", x, y, z, r() * TAU, 0.9 + r() * 0.8));

    cornerSigns(ctx, [[0, 1], [1, -1], [2, 1], [3, 1], [4, -1], [5, 1], [6, 1], [7, -1], [8, 1], [9, 1]].map(([u, k]) => [u, k, { ds: [-5, 3], off: 0.9 }]));
    // 看板
    const sg = signTex("朝市", { w: 256, h: 256, bg: "#e5352b", fg: "#ffffff", border: "#ffc61a" });
    void sg;
    // かもめ
    gulls(ctx, [[X(-110), 26, 250], [X(30), 18, 10], [X(-200), 20, 0]]);
    mountains(ctx, { r: 760, h: 80, n: 20, y: -4, c: 0x86b4da, c2: 0xb9d9ec, skip: (a) => Math.sin(a * 2 + 1) > 0.55 });
    void shade;
    void course;
  },
};

export function gulls(ctx, spots) {
  const { anim, scene } = ctx;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.35, -1.3, 0.25, -0.1, 0, 0, -0.25, 0, 0, 0.35, 0, 0, -0.25, 1.3, 0.25, -0.1], 3));
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const birds = [];
  for (const [x, y, z] of spots)
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Mesh(g, m);
      b.userData.live = true;
      scene.add(b);
      birds.push({ b, x, y, z, R: 14 + ctx.r() * 22, p: ctx.r() * TAU, v: 0.25 + ctx.r() * 0.25, h: ctx.r() * 9 });
    }
  anim.push((dt, t) => {
    for (const q of birds) {
      const a = t * q.v + q.p;
      q.b.position.set(q.x + Math.cos(a) * q.R, q.y + q.h + Math.sin(a * 2.3) * 1.5, q.z + Math.sin(a) * q.R);
      q.b.rotation.y = -a;
      q.b.scale.y = Math.sin(t * 7 + q.p * 9) * 2.4;
    }
  });
}
