// しおかぜサーキット：晴れた昼、海のそばの専用サーキット
import { col, P, forest, arrows, tufts, woods, hill, mount, smoothstep, clamp } from "./common.js";
import { grandstand, pitBuilding, gantry, board, adDraw, Blocks } from "../props.js";
export default {
  theme: () => ({
    sun: { dir: [0.42, 0.78, -0.46], color: 0xfff1dc, intensity: 3.3, spark: 1.1 },
    sky: { top: 0x1f5fb0, horizon: 0xa9cbe6, haze: 0xcfe0ec, low: 0x8fa9bb, cover: 0.62, cirrus: 0.45, seed: 4, cloudShade: 0x93a7bd, sunSize: 0.016 },
    fog: [0xbcd2e2, 0.00042], hemi: [0xaccbee, 0x6d6a55, 1.15], envInt: 0.85, env: { ground: 0x6f7263 },
    road: { kind: "circuit", rough: 0.88 },
    water: { y: -5.5, deep: 0x0a3350, shallow: 0x3f9a9c, shoreDepth: 5, scale: 0.11 },
    margin: 250,
    terrain: {
      detail: "grass", rise: 0.5, falloff: 46,
      h: (x, z) => { const sea = smoothstep(-300, -380, z + Math.sin(x * 0.008) * 26); const inl = 3 + hill(x, z, 0.006, 9) + smoothstep(330, 900, z) * (26 + hill(x, z, 0.003, 90)) + smoothstep(700, 1700, z) * mount(x, z, 0.0013, 300); return inl * (1 - sea) - 16 * sea; },
      color: (c, x, y, z, ny, e, n) => { if (y < -3.4) return col(c, 0xcbb98f, 0xb39f78, n); col(c, 0x4f6a30, 0x7a8143, n * 1.5 - 0.25); if (y > 60) c.lerp(_g.set(0x4b6250), clamp((y - 60) / 120, 0, 0.8)); if (y < -1.5) c.lerp(_g.set(0xc9b88f), smoothstep(-1.5, -3.4, y)); if (ny < 0.8) c.lerp(_g.set(0x7a7060), smoothstep(0.8, 0.62, ny) * 0.8); },
    },
  }),
  build(ctx) {
    const { d, p, r } = ctx;
    const f = p.frame(0, 0, {});
    ctx.gate = gantry(d, p.frame(1.2, 0, {}), { title: "しおかぜサーキット" });
    // 観客席は直線の左、ピットは右
    for (const [ds, w] of [[-70, 60], [6, 84], [92, 70]]) { const q = d.at(0, -1, { ds: 0 }); void q; const a = p.frame(ds, 0, {}), o = -(a.wl + 9), b = p.frame(ds, o, {}); grandstand(d, b.x, d.h(b.x, b.z) - 0.4, b.z, Math.atan2(a.x - b.x, a.z - b.z), w, 11); d.take(b.x, b.z, w * 0.5); }
    { const a = p.frame(-18, 0, {}), b = p.frame(-18, a.wr + 13, {}); pitBuilding(d, b.x, a.cy - 0.05, b.z, Math.atan2(a.x - b.x, a.z - b.z), 96, "しおかぜサーキット"); d.take(b.x, b.z, 60); }
    // コーナーの観客席
    for (const [u, sd, w] of [[0.05, -1, 46], [4.0, -1, 40], [7.9, -1, 44]]) { const a = d.at(u, 0), b = p.frame(a.s, sd * ((sd > 0 ? a.wr : a.wl) + 11), {}); grandstand(d, b.x, d.h(b.x, b.z) - 0.2, b.z, Math.atan2(a.x - b.x, a.z - b.z), w, 8, false); d.take(b.x, b.z, w * 0.55); }
    // 広告の板
    let k = 0;
    for (const [u, sd] of [[1.4, 1], [1.55, 1], [2.45, 1], [2.6, 1], [3.5, -1], [3.65, -1], [4.5, 1], [6.5, -1], [6.65, -1], [8.4, -1], [8.55, -1], [9.5, 1], [9.4, -1]]) { const a = d.at(u, 0), b = p.frame(a.s, sd * ((sd > 0 ? a.wr : a.wl) + 1.7), {}); board(d, b.x, b.y + 1.15, b.z, Math.atan2(a.x - b.x, a.z - b.z), 11, 1.5, adDraw(k++), { px: 46, legH: 0.8, legs: 4 }); }
    // 遠くの町と港
    const B = new Blocks(d);
    for (let i = 0; i < 46; i++) { const x = -760 + r() * 1500, z = 520 + r() * 230; if (d.terrain.dist(x, z) > 40) B.add(r() < 0.5 ? "flat" : "office", x, d.h(x, z) - 1, z, (r() - 0.5) * 0.6, 14 + r() * 16, 9 + r() * 24, 12 + r() * 8, { col: [0.85 + r() * 0.15, 0.84 + r() * 0.13, 0.8 + r() * 0.15] }); }
    B.flush();
    d.def("cone", P.cone, "prop", { cell: 400, cast: false });
    arrows(ctx, { min: 0.8, r: 70 });
    const G = [0x4d6a2a, 0x5b7a31, 0x6a8538, 0x466127];
    forest(ctx, 900, [["broad1", 8, 13, G, 3], ["broad2", 7, 12, G, 3], ["pine", 8, 13, [0x3d5a33, 0x46643a], 3, { w: 0.95 }], ["bush", 1.6, 3, G, 2, { w: 1.3 }]], { min: 16, max: 120, test: (x, z, y) => y > -1.4 });
    woods(ctx, 900, "sk", ["broad1", "broad2", "broad3", "pine"], G, { min: 90, test: (x, z, y) => y > -1 });
    d.along(10.2, 0.9, 22, -34, (q) => d.h(q.x, q.z) > -2 && d.tree("palm", q.x, q.z, 9.5 + r() * 2, 0x6d8a3c, { w: 0.85 }));
    tufts(ctx, 4200, [0x68803a, 0x7f8f48, 0x8f9450], { min: 0.5, max: 22 });
    void f;
  },
};
import { Color } from "three";
const _g = new Color();
