// 車の走り。前後のタイヤの力を別々に計算する
//   向き: yaw = atan2(前x, 前z)。右 = (−前z, 前x)。右へまがる回転を正とする
import { clamp, damp, lerp, wrapAngle, mod } from "../util.js";
import { SURF_PROPS } from "../path.js";
import { tune, G } from "./roster.js";

const NONE = { steer: 0, thr: 0, brk: 0, hand: false, up: false, down: false };
// タイヤの横の力。x = ずれの角度 ÷ いちばん力の出る角度
const grip = (x) => {
  const a = Math.abs(x), y = a < 1 ? a * (1.5 - 0.5 * a * a) : 1 - 0.13 * Math.min(1, (a - 1) / 2.4);
  return x < 0 ? -y : y;
};

export class Car {
  constructor(info, dims, course) {
    this.info = info;
    this.t = tune(info);
    this.dims = dims;
    this.course = course;
    this.hl = (dims.front - dims.back) / 2;
    this.cz = (dims.front + dims.back) / 2; // 車体のまんなか（車軸のまんなかから見て）
    this.hw = dims.half;
    this.wb = dims.wb;
    this.h = clamp(dims.height * 0.36, 0.42, 0.85);
    const T = this.t;
    this.cd = 0;
    this.roll = 0.13;
    this.boost = 1; // CPUの力の調整
    this.muK = 1;
    // 最高速でつり合うように、空気の重さを決める
    this.cd = (T.pw * 10 / T.vmax - this.roll) / (T.vmax * T.vmax);
    // 歯車。最高速が、いちばん上の段の回転の上限の少し下になる
    const n = T.gears;
    this.ratio = [];
    const first = n === 1 ? 1 : n <= 4 ? 3.1 : 3.9;
    for (let i = 0; i < n; i++) this.ratio.push(n === 1 ? 1 : Math.pow(first, 1 - i / (n - 1)));
    this.k = (T.red * 0.965) / T.vmax; // いちばん上の段の、速さ1m/sあたりの回転
    this.manual = false;
    this.abs = true;
    this.loc = course.newLoc();
    this.reset(0, 0);
  }
  reset(s, d) {
    const f = this.course.main.frame(s, d, {});
    this.x = f.x;
    this.z = f.z;
    this.y = f.y;
    this.yaw = f.yaw;
    this.vx = this.vz = 0;
    this.wr = 0; // 右回りの速さ
    this.u = this.w = 0;
    this.delta = 0; // 前輪の角度（右が正）
    this.steer = 0;
    this.gear = 1;
    this.rpm = this.t.idle;
    this.shiftT = 0;
    this.cut = 0;
    this.ax = this.ay = 0;
    this.thr = this.brk = 0;
    this.hand = false;
    this.spin = 0; // 駆動輪の空転
    this.slipF = this.slipR = 0;
    this.wa = 0; // 車輪の回転角
    this.locked = 0;
    this.beta = 0;
    this.pitch = this.lean = this.pv = this.lv = 0;
    this.heave = 0;
    this.gp = this.gr = 0;
    this.draft = 0;
    this.scrape = 0;
    this.hit = 0;
    this.hits = [];
    this.loc.i = f.i;
    this.q = this.course.locate(this.loc, this.x, this.z);
    this.total = 0;
    this.dist = 0;
  }
  get kmh() {
    return Math.abs(this.u) * 3.6;
  }
  gearRpm(g, u) {
    return Math.max(this.t.idle, this.k * this.ratio[g - 1] * u);
  }
  // いまの段と速さで出せる加速（m/s²）
  engine(u) {
    const T = this.t;
    if (T.eng === "ev") return Math.min(T.push, (T.pw * 10) / Math.max(u, 4)) * (this.rpm > T.red ? 0 : 1);
    const r = this.gearRpm(this.gear, u) / T.red;
    // 回転が低いと力が弱く、上のほうで最大になる
    const c = r > 1.02 ? 0 : clamp(0.62 + 0.62 * r - 0.24 * Math.pow(r, 4), 0.55, 1);
    return Math.min(T.push * lerp(1, 0.8, (this.gear - 1) / Math.max(1, T.gears - 1)) * 1.15, (T.pw * 10) / Math.max(u, 4)) * c;
  }
  // いまの速さで、タイヤが出せる力から決まる前輪の最大の角度
  maxSteer(u) {
    const mu = this.t.mu * this.muK * SURF_PROPS[this.q.surf].grip;
    return Math.min(0.6, (this.wb * mu * G) / Math.max(1, u * u) + 0.105);
  }
  step(dt, inp = NONE) {
    const T = this.t, q = this.q, S = SURF_PROPS[q.surf];
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz, rz = fx;
    let u = this.vx * fx + this.vz * fz, w = this.vx * rx + this.vz * rz;
    const a = this.wb * T.ab, b = this.wb - a, au = Math.abs(u);
    // ---- 操作 ----
    this.thr = damp(this.thr, clamp(inp.thr, 0, 1), inp.thr > this.thr ? 9 : 16, dt);
    this.brk = damp(this.brk, clamp(inp.brk, 0, 1), 14, dt);
    this.hand = !!inp.hand;
    this.steer = damp(this.steer, clamp(inp.steer, -1, 1), this.quick ? 28 : 13, dt);
    let dm = this.steer * this.maxSteer(au);
    // すべり出したら、すべる方へ少しハンドルを切る（カウンター）
    const beta = au > 4 ? Math.atan2(w, au) : 0;
    this.beta = beta;
    const ex = Math.sign(beta) * Math.max(0, Math.abs(beta) - 0.05);
    dm = clamp(dm + ex * (this.help ?? 0.75), -0.62, 0.62);
    this.delta = damp(this.delta, dm, this.quick ? 30 : 18, dt);
    // ---- 変速 ----
    this.shiftT = Math.max(0, this.shiftT - dt);
    const n = T.gears;
    if (this.gear < 1 && !(inp.rev && this.gear < 0)) this.gear = 1;
    if (n > 1 && this.gear > 0) {
      const r = this.gearRpm(this.gear, au);
      if (this.manual) {
        if (inp.up && this.gear < n) this.shift(1);
        if (inp.down && this.gear > 1 && this.gearRpm(this.gear - 1, au) < T.red * 1.03) this.shift(-1);
        if (this.gear > 1 && r < T.red * 0.16) this.shift(-1);
      } else if (this.shiftT <= 0) {
        if (this.gear < n && r > T.red * (this.thr > 0.5 ? 0.965 : 0.62)) this.shift(1);
        else if (this.gear > 1 && this.gearRpm(this.gear - 1, au) < T.red * (this.brk > 0.3 ? 0.86 : this.thr > 0.5 ? 0.7 : 0.42)) this.shift(-1);
      }
    }
    // ---- 前後の荷重 ----
    const tr = clamp((this.ax * this.h) / (G * this.wb), -0.24, 0.24);
    const zf = clamp(b / this.wb - tr, 0.2, 0.8), zr = 1 - zf;
    const mu = T.mu * this.muK * S.grip * (1 + Math.min(0.1, au * au * 0.000018));
    const Mf = mu * zf * G, Mr = mu * zr * G;
    // ---- 進む力と止まる力 ----
    const reverse = inp.rev && u < 1.5;
    let drive = 0;
    if (reverse) {
      this.gear = -1;
      drive = -3.2 * (u > -7 ? 1 : 0) * clamp(inp.rev, 0, 1);
    } else if (this.shiftT <= 0.02) drive = this.engine(Math.max(0, u)) * this.thr * this.boost;
    else drive = this.engine(Math.max(0, u)) * this.thr * this.boost * 0.3;
    if (this.cut > 0) {
      this.cut -= dt;
      drive = 0;
    }
    let dF = drive * T.share, dR = drive - dF;
    const limF = Mf * 0.94, limR = Mr * 0.94;
    const over = Math.max(0, Math.abs(dF) / limF - 1) + Math.max(0, Math.abs(dR) / limR - 1);
    this.spin = damp(this.spin, clamp(over * 1.6 + (au < 9 && this.thr > 0.8 && over > -0.05 && Math.abs(drive) > Math.min(limF, limR) * 0.8 ? 0.25 : 0), 0, 1), 9, dt);
    dF = clamp(dF, -limF, limF);
    dR = clamp(dR, -limR, limR);
    const bk = this.brk * T.brk * Math.min(1, S.grip * 1.12) * this.muK;
    let bF = Math.min(bk * 0.62, Mf * (this.abs ? 0.95 : 1)), bR = Math.min(bk * 0.38, Mr * 0.9);
    const hand = this.hand && au > 1;
    if (hand) {
      bR = Math.max(bR, Mr * 0.62);
      dR = 0;
    }
    this.locked = hand ? 1 : 0;
    const eb = this.thr < 0.05 && this.gear > 0 && au > 3 ? 0.55 + (0.5 * (this.rpm / T.red)) : 0; // エンジンブレーキ
    const air = this.cd * au * au * (1 - this.draft * 0.42), dg = this.roll + eb + air + (S.drag + S.soft * au) * (au > 0.5 ? 1 : au * 2);
    const sg = u > 0.05 ? 1 : u < -0.05 ? -1 : u / 0.05;
    const xF = dF - bF * sg, xR = dR - bR * sg;
    // ---- 横の力 ----
    const den = Math.max(au, 3.2);
    const af = Math.atan2(w + a * this.wr, den) - this.delta * (u < -0.2 ? -1 : 1), ar = Math.atan2(w - b * this.wr, den);
    const pf = 0.105 + (1 - S.grip) * 0.12, pr = 0.094 + (1 - S.grip) * 0.12;
    const cF = Math.sqrt(Math.max(0.08, 1 - Math.pow(Math.min(1, Math.abs(xF) / Mf) * 0.88, 2)));
    let cR = Math.sqrt(Math.max(0.08, 1 - Math.pow(Math.min(1, Math.abs(xR) / Mr) * 0.8, 2)));
    if (hand) cR *= 0.5;
    this.slipF = af / pf;
    this.slipR = ar / pr;
    const yF = -Mf * cF * grip(this.slipF), yR = -Mr * cR * 1.05 * grip(this.slipR);
    // ---- 合計 ----
    const cd = Math.cos(this.delta), sd = Math.sin(this.delta);
    let ax = xF * cd - yF * sd * 0.55 + xR - dg * sg, ay = yF * cd + yR;
    // 坂と道のかたむき
    const hx = q.hx, hz = q.hz, gx = q.sy * hx - q.sl * hz, gz = q.sy * hz + q.sl * hx;
    const gX = -G * gx, gZ = -G * gz;
    // 止まっているときは坂で動き出さない
    const hold = au < 0.6 && Math.abs(drive) < 0.1 ? 0 : 1;
    this.vx += (fx * ax + rx * ay + gX * hold) * dt;
    this.vz += (fz * ax + rz * ay + gZ * hold) * dt;
    const k2 = a * b * 1.12 + 0.15;
    let m = (a * yF * cd - b * yR) / k2;
    // 横すべりが大きくなりすぎないようにする助け
    const st = this.stab ?? 1;
    m += -this.wr * (0.5 + st * 0.9) + (Math.abs(beta) > 0.14 ? (beta - Math.sign(beta) * 0.14) * 13 * st : 0) * (hand ? 0.35 : 1);
    // かんたん操作：ほしい曲がりの速さに、すばやく合わせる
    if (this.yawT != null && !hand) m += (this.yawT - this.wr) * 9;
    this.wr += m * dt;
    if (au < 1.2) this.wr = damp(this.wr, 0, 8 * (1 - au / 1.2) + 0.5, dt);
    this.yaw = wrapAngle(this.yaw - this.wr * dt);
    if (hold === 0 || (this.brk > 0.5 && au < 0.4)) {
      this.vx *= 0.9;
      this.vz *= 0.9;
    }
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    // ---- 位置 ----
    this.q = this.course.locate(this.loc, this.x, this.z);
    this.wall();
    const nx = Math.sin(this.yaw), nz = Math.cos(this.yaw);
    u = this.vx * nx + this.vz * nz;
    w = this.vx * -nz + this.vz * nx;
    this.u = u;
    this.w = w;
    this.ax = damp(this.ax, ax + gX * fx + gZ * fz, 12, dt);
    this.ay = damp(this.ay, ay, 14, dt);
    // 回転数
    let r = this.gear < 0 ? T.idle + Math.abs(u) * 420 : this.gearRpm(this.gear, Math.max(0, u));
    if (this.gear === 1 && T.eng !== "ev") r = Math.max(r, T.idle + this.thr * (T.red * 0.42) * clamp(1 - u / 9, 0, 1));
    r += this.spin * T.red * 0.16 * this.thr;
    this.rpm = damp(this.rpm, Math.min(r, T.red * 1.02), this.shiftT > 0 ? 16 : 26, dt);
    this.visual(dt);
  }
  shift(d) {
    this.gear += d;
    this.shiftT = d > 0 ? 0.2 : 0.14;
    this.shifted = d;
  }
  // スタート前のから吹かし
  rev(dt, thr) {
    const T = this.t;
    this.thr = damp(this.thr, thr, 9, dt);
    this.rpm = damp(this.rpm, T.idle + (T.red * 0.62 - T.idle) * this.thr, thr > 0.1 ? 5 : 3, dt);
    this.visual(dt);
  }
  // ガードレールや壁。車の4つの角で調べる
  wall() {
    const q = this.q, p = this.course.main, i = q.i;
    const room = this.hl + this.hw + 0.5;
    if (q.d < q.wr - room && q.d > -q.wl + room) return;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz, rz = fx;
    const RX = -q.hz, RZ = q.hx; // 道の右
    let best = 0, bx = 0, bz = 0, sd = 0;
    for (const e of [1, -1]) for (const s of [1, -1]) {
      const l = this.cz + e * this.hl * 0.97, m = s * this.hw * 0.97;
      const ox = fx * l + rx * m, oz = fz * l + rz * m;
      // 道の曲がりを少し見こむ
      const al = ox * q.hx + oz * q.hz, d = q.d + ox * RX + oz * RZ - 0.5 * p.curv[i] * al * al;
      const o = d > 0 ? d - q.wr : -d - q.wl;
      if (o > best) {
        best = o;
        bx = ox;
        bz = oz;
        sd = d > 0 ? 1 : -1;
      }
    }
    if (!sd) return;
    const nx = -RX * sd, nz = -RZ * sd; // 壁から道への向き
    this.x += nx * best;
    this.z += nz * best;
    // ぶつかった角の速さ
    const px = this.vx + this.wr * -bz, pz = this.vz + this.wr * bx;
    const vn = px * nx + pz * nz;
    this.scrape = 1;
    if (vn < 0) {
      const k2 = this.wb * this.wb * 0.28 + 0.15, rn = bx * nz - bz * nx, soft = q.edge === "tire" || q.edge === "snow" ? 0.05 : 0.22;
      const j = (-(1 + soft) * vn) / (1 + (rn * rn) / k2);
      this.vx += nx * j;
      this.vz += nz * j;
      this.wr = clamp(this.wr + (rn * j) / k2, -1.3, 1.3); // 壁にさわっても、くるくる回らない
      // こすれて遅くなる
      const tx = q.hx, tz = q.hz, vt = this.vx * tx + this.vz * tz, fr = Math.min(Math.abs(vt), j * 0.32) * Math.sign(vt);
      this.vx -= tx * fr;
      this.vz -= tz * fr;
      if (-vn > 1.2) this.hits.push({ x: this.x + bx, z: this.z + bz, y: this.y + 0.5, nx, nz, v: -vn, wall: true });
      this.hit = Math.max(this.hit, Math.min(1, -vn / 9));
    }
    this.q = this.course.locate(this.loc, this.x, this.z);
  }
  // 見た目の動き（車体のかたむき、車輪）
  visual(dt) {
    const q = this.q, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const along = fx * q.hx + fz * q.hz, side = -fx * q.hz + fz * q.hx; // 道と車の向きの差
    const gp = Math.atan(q.sy * along + q.sl * side), gr = Math.atan(-q.sy * side + q.sl * along);
    this.gp = damp(this.gp, gp, 14, dt);
    this.gr = damp(this.gr, gr, 14, dt);
    this.y = damp(this.y, q.y, 30, dt);
    const soft = clamp(this.h * 1.5, 0.6, 1.25);
    const step = Math.min(dt, 0.02);
    // ばねと、ゆれを止める力
    this.pv += ((-this.ax * 0.0052 * soft - this.pitch) * 95 - this.pv * 11) * step;
    this.pitch = clamp(this.pitch + this.pv * step, -0.09, 0.09);
    this.lv += ((-this.ay * 0.0088 * soft - this.lean) * 80 - this.lv * 10) * step;
    this.lean = clamp(this.lean + this.lv * step, -0.12, 0.12);
    const rough = this.q.onCurb ? 0.018 : this.q.onRoad ? 0.0015 : 0.022;
    this.heave = damp(this.heave, (Math.random() - 0.5) * rough * clamp(Math.abs(this.u) / 12, 0, 1.4), 26, dt);
    this.wa = mod(this.wa + (this.u / this.dims.rF) * dt, Math.PI * 200);
    this.scrape = Math.max(0, this.scrape - dt * 7);
    this.hit = Math.max(0, this.hit - dt * 3);
  }
  // 進んだ長さ（周回の計算に使う）
  progress(prev, now) {
    const L = this.course.L;
    let d = now - prev;
    if (d < -L / 2) d += L;
    else if (d > L / 2) d -= L;
    return d;
  }
}

