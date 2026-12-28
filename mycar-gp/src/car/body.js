// 車の立体を作る。輪郭の数字（tools/cars/spec.py から作ったもの）→ 頂点と面
//   座標: 前が +z、上が +y、車の左が +x。原点は前後の車軸のまんなかの地面
import * as THREE from "three";
import { Geo } from "../geo.js";
import { clamp, clamp01, lerp, smoothstep } from "../util.js";

// なめらかにつなぐ（行きすぎない3次の補間）
function pchip(pts) {
  const n = pts.length, x = pts.map((p) => p[0]), y = pts.map((p) => p[1]);
  const d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) {
    const a = 2 * (x[i + 1] - x[i]) + (x[i] - x[i - 1]), b = (x[i + 1] - x[i]) + 2 * (x[i] - x[i - 1]);
    m[i] = (a + b) / (a / d[i - 1] + b / d[i]);
  }
  return (t) => {
    if (t <= x[0]) return y[0];
    if (t >= x[n - 1]) return y[n - 1];
    let i = 0;
    while (t > x[i + 1]) i++;
    const h = x[i + 1] - x[i], s = (t - x[i]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * y[i] + (s3 - 2 * s2 + s) * h * m[i] + (3 * s2 - 2 * s3) * y[i + 1] + (s3 - s2) * h * m[i + 1];
  };
}
function lin(pts) {
  return (t) => {
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (t - pts[i - 1][0]) / Math.max(1e-6, pts[i][0] - pts[i - 1][0]));
    return pts[pts.length - 1][1];
  };
}

