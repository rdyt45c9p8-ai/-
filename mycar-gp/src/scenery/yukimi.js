// ゆきみ街道：雪のふる夕方、温泉のある山里
import { Color } from "three";
import { col, P, forest, arrows, poles, woods, hill, mount, smoothstep, clamp } from "./common.js";
import { gantry, board, guideSign, house } from "../props.js";
const _g = new Color();
export default {
  theme: () => ({
    sun: { dir: [-0.55, 0.38, 0.5], color: 0xd9dcf2, intensity: 1.25 },
    sky: { top: 0x5f7396, horizon: 0xa9b3c9, haze: 0xb4bccf, low: 0x8f9ab2, cover: 0.92, cirrus: 0.4, seed: 12, cloudColor: 0xb9c1d4, cloudShade: 0x7f8ba5, sunSize: 0.001, glow: 0.25 },
    fog: [0xa3aec5, 0.0026], hemi: [0xb6c4e2, 0x8f97ab, 1.75], envInt: 0.75, env: { ground: 0xb9c1d0 }, shadow: 0.55,
    curb: false, road: { kind: "snow", rough: 0.78, env: 0.4 }, margin: 220, far: 1500,
    terrain: {
      detail: "snow", dK: 0.4, rise: 0.8, falloff: 42, farR: 900,
      h: (x, z) => 4 + clamp((z + 150) / 420, -0.4, 1.4) * 22 + hill(x, z, 0.007, 26) + smoothstep(300, 800, z) * mount(x, z, 0.002, 120) + smoothstep(330, 900, Math.abs(x)) * mount(x, z, 0.002, 110) - smoothstep(-190, -420, z) * 14,
      color: (c, x, y, z, ny, e, n) => { col(c, 0xd3dbe8, 0xf2f5f9, n * 1.5); if (ny < 0.7) c.lerp(_g.set(0x7d8494), smoothstep(0.7, 0.5, ny) * 0.7); },
    },
  }),
  build(ctx) {
    const { d, p, r } = ctx;
    ctx.gate = gantry(d, p.frame(1, 0, {}), { title: "ゆきみ街道", night: true, band: "#7c2a1c", col: 0xc9ccd4 });
    arrows(ctx, { min: 0.6, step: 7 });
    // 温泉街：直線の両がわ
    const lit = 1.15;
    for (let i = 0; i < 9; i++) for (const sd of [-1, 1]) {
      const s = -196 + i * 34 + (sd > 0 ? 12 : 0), a = p.frame(s, 0, {}), w = 12 + r() * 8, b = p.frame(s, sd * ((sd > 0 ? a.wr : a.wl) + 10.5 + r() * 3), {});
      house(d, b.x, d.h(b.x, b.z) + 0.2, b.z, Math.atan2(a.x - b.x, a.z - b.z), w, 9, 3, { wall: [0x8a7560, 0xa58c6e, 0x6f5a48, 0xc0ad8f][Math.floor(r() * 4)], two: r() < 0.7, snow: true, lit });
      d.take(b.x, b.z, w * 0.75);
      const e = p.frame(s, sd * ((sd > 0 ? a.wr : a.wl) + 4.4), {});
      d.glow(e.x, e.y + 2.6, e.z, 0xffb35a, 5.5); d.pool(e.x, e.y + 0.9, e.z, 0xff9d45, 12);
    }
    // ちょうちんの柱
    d.def("lantern", (g) => { g.box(0.12, 2.7, 0.12, { p: [0, 1.35, 0], c: 0x4b3527 }); g.box(0.5, 0.1, 0.5, { p: [0, 2.92, 0], c: 0x3a2a20 }); g.box(0.36, 0.46, 0.36, { p: [0, 2.62, 0], c: 0xffc36b, glow: 1.5 }); g.box(0.56, 0.1, 0.56, { p: [0, 3.02, 0], c: 0xf0f4f8 }); }, "prop", { cell: 300 });
    d.along(10.12, 0.02, 15, 3.4, (f) => { d.put("lantern", f.x, d.h(f.x, f.z) + 0.6, f.z, f.yaw); d.glow(f.x, d.h(f.x, f.z) + 3.2, f.z, 0xffa94a, 3.2); });
    d.along(10.12, 0.02, 15, -3.4, (f) => { d.put("lantern", f.x, d.h(f.x, f.z) + 0.6, f.z, f.yaw); d.glow(f.x, d.h(f.x, f.z) + 3.2, f.z, 0xffa94a, 3.2); });
    { const a = p.frame(-60, 0, {}), b = p.frame(-60, a.wr + 4, {}); board(d, b.x, b.y + 4.2, b.z, a.yaw + Math.PI, 3.4, 1.5, (g, w, h) => { g.fillStyle = "#1f3d5c"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 ${h * 0.5}px "MG Sign"`; g.fillText("ゆきみ温泉", w / 2, h * 0.54); }, { glow: 0.7, legH: 3.4 }); }
    { const a = d.at(2.5, 0), b = p.frame(a.s, -(a.wl + 3), {}); board(d, b.x, b.y + 3.6, b.z, a.yaw + Math.PI + 0.3, 3.2, 1.9, guideSign(false, [["スキー場", "3", "u"], ["温泉街", "1", "r"]]), { legH: 2.6 }); }
    // 赤白の雪の目印の柱
    d.def("spole", P.snowpole, "prop", { cell: 300 });
    for (const sd of [-1, 1]) d.along(0.3, 10.0, 34, sd * 1.1, (f) => d.put("spole", f.x, f.y + 0.1, f.z, Math.atan2(-f.hx, -f.hz)));
    // 街灯
    d.def("lampS", (g) => P.lamp(g, 0x59606a, 6, 7), "prop", { cell: 300 });
    for (let s = 60; s < p.L - 240; s += 92) { const a = p.frame(s, 0, {}), b = p.frame(s, a.wr + 2.4, {}), t = p.frame(s, a.hw - 2.4, {}); d.put("lampS", b.x, b.y, b.z, Math.atan2(a.x - b.x, a.z - b.z)); d.glow(t.x, b.y + 7.3, t.z, 0xffc98a, 6); d.pool(t.x, t.y + 0.04, t.z, 0xffa655, 20, a); }
    poles(ctx, 1.1, 4.2, -1, { step: 40, off: 5 });
    const G = [0x33463a, 0x3b5042, 0x2c3e34];
    const L = [["snowy1", 9, 17, G, 5, { w: 0.56, snow: true }], ["snowy2", 8, 15, G, 4, { w: 0.56, snow: true }], ["bare", 7, 11, [0xffffff], 2, { wood: 0x6d6259 }]];
    forest(ctx, 1100, L, { min: 5, max: 60, r: 2.4 });
    woods(ctx, 1500, "yu", ["snowy1", "snowy2", "snowy1", "bare"], G, { min: 48, max: 420, snow: true, h: 14 });
    ctx.world.petals = { n: 1500, color: [0xffffff], size: 0.055, fall: 1.7, kind: "snow" };
  },
};
