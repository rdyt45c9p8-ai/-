// コースの中心線。制御点からなめらかな道を作り、位置や高さ、壁までの距離を答える
import { clamp, lerp, mod, smoothstep, smooth } from "./util.js";

export const SURF = { asphalt: 0, wood: 1, stone: 2, dirt: 3, ice: 4, snow: 5, tatami: 6, floor: 7, shell: 8, cloud: 9, farm: 10, sand: 11, grass: 12, mud: 13, belt: 14, water: 15, rock: 16, moss: 17 };
export const SURF_NAMES = Object.keys(SURF);
// 速さの上限（倍率）、グリップ、ほこりの種類
export const SURF_PROPS = {
  asphalt: { max: 1, grip: 1 },
  wood: { max: 1, grip: 1 },
  stone: { max: 1, grip: 1 },
  dirt: { max: 0.96, grip: 0.8, dust: 0xc49a66 },
  ice: { max: 1.02, grip: 0.3, dust: 0xe8f8ff },
  snow: { max: 0.97, grip: 0.68, dust: 0xffffff },
  tatami: { max: 1, grip: 0.95 },
  floor: { max: 1, grip: 0.95 },
  shell: { max: 1, grip: 0.9, dust: 0xf2e4bf },
  cloud: { max: 1, grip: 0.95 },
  farm: { max: 1, grip: 1 },
  sand: { max: 0.5, grip: 0.8, slow: 1, dust: 0xe8cf95 },
  grass: { max: 0.52, grip: 0.85, slow: 1, dust: 0x8fc25a },
  mud: { max: 0.42, grip: 0.7, slow: 1, dust: 0x6d4a2c },
  belt: { max: 1, grip: 1 },
  water: { max: 0.62, grip: 0.8, slow: 1, dust: 0xbdeeff },
  rock: { max: 0.6, grip: 0.9, slow: 1, dust: 0xb0a8a0 },
  moss: { max: 0.55, grip: 0.8, slow: 1, dust: 0x7fb08a },
};
export const EDGE = { fall: 0, open: 1 }; // それ以外は壁の種類の名前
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
    this.belt = F();
    this.kill = F().fill(-1e9);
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
      this.belt[i] = o.belt ?? 0;
      if (o.kill !== undefined) this.kill[i] = o.kill;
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
    const lim = (i) => Math.max(0.5, this.hw[i] - 2.1);
    for (const [k, it] of [[14, 160], [8, 160], [4, 120], [2, 60]]) {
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
    const on = (i) => Math.abs(c[this.near(i)]) > 1 / 62;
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
      if (ang > 0.62) this.corners.push({ s0: i * this.ds, s1: j * this.ds, dir: sg, ang, len: (j - i) * this.ds });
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

// コース全体（本道＋分かれ道＋仕掛けの位置）
export class Course {
  constructor(def, { mirror = false } = {}) {
    this.def = def;
    this.mirror = mirror;
    const mx = mirror ? -1 : 1;
    const flipPts = (pts) => pts.map((p) => [p[0] * mx, ...p.slice(1)]);
    const flipPair = (v) => (mirror && Array.isArray(v) ? [v[1], v[0]] : v);
    const flipSec = (s) => ({ ...s, shoulder: flipPair(s.shoulder), edge: flipPair(s.edge), side: flipPair(s.side), bankTo: s.bankTo === undefined ? undefined : s.bankTo * mx });
    const clean = (o) => {
      for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k];
      return o;
    };
    const base = clean(flipSec({ hw: 8, shoulder: 5, edge: "rail", side: "grass", surf: "asphalt", ...def.base }));
    const secs = (def.sections ?? []).map((s) => clean(flipSec(s)));
    this.main = new Path({ id: 0, pts: flipPts(def.pts), closed: true, base, sections: secs, relax: def.relax, ySmooth: def.ySmooth });
    this.main.ease = 0;
    this.L = this.main.L;
    this.paths = [this.main];
    this.branches = [];
    for (const b of def.branches ?? []) {
      const s0 = this.main.sOfU(b.from), s1 = this.main.sOfU(b.to);
      const d0 = (b.d0 ?? 4) * mx, d1 = (b.d1 ?? b.d0 ?? 4) * mx;
      const pt = (s, d) => {
        const f = this.main.frame(s, d);
        return [f.x, f.z, f.y, b.r0 ?? 16, b.hw ?? 4.5];
      };
      const lead = b.lead ?? 10;
      const pts = [pt(s0, d0), pt(s0 + lead, d0 * (b.k0 ?? 1.25)), ...flipPts(b.pts).map((p) => [p[0], p[1], p[2] ?? 0, p[3] ?? 18, p[4] ?? b.hw ?? 4.5]), pt(s1 - lead, d1 * (b.k1 ?? 1.25)), pt(s1, d1)];
      const bb = clean(flipSec({ ...base, shoulder: 1, ...b.base, hw: b.hw ?? 4.5 }));
      const p = new Path({ id: this.paths.length, pts, closed: false, base: bb, sections: (b.sections ?? []).map((s) => clean(flipSec(s))), ySmooth: b.ySmooth ?? 4 });
      p.s0 = s0;
      p.s1 = s1;
      p.span = mod(s1 - s0, this.L);
      p.aiRate = b.ai ?? 0.3;
      p.needBoost = !!b.needBoost;
      p.ease = b.ease ?? 0;
      p.name = b.name;
      this.paths.push(p);
      this.branches.push(p);
    }
    // 仕掛け
    this.ramps = [];
    this.pads = [];
    const where = (o) => {
      const p = o.branch !== undefined ? this.branches[o.branch] : this.main;
      return [p, p.sOfU(o.u) + (o.ds ?? 0)];
    };
    for (const r of def.ramps ?? []) {
      const [p, s] = where(r);
      const len = r.len ?? 9;
      const w = r.w ?? 1e3;
      const d = (r.d ?? 0) * mx;
      this.ramps.push({ path: p, s0: s, s1: s + len, len, d0: d - w / 2, d1: d + w / 2, h: r.h ?? 1.8, glide: !!r.glide, kind: r.kind ?? "jump", curve: r.curve ?? 1.6 });
    }
    for (const b of def.pads ?? []) {
      const [p, s] = where(b);
      const d = (b.d ?? 0) * mx;
      this.pads.push({ path: p, s0: s, s1: s + (b.len ?? 6), d, w: b.w ?? 4.2, kind: b.kind ?? "boost" });
    }
    for (const p of this.paths) {
      p.rampAt = new Array(p.n).fill(null);
      p.padAt = new Array(p.n).fill(null);
    }
    const mark = (list, key) => {
      for (const r of list) {
        const p = r.path;
        for (let s = r.s0 - p.ds; s <= r.s1 + p.ds; s += p.ds * 0.5) {
          const i = p.near(Math.floor(p.wrapS(s) / p.ds));
          if (!p[key][i]) p[key][i] = [];
          if (!p[key][i].includes(r)) p[key][i].push(r);
        }
      }
    };
    mark(this.ramps, "rampAt");
    mark(this.pads, "padAt");
    // 障害物（円柱）
    this.colliders = [];
    this.tmp = [{}, {}, {}, {}, {}, {}];
  }
  rampH(p, i, s, d) {
    const l = p.rampAt[i];
    if (!l) return null;
    for (const r of l) {
      let ds = s - r.s0;
      if (p.closed) {
        if (ds < -p.L / 2) ds += p.L;
        else if (ds > p.L / 2) ds -= p.L;
      }
      if (ds >= 0 && ds <= r.len && d >= r.d0 && d <= r.d1) {
        r.t = ds / r.len;
        return r;
      }
    }
    return null;
  }
  padAt(q) {
    const p = q.path;
    const l = p.padAt[q.i];
    if (!l) return null;
    for (const r of l) {
      let ds = q.s - r.s0;
      if (p.closed) {
        if (ds < -p.L / 2) ds += p.L;
        else if (ds > p.L / 2) ds -= p.L;
      }
      if (ds >= 0 && ds <= r.s1 - r.s0 && Math.abs(q.d - r.d) <= r.w / 2 + 0.6) return r;
    }
    return null;
  }
  newLoc(s = 0) {
    return { p: 0, i: Math.floor(this.main.wrapS(s) / this.main.ds), q: {} };
  }
  // いまいる道を調べる。st は newLoc() で作った覚え書き
  locate(st, x, y, z) {
    const cur = this.paths[st.p];
    let best = cur.project(x, z, st.i, this.tmp[0]);
    let bp = st.p;
    if (this.branches.length) {
      const score = (q) => {
        const lim = q.d > 0 ? q.wr : q.wl;
        const over = Math.abs(q.d) - q.hw;
        const h = Math.abs(q.cy + q.sl * q.d - y);
        return over + (q.valid ? 0 : 50) + (h > 4 ? 30 : 0) + (Math.abs(q.d) > lim ? 6 : 0);
      };
      let sc = score(best) - 0.8;
      if (st.p === 0) {
        for (let k = 0; k < this.branches.length; k++) {
          const b = this.branches[k];
          let rel = best.s - b.s0;
          if (rel < -this.L / 2) rel += this.L;
          else if (rel > this.L / 2) rel -= this.L;
          const nearStart = rel > -6 && rel < b.L * 0.8 + 10;
          let rel1 = b.s1 - best.s;
          if (rel1 < -this.L / 2) rel1 += this.L;
          else if (rel1 > this.L / 2) rel1 -= this.L;
          const nearEnd = rel1 > -6 && rel1 < b.L * 0.8 + 10;
          if (!nearStart && !nearEnd) continue;
          const hs = nearStart && (!nearEnd || Math.abs(rel) < Math.abs(rel1)) ? rel : b.L - rel1;
          const q = b.project(x, z, Math.floor(clamp(hs, 0, b.L) / b.ds), this.tmp[1 + (k % 4)]);
          const v = score(q);
          if (v < sc) {
            sc = v;
            best = q;
            bp = k + 1;
          }
        }
      } else {
        const b = cur;
        const est = best.s < b.L / 2 ? b.s0 + best.s : b.s1 - (b.L - best.s);
        const q = this.main.project(x, z, Math.floor(this.main.wrapS(est) / this.main.ds), this.tmp[5]);
        if (score(q) < sc) {
          best = q;
          bp = 0;
        }
      }
    }
    st.p = bp;
    st.i = best.i;
    const q = Object.assign(st.q, best);
    this.fill(q);
    return q;
  }
  // 高さ、路面、壁の情報を足す
  fill(q) {
    const p = q.path, i = q.i;
    const right = q.d > 0;
    q.lim = right ? q.wr : q.wl;
    q.edge = right ? p.edR[i] : p.edL[i];
    q.over = Math.abs(q.d) - q.lim;
    q.onRoad = Math.abs(q.d) <= q.hw + 0.35;
    q.ramp = null;
    const gap = p.gap[i];
    if (gap || q.over > (q.edge === "fall" ? 0.4 : 1e9)) {
      q.y = -1e9;
      q.surf = p.surf[i];
      q.void = true;
    } else {
      q.void = false;
      q.y = p.crossY(q, q.d);
      q.surf = q.onRoad ? p.surf[i] : Math.abs(q.d) <= q.hw + (p.curb[i] ? CURB : 0.15) + 0.2 ? p.surf[i] : right ? p.shR[i] : p.shL[i];
      const r = this.rampH(p, i, q.s, q.d);
      if (r) {
        q.ramp = r;
        q.y += r.h * Math.pow(r.t, r.curve);
      }
    }
    q.base = p.crossY(q, clamp(q.d, -q.wl, q.wr));
    q.kill = Math.max(p.kill[i], q.base - 14);
    // 本道での道のり
    q.prog = p.id === 0 ? q.s : mod(p.s0 + (q.s / p.L) * p.span, this.L);
    q.belt = p.belt[i];
    return q;
  }
  // 分かれ道が使えるか（CPU用）
  branchAhead(s, dist) {
    for (const b of this.branches) {
      const r = mod(b.s0 - s, this.L);
      if (r < dist) return b;
    }
    return null;
  }
}
export { smoothstep };