// 頂点の入れ物。t = 上の面の目印、c = 色(線形) と種類（0:写真 1:塗った色 2:前ホイールの写真 3:後ろホイールの写真）、s = ざらつき・金属
export class Mesh {
  constructor() { this.p = []; this.n = []; this.c = []; this.s = []; this.i = []; }
  v(x, y, z, c, k = 0, r = 0.3, m = 0, nx = 0, ny = 0, nz = 0, top = 0) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(c[0], c[1], c[2], k); this.s.push(r, m, top);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  // 面の向きから、なめらかな法線を作る
  smooth(from = 0, tris = 0) {
    const { p, n, i } = this;
    for (let t = tris; t < i.length; t += 3) {
      const a = i[t] * 3, b = i[t + 1] * 3, c = i[t + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (const q of [a, b, c]) { n[q] += x; n[q + 1] += y; n[q + 2] += z; }
    }
    for (let q = from * 3; q < n.length; q += 3) {
      const l = Math.hypot(n[q], n[q + 1], n[q + 2]) || 1;
      n[q] /= l; n[q + 1] /= l; n[q + 2] /= l;
    }
  }
  // 部品（Geo）を取り込む。k=0 なら写真をはる
  part(g, k = 1) {
    const b = this.p.length / 3;
    for (let q = 0; q < g.pos.length / 3; q++) {
      this.p.push(g.pos[q * 3], g.pos[q * 3 + 1], g.pos[q * 3 + 2]);
      this.n.push(g.nor[q * 3], g.nor[q * 3 + 1], g.nor[q * 3 + 2]);
      this.c.push(g.col[q * 3], g.col[q * 3 + 1], g.col[q * 3 + 2], k);
      this.s.push(g.surf[q * 3], g.surf[q * 3 + 1], 0);
    }
    for (const q of g.idx) this.i.push(q + b);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("aC", new THREE.Float32BufferAttribute(this.c, 4));
    g.setAttribute("aS", new THREE.Float32BufferAttribute(this.s, 3));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}

const ROWS = [0, 0.05, 0.13, 0.23, 0.34, 0.45, 0.56, 0.66, 0.75, 0.83, 0.9, 0.955, 1];
const COLS = [0.93, 0.8, 0.62, 0.42, 0.21, 0];
const DARK = [0.012, 0.012, 0.013];

export function dims(s) {
  const uc = (s.wheel[0] + s.wheel[1]) / 2, L = s.L;
  const W = (y) => {
    const t = clamp(y / s.H / s.step, 0, s.W.length - 1.001), i = Math.floor(t);
    return lerp(s.W[i], s.W[i + 1], t - i) * s.H;
  };
  const rF = s.wheel[2] * L, rR = (s.wheelR ?? s.wheel[2]) * L;
  const track = s.track ? s.track * s.H : Math.min(W(rF * 0.35), W(rF * 1.15) * 1.02) - 0.015;
  return { uc, L, W, zF: (uc - s.wheel[0]) * L, zR: (uc - s.wheel[1]) * L, rF, rR, rim: s.wheel[3] * L, track, front: uc * L, back: (uc - 1) * L, wb: (s.wheel[1] - s.wheel[0]) * L, half: Math.max(...s.W.slice(16)) * s.H, height: Math.max(...s.top.map((p) => p[1])) * L };
}

export function buildBody(s) {
  const D = dims(s), { L, uc, W } = D, M = new Mesh();
  const T = pchip(s.top);
  // 前と後ろの顔の線。下のはしが、角の丸みと重なるほど引っこまないようにする
  const um = Math.min(...s.front.map((p) => p[0])), ux = Math.max(...s.rear.map((p) => p[0])), vm = s.front.find((p) => p[0] === um)[1], vx = s.rear.find((p) => p[0] === ux)[1];
  const F = lin(s.front.map(([u, v]) => [v, v < vm ? Math.min(u, um + 0.013) : u]).sort((a, b) => a[0] - b[0]));
  const Rr = lin(s.rear.map(([u, v]) => [v, v < vx ? Math.max(u, ux - 0.016) : u]).sort((a, b) => a[0] - b[0]));
  const [k0, k1, k2, k3] = s.keys, wu = [s.wheel[0], s.wheel[1]], wr = [s.wheel[2], s.wheelR ?? s.wheel[2]];
  const ra = [wr[0] * 1.115, wr[1] * 1.115], cap = s.cap ?? [9, 9], truck = s.kind === "pickup";
  const bot = (u) => {
    if (!s.noarch) for (let i = 0; i < 2; i++) {
      const d = Math.abs(u - wu[i]);
      if (d < ra[i]) return Math.min(wr[i] + Math.sqrt(ra[i] * ra[i] - d * d), cap[i]) * L;
    }
    return (u < wu[0] ? s.bottom[0] : u < wu[1] ? s.bottom[1] : s.bottom[2]) * L;
  };
  // 上の面のまるみ
  const crown = (u) => {
    if (truck && u > k3 - 0.002) return 0.004;
    const a = smoothstep(k0 - 0.03, k0 + 0.02, u), b = smoothstep(k1 - 0.02, k1 + 0.03, u), c = smoothstep(k2 - 0.03, k2 + 0.02, u), d = smoothstep(k3 - 0.02, k3 + 0.02, u);
    let v = lerp(lerp(lerp(lerp(0.045, 0.075, a), 0.035, b), 0.05, c), 0.035, d);
    // タイヤの上だけ、はしをもりあげる
    if (s.hump) for (let i = 0; i < 2; i++) { const q = (u - wu[i]) / (ra[i] * 1.5); v -= s.hump[i] * Math.exp(-q * q); }
    return v;
  };
  const shoulder = (u) => {
    if (truck && u > k3 - 0.002) return 0.03;
    const a = smoothstep(k0 - 0.02, k0 + 0.03, u), d = smoothstep(k3 - 0.03, k3 + 0.02, u);
    return lerp(lerp(0.075, 0.02, a), 0.06, d);
  };
  const PW = 2.3;
  const X = (u, y, e) => {
    let x = W(y);
    // タイヤのまわりのふくらみ
    if (s.flare) for (let i = 0; i < 2; i++) { const q = (u - wu[i]) / (ra[i] * 1.3), h = y / (wr[i] * L); x += s.flare[i] * Math.exp(-q * q) * smoothstep(0.3, 1.1, h) * (1 - smoothstep(1.9, 2.75, h)); }
    const lo = s.bottom[1] * L;
    x -= (s.tuck ?? 0.02) * (1 - smoothstep(lo, lo + 0.26, y));
    const rs = shoulder(u), t = clamp01((y - (e - rs)) / rs);
    return x - rs * (1 - Math.sqrt(1 - t * t));
  };
  // 前と後ろの角の丸み [長さm, 幅の割合, ふくらみm]
  let fLow = 0, rLow = 1;
  for (let v = s.bottom[1]; v < ra[0] + wr[0] + 0.01; v += 0.005) { fLow = Math.max(fLow, F(v)); rLow = Math.min(rLow, Rr(v)); }
  const roomF = s.noarch ? 9 : (wu[0] - ra[0] - fLow) * L - 0.02, roomR = s.noarch ? 9 : (rLow - wu[1] - ra[1]) * L - 0.02;
  const corner = ([len, inset, bow], room) => {
    len = Math.min(len, room); bow = Math.min(bow, len * 0.4);
    const a0 = 1 - inset, o = [];
    for (const f of [0, 0.25, 0.5, 0.75, 1]) o.push([a0 * f, bow * f * f]);
    for (let i = 1; i <= 6; i++) { const q = (i / 6) * Math.PI / 2; o.push([a0 + inset * Math.sin(q), bow + (len - bow) * (1 - Math.cos(q))]); }
    return o;
  };
  const cf = corner(s.nose, roomF), cr = corner(s.tail, roomR);
  D.cf = cf;
  const lenF = cf[cf.length - 1][1] / L, lenR = cr[cr.length - 1][1] / L;
  // 横の断面の場所
  const us = new Set(), lo = Math.max(s.front[0][0], F(0.09), F(0.13)) + lenF + 0.006, hi = (truck || s.noarch ? Math.min(s.rear[0][0], rLow) : rLow) - lenR - 0.006;
  // 後ろがななめの車は、上のほうの断面を前へずらして、なめらかにつなぐ
  const uA = Math.min(0.72, wu[1] - 0.02), slant = !truck && !s.noarch && s.rear[0][0] < rLow - 0.012;
  const lean = (u, y) => (slant && u > uA ? uA + (u - uA) * clamp((Rr(y / L) - lenR - 0.006 - uA) / (hi - uA), 0.25, 1) : u);
  const add = (u) => { if (u > lo && u < hi) us.add(+u.toFixed(5)); };
  us.add(+lo.toFixed(5)); us.add(+hi.toFixed(5));
  for (let i = 1; i < 34; i++) add(lerp(lo, hi, i / 34));
  for (const k of s.keys) add(k);
  for (const p of s.top) add(p[0]);
  if (!s.noarch) for (let i = 0; i < 2; i++) {
    add(wu[i] - ra[i] - 0.0008); add(wu[i] + ra[i] + 0.0008);
    for (let q = 0; q <= 12; q++) add(wu[i] - Math.cos((q / 12) * Math.PI) * ra[i] * 0.9999);
  }
  let list = [...us].sort((a, b) => a - b);
  // 近すぎる断面は間引く（タイヤの切り抜きのふちは残す）
  const keep = (u) => (!s.noarch && [0, 1].some((i) => Math.abs(Math.abs(u - wu[i]) - ra[i]) < 0.0012)) || s.keys.includes(u);
  list = list.filter((u, i) => i === 0 || i === list.length - 1 || keep(u) || (u - list[i - 1] > 0.0035 && !(keep(list[i + 1] ?? -1) && list[i + 1] - u < 0.0035)));
  const bed0 = k3 + 0.003, bed1 = Math.min(0.966, s.rear[0][0] - 0.012, hi - 0.006), floorY = (s.floor ?? 0.12) * L;
  if (truck) { list = list.filter((u) => Math.abs(u - bed1) > 0.004 && Math.abs(u - bed0) > 0.003); list = list.filter((u) => u < k3 - 0.0045 || u >= k3 - 1e-6); list.push(k3 - 0.0011, k3 - 0.004, bed0, bed1, bed1 + 0.0045); list = [...new Set(list)].filter((u) => u < hi || u <= bed1 + 0.005).sort((a, b) => a - b); }
  const st = [];
  cf.forEach(([a, d]) => st.push({ t: "f", a, d: d / L }));
  list.forEach((u) => st.push({ t: "s", u, a: 1 }));
  [...cr].reverse().forEach(([a, d]) => st.push({ t: "r", a, d: d / L }));
  const N = st.length, J = ROWS.length + COLS.length, grid = [];
  const col0 = [1, 1, 1];
  for (let i = 0; i < N; i++) {
    const q = st[i], uAt = q.t === "s" ? (y) => lean(q.u, y) : q.t === "f" ? (y) => F(y / L) + q.d : (y) => Rr(y / L) - q.d;
    let e = T(q.t === "f" ? uAt(s.front[0][1] * L) : q.t === "r" ? uAt(s.rear[0][1] * L) : q.u) * L, b = 0.06 * L;
    for (let k = 0; k < 7; k++) { const u = uAt(e); e = T(u) * L - crown(u) * Math.pow(q.a, PW); b = bot(uAt(b)); }
    if (b > e - 0.02) b = e - 0.02;
    const row = [];
    for (const t of ROWS) {
      const y = lerp(b, e, t), u = uAt(y);
      row.push([q.a * X(u, y, e), y, (uc - u) * L, 0]);
    }
    const ue = uAt(e), xb = row[ROWS.length - 1][0], z = (uc - ue) * L, inBed = truck && q.t === "s" && q.u >= bed0 - 1e-6 && q.u <= bed1 + 1e-6;
    COLS.forEach((f, j) => {
      if (inBed) {
        const wall = Math.min(0.07, xb * 0.2);
        if (j === 0) row.push([xb - wall, e, z, 0]);
        else if (j === 1) row.push([xb - wall - 0.004, lerp(e, floorY, 0.12), z, 1]);
        else if (j === 2) row.push([xb - wall - 0.008, floorY, z, 1]);
        else row.push([(xb - wall) * (1 - (j - 2) / 3), floorY, z, 1]);
      } else row.push([xb * f, T(ue) * L - crown(ue) * Math.pow(q.a * f, PW), z, truck && q.t === "s" && (Math.abs(q.u - k3) < 1e-4 || Math.abs(q.u - bed1 - 0.0045) < 1e-4) ? 2 : 0]);
    });
    grid.push(row);
  }
  // 頂点。まんなか（x=0）は左右でいっしょに使う
  const pc = new THREE.Color(s.roofc), paint = [pc.r * 0.8, pc.g * 0.8, pc.b * 0.8], id = [[], []], bedC = [0.018, 0.018, 0.02];
  for (let sd = 0; sd < 2; sd++) for (let i = 0; i < N; i++) {
    id[sd][i] = [];
    for (let j = 0; j < J; j++) {
      const [x, y, z, k] = grid[i][j];
      if (sd === 1 && x < 1e-5) { id[1][i][j] = id[0][i][j]; continue; }
      id[sd][i][j] = M.v(sd ? -x : x, y, z, k === 1 ? bedC : k ? paint : col0, k ? 1 : 0, k === 1 ? 0.9 : 0.3, 0, 0, 0, 0, j >= ROWS.length - 1 ? 1 : 0);
    }
  }
  for (let sd = 0; sd < 2; sd++) for (let i = 0; i < N - 1; i++) for (let j = 0; j < J - 1; j++) {
    const a = id[sd][i][j], b = id[sd][i + 1][j], c = id[sd][i][j + 1], d = id[sd][i + 1][j + 1];
    if (sd === 0) { M.tri(a, b, c); M.tri(b, d, c); } else { M.tri(a, c, b); M.tri(b, c, d); }
  }
  M.smooth();
  // 底とタイヤハウス（暗い）
  const base = M.p.length / 3, t0 = M.i.length;
  for (let i = 0; i < N; i++) { const [x, y, z] = grid[i][0]; M.v(x - 0.004, y + 0.004, z, DARK, 1, 0.95); M.v(0, y + 0.004, z, DARK, 1, 0.95); M.v(-x + 0.004, y + 0.004, z, DARK, 1, 0.95); }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < 2; j++) { const a = base + i * 3 + j, b = a + 1, c = a + 3, d = a + 4; M.tri(a, b, c); M.tri(b, d, c); }
  M.smooth(base, t0);
  extras(s, D, M, { T, W });
  return { geometry: M.build(), dims: D };
}

const hex = (c) => new THREE.Color(c);
function extras(s, D, M, { T, W }) {
  const g = new Geo(), { L, uc } = D, Z = (u) => (uc - u) * L, H = s.H, body = hex(s.hood).lerp(hex(s.roofc), 0.5), dark = 0x17181a, chrome = 0xd8dcdf;
  // タイヤの間の暗い箱（向こうがすけないように）
  if (!s.noarch) for (const [z, r] of [[D.zF, D.rF], [D.zR, D.rR]]) g.box(D.track * 1.1, r * 1.25, r * 2.2, { p: [0, r * 1.25, z], c: 0x060607, rough: 1 });
  if (s.mir) {
    const [u0, v0, u1, v1, pi, po, shape, colr] = s.mir, w = (po - pi) * H, h = (v1 - v0) * L, d = (u1 - u0) * L, c = colr === "body" ? body : colr === "chrome" ? chrome : dark;
    const y = ((v0 + v1) / 2) * L, z = Z((u0 + u1) / 2);
    for (const sx of [1, -1]) {
      const x = sx * ((pi + po) / 2) * H, inn = W(y) - 0.03;
      if (shape === "round") {
        g.cyl(h * 0.5, h * 0.42, 0.035, { p: [x, y, z], r: [Math.PI / 2, 0, 0], c, rough: 0.12, metal: 1, seg: 18 });
        g.cyl(0.008, 0.008, h * 1.1, { p: [x - sx * 0.05, y - h * 0.6, z], r: [0, 0, sx * 0.5], c, rough: 0.2, metal: 1, seg: 6 });
      } else {
        const tall = shape === "truck" || shape === "tall", dd = Math.min(d, tall ? 0.2 : 0.22), R = Math.min(h, w, dd) * (tall ? 0.28 : 0.42);
        g.rbox(w, h * (tall ? 0.98 : 0.8), dd, R, { p: [x, y + (tall ? 0 : h * 0.08), z], c, rough: colr === "body" ? 0.3 : 0.55 });
        g.box(w * 0.86, h * (tall ? 0.84 : 0.62), 0.01, { p: [x, y + (tall ? 0 : h * 0.08), z - dd / 2 - 0.001], c: 0x8fa0ad, rough: 0.05, metal: 0.9 });
        g.box(Math.abs(pi * H - inn) + 0.06, h * 0.22, dd * 0.6, { p: [sx * (pi * H + inn) / 2, y - h * 0.26, z], c: dark, rough: 0.6 });
      }
    }
  }
  if (s.spoiler) {
    const [u0, u1, v0, v1, hw, colr] = s.spoiler, c = colr === "dark" ? 0x1b1b1e : body, w = hw * H;
    g.rbox(w * 2, (v1 - v0) * L * 0.75, (u1 - u0) * L, 0.018, { p: [0, v1 * L, Z((u0 + u1) / 2)], r: [0.05, 0, 0], c, rough: 0.35 });
    for (const x of [-0.72, 0, 0.72]) g.box(0.05, (v1 - v0) * L + 0.05, 0.1, { p: [x * w, v0 * L, Z((u0 + u1) / 2)], c, rough: 0.35 });
  }
  if (s.rails) {
    const [u0, u1, v, p] = s.rails, n = 8, pts = [];
    for (let i = 0; i <= n; i++) { const f = i / n, u = lerp(u0, u1, f); pts.push([0, T(u) * L + Math.min(1, 6 * Math.min(f, 1 - f)) * 0.045 - 0.012, Z(u)]); }
    for (const sx of [1, -1]) g.tube(pts.map((q) => [sx * p * H, q[1], q[2]]), 0.016, { c: s.n === 16 ? chrome : 0x9aa0a4, rough: 0.35, metal: 0.6, seg: 20, radial: 6 });
    if (s.n === 16) for (const u of [0.66, 0.76, 0.86]) g.cyl(0.011, 0.011, p * H * 2, { p: [0, T(u) * L + 0.035, Z(u)], r: [0, 0, Math.PI / 2], c: chrome, rough: 0.3, metal: 0.7, seg: 6 });
  }
  if (s.rollbar) {
    const y1 = T(0.6) * L - 0.03, y0 = T(0.75) * L, x = W(y0) - 0.12;
    g.tube([[x, y0, Z(0.69)], [x * 0.93, lerp(y0, y1, 0.7), Z(0.688)], [x * 0.78, y1, Z(0.686)], [0, y1 + 0.01, Z(0.686)], [-x * 0.78, y1, Z(0.686)], [-x * 0.93, lerp(y0, y1, 0.7), Z(0.688)], [-x, y0, Z(0.69)]], 0.034, { c: dark, rough: 0.4, seg: 36, radial: 8 });
    for (const sx of [1, -1]) { g.tube([[sx * x * 0.86, y1 - 0.03, Z(0.69)], [sx * x * 0.95, lerp(y0, y1, 0.55), Z(0.755)], [sx * x, y0, Z(0.795)]], 0.03, { c: dark, rough: 0.4, seg: 14, radial: 7 }); g.tube([[sx * x * 0.95, lerp(y0, y1, 0.36), Z(0.69)], [sx * x * 0.97, lerp(y0, y1, 0.3), Z(0.78)]], 0.022, { c: dark, rough: 0.4, seg: 4, radial: 6 }); }
  }
  if (s.pushbar) {
    for (const x of [0.225, -0.225]) g.rbox(0.05, 0.62, 0.05, 0.015, { p: [x * H, 0.56, Z(0.006)], c: dark, rough: 0.5 });
    g.rbox(0.45 * H + 0.05, 0.05, 0.05, 0.015, { p: [0, 0.84, Z(0.008)], c: dark, rough: 0.5 }); g.rbox(0.45 * H + 0.05, 0.045, 0.045, 0.015, { p: [0, 0.6, Z(0.008)], c: dark, rough: 0.5 });
    for (const x of [0.225, -0.225]) for (const y of [0.4, 0.8]) g.box(0.03, 0.04, 0.2, { p: [x * H, y, Z(0.02)], c: dark, rough: 0.6 });
  }
  aero(s, D, g, { T, W, body, dark, chrome });
  M.part(g);
  if (s.sign) { const q = new Geo(); q.rbox(0.42, 0.155, 0.17, 0.012, { p: [0, T(0.555) * L + 0.065, Z(0.555)], c: 0xffffff, rough: 0.4 }); M.part(q, 0); }
  if (s.kind === "rod") rod(s, D, M);
}

// 24番からの車につく、羽・空気の取り入れ口・排気管・前の板。数字はメートル
function aero(s, D, g, { T, W, body, dark, chrome }) {
  const { L, uc } = D, Z = (x) => uc * L - x, col = (c) => (c === "body" ? body : c === "dark" ? 0x1a1b1e : c);
  // 断面をつないで面にする。rows[i][j] = [x,y,z]
  const loft = (rows, o, caps = true) => {
    const n = rows.length, m = rows[0].length, p = [], ix = [];
    for (const r of rows) for (const v of r) p.push(...v);
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m; ix.push(a, c, b, b, c, d); }
    if (caps) for (const [i, f] of [[0, 1], [n - 1, 0]]) for (let j = 1; j < m - 1; j++) ix.push(i * m, f ? i * m + j : i * m + j + 1, f ? i * m + j + 1 : i * m + j);
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); g.add(q, o);
  };
  const w = s.wing;
  if (w) {
    // arch: まんなかを高くする、bend: はしを下へ曲げる
    const sec = [[-0.5, 0], [-0.46, 0.05], [-0.25, 0.085], [0.1, 0.075], [0.5, 0.02], [0.5, -0.005], [0.1, -0.02], [-0.3, -0.03], [-0.47, -0.02]], rows = [], n = 18, c = w.c, yo = (t) => (w.arch ?? 0) * (1 - t * t) - (w.bend ?? 0) * Math.pow(Math.abs(t), 6);
    for (let i = 0; i <= n; i++) { const t = -1 + (2 * i) / n, k = 1 - (w.end ? 0 : 0.28 * Math.pow(Math.abs(t), 5)); rows.push(sec.map(([a, b]) => { const u = a * c * k; return [t * w.hw, w.y + yo(t) + b * c + u * 0.16, Z(w.x) - u - (w.end ? 0 : 0.05 * t * t)]; })); }
    loft(rows, { c: col(w.col), rough: 0.32 });
    for (const x of w.st) for (const sx of [1, -1]) { const h = w.y + yo(x / w.hw) - w.sy + 0.03; g.box(0.02, h, c * 0.42, { p: [sx * x, w.sy + h / 2 - 0.03, Z(w.x) + 0.01], r: [0.12, 0, 0], c: w.col === "body" && !w.end ? body : 0x1a1b1e, rough: 0.4 }); }
    if (w.end) for (const sx of [1, -1]) g.rbox(0.016, w.end, c * 1.25, 0.007, { p: [sx * (w.hw + 0.006), w.y - w.end * 0.12, Z(w.x)], c: col(w.ec ?? "dark"), rough: 0.35 });
    // 足がない羽は、ボディから生えているように下をふさぐ
    if (!w.st.length) loft([-1, -0.5, 0, 0.5, 1].map((t) => { const y1 = w.y + yo(t), x = t * w.hw * 0.97; return [[x, y1, Z(w.x - c * 0.3)], [x, y1 + 0.01, Z(w.x + c * 0.44)], [x, w.sy - 0.06, Z(w.x + c * 0.3)], [x, w.sy - 0.06, Z(w.x - c * 0.44)]]; }), { c: col(w.col), rough: 0.35 });
  }
  if (s.scoop) {
    const q = s.scoop, rows = [], n = 8;
    for (let i = 0; i <= n; i++) { const t = i / n, x = q.x0 + (q.x1 - q.x0) * t, y = T(x / L) * L, h = q.h * Math.pow(1 - t, 0.75) + 0.004, r = []; for (let j = 0; j <= 10; j++) { const a = Math.PI * (j / 10); r.push([Math.cos(a) * q.hw * (1 - t * 0.1), y - 0.028 - Math.abs(Math.cos(a)) * 0.02 + Math.pow(Math.sin(a), 0.45) * (h + 0.03), Z(x)]); } rows.push(r); }
    loft(rows, { c: body, rough: 0.3 });
    const y = T(q.x0 / L) * L; g.box(q.hw * 1.8, q.h * 0.62, 0.012, { p: [0, y + q.h * 0.42, Z(q.x0) + 0.004], c: 0x050506, rough: 0.9 });
  }
  for (const [x, y, r, k] of s.pipes ?? []) for (const sx of x === 0 ? [1] : s.pipe1 ? [1] : [1, -1]) for (let i = 0; i < k; i++) {
    const px = sx * (Math.abs(x) - i * r * 2.15) * (x < 0 ? -1 : 1), v = y / L; let u = s.rear[0][0]; for (let j = 1; j < s.rear.length; j++) if (v <= s.rear[j - 1][1]) u = s.rear[j - 1][0] + (s.rear[j][0] - s.rear[j - 1][0]) * clamp01((s.rear[j - 1][1] - v) / Math.max(1e-4, s.rear[j - 1][1] - s.rear[j][1]));
    const bow = (s.tail[2] ?? 0) * Math.pow(Math.abs(px) / D.half, 2), z = (uc - u) * L + bow;
    g.cyl(r, r, 0.12, { p: [px, y, z + 0.02], r: [Math.PI / 2, 0, 0], c: chrome, rough: 0.18, metal: 0.9, seg: 18, open: true });
    g.cyl(r * 0.84, r * 0.84, 0.11, { p: [px, y, z + 0.022], r: [Math.PI / 2, 0, 0], c: 0x050506, rough: 0.9, seg: 16 });
    g.torus(r * 0.92, r * 0.09, { p: [px, y, z - 0.04], c: chrome, rough: 0.16, metal: 0.95, seg: 20, tube: 6 });
  }
  if (s.lip) {
    // 鼻先の丸みにそった、うすい板
    const [hw, , d] = s.lip, y = s.bottom[0] * L + 0.012, sh = new THREE.Shape(), pts = D.cf, um = Math.min(...s.front.map((p) => p[0])) * L + 0.013 * L * 0.6;
    const o = pts.map(([a, b]) => [a * (D.W(0.16) + 0.012), Z(um) + d * 0.55 * (1 - a * 0.6) - b]);
    sh.moveTo(-o[o.length - 1][0], o[o.length - 1][1]);
    for (let i = o.length - 1; i > 0; i--) sh.lineTo(-o[i][0], o[i][1]);
    for (const q of o) sh.lineTo(q[0], q[1]);
    sh.closePath();
    g.extrude(sh, 0.018, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c: 0x101113, rough: 0.7 });
  }
}

