// 道の見た目。路面、縁石、路肩、ガードレール、壁、高架
import * as THREE from "three";
import { Geo } from "./geo.js";
import { propMat, metalMat, groundMat, roadMat } from "./materials.js";
import { roadTex, curbTex, detailTex, concreteTex, blockTex, fenceTex, memo, canvas, tex, FONT_N } from "./textures.js";
import { SURF_NAMES, CURB } from "./path.js";
import { clamp, lerp, noise2, mod, makeRng, TAU } from "./util.js";

const _c = new THREE.Color(), _c2 = new THREE.Color();
// 同じ値が続く区間に分ける
export function runs(p, key) {
  const n = p.n, out = [];
  let st = 0;
  while (st < n && key(st) === key(mod(st - 1, n))) st++;
  if (st === n) return key(0) == null || key(0) === false ? [] : [{ a: 0, b: n, k: key(0) }];
  for (let i = st; i < st + n; ) {
    const k = key(mod(i, n));
    let j = i;
    while (j < st + n && key(mod(j, n)) === k) j++;
    if (k != null && k !== false) out.push({ a: i, b: j, k });
    i = j;
  }
  return out;
}
export class Strip {
  constructor() { this.p = []; this.c = []; this.uv = []; this.ix = []; this.last = -1; }
  row(list) {
    const st = this.p.length / 3;
    for (const v of list) { this.p.push(v[0], v[1], v[2]); this.uv.push(v[3], v[4]); this.c.push(v[5], v[6], v[7]); }
    if (this.last >= 0) for (let i = 0; i < list.length - 1; i++) { const a = this.last + i, b = st + i; this.ix.push(a, a + 1, b, a + 1, b + 1, b); }
    this.last = st;
  }
  cut() { this.last = -1; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.ix, 1) : new THREE.Uint16BufferAttribute(this.ix, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}
// 道の断面の点
export function pt(p, i, d, dy = 0) {
  const j = p.near(i), a = Math.abs(d) - p.hw[j] - CURB;
  let y = p.py[j] + p.sl[j] * d + dy;
  if (a > 0) y -= Math.min(a * 0.045, 0.45);
  return [p.px[j] - p.hz[j] * d, y, p.pz[j] + p.hx[j] * d];
}
const SIDE = { grass: ["grass", 0x5d7038, 0x7b8247], gravel: ["gravel", 0xa89c88, 0xbdb19c], snow: ["snow", 0xdfe6ee, 0xf4f7fa], concrete: ["concrete", 0x8f8d86, 0xa09e96], asphalt: ["concrete", 0x4c4d50, 0x5a5b5d], paddy: ["grass", 0x8a8a4a, 0xa39a55], dirt: ["gravel", 0x7d6a50, 0x94805f] };
const CH = 64;

export function buildTrack(course, theme) {
  const group = new THREE.Group(), p = course.main;
  const vS = (Math.round(p.L / 12) / p.L) * p.ds; // 12mで1まわり
  const add = (geo, mat, o = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = o.receive !== false;
    m.castShadow = !!o.cast;
    group.add(m);
    return m;
  };
  // ---- 路面 ----
  const R = theme.road ?? {}, rm = roadMat(roadTex(R.kind ?? "country"), R);
  for (let a = 0; a < p.n; a += CH) {
    const st = new Strip();
    for (let i = a; i <= Math.min(a + CH, p.n); i++) {
      const j = p.near(i), row = [];
      // 車がよく通る線は、タイヤのゴムで黒くなる。曲がり角ほど濃い
      const ln = p.line?.[j] ?? 0, kk = R.kind === "snow" ? 0 : (R.rub ?? 0.16) + Math.min(0.2, Math.abs(p.curv[j]) * 9);
      for (let k = -6; k <= 6; k++) { const t = k / 6, d = t * p.hw[j], q = pt(p, i, d), v = 1 - kk * Math.exp(-(((d - ln) / 1.5) ** 2)); row.push([...q, t * 0.5 + 0.5, i * vS, v, v, v]); }
      st.row(row);
    }
    add(st.build(), rm);
  }
  // ---- 縁石 ----
  const cm = new THREE.MeshLambertMaterial({ map: curbTex(...(theme.curb || [])), vertexColors: true });
  if (theme.curb !== false) for (const r of runs(p, (i) => { if (!p.curb[i]) return null; for (let k = -6; k <= 6; k++) if (Math.abs(p.curv[p.near(i + k)]) > 1 / 130) return 1; return null; })) for (const sd of [-1, 1]) {
    const st = new Strip();
    for (let i = r.a; i <= r.b; i++) {
      const hw = p.hw[p.near(i)], f = Math.min(1, (i - r.a) / 3, (r.b - i) / 3);
      const row = [[hw - 0.08, 0.004, 0], [hw + 0.1, 0.05 * f, 0.15], [hw + 0.75, 0.075 * f, 0.8], [hw + 0.95, -0.02, 1]].map((q) => [...pt(p, i, sd * q[0], q[1]), q[2], (i * p.ds) / 3, 1, 1, 1]);
      st.row(sd < 0 ? row.reverse() : row);
    }
    add(st.build(), cm);
  }
  // ---- 路肩 ----
  const gm = new Map();
  for (const sd of [-1, 1]) {
    const lim = sd > 0 ? p.wr : p.wl, sh = sd > 0 ? p.shR : p.shL;
    for (const r of runs(p, (i) => SURF_NAMES[sh[i]] + (p.elev[i] ? "|e" : "|"))) {
      const [name, ev] = r.k.split("|"), [det, c0, c1] = theme.side?.[name] ?? SIDE[name] ?? SIDE.grass;
      if (!gm.has(name)) gm.set(name, groundMat(detailTex(det), { scale: det === "gravel" ? 0.16 : 0.12, strength: 0.85 }));
      for (let a = r.a; a < r.b; a += CH) {
        const st = new Strip();
        for (let i = a; i <= Math.min(a + CH, r.b); i++) {
          const j = p.near(i), w0 = p.hw[j] - 0.05, w1 = lim[j], K = w1 - w0 > 2 ? 6 : 2, row = [];
          for (let k = 0; k <= K; k++) {
            const q = pt(p, i, sd * lerp(w0, w1, k / K), -0.012), n = noise2(q[0] * 0.09 + 3, q[2] * 0.09 + 5);
            _c.set(c0).lerp(_c2.set(c1), clamp(n * 1.3 - 0.1, 0, 1));
            const e = k === 0 ? 0.8 : 1;
            row.push([...q, 0, 0, _c.r * e, _c.g * e, _c.b * e]);
          }
          const drop = ev ? 1.5 : 3.4, out = ev ? 0.02 : 2.2, q = pt(p, i, sd * w1), q2 = pt(p, i, sd * (w1 + out), -drop);
          _c.set(ev ? theme.deck ?? 0x8b8a84 : c0);
          row.push([q[0], q[1] - 0.02, q[2], 0, 0, _c.r * 0.9, _c.g * 0.9, _c.b * 0.9], [...q2, 0, 0, _c.r * 0.6, _c.g * 0.6, _c.b * 0.6]);
          st.row(sd < 0 ? row.reverse() : row);
        }
        add(st.build(), gm.get(name));
      }
    }
  }
  // ---- 高架のうらと柱 ----
  const dk = new THREE.MeshLambertMaterial({ map: concreteTex(), vertexColors: true });
  for (const r of runs(p, (i) => (p.elev[i] ? 1 : null))) for (let a = r.a; a < r.b; a += CH) {
    const st = new Strip();
    for (let i = a; i <= Math.min(a + CH, r.b); i++) {
      const j = p.near(i), L = -p.wl[j], W = p.wr[j], v = (i * p.ds) / 6, S = 0.62;
      st.row([[...pt(p, i, W + 0.02, -1.5), 0, v, S, S, S], [...pt(p, i, W * 0.5, -2.4), 0.5, v, S * 0.7, S * 0.7, S * 0.7], [...pt(p, i, L * 0.5, -2.4), 1.5, v, S * 0.7, S * 0.7, S * 0.7], [...pt(p, i, L - 0.02, -1.5), 2, v, S, S, S]]);
    }
    add(st.build(), dk);
  }
  // ---- 壁とガードレール ----
  const W = wallKinds(theme);
  const posts = new Map();
  for (const sd of [-1, 1]) {
    const lim = sd > 0 ? p.wr : p.wl, ed = sd > 0 ? p.edR : p.edL;
    for (const r of runs(p, (i) => (ed[i] === "open" || ed[i] === "none" ? null : ed[i]))) {
      const w = W[r.k] ?? W.guard;
      for (const L of w.layers) for (let a = r.a; a < r.b; a += CH) {
        const st = new Strip();
        for (let i = a; i <= Math.min(a + CH, r.b); i++) {
          const j = p.near(i), s = i * p.ds, nh = L.rough ? 1 + (noise2(s * 0.11, sd * 7) - 0.5) * L.rough : 1, end = r.b - r.a < p.n ? Math.min(1, (i - r.a) / 2 + 0.25, (r.b - i) / 2 + 0.25) : 1;
          const row = L.prof.map(([o, h, v, c = 1]) => [...pt(p, i, sd * (lim[j] + o), h * nh * (L.ends ? end : 1)), s / (L.len ?? 4), v, c * (L.col?.[0] ?? 1), c * (L.col?.[1] ?? 1), c * (L.col?.[2] ?? 1)]);
          st.row(sd < 0 ? row.reverse() : row);
        }
        add(st.build(), L.mat, { cast: L.cast !== false });
      }
      for (const q of w.posts ?? []) {
        const step = q.step;
        for (let s = r.a * p.ds + step / 2; s < r.b * p.ds; s += step) {
          const i = Math.floor(s / p.ds), j = p.near(i), v = pt(p, i, sd * (lim[j] + q.out));
          if (!posts.has(q.name)) posts.set(q.name, { q, list: [] });
          posts.get(q.name).list.push([v[0], v[1], v[2], Math.atan2(-sd * -p.hz[j], -sd * p.hx[j])]);
        }
      }
    }
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (const { q, list } of posts.values()) {
    const g = new Geo();
    q.geo(g);
    const geo = g.build(), cells = new Map();
    for (const l of list) { const k = `${Math.floor(l[0] / 160)}|${Math.floor(l[2] / 160)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(l); }
    for (const c of cells.values()) {
      const im = new THREE.InstancedMesh(geo, q.metal ? metalMat() : propMat(), c.length);
      c.forEach((l, i) => im.setMatrixAt(i, M.compose(P.set(l[0], l[1], l[2]), Q.setFromAxisAngle(up, l[3]), one)));
      im.castShadow = true;
      im.computeBoundingSphere();
      group.add(im);
    }
  }
  startLine(p, add, theme);
  return { group };
}

const tireTex = () => memo("tire", () => {
  const [c, g] = canvas(256, 128), r = makeRng(3);
  g.fillStyle = "#0d0d0e"; g.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
    const q = g.createLinearGradient(x * 64, 0, x * 64 + 64, 0), v = 30 + r() * 14;
    q.addColorStop(0, "#080808"); q.addColorStop(0.35, `rgb(${v + 14},${v + 14},${v + 16})`); q.addColorStop(1, "#080808"); g.fillStyle = q;
    g.beginPath(); g.roundRect(x * 64 + 2, y * 32 + 2, 60, 28, 12); g.fill(); g.fillStyle = "rgba(0,0,0,.6)"; for (let k = 0; k < 8; k++) g.fillRect(x * 64 + 6 + k * 7, y * 32 + 10, 2, 12);
  }
  // 上の段は赤と白のベルト
  for (let x = 0; x < 2; x++) { g.fillStyle = x ? "#d8d6cf" : "#b3261f"; g.globalAlpha = 0.86; g.fillRect(x * 128, 34, 128, 26); g.globalAlpha = 1; }
  return tex(c);
});
function wallKinds(theme) {
  const conc = new THREE.MeshLambertMaterial({ map: concreteTex(), vertexColors: true, side: THREE.DoubleSide });
  const block = new THREE.MeshLambertMaterial({ map: blockTex(), vertexColors: true, side: THREE.DoubleSide });
  const beam = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.55, envMapIntensity: 0.9, side: THREE.DoubleSide });
  const tire = new THREE.MeshLambertMaterial({ map: tireTex(), vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.MeshLambertMaterial({ map: fenceTex(), transparent: true, vertexColors: true, side: THREE.DoubleSide, depthWrite: false });
  const snow = groundMat(detailTex("snow"), { scale: 0.2, strength: 0.45 }), turf = groundMat(detailTex("grass"), { scale: 0.14, strength: 0.9 });
  snow.side = turf.side = THREE.DoubleSide;
  const glass = new THREE.MeshStandardMaterial({ color: 0xa9c4c9, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0, envMapIntensity: 1.2, side: THREE.DoubleSide, vertexColors: true, depthWrite: false });
  const wbeam = (y) => [[0.07, y - 0.155, 0, 0.7], [0.0, y - 0.115, 0, 1], [0.0, y - 0.06, 0, 1], [0.07, y - 0.015, 0, 0.62], [0.07, y + 0.015, 0, 0.62], [0.0, y + 0.06, 0, 1], [0.0, y + 0.115, 0, 1], [0.07, y + 0.155, 0, 0.85]];
  const gc = theme.guard ?? [0.74, 0.76, 0.78], gp = theme.guardPost ?? 0xb9bdc0;
  const post = { name: "gp", step: 4, out: 0.16, metal: true, geo: (g) => { g.cyl(0.055, 0.055, 1.35, { p: [0, 0.12, 0], c: gp, rough: 0.5, metal: 0.5, seg: 7 }); g.box(0.09, 0.2, 0.08, { p: [0, 0.6, 0.07], c: gp, rough: 0.5, metal: 0.5 }); } };
  const fpost = { name: "fp", step: 5, out: 0.55, metal: true, geo: (g) => { g.cyl(0.04, 0.05, 4.2, { p: [0, 1.6, 0], c: 0x8d9296, rough: 0.5, metal: 0.5, seg: 6 }); g.box(0.04, 0.8, 0.04, { p: [0, 3.95, 0.3], r: [0.8, 0, 0], c: 0x8d9296, rough: 0.5, metal: 0.4 }); } };
  const refl = { name: "rf", step: 12, out: 0.2, geo: (g) => { g.box(0.1, 0.16, 0.05, { p: [0, 1.0, 0], c: 0xffa22e, glow: 1.2 }); } };
  const pole = (n, h, c) => ({ name: n, step: 4, out: 0.1, metal: true, geo: (g) => g.box(0.1, h, 0.14, { p: [0, h / 2, 0], c, rough: 0.5, metal: 0.4 }) });
  return {
    guard: { layers: [{ mat: beam, prof: wbeam(0.6), col: gc }], posts: [post] },
    rail: { layers: [{ mat: beam, prof: wbeam(0.38), col: gc }, { mat: beam, prof: wbeam(0.74), col: gc }], posts: [post] },
    fence: { layers: [{ mat: beam, prof: wbeam(0.38), col: gc }, { mat: beam, prof: wbeam(0.74), col: gc }, { mat: mesh, prof: [[0.55, 0.5, 0], [0.55, 3.6, 2.4]], len: 1.3, cast: false }], posts: [post, fpost] },
    concrete: { layers: [{ mat: conc, prof: [[0, -0.05, 0], [0.02, 0.1, 0.1], [0.16, 0.34, 0.3], [0.24, 0.92, 0.75], [0.44, 0.92, 0.9], [0.5, -1.2, 1.6]], len: 4 }], posts: [refl] },
    pit: { layers: [{ mat: conc, prof: [[0, -0.05, 0], [0, 1.05, 0.7], [0.22, 1.05, 0.85], [0.22, -0.05, 1.6]], len: 4 }] },
    wall: { layers: [{ mat: block, prof: [[0, -0.1, 0], [0.9, 3.5, 1.2], [1.3, 3.55, 1.35], [2.2, 3.0, 1.6]], len: 3.4, rough: 0.12, ends: true }] },
    tire: { layers: [{ mat: tire, prof: [[0.02, -0.05, 0], [0, 1.02, 1], [0.6, 1.02, 1.25], [0.62, -0.05, 2]], len: 2.4 }, { mat: beam, prof: wbeam(0.9).map(([o, h, v, c]) => [o + 0.72, h, v, c]), col: gc }] },
    snow: { layers: [{ mat: snow, prof: [[-0.25, -0.05, 0, 0.92], [0, 0.42, 0, 0.98], [0.3, 0.86, 0, 1], [0.8, 1.12, 0, 1], [1.5, 1.06, 0, 0.98], [2.6, 0.3, 0, 0.9], [3.2, -0.8, 0, 0.85]], col: [0.93, 0.95, 0.98], rough: 0.9 }] },
    glass: { layers: [{ mat: conc, prof: [[0, -0.05, 0], [0.16, 0.34, 0.3], [0.2, 0.8, 0.7], [0.36, 0.8, 0.8], [0.42, -1.2, 1.6]], len: 4 }, { mat: glass, prof: [[0.26, 0.8, 0], [0.26, 2.7, 1]], cast: false }], posts: [pole("gl", 2.8, 0x9aa2a6), refl] },
    bank: { layers: [{ mat: turf, prof: [[-0.1, -0.08, 0, 0.9], [0.25, 0.3, 0, 1], [0.7, 0.36, 0, 1], [1.2, -0.1, 0, 0.8], [1.6, -0.9, 0, 0.6]], col: theme.bankCol ?? [0.36, 0.38, 0.14], rough: 0.7 }] },
  };
}
// スタート線と、スタート位置のわく
function startLine(p, add, theme) {
  const mat = memo("startline", () => {
    const [c, g] = canvas(512, 64);
    for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? "#e9e8e2" : "#19191b"; g.fillRect(x * 32, y * 32, 32, 32); }
    return new THREE.MeshLambertMaterial({ map: tex(c), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  });
  const quad = (s0, s1, d0, d1, m, flip) => {
    const st = new Strip();
    for (let k = 0; k <= 4; k++) { const s = lerp(s0, s1, k / 4), a = p.frame(s, d0, {}), b = p.frame(s, d1, {}); st.row([[a.x, a.y + 0.012, a.z, flip ? 1 : 0, k / 4, 1, 1, 1], [b.x, b.y + 0.012, b.z, flip ? 0 : 1, k / 4, 1, 1, 1]]); }
    add(st.build(), m);
  };
  const hw = p.hw[0];
  quad(-0.6, 0.6, -hw + 0.4, hw - 0.4, mat);
  for (let i = 0; i < 8; i++) {
    const s = -7 - i * 8.2 + 3.1, d = (i % 2 ? 1 : -1) * Math.min(3.4, hw * 0.45);
    const m = memo("grid" + i, () => {
      const [c, g] = canvas(256, 256); g.clearRect(0, 0, 256, 256); g.strokeStyle = "#e9e8e2"; g.lineWidth = 14; g.beginPath(); g.moveTo(10, 150); g.lineTo(10, 10); g.lineTo(246, 10); g.lineTo(246, 150); g.stroke();
      g.fillStyle = "#e9e8e2"; g.font = `800 86px ${FONT_N}`; g.textAlign = "center"; g.fillText(String(i + 1), 128, 126);
      return new THREE.MeshLambertMaterial({ map: tex(c, { repeat: false }), transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    });
    quad(s - 2.6, s, d - 1.35, d + 1.35, m);
  }
  void theme;
}
export { TAU };
