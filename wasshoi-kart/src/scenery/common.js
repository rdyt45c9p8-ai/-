// どのコースでも使う飾り
import * as THREE from "three";
import { Geo, shade, mix } from "../geo.js";
import * as P from "../props.js";
import { signTex, canvas, tex, FONT_D, drawPattern } from "../textures.js";
import { TAU, clamp } from "../util.js";
import { propMat, glowMat, U } from "../materials.js";

export const FAN_COLS = [0xe5352b, 0xffc61a, 0x19b5b0, 0xff7ba5, 0x5a7bff, 0x7fc24a, 0xff8a2a, 0xffffff, 0xa66bff];

// スタートの門。大きなちょうちんが3つ、数えるたびに光る
export function startGate(ctx, o = {}) {
  const { d, course, anim, theme } = ctx;
  const p = course.main, f = p.frame(1.2, 0, {});
  const grp = new THREE.Group();
  grp.position.set(f.x, f.y, f.z);
  grp.rotation.y = f.yaw + Math.PI; // 走ってくる側（-進行方向）が正面
  const W = Math.max(p.wl[0], p.wr[0]) * 2 + 3.4;
  const H = o.h ?? 8.4;
  const g = new Geo();
  const c1 = o.c1 ?? 0xe0402c, c2 = o.c2 ?? 0x1f2a68, gold = 0xffc61a;
  for (const s of [-1, 1]) {
    // 柱（太鼓を積んだ形）
    g.cyl(0.62, 0.72, H, { p: [(s * W) / 2, H / 2 - 0.4, 0], c: c1, c2: shade(c1, -0.25), seg: 14 });
    for (const y of [0.4, 2.6, 4.8, 7]) g.torus(0.72, 0.1, { p: [(s * W) / 2, y, 0], r: [Math.PI / 2, 0, 0], c: gold, metal: 0.4, rough: 0.35, seg: 16, tube: 5 });
    g.box(2.2, 0.8, 2.2, { p: [(s * W) / 2, 0, 0], c: 0x4b4660 });
    g.sphere(0.62, { p: [(s * W) / 2, H + 0.1, 0], c: gold, metal: 0.4, rough: 0.35, seg: 12 });
  }
  // 横木と屋根
  g.box(W + 1.2, 0.5, 0.7, { p: [0, H - 0.65, 0], c: c1 });
  P.roof4(g, H + 1.75, W + 4, 1.7, o.roof ?? 0x36416a, c1, 4.4);
  g.box(W * 0.9, 2.2, 0.3, { p: [0, H + 0.75, 0], c: c2 });
  const body = new THREE.Mesh(g.build(), propMat());
  body.castShadow = true;
  grp.add(body);
  // 看板
  const st = gateSign(o.text ?? "わっしょい", o.sub);
  const sm = new THREE.MeshLambertMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: theme.night ? 0.8 : 0.25 });
  for (const s of [1, -1]) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.88, 2.05), sm);
    q.position.set(0, H + 0.75, s * 0.17);
    if (s < 0) q.rotation.y = Math.PI;
    grp.add(q);
  }
  // 数えるちょうちん
  const lg = new Geo();
  lg.lathe([[0, -1.0], [0.42, -1.0], [0.78, -0.72], [0.95, -0.25], [0.95, 0.25], [0.78, 0.72], [0.42, 1.0], [0, 1.0]], { c: 0xffffff, seg: 16 });
  const lgeo = lg.build();
  const cap = new Geo();
  for (const y of [-1.04, 1.04]) cap.cyl(0.46, 0.46, 0.18, { p: [0, y, 0], c: 0x1a1530, seg: 14 });
  cap.cyl(0.03, 0.03, 0.7, { p: [0, 1.4, 0], c: 0x1a1530, seg: 4 });
  for (let k = -2; k <= 2; k++) cap.torus(0.955 - Math.abs(k) * 0.055, 0.016, { p: [0, k * 0.27, 0], r: [Math.PI / 2, 0, 0], c: 0x1a1530, seg: 20, tube: 4 });
  const cgeo = cap.build();
  const lamps = [];
  for (let k = 0; k < 3; k++) {
    const m = new THREE.MeshBasicMaterial({ color: 0x5a2a2a });
    const l = new THREE.Mesh(lgeo, m), c = new THREE.Mesh(cgeo, propMat());
    const sway = new THREE.Group();
    sway.position.set((k - 1) * 2.9, H - 0.75, 0);
    l.position.y = c.position.y = -1.75;
    sway.add(l, c);
    grp.add(sway);
    lamps.push({ m, sway, on: 0 });
  }
  grp.traverse((q) => (q.userData.live = true));
  ctx.scene.add(grp);
  const off = new THREE.Color(0x6b2a2a), red = new THREE.Color(0xff3a22).multiplyScalar(1.7), go = new THREE.Color(0x4dff8a).multiplyScalar(1.6);
  const api = {
    set(n, green = false) {
      lamps.forEach((l, i) => {
        const want = green ? 2 : i < n ? 1 : 0;
        if (want && l.on !== want) l.kick = 1;
        l.on = want;
      });
    },
  };
  anim.push((dt, t) => {
    lamps.forEach((l, i) => {
      l.kick = Math.max(0, (l.kick ?? 0) - dt * 1.6);
      l.sway.rotation.x = Math.sin(t * 1.4 + i) * 0.05 + Math.sin(t * 14) * 0.28 * l.kick;
      l.m.color.lerp(l.on === 2 ? go : l.on ? red : off, 1 - Math.exp(-14 * dt));
      l.sway.scale.setScalar(1 + 0.18 * (l.kick ?? 0));
    });
  });
  ctx.startGate = api;
  void d;
  return api;
}
function gateSign(text, sub) {
  const [c, g] = canvas(1024, 160);
  g.fillStyle = "#17307a";
  g.fillRect(0, 0, 1024, 160);
  drawPattern(g, 1024, 160, "wave", "rgba(255,255,255,.18)", 64);
  g.strokeStyle = "#ffc61a";
  g.lineWidth = 12;
  g.strokeRect(6, 6, 1012, 148);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.font = `112px ${FONT_D}`;
  g.strokeStyle = "#e5352b";
  g.lineWidth = 26;
  g.strokeText(text, 512, 86);
  g.fillStyle = "#fff";
  g.fillText(text, 512, 86);
  void sub;
  return tex(c, { repeat: false });
}