// むき出しのエンジンと、外に出た前輪の車（20番）
function rod(s, D, M) {
  const { L, uc } = D, Z = (u) => (uc - u) * L, H = s.H, dark = 0x101113, chrome = 0xe2e5e8, g = new Geo(), ph = new Geo();
  for (const x of [0.3, -0.3]) g.box(0.07, 0.12, (0.93 - 0.06) * L, { p: [x, 0.083 * L, Z(0.5)], c: dark, rough: 0.5 });
  g.cyl(0.035, 0.035, D.track * 1.9, { p: [0, 0.09 * L, D.zF], r: [0, 0, Math.PI / 2], c: chrome, rough: 0.2, metal: 0.9, seg: 10 });
  g.cyl(0.05, 0.05, D.track * 1.9, { p: [0, 0.11 * L, D.zR], r: [0, 0, Math.PI / 2], c: dark, rough: 0.6, seg: 10 });
  // エンジン
  g.box(0.36, 0.3, 0.52, { p: [0, 0.172 * L, Z(0.24)], c: 0x35363a, rough: 0.5, metal: 0.5 });
  for (const sx of [1, -1]) {
    g.rbox(0.13, 0.12, 0.54, 0.03, { p: [sx * 0.2, 0.213 * L, Z(0.24)], r: [0, 0, -sx * 0.5], c: chrome, rough: 0.14, metal: 1 });
    for (let i = 0; i < 4; i++) { const u = 0.185 + i * 0.035; g.tube([[sx * 0.25, 0.185 * L, Z(u)], [sx * 0.33, 0.165 * L, Z(u + 0.008)], [sx * 0.37, 0.147 * L, Z(u + 0.03)]], 0.02, { c: chrome, rough: 0.16, metal: 1, seg: 8, radial: 7 }); }
    g.tube([[sx * 0.37, 0.156 * L, Z(0.2)], [sx * 0.39, 0.142 * L, Z(0.3)], [sx * 0.41, 0.124 * L, Z(0.375)]], 0.035, { c: chrome, rough: 0.16, metal: 1, seg: 10, radial: 9 });
    // ライト
    g.capsule(0.052, 0.02, { p: [sx * 0.275 * H, 0.42 * H, Z(0.105)], r: [Math.PI / 2, 0, 0], c: dark, rough: 0.2, seg: 14 });
    ph.cyl(0.062 * H, 0.06 * H, 0.06, { p: [sx * 0.275 * H, 0.42 * H, Z(0.082)], r: [Math.PI / 2, 0, 0], c: 0xffffff, rough: 0.2, seg: 20 });
    g.tube([[sx * 0.2 * H, 0.32 * H, Z(0.12)], [sx * 0.3 * H, 0.33 * H, Z(0.105)], [sx * 0.36 * H, 0.33 * H, Z(0.1)]], 0.022, { c: chrome, rough: 0.18, metal: 1, seg: 6, radial: 7 });
    g.tube([[sx * 0.2 * H, 0.27 * H, Z(0.13)], [sx * 0.33 * H, 0.13 * H, Z(0.09)]], 0.016, { c: chrome, rough: 0.18, metal: 1, seg: 4, radial: 6 });
  }
  g.box(0.24, 0.1, 0.34, { p: [0, 0.246 * L, Z(0.245)], c: 0x9a9ea3, rough: 0.35, metal: 0.8 });
  g.rbox(0.3, 0.13, 0.42, 0.05, { p: [0, 0.293 * L, Z(0.24)], c: chrome, rough: 0.12, metal: 1 });
  // 前のグリル
  const w = 0.146 * H, y0 = 0.17 * H, y1 = 0.7 * H;
  ph.rbox(w * 2, y1 - y0, 0.05 * L, 0.05, { p: [0, (y0 + y1) / 2, Z(0.105)], c: 0xffffff, rough: 0.35, seg: 3 });
  g.box(w * 1.8, (y1 - y0) * 0.9, 0.02 * L, { p: [0, (y0 + y1) / 2, Z(0.137)], c: dark, rough: 0.8 });
  // 運転席の前の壁
  g.box(0.36 * H * 2 * 0.98, 0.2 * L, 0.02, { p: [0, 0.205 * L, Z(0.3185)], c: dark, rough: 0.6 });
  g.cyl(0.02, 0.02, 0.62 * H, { p: [0, 0.27 * H, Z(0.985)], r: [0, 0, Math.PI / 2], c: chrome, rough: 0.15, metal: 1, seg: 8 });
  for (const sx of [1, -1]) g.box(0.03, 0.03, 0.03 * L, { p: [sx * 0.25 * H, 0.27 * H, Z(0.97)], c: dark });
  M.part(g); M.part(ph, 0);
}

