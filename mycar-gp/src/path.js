// コースの中心線。制御点からなめらかな道を作り、位置や高さ、ガードレールまでの距離を答える
import { clamp, lerp, mod, smooth } from "./util.js";

export const SURF = { asphalt: 0, snow: 1, dirt: 2, grass: 3, gravel: 4, snowbank: 5, concrete: 6, paddy: 7 };
export const SURF_NAMES = Object.keys(SURF);
// grip: すべりにくさ、drag: 走りの重さ（m/s²）、soft: 速いほど重くなる分
export const SURF_PROPS = [
  { grip: 1, drag: 0, soft: 0 },
  { grip: 0.6, drag: 0.1, soft: 0.004, dust: 0xffffff },
  { grip: 0.74, drag: 0.35, soft: 0.006, dust: 0xb59a74 },
  { grip: 0.62, drag: 1.6, soft: 0.05, dust: 0x8a9a5c },
  { grip: 0.6, drag: 3.2, soft: 0.09, dust: 0xb9b0a0 },
  { grip: 0.45, drag: 2.2, soft: 0.06, dust: 0xffffff },
  { grip: 1, drag: 0, soft: 0 },
  { grip: 0.55, drag: 2.4, soft: 0.07, dust: 0xc9a850 },
];
export const CURB = 0.9;