// 車どうしのぶつかり。向きのある四角どうしで調べる
const _a = {}, _b = {};
const box = (c, o) => {
  o.fx = Math.sin(c.yaw);
  o.fz = Math.cos(c.yaw);
  o.rx = -o.fz;
  o.rz = o.fx;
  o.x = c.x + o.fx * c.cz;
  o.z = c.z + o.fz * c.cz;
  o.l = c.hl;
  o.w = c.hw;
  return o;
};
export function collide(A, B) {
  const dx0 = B.x - A.x, dz0 = B.z - A.z, R = A.hl + B.hl + 0.6;
  if (dx0 * dx0 + dz0 * dz0 > R * R || Math.abs(A.y - B.y) > 3) return 0;
  const a = box(A, _a), b = box(B, _b);
  const dx = b.x - a.x, dz = b.z - a.z;
  let pen = 1e9, nx = 0, nz = 0;
  for (const [ux, uz] of [[a.fx, a.fz], [a.rx, a.rz], [b.fx, b.fz], [b.rx, b.rz]]) {
    const ra = Math.abs(a.fx * ux + a.fz * uz) * a.l + Math.abs(a.rx * ux + a.rz * uz) * a.w;
    const rb = Math.abs(b.fx * ux + b.fz * uz) * b.l + Math.abs(b.rx * ux + b.rz * uz) * b.w;
    const t = dx * ux + dz * uz, o = ra + rb - Math.abs(t);
    if (o <= 0) return 0;
    if (o < pen) {
      pen = o;
      const s = t < 0 ? -1 : 1;
      nx = ux * s;
      nz = uz * s;
    }
  }
  // ふれている点（それぞれの角のうち、相手の中にあるもの）
  let cx = 0, cz = 0, c = 0;
  for (const [p, r] of [[a, b], [b, a]]) for (const e of [1, -1]) for (const s of [1, -1]) {
    const x = p.x + p.fx * p.l * e + p.rx * p.w * s, z = p.z + p.fz * p.l * e + p.rz * p.w * s;
    const ex = x - r.x, ez = z - r.z;
    if (Math.abs(ex * r.fx + ez * r.fz) <= r.l + 0.02 && Math.abs(ex * r.rx + ez * r.rz) <= r.w + 0.02) {
      cx += x;
      cz += z;
      c++;
    }
  }
  if (c) {
    cx /= c;
    cz /= c;
  } else {
    cx = (a.x + b.x) / 2;
    cz = (a.z + b.z) / 2;
  }
  const mA = 1 / A.t.kg, mB = 1 / B.t.kg, mt = mA + mB;
  A.x -= nx * pen * (mA / mt);
  A.z -= nz * pen * (mA / mt);
  B.x += nx * pen * (mB / mt);
  B.z += nz * pen * (mB / mt);
  const ax = cx - A.x, az = cz - A.z, bx = cx - B.x, bz = cz - B.z;
  const vx = B.vx + B.wr * -bz - (A.vx + A.wr * -az), vz = B.vz + B.wr * bx - (A.vz + A.wr * ax);
  const vn = vx * nx + vz * nz;
  if (vn >= 0) return 0.001;
  const kA = A.wb * A.wb * 0.3, kB = B.wb * B.wb * 0.3, rA = ax * nz - az * nx, rB = bx * nz - bz * nx;
  const j = (-1.18 * vn) / (mt + (rA * rA * mA) / kA * 0.55 + (rB * rB * mB) / kB * 0.55);
  A.vx -= nx * j * mA;
  A.vz -= nz * j * mA;
  B.vx += nx * j * mB;
  B.vz += nz * j * mB;
  A.wr -= clamp(((rA * j * mA) / kA) * 0.45, -0.9, 0.9);
  B.wr += clamp(((rB * j * mB) / kB) * 0.45, -0.9, 0.9);
  // こすれる力
  const tx = -nz, tz = nx, vt = vx * tx + vz * tz, f = clamp((-vt / mt) * 0.3, -j * 0.16, j * 0.16);
  A.vx -= tx * f * mA;
  A.vz -= tz * f * mA;
  B.vx += tx * f * mB;
  B.vz += tz * f * mB;
  const v = -vn;
  A.hit = Math.max(A.hit, Math.min(1, v / 8));
  B.hit = Math.max(B.hit, Math.min(1, v / 8));
  if (v > 0.8) A.hits.push({ x: cx, z: cz, y: A.y + 0.55, nx, nz, v });
  return v;
}