// 観客席。スタートの横に段々で並べる
export function grandstand(ctx, u, side, n = 3, o = {}) {
  const { d, r } = ctx;
  for (let k = 0; k < 3; k++) d.def("fan" + k, P.fan(k), "crowd", { cast: false });
  const f0 = d.at(u, side * (o.off ?? 3.2), { out: true });
  const m = ctx.mx;
  void m;
  const ang = Math.atan2(-(f0.x - ctx.course.main.frame(f0.s, 0, {}).x), -(f0.z - ctx.course.main.frame(f0.s, 0, {}).z));
  const len = o.len ?? 26;
  const y = o.y ?? f0.y - 0.1;
  d.one((g) => {
    for (let i = 0; i < n; i++) {
      g.box(len, 0.8 + i * 0.95, 1.7, { p: [0, (0.8 + i * 0.95) / 2 - 0.2, -i * 1.7], c: i % 2 ? 0xf5efe2 : 0xe7dcc6, c2: 0xa89a84 });
      g.box(len, 0.14, 0.1, { p: [0, 0.66 + i * 0.95, -i * 1.7 + 0.88], c: 0xe5352b });
    }
    g.box(len + 0.6, 0.25, n * 1.7 + 2, { p: [0, 5.1 + n * 0.6, -((n - 1) * 1.7) / 2], r: [0.16, 0, 0], c: o.roof ?? 0xe5352b, c2: 0xb5241c });
    for (const x of [-len / 2, 0, len / 2]) g.cyl(0.14, 0.14, 5.4 + n * 0.6, { p: [x, 2.6 + n * 0.3, -(n - 1) * 1.7 - 0.6], c: 0xffffff, seg: 6 });
  }, f0.x, y, f0.z, ang);
  const c = Math.cos(ang), s = Math.sin(ang);
  for (let i = 0; i < n; i++)
    for (let x = -len / 2 + 0.6; x < len / 2 - 0.3; x += 0.86) {
      if (r() < 0.12) continue;
      const lx = x + (r() - 0.5) * 0.3, lz = -i * 1.7 + (r() - 0.5) * 0.3;
      d.put("fan" + r.int(0, 2), f0.x + lx * c + lz * s, y + 0.6 + i * 0.95, f0.z - lx * s + lz * c, ang + (r() - 0.5) * 0.5, 0.95 + r() * 0.2, r.pick(FAN_COLS));
    }
}
// 道ばたの観客
export function crowdAlong(ctx, u0, u1, side, o = {}) {
  const { d, r } = ctx;
  for (let k = 0; k < 3; k++) d.def("fan" + k, P.fan(k), "crowd", { cast: false });
  d.along(u0, u1, o.step ?? 1.15, side * (o.off ?? 1.3), (f) => {
    if (r() < (o.skip ?? 0.25)) return;
    const j = (r() - 0.5) * 0.7;
    d.put("fan" + r.int(0, 2), f.x + j, (o.ground ? f.ty : f.y) - 0.05, f.z + j * 0.6, f.face + (r() - 0.5) * 0.7, 0.95 + r() * 0.25, r.pick(FAN_COLS));
  }, o);
}
// 頭上のちょうちんの列（道をまたぐ）
export function lanternString(ctx, u, o = {}) {
  const { d } = ctx;
  d.def("lan" + (o.c ?? 0xf0402e), P.lantern(o.c ?? 0xf0402e, { glow: o.glow ?? 0.9 }), "leaf");
  const c = ctx.course.main.frame(ctx.course.main.sOfU(u) + (o.ds ?? 0), 0, {});
  const w0 = -c.wl - 1.4, w1 = c.wr + 1.4, h = o.h ?? 6;
  const n = o.n ?? 9;
  const P0 = (t) => {
    const dd = w0 + (w1 - w0) * t;
    return [c.x - c.hz * dd, c.cy + h - Math.sin(t * Math.PI) * (o.sag ?? 1.1), c.z + c.hx * dd];
  };
  d.one((g) => {
    g.tube([P0(0), P0(0.25), P0(0.5), P0(0.75), P0(1)], 0.035, { c: 0x241a33, seg: 14, radial: 4 });
    for (const t of [0, 1]) {
      const q = P0(t);
      g.cyl(0.13, 0.17, h + 1.6, { p: [q[0], q[1] - h / 2 + 0.1, q[2]], c: 0xd8342a, c2: 0x8f1f18, seg: 7 });
      g.sphere(0.2, { p: [q[0], q[1] + 0.95, q[2]], c: 0xffc61a, seg: 8 });
    }
  }, 0, 0, 0);
  const cols = o.cols;
  if (ctx.theme.night) for (const t of [0.24, 0.5, 0.76]) {
    const dd = w0 + (w1 - w0) * t;
    d.pool(c.x - c.hz * dd, ctx.course.main.crossY(c, dd) + 0.07, c.z + c.hx * dd, o.pool ?? 0xff9a50, 15, c);
  }
  for (let i = 1; i < n; i++) {
    const q = P0(i / n);
    d.put("lan" + (o.c ?? 0xf0402e), q[0], q[1] - 0.62, q[2], c.yaw, o.s ?? 1.05, cols ? cols[i % cols.length] : 0xffffff);
    if (ctx.theme.night) d.glow(q[0], q[1] - 0.62, q[2], cols ? cols[i % cols.length] : 0xff7a3a, 3.2);
  }
}
// 三角の旗の列
export function bunting(ctx, u, o = {}) {
  const { d } = ctx;
  const c = ctx.course.main.frame(ctx.course.main.sOfU(u) + (o.ds ?? 0), 0, {});
  const w0 = -c.wl - 1.2, w1 = c.wr + 1.2, h = o.h ?? 6;
  const cols = o.cols ?? [0xe5352b, 0xffc61a, 0x19b5b0, 0xffffff, 0x5a7bff];
  const P0 = (t) => {
    const dd = w0 + (w1 - w0) * t;
    return [c.x - c.hz * dd, c.cy + h - Math.sin(t * Math.PI) * 1.2, c.z + c.hx * dd];
  };
  d.one((g) => {
    g.tube([P0(0), P0(0.25), P0(0.5), P0(0.75), P0(1)], 0.03, { c: 0xffffff, seg: 12, radial: 4 });
    for (const t of [0, 1]) {
      const q = P0(t);
      g.cyl(0.1, 0.14, h + 1.4, { p: [q[0], q[1] - h / 2, q[2]], c: 0xf4f6fb, seg: 6 });
    }
    const n = 18;
    for (let i = 1; i < n; i++) {
      const q = P0(i / n);
      g.cone(0.3, 0.75, { p: [q[0], q[1] - 0.4, q[2]], r: [Math.PI, c.yaw, 0], s: [1, 1, 0.08], c: cols[i % cols.length], seg: 4 });
    }
  }, 0, 0, 0);
}
// 曲がり角の矢印板
export function cornerSigns(ctx, list) {
  const { d } = ctx;
  d.def("sgL", P.signArrow(-1), "prop");
  d.def("sgR", P.signArrow(1), "prop");
  for (const [u, dir, o = {}] of list) {
    // dir: 右カーブ=1。外側に置く
    const real = dir * ctx.mx;
    for (const ds of o.ds ?? [-6, 0, 6]) {
      const f = d.at(u, -dir * (o.off ?? 1.0), { out: true, ds });
      const c = ctx.course.main.frame(f.s, 0, {});
      const face = Math.atan2(-(c.hx) + (c.x - f.x) * 0.045, -(c.hz) + (c.z - f.z) * 0.045);
      d.put(real > 0 ? "sgR" : "sgL", f.x, f.y + (o.y ?? 0.2), f.z, face, o.s ?? 1);
    }
  }
}
// 遠くの山なみ
export function mountains(ctx, o = {}) {
  const { terrain, scene, r } = ctx;
  const R = o.r ?? 520, n = o.n ?? 26;
  const g = new Geo();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.12;
    if (o.skip && o.skip(a)) continue;
    const h = (o.h ?? 90) * (0.55 + r() * 0.75), w = h * (1.25 + r() * 0.6);
    g.blob(1, { p: [terrain.cx + Math.sin(a) * R, (o.y ?? -6) + h * 0.12, terrain.cz + Math.cos(a) * R], s: [w, h, w], c: o.c ?? 0x7fa3c9, c2: o.c2 ?? 0xa8c4dc, detail: 2, bump: 0.35, freq: 1.3, seed: i, ...(o.flat ? { flat: true } : {}) });
  }
  const m = new THREE.Mesh(g.build(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: false }));
  m.userData.live = true;
  scene.add(m);
  return m;
}
// 空に浮かぶ花火（夜のコース用）
export { shade, mix, clamp, glowMat, U, signTex };