export class Path {
  constructor(o) {
    this.id = o.id ?? 0;
    this.closed = o.closed !== false;
    this.def = o;
    const base = o.base;
    // 制御点は [x, z, 高さ, 曲がり半径, 道幅の半分]。角を指定の半径で丸める
    const pts = o.pts.map((p) => ({ x: p[0], z: p[1], y: p[2] ?? 0, r: p[3] ?? 24, w: p[4] ?? base.hw }));
    const m = pts.length;
    const segs = m;
    const P = (i) => (this.closed ? pts[mod(i, m)] : pts[clamp(i, 0, m - 1)]);
    const corner = [];
    for (let i = 0; i < m; i++) {
      const a = P(i - 1), b = P(i), c = P(i + 1);
      const l1 = Math.hypot(b.x - a.x, b.z - a.z), l2 = Math.hypot(c.x - b.x, c.z - b.z);
      const end = !this.closed && (i === 0 || i === m - 1);
      const ix = (b.x - a.x) / (l1 || 1), iz = (b.z - a.z) / (l1 || 1), ox = (c.x - b.x) / (l2 || 1), oz = (c.z - b.z) / (l2 || 1);
      const th = end ? 0 : Math.atan2(ix * oz - iz * ox, ix * ox + iz * oz); // 右回りが正
      corner.push({ b, l1, l2, ix, iz, ox, oz, th, end });
    }
    const need = corner.map((c) => (Math.abs(c.th) < 0.02 ? 0 : c.b.r * Math.tan(Math.min(Math.abs(c.th), 3.0) / 2)));
    // となりの角とぶつからない大きさにする
    for (let it = 0; it < 4; it++)
      for (let i = 0; i < (this.closed ? m : m - 1); i++) {
        const j = (i + 1) % m, room = corner[i].l2 * 0.98, sum = need[i] + need[j];
        if (sum > room) {
          need[i] *= room / sum;
          need[j] *= room / sum;
        }
      }
    let raw = [];
    const put = (x, z) => raw.push({ x, z });
    const mids = []; // 角の真ん中の点の番号
    for (let i = 0; i < m; i++) {
      const c = corner[i], t = need[i];
      if (t < 0.01) {
        mids.push(raw.length);
        put(c.b.x, c.b.z);
        continue;
      }
      const r = t / Math.tan(Math.abs(c.th) / 2);
      const sg = Math.sign(c.th);
      const ax = c.b.x - c.ix * t, az = c.b.z - c.iz * t;
      const nx = -c.iz * sg, nz = c.ix * sg; // 円の中心の向き
      const cx = ax + nx * r, cz = az + nz * r;
      const k = Math.max(4, Math.ceil((r * Math.abs(c.th)) / 2) * 2);
      const a0 = Math.atan2(az - cz, ax - cx);
      for (let q = 0; q <= k; q++) {
        if (q === k / 2) mids.push(raw.length);
        const an = a0 + (c.th * q) / k;
        put(cx + Math.cos(an) * r, cz + Math.sin(an) * r);
      }
    }
    // 直線部分にも点を足して、道のりを測る
    const dense = [];
    const RN = raw.length;
    const midAt = new Map(mids.map((v, i) => [v, i]));
    for (let i = 0; i < (this.closed ? RN : RN - 1); i++) {
      const a = raw[i], b = raw[(i + 1) % RN];
      const l = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.round(l));
      for (let q = 0; q < k; q++) dense.push({ x: lerp(a.x, b.x, q / k), z: lerp(a.z, b.z, q / k), mid: q === 0 && midAt.has(i) ? midAt.get(i) : -1 });
    }
    if (!this.closed) dense.push({ ...raw[RN - 1], mid: m - 1 });
    // u: 角kの真ん中がk、角の間の真ん中がk+0.5
    {
      const D = dense.length, at = new Array(m), cumD = [0];
      for (let i = 0; i < D; i++) {
        if (dense[i].mid >= 0) at[dense[i].mid] = i;
        const n = dense[(i + 1) % D];
        cumD.push(cumD[i] + Math.hypot(n.x - dense[i].x, n.z - dense[i].z));
      }
      const T = cumD[D];
      for (let k = 0; k < (this.closed ? m : m - 1); k++) {
        const i0 = at[k], i1 = at[(k + 1) % m];
        const s0 = cumD[i0], s1 = k + 1 < m ? cumD[i1] : cumD[i1] + T;
        const a = pts[k], b = pts[(k + 1) % m];
        for (let q = i0; ; q = (q + 1) % D) {
          let s = cumD[q];
          if (s < s0 - 1e-6) s += T;
          const f = clamp((s - s0) / Math.max(1e-6, s1 - s0), 0, 1);
          dense[q].u = k + f;
          dense[q].y = lerp(a.y, b.y, o.linearY ? f : smooth(f));
          dense[q].w = lerp(a.w, b.w, smooth(f));
          if (q === i1) break;
        }
      }
      if (this.closed) {
        // 始点（スタート線）を角0の手前の直線の真ん中へ
        const su = mod(o.startU ?? -0.5, m);
        dense[at[0]].u = 0;
        dense[at[0]].y = pts[0].y;
        dense[at[0]].w = pts[0].w;
        let bi = 0, bd = 1e9;
        for (let i = 0; i < D; i++) {
          const d = Math.abs(dense[i].u - su);
          if (d < bd) {
            bd = d;
            bi = i;
          }
        }
        raw = dense.slice(bi).concat(dense.slice(0, bi));
        this.uOff = m - su;
        for (const q of raw) q.u = mod(q.u + this.uOff, m);
        raw[0].u = 0;
      } else {
        raw = dense;
        this.uOff = 0;
        raw[0].u = 0;
        raw[D - 1].u = m - 1;
        raw[D - 1].y = pts[m - 1].y;
        raw[D - 1].w = pts[m - 1].w;
      }
    }
    // 曲がりをなめらかにする
    const R = raw.length;
    for (let it = 0; it < (o.relax ?? 46); it++) {
      const nx = new Float64Array(R), nz = new Float64Array(R);
      for (let i = 0; i < R; i++) {
        if (!this.closed && (i < 1 || i >= R - 1)) {
          nx[i] = raw[i].x;
          nz[i] = raw[i].z;
          continue;
        }
        const a = raw[mod(i - 1, R)], c = raw[mod(i + 1, R)];
        nx[i] = raw[i].x * 0.5 + (a.x + c.x) * 0.25;
        nz[i] = raw[i].z * 0.5 + (a.z + c.z) * 0.25;
      }
      for (let i = 0; i < R; i++) {
        raw[i].x = nx[i];
        raw[i].z = nz[i];
      }
    }
    // 同じ間隔に打ち直す
    const cum = [0];
    const cnt = this.closed ? R : R - 1;
    for (let i = 0; i < cnt; i++) {
      const a = raw[i], b = raw[(i + 1) % R];
      cum.push(cum[i] + Math.hypot(b.x - a.x, b.z - a.z));
    }
    const L = cum[cnt];
    const n = Math.max(8, Math.round(L / (o.ds ?? 2)));
    this.L = L;
    this.ds = L / n;
    this.n = this.closed ? n : n + 1;
    const N = this.n;
    const F = () => new Float32Array(N);
    this.px = F(); this.py = F(); this.pz = F();
    this.hx = F(); this.hz = F(); // 水平の進行方向
    this.sy = F(); // 上り坂の傾き
    this.sl = F(); // 右へ1進むと何上がるか（バンク）
    this.hw = F(); this.wl = F(); this.wr = F();
    this.curv = F(); this.u = F(); this.line = F();
    this.surf = new Uint8Array(N);
    this.shL = new Uint8Array(N); this.shR = new Uint8Array(N);
    this.edL = new Array(N).fill("fall"); this.edR = new Array(N).fill("fall");
    this.gap = new Uint8Array(N); this.elev = new Uint8Array(N);
    this.curb = new Uint8Array(N); this.tag = new Array(N).fill(null);
    let j = 0;
    for (let i = 0; i < N; i++) {
      const s = Math.min(i * this.ds, L - 1e-4);
      while (j < cnt - 1 && cum[j + 1] < s) j++;
      const f = (s - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]);
      const a = raw[j], b = raw[(j + 1) % R];
      this.px[i] = lerp(a.x, b.x, f);
      this.pz[i] = lerp(a.z, b.z, f);
      this.py[i] = lerp(a.y, b.y, f);
      this.hw[i] = lerp(a.w, b.w, f);
      this.u[i] = b.u < a.u ? lerp(a.u, b.u + segs, f) : lerp(a.u, b.u, f);
    }
    this.uMax = segs;
    this.smoothArr(this.py, o.ySmooth ?? 5, 2);
    // 向き、曲がり
    for (let i = 0; i < N; i++) {
      const a = this.near(i - 1), b = this.near(i + 1);
      const dx = this.px[b] - this.px[a], dz = this.pz[b] - this.pz[a];
      const l = Math.hypot(dx, dz) || 1;
      this.hx[i] = dx / l;
      this.hz[i] = dz / l;
      this.sy[i] = (this.py[b] - this.py[a]) / l;
    }
    for (let i = 0; i < N; i++) {
      const a = this.near(i - 1), b = this.near(i + 1);
      const c = this.hx[a] * this.hz[b] - this.hz[a] * this.hx[b];
      this.curv[i] = Math.asin(clamp(c, -1, 1)) / (this.ds * (b - a === 1 || !this.closed && (i === 0 || i === N - 1) ? 1 : 2));
    }
    this.smoothArr(this.curv, 3, 2);
    this.applySections(o.sections ?? [], base);
    this.computeLine();
  }
  near(i) {
    return this.closed ? mod(i, this.n) : clamp(i, 0, this.n - 1);
  }
  smoothArr(a, r, times = 1) {
    const N = this.n;
    for (let t = 0; t < times; t++) {
      const b = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        let s = 0, w = 0;
        for (let k = -r; k <= r; k++) {
          const q = r + 1 - Math.abs(k);
          s += a[this.near(i + k)] * q;
          w += q;
        }
        b[i] = s / w;
      }
      a.set(b);
    }
  }
  // 設計図の番号（角kがk）→ 内部の番号（スタート線が0）
  toU(u) {
    return this.closed ? mod(u + this.uOff, this.uMax) : u;
  }
  userU(i) {
    return this.closed ? mod(this.u[i] - this.uOff, this.uMax) : this.u[i];
  }
  inSec(u, a, b) {
    return a <= b ? u >= a && u < b : u >= a || u < b;
  }
  applySections(secs, base) {
    const N = this.n;
    const bankAmt = base.bank ?? 1;
    const bank = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const o = { ...base };
      const u = this.closed ? mod(this.u[i], this.uMax) : this.u[i];
      for (const s of secs) if (this.inSec(u, this.toU(s.from), this.toU(s.to))) Object.assign(o, s);
      const pair = (v, d) => (Array.isArray(v) ? v : [v ?? d, v ?? d]);
      const [sL, sR] = pair(o.shoulder, 4);
      const [eL, eR] = pair(o.edge, "rail");
      const [gL, gR] = pair(o.side, "grass");
      this.surf[i] = SURF[o.surf ?? "asphalt"];
      this.shL[i] = SURF[gL];
      this.shR[i] = SURF[gR];
      this.edL[i] = eL;
      this.edR[i] = eR;
      this.gap[i] = o.gap ? 1 : 0;
      this.elev[i] = o.elev ? 1 : 0;
      this.curb[i] = o.curb === false ? 0 : 1;
      this.tag[i] = o.tag ?? null;
      const cb = o.curb === false ? 0.15 : CURB;
      this.wl[i] = this.hw[i] + cb + sL;
      this.wr[i] = this.hw[i] + cb + sR;
      bank[i] = o.bankTo !== undefined ? o.bankTo : clamp(this.curv[i] * 5.2 * bankAmt * (o.bankK ?? 1), -0.24, 0.24);
    }
    // 急カーブの内側は、道がねじれない広さまでにする
    for (let i = 0; i < N; i++) {
      const k = this.curv[i];
      if (Math.abs(k) > 1e-4) {
        const lim = 0.84 / Math.abs(k);
        if (k > 0) this.wr[i] = Math.min(this.wr[i], Math.max(lim, this.hw[i] * 0.9));
        else this.wl[i] = Math.min(this.wl[i], Math.max(lim, this.hw[i] * 0.9));
      }
    }
    this.smoothArr(this.wl, 4, 1);
    this.smoothArr(this.wr, 4, 1);
    this.smoothArr(bank, 5, 2);
    for (let i = 0; i < N; i++) {
      this.wl[i] = Math.max(this.wl[i], this.hw[i] + 0.1);
      this.wr[i] = Math.max(this.wr[i], this.hw[i] + 0.1);
      this.sl[i] = -Math.tan(bank[i]);
    }
  }
  // CPUが走る最短に近いライン
  computeLine() {
    const N = this.n;
    const o = new Float64Array(N);
    const lim = (i) => Math.max(0.4, this.hw[i] - 1.5);
    for (const [k, it] of [[24, 220], [14, 220], [8, 160], [4, 90]]) {
      for (let t = 0; t < it; t++) {
        for (let i = 0; i < N; i++) {
          const a = this.near(i - k), b = this.near(i + k);
          if (!this.closed && (i === 0 || i === N - 1)) {
            o[i] = 0;
            continue;
          }
          const rx = -this.hz[i], rz = this.hx[i];
          const ax = this.px[a] - this.hz[a] * o[a], az = this.pz[a] + this.hx[a] * o[a];
          const bx = this.px[b] - this.hz[b] * o[b], bz = this.pz[b] + this.hx[b] * o[b];
          const mx = (ax + bx) / 2 - this.px[i], mz = (az + bz) / 2 - this.pz[i];
          const d = mx * rx + mz * rz;
          o[i] = clamp(lerp(o[i], d, 0.5), -lim(i), lim(i));
        }
      }
    }
    for (let i = 0; i < N; i++) this.line[i] = o[i];
    this.smoothArr(this.line, 3, 1);
    // ドリフト向きの角を拾う
    this.corners = [];
    const c = Float32Array.from(this.curv);
    this.smoothArr(c, 4, 2);
    const on = (i) => Math.abs(c[this.near(i)]) > 1 / 190;
    let st = 0;
    if (this.closed) while (st < N && on(st)) st++;
    for (let q = 0; q < N; q++) {
      let i = st + q;
      if (!on(i)) continue;
      const sg = Math.sign(c[this.near(i)]);
      let j = i, ang = 0;
      while (j - st < N && on(j) && Math.sign(c[this.near(j)]) === sg) {
        ang += Math.abs(this.curv[this.near(j)]) * this.ds;
        j++;
      }
      if (ang > 0.3) this.corners.push({ s0: i * this.ds, s1: j * this.ds, dir: sg, ang, len: (j - i) * this.ds });
      q = j - st - 1;
    }
  }
  cornerAt(s, pre, post) {
    for (const c of this.corners) {
      let r = s - c.s0;
      if (this.closed) r = mod(r + pre, this.L) - pre;
      if (r >= -pre && r <= c.len - post) return c;
    }
    return null;
  }
  // u（制御点の番号）→ 道のり
  sOfU(u) {
    u = this.toU(u);
    let lo = 0, hi = this.n - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (this.u[m] <= u) lo = m;
      else hi = m;
    }
    const f = clamp((u - this.u[lo]) / Math.max(1e-6, this.u[hi] - this.u[lo]), 0, 1);
    return (lo + f) * this.ds;
  }
  wrapS(s) {
    return this.closed ? mod(s, this.L) : clamp(s, 0, this.L);
  }
  // 道のり s、横ずれ d の場所
  frame(s, d = 0, out = {}) {
    s = this.wrapS(s);
    let i = Math.floor(s / this.ds);
    if (!this.closed) i = Math.min(i, this.n - 2);
    else i = Math.min(i, this.n - 1);
    const f = clamp(s / this.ds - i, 0, 1);
    const j = this.near(i + 1);
    let hx = lerp(this.hx[i], this.hx[j], f), hz = lerp(this.hz[i], this.hz[j], f);
    const l = Math.hypot(hx, hz) || 1;
    hx /= l;
    hz /= l;
    const sl = lerp(this.sl[i], this.sl[j], f);
    out.i = i;
    out.f = f;
    out.s = s;
    out.d = d;
    out.x = lerp(this.px[i], this.px[j], f) - hz * d;
    out.z = lerp(this.pz[i], this.pz[j], f) + hx * d;
    out.cy = lerp(this.py[i], this.py[j], f);
    out.hx = hx;
    out.hz = hz;
    out.yaw = Math.atan2(hx, hz);
    out.sl = sl;
    out.sy = lerp(this.sy[i], this.sy[j], f);
    out.hw = lerp(this.hw[i], this.hw[j], f);
    out.wl = lerp(this.wl[i], this.wl[j], f);
    out.wr = lerp(this.wr[i], this.wr[j], f);
    out.y = this.crossY(out, d);
    return out;
  }
  crossY(fr, d) {
    const a = Math.abs(d) - fr.hw - CURB;
    let y = fr.cy + fr.sl * d;
    if (a > 0) y -= Math.min(a * 0.045, 0.45);
    return y;
  }
  // 位置から道のりと横ずれを求める。hint は前回の番号
  project(x, z, hint, out) {
    const { px, pz, hx, hz } = this;
    let i = this.near(hint | 0), a, b, j;
    out.valid = true;
    for (let k = 0; k < 80; k++) {
      a = (x - px[i]) * hx[i] + (z - pz[i]) * hz[i];
      if (a < 0) {
        if (!this.closed && i === 0) {
          out.valid = false;
          j = 1;
          b = (x - px[j]) * hx[j] + (z - pz[j]) * hz[j];
          break;
        }
        i = this.near(i - 1);
        const a2 = (x - px[i]) * hx[i] + (z - pz[i]) * hz[i];
        if (a2 >= 0) {
          j = this.near(i + 1);
          b = a;
          a = a2;
          break;
        }
      } else {
        if (!this.closed && i >= this.n - 1) {
          out.valid = false;
          i = this.n - 2;
          j = this.n - 1;
          a = (x - px[i]) * hx[i] + (z - pz[i]) * hz[i];
          b = (x - px[j]) * hx[j] + (z - pz[j]) * hz[j];
          break;
        }
        j = this.near(i + 1);
        b = (x - px[j]) * hx[j] + (z - pz[j]) * hz[j];
        if (b < 0) break;
        i = j;
      }
    }
    if (j === undefined) {
      j = this.near(i + 1);
      a = 0;
      b = -1;
    }
    const f = clamp(a / Math.max(1e-6, a - b), 0, 1);
    let tx = lerp(hx[i], hx[j], f), tz = lerp(hz[i], hz[j], f);
    const l = Math.hypot(tx, tz) || 1;
    tx /= l;
    tz /= l;
    const cx = lerp(px[i], px[j], f), cz = lerp(pz[i], pz[j], f);
    out.i = i;
    out.f = f;
    out.s = (i + f) * this.ds;
    out.d = -(x - cx) * tz + (z - cz) * tx;
    out.hx = tx;
    out.hz = tz;
    out.cy = lerp(this.py[i], this.py[j], f);
    out.sl = lerp(this.sl[i], this.sl[j], f);
    out.sy = lerp(this.sy[i], this.sy[j], f);
    out.hw = lerp(this.hw[i], this.hw[j], f);
    out.wl = lerp(this.wl[i], this.wl[j], f);
    out.wr = lerp(this.wr[i], this.wr[j], f);
    out.path = this;
    return out;
  }
  nearest(x, z, y = null) {
    let best = 1e18, bi = 0;
    for (let i = 0; i < this.n; i++) {
      let d = (x - this.px[i]) ** 2 + (z - this.pz[i]) ** 2;
      if (y !== null) d += ((y - this.py[i]) * 3) ** 2;
      if (d < best) {
        best = d;
        bi = i;
      }
    }
    return bi;
  }
}

