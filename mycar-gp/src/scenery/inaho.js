// いなほロード：秋の午後、金色の田んぼの中の道
import * as THREE from "three";
import { col, P, forest, arrows, tufts, poles, woods, hill, mount, smoothstep, clamp } from "./common.js";
import { gantry, board, guideSign, house } from "../props.js";
import { Geo } from "../geo.js";
const _g = new THREE.Color();
export default {
  theme: () => ({
    sun: { dir: [-0.58, 0.46, -0.5], color: 0xffdca6, intensity: 3.5 },
    sky: { top: 0x3a74b6, horizon: 0xcfd6d2, haze: 0xe6dcc4, low: 0xa89a78, cover: 0.44, cirrus: 0.9, seed: 21, cloudColor: 0xfffaf0, cloudShade: 0x9aa4b4, sunSize: 0.018 },
    fog: [0xd3d2c2, 0.00062], hemi: [0xb7cbe6, 0x8a7440, 1.1], envInt: 0.8, env: { ground: 0x857544 },
    curb: false, road: { kind: "country", rough: 0.9 }, margin: 250, bankCol: [0.33, 0.36, 0.13],
    side: { grass: ["grass", 0x5f6d2c, 0x8a8a3c], paddy: ["grass", 0x9a8a3c, 0xc2a24a] },
    terrain: {
      detail: "grass", dScale: 0.13, rise: 0.6, falloff: 40,
      h: (x, z) => 0.2 + smoothstep(150, 330, z) * (6 + hill(x, z, 0.008, 22)) + smoothstep(420, 1100, z) * mount(x, z, 0.0018, 230) + smoothstep(560, 1200, Math.abs(x)) * mount(x, z, 0.0018, 170) + smoothstep(420, 1100, -z) * mount(x, z, 0.0016, 200),
      color: (c, x, y, z, ny, e, n) => {
        // 田んぼの区切り。1枚ずつ、実りぐあいが少しちがう
        const X = x / 46, Z = z / 30, i = Math.floor(X), j = Math.floor(Z), fx = Math.abs(X - i - 0.5), fz = Math.abs(Z - j - 0.5), k = Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1;
        const flat = y < 3.4 ? 1 - smoothstep(1.4, 3.2, y) : 0;
        col(c, 0x55662c, 0x8a8a44, n * 1.4 - 0.2);
        if (y > 40) c.lerp(_g.set(0x4f6248), clamp((y - 40) / 90, 0, 0.8));
        if (flat > 0) { const q = fx > 0.468 || fz > 0.45 ? 0x6a7432 : k < 0.62 ? 0xc79b3a : k < 0.86 ? 0xb3a24a : 0x8f7a52; c.lerp(_g.set(q), flat * 0.95); }
      },
    },
  }),
  build(ctx) {
    const { d, p, r, terrain } = ctx;
    ctx.gate = gantry(d, p.frame(1, 0, {}), { title: "いなほロード", band: "#1648a0" });
    arrows(ctx, { min: 0.7, step: 6 });
    // 稲。道の近くは立体で、遠くは地面の色だけ
    const gold = [0xb8954a, 0xc4a052, 0xab8940, 0xbd9a4c], K = (i, j) => Math.abs(Math.sin(i * 12.9 + j * 78.2) * 43758.5) % 1;
    const paddy = (x, z) => { const X = x / 46, Z = z / 30, i = Math.floor(X), j = Math.floor(Z); return Math.abs(X - i - 0.5) < 0.455 && Math.abs(Z - j - 0.5) < 0.43 && K(i, j) < 0.86; };
    const b = terrain.box, near = 30, dz = ctx.den > 0.7 ? 1.5 : 2.4;
    for (let i = Math.floor(b.x0 / 46); i <= b.x1 / 46; i++) for (let j = Math.floor(b.z0 / 30); j <= b.z1 / 30; j++) {
      const k = K(i, j);
      if (k >= 0.86 || terrain.dist((i + 0.5) * 46, (j + 0.5) * 30) > near + 28) continue;
      const c = gold[Math.floor(k * 40) % 4], x0 = (i + 0.05) * 46, x1 = (i + 0.95) * 46, z0 = (j + 0.075) * 30, z1 = (j + 0.925) * 30;
      const put = (x, z, a) => { const e = terrain.dist(x, z); if (e < 1.6 || e > near) return; const h = terrain.height(x, z); if (h > 1.5 || Math.abs(terrain.height(x + 3, z) - terrain.height(x - 3, z)) > 0.7 || Math.abs(terrain.height(x, z + 3) - terrain.height(x, z - 3)) > 0.9) return; d.row(x, h - 0.04, z, a, 7.2, 0.86 + r() * 0.12, c); };
      for (let z = z0; z < z1; z += dz) for (let x = x0 + 3.5; x < x1; x += 6.9) put(x + r() * 0.4, z + r() * 0.3, 0);
      for (let x = x0; x < x1; x += dz * 2) for (let z = z0 + 3.4; z < z1; z += 6.6) put(x + r() * 0.4, z, Math.PI / 2);
    }
    // いなわら干し
    d.def("hay", P.hay, "prop", { cell: 300 });
    d.scatter(70, { min: 6, max: 120, r: 3, test: (x, z, y) => y < 1.6 && !paddy(x, z) }, (x, z, y) => d.put("hay", x, y, z, Math.round(r() * 2) * 1.57 + 0.1));
    // 農家
    for (const [u, sd, o] of [[0.55, -1, 26], [0.8, 1, 24], [1.45, 1, 22], [2.8, 1, 24], [8.45, -1, 26], [9.45, 1, 26], [10.4, -1, 22], [11.4, -1, 24], [12.2, -1, 30], [12.75, 1, 28]]) { const a = d.at(u, 0), b = p.frame(a.s, sd * ((sd > 0 ? a.wr : a.wl) + o), {}); if (terrain.dist(b.x, b.z) < 12) continue; house(d, b.x, d.h(b.x, b.z) + 0.1, b.z, Math.atan2(a.x - b.x, a.z - b.z) + (r() - 0.5) * 0.4, 13 + r() * 5, 9, 3, { wall: [0xd9ccb0, 0xb9a384, 0xe6e0d2][Math.floor(r() * 3)], roof: [0x3b3e42, 0x4a4440, 0x5c3b30][Math.floor(r() * 3)], two: r() < 0.6 }); d.take(b.x, b.z, 13); for (let i = 0; i < 5; i++) { const t = r() * 6.3; d.tree("broad" + (1 + (i % 3)), b.x + Math.cos(t) * 14, b.z + Math.sin(t) * 13, 6 + r() * 4, [0x5d6c2e, 0x7a7a34, 0xb8752c][i % 3]); } }
    // 小さな神社の森と鳥居
    { const a = d.at(6.4, 0), b = p.frame(a.s, a.wr + 15, {}), ry = Math.atan2(a.x - b.x, a.z - b.z), y = d.h(b.x, b.z); d.one((g) => { const c = 0xb7362a; for (const s of [1, -1]) g.cyl(0.24, 0.3, 5.2, { p: [s * 2, 2.6, 0], c, seg: 12 }); g.box(6, 0.42, 0.5, { p: [0, 5.35, 0], c }); g.box(6.5, 0.26, 0.62, { p: [0, 5.68, 0], c: 0x2a2624 }); g.box(4.8, 0.32, 0.34, { p: [0, 4.3, 0], c }); }, b.x, y, b.z, ry); d.take(b.x, b.z, 5); }
    // 山のふもとの線路と踏切の列車（遠くを走る）
    { const g = new Geo(); for (let i = 0; i < 3; i++) { g.rbox(2.9, 2.7, 19, 0.25, { p: [0, 2.3, i * 19.8], c: 0xe9e4d6 }); g.box(2.94, 0.8, 18.2, { p: [0, 2.75, i * 19.8], c: 0x2e3a44 }); g.box(2.96, 0.3, 19, { p: [0, 1.7, i * 19.8], c: 0xb8432c }); } const m = d.live((q) => q.merge(g), "prop", { cast: false }); m.userData.live = true; const z = 116; let x = -700; ctx.anim.push((dt) => { x += dt * 17; if (x > 760) x = -760; m.position.set(x, 3.4, z + 270); m.rotation.y = Math.PI / 2; m.updateMatrix(); }); m.visible = false; }
    { const a = d.at(3.2, 0), b = p.frame(a.s, -(a.wl + 1.4), {}); board(d, b.x, b.y + 3.3, b.z, a.yaw + Math.PI + 0.3, 3.4, 2, guideSign(false, [["いなほ神社", "1", "u"], ["直売所", "2", "r"]]), { legH: 2.7 }); }
    { const a = d.at(12.6, 0), b = p.frame(a.s - 20, a.wr + 10, {}); d.one((g) => { g.box(9, 2.7, 4.4, { p: [0, 1.35, 0], c: 0x9a7b55 }); g.box(10.4, 0.2, 6, { p: [0, 2.9, 0.4], r: [0.08, 0, 0], c: 0x5a6a70 }); for (let i = 0; i < 6; i++) g.box(1.2, 0.5, 0.9, { p: [-3.4 + i * 1.36, 0.7, 2.7], c: [0xd9762c, 0x6c8a3a, 0xb8352a, 0xe0b440, 0x7a4a86, 0xe8e2cc][i] }); }, b.x, d.h(b.x, b.z), b.z, Math.atan2(a.x - b.x, a.z - b.z)); board(d, b.x, d.h(b.x, b.z) + 3.9, b.z, Math.atan2(a.x - b.x, a.z - b.z), 6, 1.1, (g, w, h) => { g.fillStyle = "#f3efe0"; g.fillRect(0, 0, w, h); g.fillStyle = "#b8352a"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 ${h * 0.66}px "MG Sign"`; g.fillText("とれたて野菜直売所", w / 2, h * 0.54); }, { px: 90 }); d.take(b.x, b.z, 8); }
    poles(ctx, 12.05, 0.0, -1, { step: 40, off: 4 });
    poles(ctx, 0.25, 0.85, 1, { step: 36, off: 4 });
    poles(ctx, 7.9, 9.9, 1, { step: 40, off: 4 });
    const G = [0x56692c, 0x64742f, 0x4a5f2a], A = [0x9c6430, 0xa87c38, 0x8d4a2c];
    const L = [["broad1", 7, 12, [...G, ...A], 4], ["broad2", 7, 12, [...G, ...A], 4], ["broad3", 7, 12, A, 2], ["cedar1", 10, 17, [0x3b4f2c, 0x435833], 3, { w: 0.52 }], ["bush", 1.4, 2.8, G, 2, { w: 1.3 }]];
    forest(ctx, 1000, L, { min: 2, max: 60, r: 2.2, test: (x, z, y) => y > 4.2 });
    woods(ctx, 1900, "in", ["broad1", "broad2", "broad3", "cedar1"], [...G, ...G, ...A, 0x3b4f2c], { min: 40, test: (x, z, y) => y > 4.6 });
    tufts(ctx, 2600, [0x76802f, 0x93923f, 0xb0a050], { min: 0.2, max: 6 });
    // すすき
    d.scatter(260 * ctx.den, { min: 0.6, max: 8, r: 0.6, test: (x, z, y) => y > 1.7 }, (x, z) => d.tree("grass", x, z, 1.7 + r() * 0.7, 0xd9cba0, { key: "s", cast: false, w: 0.8, sway: 10 }));
  },
};
