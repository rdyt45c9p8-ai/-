// CPUの運転。走る線と、場所ごとの速さの目安を先に計算しておき、それを追いかける
import { clamp, damp, lerp, mod, wrapAngle } from "./util.js";
import { SURF_PROPS } from "./path.js";
import { G } from "./car/roster.js";

// 走る線の曲がり（1/m）。o は横ずれの配列
export function lineCurv(p, o) {
  const N = p.n, X = new Float64Array(N), Z = new Float64Array(N), k = new Float32Array(N), st = 3;
  for (let i = 0; i < N; i++) {
    X[i] = p.px[i] - p.hz[i] * o[i];
    Z[i] = p.pz[i] + p.hx[i] * o[i];
  }
  for (let i = 0; i < N; i++) {
    const a = mod(i - st, N), b = mod(i + st, N);
    const x1 = X[i] - X[a], z1 = Z[i] - Z[a], x2 = X[b] - X[i], z2 = Z[b] - Z[i];
    const l1 = Math.hypot(x1, z1) || 1, l2 = Math.hypot(x2, z2) || 1;
    k[i] = (2 * (x1 * z2 - z1 * x2)) / (l1 * l2 * (Math.hypot(x1 + x2, z1 + z2) || 1));
  }
  p.smoothArr(k, 3, 2);
  return k;
}
// 場所ごとの速さの目安。後ろ向きに計算して、間に合うブレーキの場所を決める
export function speedPlan(p, car, { line = p.line, grip = 0.94, brake = 0.8 } = {}) {
  const N = p.n, T = car.t, k = lineCurv(p, line), v = new Float32Array(N), ds = p.ds;
  const mu = (i) => T.mu * SURF_PROPS[p.surf[i]].grip * grip;
  for (let i = 0; i < N; i++) {
    const c = Math.abs(k[i]), bank = p.sl[i] * -Math.sign(k[i]); // 内がわへかたむいていれば、速く曲がれる
    v[i] = Math.min(T.vmax * 1.05, Math.sqrt(((mu(i) + bank) * G) / Math.max(1e-5, c)));
  }
  for (let r = 0; r < 2; r++) for (let q = N - 1; q >= 0; q--) {
    const j = (q + 1) % N, vj = v[j], m = mu(q) * G, lat = Math.min(m, Math.abs(k[q]) * vj * vj);
    const lim = Math.min(T.brk * SURF_PROPS[p.surf[q]].grip, m) * brake * Math.sqrt(Math.max(0.06, 1 - (lat / m) ** 2)) + G * p.sy[q] + car.cd * vj * vj;
    v[q] = Math.min(v[q], Math.sqrt(vj * vj + 2 * Math.max(0.6, lim) * ds));
  }
  return { v, k };
}
// 1周の目安の時間。加速もふくめて計算する
export function lapEstimate(p, car, plan = speedPlan(p, car)) {
  const N = p.n, ds = p.ds, T = car.t;
  // タイヤが地面に伝えられる力。雪の上では小さい
  const tr = T.mu * G * 0.94 * Math.min((1 - T.ab - 0.05) / Math.max(0.01, T.share), (T.ab + 0.05) / Math.max(0.01, 1 - T.share));
  let u = plan.v[0], t = 0;
  for (let r = 0; r < 2; r++) {
    t = 0;
    for (let i = 0; i < N; i++) {
      const S = SURF_PROPS[p.surf[i]], a = Math.min(T.push, (T.pw * 9) / Math.max(4, u), tr * S.grip) - car.cd * u * u - car.roll - S.drag - S.soft * u - G * p.sy[i];
      u = Math.min(plan.v[i], Math.sqrt(Math.max(1, u * u + 2 * a * ds)));
      t += ds / Math.max(2, u);
    }
  }
  return t;
}

