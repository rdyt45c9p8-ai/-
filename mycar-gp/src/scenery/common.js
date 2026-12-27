// どのコースでも使う飾りつけの手順
import * as THREE from "three";
import { P, arrowBoard, wires } from "../props.js";
import { clamp, smoothstep, fbm, ridge, mod, lerp } from "../util.js";

export const col = (c, a, b, t) => c.set(a).lerp(_t.set(b), clamp(t, 0, 1));
const _t = new THREE.Color();
export { P, clamp, smoothstep, fbm, ridge, mod, lerp };

// カーブの外がわに矢印の板をならべる
export function arrows(ctx, { min = 0.5, step = 9, r = 90 } = {}) {
  const { d, p, course } = ctx;
  for (const k of p.corners) {
    if (k.ang < min || k.len / k.ang > r) continue;
    const put = arrowBoard(d, k.dir), out = -k.dir, n = Math.min(7, Math.max(2, Math.round((k.len * 0.8) / step)));
    for (let i = 0; i < n; i++) {
      const s = k.s0 + k.len * (0.14 + (0.76 * i) / (n - 1)), f = p.frame(s, 0, {}), lim = (out > 0 ? f.wr : f.wl) + 0.9, q = p.frame(s, out * lim, {});
      const e = out > 0 ? p.edR[f.i] : p.edL[f.i];
      if (e === "wall") continue;
      // 走ってくる車の方を向ける
      const b = p.frame(s - 26, 0, {});
      put(q.x, q.y + (e === "tire" || e === "snow" ? 0.55 : 0), q.z, Math.atan2(b.x - q.x, b.z - q.z));
    }
  }
  void course;
}
// 電柱と電線
export function poles(ctx, u0, u1, side, { step = 38, off = 2.2 } = {}) {
  const { d } = ctx, pts = [];
  d.def("utility", P.utility, "prop", { cell: 300 });
  d.along(u0, u1, step, side * off, (f) => {
    const y = d.h(f.x, f.z);
    d.put("utility", f.x, y, f.z, f.yaw);
    pts.push([f.x, y, f.z]);
  });
  if (pts.length > 1) wires(d, pts);
}
// 木をばらまく。list は [種類, 高さの最小, 最大, 色の一覧, 重み, オプション]
export function forest(ctx, n, list, o = {}) {
  const { d, r, den } = ctx, sum = list.reduce((a, q) => a + q[4], 0);
  return d.scatter(Math.round(n * den), { min: 3, max: 90, r: 2.4, tries: 10, ...o }, (x, z, y) => {
    let k = r() * sum, q = list[0];
    for (const e of list) if ((k -= e[4]) <= 0) { q = e; break; }
    const h = q[1] + r() * (q[2] - q[1]);
    d.tree(q[0], x, z, h, q[3][Math.floor(r() * q[3].length)], q[5]);
  });
}
// 遠くの林でおおう。kinds と cols は groveTex と同じ
export function woods(ctx, n, key, kinds, cols, o = {}) {
  const { d, r, den } = ctx;
  return d.scatter(Math.round(n * (0.5 + den * 0.5)), { min: 46, max: 700, r: 0, keep: false, tries: 6, ...o }, (x, z) => d.grove(key + (r() < 0.5 ? "" : "2"), kinds, cols, x, z, (o.w ?? 40) * (0.85 + r() * 0.4), o.h ?? 13, o));
}
// 道のすぐわきの草
export function tufts(ctx, n, color, o = {}) {
  const { d, r, den } = ctx;
  return d.scatter(Math.round(n * den), { min: 0.4, max: 16, r: 0.1, keep: false, tries: 8, ...o }, (x, z) => d.tree("grass", x, z, 0.4 + r() * 0.55, color[Math.floor(r() * color.length)], { cast: false, w: 1.7, sway: 26, cell: 110, n: 2, ...(o.tree ?? {}) }));
}
// 道が海や谷の上でも、自然な高さになるように使う関数
export const hill = (x, z, s = 0.004, k = 40) => (fbm(x * s + 11.3, z * s + 5.7, 5) - 0.42) * k;
export const mount = (x, z, s = 0.0016, k = 260) => Math.pow(clamp(ridge(x * s + 3.1, z * s + 8.4, 5), 0, 2), 1.5) * k;
