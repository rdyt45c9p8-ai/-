// 人の操作を車に伝える。かんたん操作では、アクセルとブレーキを自動にして、道からはみ出さないように助ける
import { clamp, damp, lerp, mod, wrapAngle } from "./util.js";
import { SURF_PROPS } from "./path.js";
import { G } from "./car/roster.js";

export class Assist {
  constructor(car, plan, easy) {
    this.car = car;
    this.p = car.course.main;
    this.plan = plan;
    this.easy = easy;
    this.s = 0;
    this.out = { steer: 0, thr: 0, brk: 0, hand: false, rev: 0, up: false, down: false };
    this.next = null; // 次のカーブの案内
    this.vSafe = 99;
    this.auto = 0;
    this.lazy = 0; // カーブで自分では曲がっていない度合い
    car.stab = easy ? 1.6 : 1.15;
    car.help = easy ? 0.95 : 0.75;
    car.quick = true; // 人の車は、ハンドルの反応を速くする
    this.look();
  }
  // 1こまに1回：先の道を見て、出してよい速さと、次のカーブを調べる
  look() {
    const u = Math.max(0, this.car.u);
    this.vSafe = this.safe(u);
    this.find(u);
  }
  // かんたん操作で走ったときの、場所ごとの速さ。CPUの速さを合わせるのに使う
  profile() {
    const p = this.p, T = this.car.t, N = p.n, v = new Float32Array(N), g = (i) => SURF_PROPS[p.surf[i]].grip;
    for (let i = 0; i < N; i++) v[i] = Math.min(T.vmax * 1.05, Math.sqrt((T.mu * g(i) * 0.85 * G) / Math.max(1e-5, Math.abs(lerp(this.plan.k[i], p.curv[i], 0.72)))));
    for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % N] ** 2 + 2 * Math.min(T.brk, T.mu * G) * g(i) * 0.68 * p.ds));
    return { v, k: this.plan.k };
  }
  // この先の曲がりから、いま出してよい速さを計算する
  safe(u) {
    const p = this.p, c = this.car, T = c.t, q = c.q, N = p.n, ds = p.ds;
    const reach = Math.min(230, (u * u) / 12 + 20);
    let v = T.vmax * 1.05;
    for (let r = 0; r < reach; r += 4) {
      const i = mod(Math.floor((q.s + r) / ds), N), g = SURF_PROPS[p.surf[i]].grip;
      const kc = p.curv[i] / Math.max(0.4, 1 - p.curv[i] * clamp(q.d, -4, 4)), k = Math.abs(lerp(this.plan.k[i], kc, 0.72));
      const vc = Math.sqrt((T.mu * g * 0.85 * G) / Math.max(1e-5, k)), b = Math.min(T.brk, T.mu * G) * g * 0.68;
      v = Math.min(v, Math.sqrt(vc * vc + 2 * b * Math.max(0, r - u * 0.16)));
    }
    return v;
  }
  // 計算の1きざみごとに呼ぶ（こま数が少ない機種でも、同じ手ごたえにする）
  update(dt, inp) {
    const c = this.car, p = this.p, q = c.q, o = this.out, u = Math.max(0, c.u);
    o.up = inp.up;
    o.down = inp.down;
    if (!this.easy) {
      // ボタンは、速いほどゆっくり切れる。はなすと、すぐまっすぐにもどる
      if (inp.analog) this.s = inp.steer;
      else {
        const t = inp.steer, back = t === 0 || Math.sign(t) !== Math.sign(this.s), k = clamp(u / 58, 0, 1), r = back ? 9 : lerp(5.2, 2.1, k);
        this.s += clamp(t - this.s, -r * dt, r * dt);
      }
      o.steer = this.s;
      c.yawT = null;
      const still = c.u < 1.2;
      o.thr = inp.thr;
      o.brk = still && inp.brk > 0 && !inp.thr ? 0 : inp.brk;
      o.rev = still && inp.brk > 0 && !inp.thr ? 1 : 0;
      o.hand = inp.hand;
      this.auto = 0;
      return o;
    }
    // ---- かんたん操作 ----
    // おしているあいだは、その向きへはっきり曲がる。はなすと、道にそってまっすぐ走る
    const s = clamp(inp.steer, -1, 1), on = Math.abs(s) > 0.15;
    this.s = damp(this.s, s, on ? 20 : 13, dt);
    const as = Math.min(1, Math.abs(this.s));
    const la = clamp(u * 0.2, 2, 12), f = p.frame(q.s + la, 0, (this.fr ??= {}));
    const i = f.i, k0 = lerp(p.curv[i], p.curv[p.near(i + 1)], f.f), kr = k0 / Math.max(0.4, 1 - k0 * clamp(q.d, -5, 5));
    // 道に対する向き。車の向きと、じっさいに進んでいる向きの間をとる
    const road = Math.atan2(q.hx, q.hz), hy = wrapAngle(road - c.yaw), hv = u > 2 ? wrapAngle(road - Math.atan2(c.vx, c.vz)) : hy;
    const he = lerp(hv, hy, 0.6), vl = u * Math.sin(hv);
    // なにもおさないと、カーブでは外がわへふくらむ
    const out = -clamp(kr * u * u * 0.42, -5.5, 5.5), lat = 3 + Math.min(5, u * 0.14);
    let want = this.s * lat + out * (1 - as);
    // 道のはし。おしているあいだは縁石まで行ける。はなすと、車線の中へゆっくりもどる
    const m = q.hw - c.hw * lerp(1, 0.45, as) - 0.1, d1 = q.d + vl * (0.12 + (1 - Math.min(1, SURF_PROPS[q.surf].grip)) * 0.9);
    const gr = c.t.mu * SURF_PROPS[q.surf].grip * G, ay = kr * u * u;
    // はしに着く前に、残っているタイヤの力で止まれる速さまで
    const go = (r, a) => (r > 0 ? Math.min(3 * r, Math.sqrt(2 * a * r)) : Math.max(on ? -4 : -1.8, r * 2)), sp = (o) => clamp(gr * 0.42 - Math.max(0, o - gr * 0.2), 0.4, 4.5);
    const hiL = go(Math.min(m, q.wl - c.hw - 0.75) + d1, sp(ay)), hiR = go(Math.min(m, q.wr - c.hw - 0.75) - d1, sp(-ay));
    want = clamp(want, -hiL, hiR);
    // それでも外へ流れるときは、速さを落とす
    const run = Math.max(0, -vl - hiL, vl - hiR);
    const ht = Math.asin(clamp(want / Math.max(u, 5), -0.55, 0.55));
    // ほしい曲がりの速さ。タイヤがたえられる分までにする
    const lim = Math.min((gr * 1.02) / Math.max(u, 4), Math.max(u, 0.6) / 5.2);
    const wr = clamp(u * kr + (ht - he) * 5.2, -lim, lim), k = wr / Math.max(u, 1.5);
    const use = Math.abs(wr) * u / gr;
    c.yawT = u > 3 ? wr : null;
    o.steer = clamp((Math.atan(c.wb * k) + k * u * u * 0.0011) / c.maxSteer(u), -1, 1);
    // 速さ
    const turn = Math.abs(kr) > 0.0045, idle = turn && !(on && Math.sign(s) === Math.sign(kr));
    this.lazy = damp(this.lazy, idle ? 1 : 0, idle ? 1.6 : 3, dt);
    const v = Math.min(this.vSafe * (1 - 0.13 * this.lazy) * (1 - clamp((run - 0.8) * 0.07, 0, 0.2)), this.hold ?? 1e9), e = v - u;
    const brk = inp.brk;
    // 強く曲がっているあいだは、アクセルを少しだけゆるめる
    this.ease = damp(this.ease ?? 1, u > 9 ? clamp(1.62 - use * 0.75, 0.6, 1) : 1, 8, dt);
    o.thr = brk ? 0 : clamp(0.55 + e * 0.9, 0, 1) * this.ease;
    o.brk = brk ? 0.9 : e < -0.4 ? clamp(-e * 0.34, 0.08, 1) : 0;
    this.auto = brk ? 0 : o.brk;
    o.hand = false;
    o.rev = brk && c.u < 1.2 ? 1 : 0;
    if (o.rev) o.brk = 0;
    // 逆向きや、道から大きくそれたとき
    if (Math.abs(hy) > 1.2) {
      c.yawT = null;
      o.steer = Math.sign(hy);
      o.thr = u > 7 ? 0 : 0.5;
    }
    // 壁にひっかかって進めないときは、少し下がる
    this.st = c.u < 0.8 && !brk && !this.wait ? (this.st ?? 0) + dt : 0;
    if (this.st > 1) this.bk = 0.9;
    if (this.bk > 0) {
      this.bk -= dt;
      c.yawT = null;
      o.rev = 1;
      o.thr = o.brk = 0;
      o.steer = -Math.sign(hy || 1);
    }
    return o;
  }
  // 次のカーブ：向き、距離、目安の速さ
  find(u) {
    const p = this.p, s = this.car.q.s;
    let best = null, bd = 1e9;
    for (const k of p.corners) {
      const r = mod(k.s0 - s, p.L), inside = mod(s - k.s0, p.L) < k.len;
      const d = inside ? 0 : r;
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    if (!best || bd > 90 + u * 3.4) return (this.next = null);
    if (best.v === undefined) {
      let m = 1e9;
      for (let r = 0; r <= best.len; r += p.ds) m = Math.min(m, this.plan.v[mod(Math.floor((best.s0 + r) / p.ds), p.n)]);
      best.v = m;
    }
    this.next = { dir: best.dir, dist: bd, ang: best.ang, v: best.v };
  }
}
