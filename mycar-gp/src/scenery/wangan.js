// 湾岸ナイトライン：夜の海の上の高速道路
import * as THREE from "three";
import { col, P, forest, hill, smoothstep, clamp } from "./common.js";
import { gantry, board, guideSign, Blocks, adDraw } from "../props.js";
import { metalMat } from "../materials.js";
import { Geo } from "../geo.js";
export default {
  theme: () => ({
    night: true,
    sun: { dir: [-0.45, 0.42, 0.72], color: 0xa9c0ea, intensity: 0.62, spark: 0.5 },
    sky: { top: 0x050a1c, horizon: 0x1c2a48, haze: 0x3a3a52, low: 0x0c1226, cover: 0.36, cirrus: 0.25, cloudColor: 0x39415c, cloudShade: 0x121a30, seed: 9, moon: true, sunSize: 0.035, stars: 0.9, city: 0x2b1d10, glow: 0.5 },
    fog: [0x1f2740, 0.00085], hemi: [0x7f97cc, 0x3a3330, 0.62], envInt: 1.2, env: { ground: 0x1a1b20, lights: [9, 6.4, 3.4], boost: 1.1 },
    curb: false, road: { kind: "highway", rough: 0.62, env: 0.75, gloss: 0.75 }, deck: 0x6f7178, margin: 260, shadow: 0.7,
    water: { y: -1, deep: 0x04101f, shallow: 0x0a2030, shoreDepth: 3, foam: 0.25, spark: 0.6, scale: 0.12 },
    terrain: {
      detail: "concrete", rise: 0.5, falloff: 30, far: true, under: 8.5,
      h: (x, z) => { const land = smoothstep(-40, 70, z - 60 + Math.sin(x * 0.006) * 40) * (1 - smoothstep(640, 760, Math.abs(x + 40))) + smoothstep(560, 760, z); return -9 + clamp(land, 0, 1) * 11.6; },
      color: (c, x, y, z, ny, e, n) => col(c, 0x2c2e33, 0x45474c, n),
    },
  }),
  build(ctx) {
    const { d, p, r, den } = ctx;
    ctx.gate = gantry(d, p.frame(1, 0, {}), { title: "湾岸ナイトライン", night: true, col: 0x8d9298, band: "#0b6b45" });
    // 街灯の列と、路面の明かり
    d.def("lampL", (g) => P.lamp(g, 0x8b9196, 7, 10), "prop", { cell: 420, cast: false });
    let k = 0;
    for (let s = 14; s < p.L - 10; s += 36) {
      const sd = k++ % 2 ? 1 : -1, a = p.frame(s, 0, {}), b = p.frame(s, sd * ((sd > 0 ? a.wr : a.wl) + 0.3), {}), ry = Math.atan2(a.x - b.x, a.z - b.z);
      d.put("lampL", b.x, b.y, b.z, ry);
      const t = p.frame(s, sd * (a.hw - 1), {});
      d.glow(t.x, b.y + 10.5, t.z, 0xffb765, 5.2);
      d.pool(p.frame(s, sd * 2.5, {}).x, p.frame(s, sd * 2.5, {}).y + 0.03, p.frame(s, sd * 2.5, {}).z, 0xffa04a, 34, a);
    }
    // 斜張橋（スタートの直線）
    { const g = new Geo(), mid = p.frame(p.sOfU(9.46), 0, {}), y = mid.cy, ax = [mid.hx, mid.hz], rx = [-mid.hz, mid.hx];
      const line = (a, b, w, c) => { const m = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()), e = new THREE.Euler().setFromQuaternion(q); g.cyl(w, w, l, { p: m.toArray(), r: [e.x, e.y, e.z], c, seg: 5, rough: 0.5, metal: 0.4 }); };
      for (const t of [-150, 150]) { const tx = mid.x + ax[0] * t, tz = mid.z + ax[1] * t, H = 78;
        for (const s of [-1, 1]) { const o = s * 12.5; for (let i = 0; i < 6; i++) { const h0 = -14 + i * 16, h1 = h0 + 16, w = 3.4 - i * 0.28, q = o * (1 - Math.max(0, i - 1) * 0.12); g.box(w, 16.2, w, { p: [tx + rx[0] * q, y + (h0 + h1) / 2, tz + rx[1] * q], r: [0, mid.yaw, 0], c: 0xc9d3dc, glow: 0.22 }); }
          for (let i = 1; i <= 11; i++) for (const dr of [-1, 1]) { const f = p.frame(mid.s + t + dr * i * 13, s * 9.9, {}); line([tx + rx[0] * o * 0.52, y + H - 4 - i * 1.7, tz + rx[1] * o * 0.52], [f.x, f.y + 0.7, f.z], 0.09, 0xb9c6d2); } }
        for (const h of [30, 62]) g.box(22 - h * 0.12, 2.4, 2.4, { p: [tx, y + h, tz], r: [0, mid.yaw, 0], c: 0xc9d3dc, glow: 0.22 });
        for (const h of [79]) for (const s of [-1, 1]) d.glow(tx + rx[0] * s * 6, y + h + 1, tz + rx[1] * s * 6, 0xff2a1a, 9);
        d.pool(tx, y + 0.05, tz, 0x6fa8ff, 40, mid); }
      const m = d.mesh(g.build(), metalMat()); m.castShadow = false; }
    // 高い建物の町
    const B = new Blocks(d, true);
    const spot = (n, x0, x1, z0, z1, h0, h1, near) => { for (let i = 0; i < n; i++) { const x = r.range(x0, x1), z = r.range(z0, z1), w = 20 + r() * 22; if (d.terrain.dist(x, z) < near + w * 0.6 || !d.free(x, z, w * 0.62)) continue; const h = h0 + Math.pow(r(), 1.7) * (h1 - h0); d.take(x, z, w * 0.62); B.add(["office", "glass", "glass", "hotel"][Math.floor(r() * 4)], x, 1, z, Math.round(r() * 4) * 0.12, w, h, 18 + r() * 16, { col: [0.55, 0.58, 0.66] }); if (h > 78) d.glow(x, h + 5, z, 0xff2a1a, 7); } };
    spot(120, -560, 470, 60, 230, 26, 120, 16);
    spot(150, -900, 900, 360, 620, 40, 175, 16);
    spot(90, -1100, 1100, 640, 900, 60, 210, 16);
    B.flush();
    // 対岸の明かり
    for (let i = 0; i < 190 * den; i++) { const a = r() * Math.PI * 2, R = 1150 + r() * 260, x = Math.cos(a) * R, z = -260 - Math.abs(Math.sin(a)) * R * 0.9; d.glow(x, 2 + r() * 16, z, [0xffc27a, 0xffe2b0, 0xbfd8ff, 0xff7a4a][Math.floor(r() * 4)], 6 + r() * 6); }
    // 観覧車
    { const x = 60, z = -120, R = 46, y = 52, g = new Geo(); g.torus(R, 0.5, { p: [0, 0, 0], c: 0xcfe0ff, glow: 0.6, seg: 48 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI; g.box(0.4, R * 2, 0.4, { r: [0, 0, a], c: 0x7f93c4, glow: 0.35 }); } const w = d.live((q) => { q.merge(g); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; q.rbox(2.6, 3, 2.4, 0.5, { p: [Math.cos(a) * R, Math.sin(a) * R - 1.2, 0], c: [0xff5a4a, 0xffd23a, 0x4ac0ff, 0x7ae08a][i % 4], glow: 0.7 }); } }, "prop", { cast: false }); w.position.set(x, y, z); w.userData.live = true; ctx.anim.push((dt) => { w.rotation.z += dt * 0.03; w.updateMatrix(); }); d.one((q) => { for (const s of [-1, 1]) for (const e of [-1, 1]) q.box(1.2, 66, 1.2, { p: [s * 14, -24, e * 5], r: [0, 0, s * 0.42], c: 0xb9c4d6, glow: 0.12 }); q.box(70, 5, 26, { p: [0, -52, 0], c: 0x4b4f58 }); }, x, y, z, 0); d.glow(x, y, z, 0x7fa8ff, 60); }
    // 案内標識
    for (const [u, L] of [[0.5, [["ベイブリッジ", "2", "u"], ["中央ふ頭", "3", "l"]]], [2.4, [["シティ中央", "1", "u"], ["空港", "8", "r"]]], [5.6, [["臨海公園", "2", "u"], ["シティ西", "4", "l"]]], [8.5, [["ベイブリッジ", "", "u"], ["水族館", "5", "r"]]]]) {
      const f = p.frame(p.sOfU(u), 0, {}), ry = Math.atan2(-f.hx, -f.hz), w = f.wl + f.wr + 1.6;
      d.one((g) => { for (const s of [1, -1]) g.box(0.4, 7.4, 0.4, { p: [(s * w) / 2, 3.5, 0], c: 0x8c9299 }); g.box(w, 0.4, 0.4, { p: [0, 7.1, 0], c: 0x8c9299 }); }, f.x, f.cy, f.z, ry);
      board(d, f.x + Math.sin(ry) * 0.3 - Math.cos(ry) * 1.6, f.cy + 7, f.z + Math.cos(ry) * 0.3 + Math.sin(ry) * 1.6, ry, 7.6, 2.8, guideSign(true, L), { glow: 0.85, px: 100 });
    }
    k = 0;
    for (const [u, sd] of [[1.5, -1], [2.7, -1], [3.4, 1], [5.1, 1], [6.4, 1], [7.5, 1]]) { const a = d.at(u, 0), b = p.frame(a.s, sd * ((sd > 0 ? a.wr : a.wl) + 16), {}); board(d, b.x, a.cy + 11, b.z, Math.atan2(a.x - b.x - a.hx * 40, a.z - b.z - a.hz * 40), 17, 6, adDraw(k++), { glow: 0.9, legH: 24, px: 50 }); }
    forest(ctx, 160, [["broad1", 8, 12, [0x27371f, 0x2c3d24], 1]], { min: 6, max: 60, test: (x, z, y) => y > 1 });
    void hill;
  },
};