// コース全体。本道は1本だけ
export class Course {
  constructor(def, { mirror = false } = {}) {
    this.def = def;
    this.mirror = mirror;
    const mx = mirror ? -1 : 1, k = def.scale ?? 1;
    const pair = (v) => (mirror && Array.isArray(v) ? [v[1], v[0]] : v);
    const flip = (s) => {
      const o = { ...s, shoulder: pair(s.shoulder), edge: pair(s.edge), side: pair(s.side) };
      if (s.bankTo !== undefined) o.bankTo = s.bankTo * mx;
      for (const q of Object.keys(o)) if (o[q] === undefined) delete o[q];
      return o;
    };
    const base = flip({ hw: 7, shoulder: 5, edge: "rail", side: "grass", surf: "asphalt", ...def.base });
    this.main = new Path({ id: 0, pts: def.pts.map((p) => [p[0] * mx * k, p[1] * k, ...p.slice(2)]), closed: true, base, sections: (def.sections ?? []).map(flip), relax: def.relax ?? 90, ySmooth: def.ySmooth ?? 12, startU: def.startU });
    this.L = this.main.L;
    this.paths = [this.main];
    this.tmp = {};
  }
  newLoc(s = 0) {
    return { i: Math.floor(this.main.wrapS(s) / this.main.ds), q: {} };
  }
  // いまいる道を調べる。st は newLoc() で作った覚え書き
  locate(st, x, z) {
    const p = this.main, q = p.project(x, z, st.i, st.q);
    st.i = q.i;
    const right = q.d > 0, i = q.i, a = Math.abs(q.d);
    q.lim = right ? q.wr : q.wl;
    q.edge = right ? p.edR[i] : p.edL[i];
    q.onRoad = a <= q.hw + 0.4;
    q.onCurb = !q.onRoad && p.curb[i] && a <= q.hw + CURB + 0.3;
    q.surf = q.onRoad || q.onCurb ? p.surf[i] : right ? p.shR[i] : p.shL[i];
    q.y = p.crossY(q, clamp(q.d, -q.wl, q.wr));
    return q;
  }
}