export class Driver {
  // skill: 0〜1 の速さ。side: 走る線の好み（m）
  constructor(car, plan, { skill = 0.95, side = 0, seed = 1 } = {}) {
    this.car = car;
    this.p = car.course.main;
    this.plan = plan;
    this.skill = skill;
    this.side = side;
    this.off = 0;
    this.offT = 0;
    this.pace = 1;
    this.t = seed * 7.3;
    this.seed = seed;
    this.stuck = 0;
    this.back = 0;
    this.out = { steer: 0, thr: 0, brk: 0, hand: false, rev: 0 };
  }
  at(arr, s) {
    const p = this.p, f = mod(s, p.L) / p.ds, i = Math.floor(f) % p.n;
    return lerp(arr[i], arr[(i + 1) % p.n], f - Math.floor(f));
  }
  update(dt, cars) {
    const c = this.car, p = this.p, q = c.q, o = this.out, u = Math.max(0, c.u);
    this.t += dt;
    const s = q.s, L = p.L;
    // ---- まわりの車 ----
    let want = 0, block = 1e9, tow = 0;
    const myLine = this.at(p.line, s), lim = (at, m) => this.at(p.hw, at) - c.hw - m;
    let near = null, nd = 1e9;
    for (const e of cars) {
      const k = e.car ?? e;
      if (k === c) continue;
      let r = k.q.s - s;
      if (r > L / 2) r -= L;
      else if (r < -L / 2) r += L;
      const gap = Math.abs(r) - (k.hl + c.hl), dd = k.q.d - q.d, wide = k.hw + c.hw;
      if (r > 0 && r < 60) {
        const dv = u - Math.max(0, k.u), tt = dv > 0.5 ? gap / dv : 99;
        if (Math.abs(dd) < wide + 0.5 && gap < 26 + u * 0.25) tow = Math.max(tow, 1 - gap / 40);
        if ((tt < 2.6 || gap < 7) && Math.abs(dd) < wide + 1 && r < nd) {
          nd = r;
          near = { k, gap, dd, dv, wide };
        }
      }
      // 横にならんだら、すき間をあける
      if (gap < 0.8 && Math.abs(dd) < wide + 1.1) want += Math.sign(-dd || this.seed % 2 - 0.5) * (wide + 1.1 - Math.abs(dd)) * 1.25;
    }
    if (near) {
      // 広いほうから追いぬく
      const la = s + near.gap + 12, Lm = lim(la, 0.4), kd = near.k.q.d;
      const left = kd - near.wide - 0.75, right = kd + near.wide + 0.75;
      const okL = left > -Lm, okR = right < Lm, ln = this.at(p.line, la);
      let goal = null;
      if (okL && okR) goal = Math.abs(left - ln) * 0.6 + Math.abs(left - q.d) < Math.abs(right - ln) * 0.6 + Math.abs(right - q.d) ? left : right;
      else if (okL) goal = left;
      else if (okR) goal = right;
      if (goal !== null) want += goal - this.at(p.line, la) - this.side;
      const clear = Math.abs(near.dd) > near.wide + 0.15;
      if (!clear && near.gap < 1.2 + near.dv * near.dv * 0.055 + near.dv * 0.28) block = Math.max(0, near.k.u) + (near.gap > 1.5 ? 0.8 : -1.2);
    }
    this.off = damp(this.off, clamp(want, -9, 9), near ? 2.1 : 1.1, dt);
    // ---- ハンドル ----
    const la = clamp(5.5 + u * 0.42, 7, 34), ts = s + la;
    const wob = Math.sin(this.t * 0.35 + this.seed) * 0.35 + this.side;
    const Lm = lim(ts, 0.35);
    const goal = clamp(this.at(p.line, ts) + this.off + wob, -Lm, Lm);
    const f = p.frame(ts, goal, (this.fr ??= {}));
    const dx = f.x - c.x, dz = f.z - c.z, D = Math.hypot(dx, dz) || 1;
    const err = wrapAngle(c.yaw - Math.atan2(dx, dz)); // 右に目標があれば正
    const k = (2 * Math.sin(clamp(err, -1.5, 1.5))) / D;
    const dl = Math.atan(c.wb * k) + k * u * u * 0.0011;
    o.steer = clamp(dl / c.maxSteer(u), -1, 1);
    // ---- 速さ ----
    const sk = this.skill * this.pace;
    let v = this.at(this.plan.v, s + u * 0.12) * sk;
    // 走る線から外れているときは、そのぶんゆっくり
    const dev = Math.abs(q.d - myLine);
    v *= 1 - clamp((dev - 1.5) * 0.012, 0, 0.09);
    if (!q.onRoad && !q.onCurb) v = Math.min(v, 24);
    if (block < v) v = block;
    const e = v - u;
    o.thr = e > 0.4 ? 1 : e > -0.6 ? 0.5 : 0;
    o.brk = e < -0.9 ? clamp((-e - 0.6) * 0.32, 0.12, 1) : 0;
    // まがりながら強くふみすぎない
    if (Math.abs(o.steer) > 0.85 && u > 12) o.thr = Math.min(o.thr, 0.75);
    o.hand = false;
    // ---- 立ち往生 ----
    const he = Math.abs(wrapAngle(c.yaw - f.yaw));
    this.stuck = u < 1.6 && !this.wait ? this.stuck + dt : Math.max(0, this.stuck - dt * 2);
    if (this.back > 0) {
      this.back -= dt;
      o.rev = 1;
      o.thr = o.brk = 0;
      o.steer = -Math.sign(err || 1);
    } else {
      o.rev = 0;
      if (this.stuck > 1.2) {
        this.stuck = 0;
        this.back = he > 0.9 ? 1.5 : 1;
        this.tries = (this.tries ?? 0) + 1;
      }
    }
    if (u > 8) this.tries = 0;
    void tow;
    return o;
  }
}
