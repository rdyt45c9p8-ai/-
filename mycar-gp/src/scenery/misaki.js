// みさきコースト：夕日の海岸道路
import * as THREE from "three";
import { col, P, forest, arrows, tufts, poles, woods, hill, mount, smoothstep, clamp } from "./common.js";
import { gantry, board, guideSign, house, Blocks, adDraw } from "../props.js";
import { Geo } from "../geo.js";
const _g = new THREE.Color();
export default {
  theme: () => ({
    sun: { dir: [-0.72, 0.2, -0.62], color: 0xffa860, intensity: 3.6, spark: 1.25 },
    sky: { top: 0x3d5f9c, horizon: 0xf0a878, haze: 0xf6b98c, low: 0xa8705c, cover: 0.42, cirrus: 1, seed: 15, cloudColor: 0xffd6b4, cloudShade: 0x8a6f8a, sunSize: 0.026, glow: 1.25 },
    fog: [0xe3ae8c, 0.0006], hemi: [0xc3bfe0, 0x9a7a62, 1.75], envInt: 0.9, env: { ground: 0x6a5648 },
    curb: false, road: { kind: "coast", rough: 0.82, env: 0.7 }, margin: 270,
    water: { y: 0, deep: 0x12304f, shallow: 0x3f7f86, shoreDepth: 7, foam: 1, scale: 0.11, spark: 1.6 },
    terrain: {
      detail: "grass", rise: 1.1, falloff: (x, z, ins, e) => (ins ? 60 : 26),
      h: (x, z, e, ry, ins) => { if (ins) return 14 + hill(x, z, 0.006, 40) + clamp((x + 100) / 500, 0, 1) * 22; const back = 0; return -12 - Math.min(20, Math.max(0, e - 30) * 0.12) + hill(x, z, 0.02, 9) + back; },
      color: (c, x, y, z, ny, e, n) => { if (y < 1.2) return col(c, 0xc7a579, 0x9d8263, n); col(c, 0x5f6a34, 0x8c8446, n * 1.5 - 0.2); if (ny < 0.84) c.lerp(_g.set(n > 0.5 ? 0x8a7058 : 0x6e5a4a), smoothstep(0.84, 0.66, ny)); if (y < 3) c.lerp(_g.set(0xb89a72), smoothstep(3, 1.2, y)); },
    },
  }),
  build(ctx) {
    const { d, p, r, scene } = ctx;
    ctx.gate = gantry(d, p.frame(1, 0, {}), { title: "みさきコースト", band: "#1648a0" });
    arrows(ctx, { min: 0.5, step: 8, r: 100 });
    // 灯台（岬の先）
    { const a = d.at(3, 0), out = -(a.wl + 26), b = p.frame(a.s, out, {}), y = Math.max(4, a.cy - 6); d.one((g) => { g.cyl(9, 15, y + 14, { p: [0, -(y + 14) / 2 + 0.4, 0], c: 0x7a6a58, seg: 11 }); g.cyl(1.9, 2.9, 19, { p: [0, 9.5, 0], c: 0xf4f1ea, seg: 20 }); g.cyl(2.5, 2.5, 0.4, { p: [0, 19.1, 0], c: 0xd8d5cd, seg: 20 }); g.cyl(1.4, 1.4, 2.6, { p: [0, 20.6, 0], c: 0xffe3a8, glow: 0.9, seg: 12 }); g.cone(1.9, 1.7, { p: [0, 22.7, 0], c: 0xb33426, seg: 16 }); g.box(7, 3.2, 5, { p: [5.4, 1.6, 0], c: 0xeeebe3 }); }, b.x, y, b.z, 0.6); d.glow(b.x, y + 20.6, b.z, 0xffd48a, 16); d.take(b.x, b.z, 16); }
    // 沖の岩と島
    for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, R = 480 + r() * 520, x = Math.cos(a) * R * 1.15, z = Math.sin(a) * R; if (d.terrain.dist(x, z) < 70 || d.terrain.inside(x, z)) continue; const s = 5 + r() * 20; d.one((g) => g.blob(1, { p: [0, 0, 0], s: [s * 1.2, s * (0.5 + r() * 0.5), s], c: 0x6b5b4e, c2: 0x473d37, noise: 0.5, seg: 12, seed: i + 1 }), x, 0, z, r() * 6); }
    { const g = new Geo(); for (let i = 0; i < 5; i++) g.blob(1, { p: [-1500 + i * 190, 0, -1400 - i * 90], s: [260, 70 + i * 22, 130], c: 0x8c7a86, c2: 0x9c8488, noise: 0.35, seg: 18, seed: i + 3 }); const m = d.mesh(g.build(), new THREE.MeshLambertMaterial({ vertexColors: true })); void m; }
    // 海の家と砂浜（スタートの直線の右）
    for (let i = 0; i < 6; i++) { const s = -150 + i * 46, a = p.frame(s, 0, {}), b = p.frame(s, a.wr + 13 + r() * 4, {}); house(d, b.x, d.h(b.x, b.z), b.z, Math.atan2(a.x - b.x, a.z - b.z), 11 + r() * 6, 8, 3, { wall: [0xe8dfcc, 0xd6e0e2, 0xe9d3b4][i % 3], roof: [0x3f5a6a, 0x8a3b2c, 0x474a4e][i % 3], two: i % 2 === 0, lit: 0.8 }); d.take(b.x, b.z, 11); }
    let k = 2;
    for (const [u, sd] of [[4.5, 1], [6.4, 1], [8.5, 1], [11.5, 1]]) { const a = d.at(u, 0), b = p.frame(a.s, sd * ((sd > 0 ? a.wr : a.wl) + 5), {}); board(d, b.x, Math.max(d.h(b.x, b.z), a.cy) + 3.4, b.z, Math.atan2(a.x - b.x - a.hx * 14, a.z - b.z - a.hz * 14), 7, 2.6, adDraw(k++), { legH: 3, px: 70 }); }
    { const a = d.at(0.6, 0), b = p.frame(a.s, -(a.wl + 1.4), {}); board(d, b.x, b.y + 3.4, b.z, a.yaw + Math.PI + 0.3, 3.6, 2.1, guideSign(false, [["みさき灯台", "2", "u"], ["海の駅", "1", "l"]]), { legH: 2.8 }); }
    d.along(12.1, 0.3, 26, -3.4, (q) => d.tree("palm", q.x, q.z, 8.5 + r() * 2.5, 0x5f7a3c, { w: 0.85, y: d.h(q.x, q.z) }));
    poles(ctx, 6.1, 9.0, 1, { step: 38, off: 3 });
    d.def("lamp", (g) => P.lamp(g, 0x8f979c, 1.2, 8), "prop", { cell: 300 });
    for (let s = -300; s < 60; s += 45) { const a = p.frame(s, 0, {}), b = p.frame(s, -(a.wl + 0.6), {}); d.put("lamp", b.x, b.y, b.z, Math.atan2(a.x - b.x, a.z - b.z)); }
    const G = [0x4a5c2c, 0x586a33, 0x667338], O = [0x6d6a34, 0x7a7238];
    forest(ctx, 1100, [["pine", 7, 12, [0x3f5530, 0x4a6036], 5, { w: 0.95 }], ["broad1", 6, 10, G, 3], ["broad2", 6, 10, G, 3], ["bush", 1.4, 2.8, [...G, ...O], 4, { w: 1.3 }]], { min: 2.4, max: 70, test: (x, z, y) => y > 3.4 });
    woods(ctx, 1500, "mi", ["broad1", "broad2", "pine", "broad3"], [...G, 0x3f5530], { min: 44, test: (x, z, y) => y > 4 });
    tufts(ctx, 3600, [0x66703a, 0x747a44, 0x7f7c48], { min: 0.3, max: 14, test: (x, z, y) => y > 2.4 });
    // 夕日の光の道を、海に足す
    void scene;
    void Blocks;
  },
};