// 車輪。x+ が外がわ
export function buildWheel(s, rear) {
  const D = dims(s), M = new Mesh(), r = rear ? D.rR : D.rF, R = D.rim * 1.02, w = s.kind === "rod" ? (rear ? 0.3 : 0.2) : clamp(r * 0.68, 0.2, 0.27), seg = 28;
  const rub = [0.016, 0.016, 0.017], sidec = [0.026, 0.026, 0.027];
  const prof = [[R * 0.99, -0.012], [lerp(R, r, 0.18), 0.004], [lerp(R, r, 0.5), 0.012], [lerp(R, r, 0.8), 0.006], [r * 0.985, -0.012], [r, -0.035], [r, -w + 0.035], [r * 0.985, -w + 0.012], [lerp(R, r, 0.5), -w], [R * 0.95, -w]];
  for (let i = 0; i <= seg; i++) {
    const q = (i / seg) * Math.PI * 2, c = Math.cos(q), sn = Math.sin(q);
    prof.forEach(([a, x], j) => M.v(x, a * c, a * sn, j < 4 ? sidec : rub, 1, 0.92));
  }
  const P = prof.length;
  for (let i = 0; i < seg; i++) for (let j = 0; j < P - 1; j++) { const a = i * P + j, b = a + 1, c = a + P, d = c + 1; M.tri(a, b, c); M.tri(b, d, c); }
  M.smooth();
  // つなぎ目の法線をそろえる
  for (let j = 0; j < P; j++) for (let k = 0; k < 3; k++) { const a = j * 3 + k, b = (seg * P + j) * 3 + k, v = M.n[a] + M.n[b]; M.n[a] = v; M.n[b] = v; }
  for (let j = 0; j < P; j++) for (const i of [0, seg]) { const a = (i * P + j) * 3, l = Math.hypot(M.n[a], M.n[a + 1], M.n[a + 2]) || 1; M.n[a] /= l; M.n[a + 1] /= l; M.n[a + 2] /= l; }
  // ホイール（写真）
  const b0 = M.p.length / 3, t0 = M.i.length, dish = rear && s.dual ? 0.09 : 0.024;
  const rp = [[1, -0.004], [0.93, -0.012], [0.86, -dish], [0.5, -dish * 1.15], [0.2, -dish * 0.7], [0, -dish * 0.62]];
  const k = rear ? 3 : 2;
  for (let i = 0; i <= seg; i++) { const q = (i / seg) * Math.PI * 2; for (const [a, x] of rp) M.v(x, Math.cos(q) * a * R, Math.sin(q) * a * R, [1, 1, 1], k, 0.32, 0.35, 0.94, Math.cos(q) * (a > 0.88 ? -0.4 : 0.16), Math.sin(q) * (a > 0.88 ? -0.4 : 0.16)); }
  const Q = rp.length;
  for (let i = 0; i < seg; i++) for (let j = 0; j < Q - 1; j++) { const a = b0 + i * Q + j, b = a + 1, c = a + Q, d = c + 1; M.tri(a, c, b); M.tri(b, c, d); }
  // うら側のふた
  const e0 = M.p.length / 3; M.v(-w * 0.6, 0, 0, DARK, 1, 1, 0, -1);
  for (let i = 0; i <= seg; i++) { const q = (i / seg) * Math.PI * 2; M.v(-w * 0.6, Math.cos(q) * R, Math.sin(q) * R, DARK, 1, 1, 0, -1); if (i) M.tri(e0, e0 + i, e0 + i + 1); }
  return { geometry: M.build(), width: w, r };
}
