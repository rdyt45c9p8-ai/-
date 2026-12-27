// もみじ峠：秋の朝、紅葉の山道
import { Color } from "three";
import { col, P, forest, arrows, tufts, poles, woods, hill, mount, smoothstep, clamp } from "./common.js";
import { gantry, board, guideSign, house } from "../props.js";
const _g = new Color();
export default {
  theme: () => ({
    sun: { dir: [0.62, 0.5, -0.42], color: 0xffe0b4, intensity: 3.4 },
    sky: { top: 0x3f78b8, horizon: 0xd9d3c2, haze: 0xe6dcc8, low: 0x9a8c76, cover: 0.34, cirrus: 0.85, seed: 7, cloudShade: 0xa7a9b4, cloudColor: 0xfff6ea, sunSize: 0.018 },
    fog: [0xd6cdbb, 0.00115], hemi: [0xb9cbe4, 0x8a6a48, 1.35], envInt: 0.75, env: { ground: 0x6b5138 },
    curb: false, road: { kind: "mountain", rough: 0.9 }, side: { grass: ["leaves", 0x595236, 0x6f5638] }, margin: 230,
    terrain: {
      detail: "leaves", dScale: 0.16, rise: 0.95, falloff: (x, z, ins, e) => 40, margin: 230,
      h: (x, z) => { const g = clamp((z + 90) / 390, -0.6, 1.5) * 58 + clamp((-x - 60) / 300, -0.5, 1) * 12; return g + hill(x, z, 0.008, 46) + smoothstep(250, 900, z) * mount(x, z, 0.0022, 190) + smoothstep(340, 1100, -x) * mount(x, z, 0.002, 200) + smoothstep(330, 1100, x) * mount(x, z, 0.002, 150) - smoothstep(-120, -420, z) * 46; },
      color: (c, x, y, z, ny, e, n) => { col(c, 0x54492c, 0x84532e, n * 1.7 - 0.4); if (n > 0.6) c.lerp(_g.set(0x9b7c3a), (n - 0.6) * 2); if (e > 60) c.lerp(_g.set(n > 0.52 ? 0x74462a : 0x4c4e2c), 0.6); if (ny < 0.72) c.lerp(_g.set(0x6a6258), smoothstep(0.72, 0.5, ny)); },
    },
  }),
  build(ctx) {
    const { d, p, r } = ctx;
    ctx.gate = gantry(d, p.frame(1, 0, {}), { title: "もみじ峠", band: "#0b6b45" });
    arrows(ctx, { min: 0.7, step: 6 });
    d.def("lamp", (g) => P.lamp(g, 0x6b4a34), "prop", { cell: 300 });
    for (const [u, sd] of [[2.5, -1], [4.5, 1], [10.0, -1], [11.5, 1]]) { const a = d.at(u, 0), b = p.frame(a.s, sd * ((sd > 0 ? a.wr : a.wl) + 1), {}); d.put("lamp", b.x, b.y - 0.1, b.z, Math.atan2(a.x - b.x, a.z - b.z)); }
    // 道の駅（スタートのわき）
    { const a = p.frame(-34, 0, {}), b = p.frame(-34, a.wr + 9, {}), ry = Math.atan2(a.x - b.x, a.z - b.z); house(d, b.x, a.cy - 0.2, b.z, ry, 24, 11, 3.4, { wall: 0xcdb992, roof: 0x35383c, two: true }); d.take(b.x, b.z, 18);
      board(d, a.x + (b.x - a.x) * 0.62, a.cy + 3, a.z + (b.z - a.z) * 0.62, ry, 5.2, 1.3, (g, w, h) => { g.fillStyle = "#7c2a1c"; g.fillRect(0, 0, w, h); g.fillStyle = "#f7efdc"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 ${h * 0.6}px "MG Sign"`; g.fillText("峠の茶屋", w / 2, h * 0.54); }, { legH: 2.4, px: 90 }); }
    { d.def("vend", P.vending); const a = p.frame(-12, 0, {}); for (let i = 0; i < 3; i++) { const b = p.frame(-12 + i * 1.2, a.wr + 2.6, {}); d.put("vend", b.x, a.cy, b.z, Math.atan2(a.x - b.x, a.z - b.z)); } }
    { const a = d.at(8.6, 0), b = p.frame(a.s, -(a.wl + 1.6), {}); board(d, b.x, b.y + 3.2, b.z, a.yaw + Math.PI + 0.35, 3.4, 2, guideSign(false, [["ふもとの町", "6", "u"], ["展望台", "1", "l"]]), { legH: 2.6 }); }
    poles(ctx, 0.3, 1.9, -1, { step: 34, off: 3 });
    const R = [0x8e2c1b, 0xa8441f, 0xb8622b, 0x7d2418, 0xb9803a, 0xa34e24], Y = [0xb58d35, 0xc09c42, 0xa5792d, 0x8d8a3c], G = [0x37472a, 0x3f502e, 0x2f3f27];
    const L = [["broad1", 7, 12, R, 4], ["broad2", 7, 12, R, 4], ["broad3", 7, 12, Y, 3], ["cedar1", 11, 19, G, 2.6, { w: 0.52 }], ["bush", 1.2, 2.4, [...R, ...Y, 0x6b7434], 2, { w: 1.3 }]];
    forest(ctx, 1500, L, { min: 1.2, max: 34, r: 1.7 });
    forest(ctx, 900, L, { min: 34, max: 80, r: 2.6, tries: 8 });
    woods(ctx, 2600, "mo", ["broad1", "broad2", "broad3", "cedar1"], [...R, ...Y, ...R, G[0], G[1]], { min: 48 });
    tufts(ctx, 2600, [0x7c7140, 0x8d6a38, 0x6b6c3c], { min: 0.2, max: 9 });
    // 舞う落ち葉
    ctx.world.petals = { n: 150, color: [0xc9401f, 0xe08a2c, 0xd9b03c], size: 0.12, fall: 0.9, kind: "leaf" };
  },
};
