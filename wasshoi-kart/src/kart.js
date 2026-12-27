// カートの走り。見た目とは切り離した計算だけの部分
import { clamp, lerp, damp, wrapAngle, mod, sign, rnd } from "./util.js";
import { SURF_PROPS, SURF_NAMES } from "./path.js";

export const GRAV = 27;
export const RADIUS = 0.95;
export const CLASSES = [
  { id: 0, name: "のんびり級", speed: 24.5, ai: 0.9, rubber: 0.5, itemIQ: 0.35 },
  { id: 1, name: "わっしょい級", speed: 28, ai: 0.965, rubber: 0.8, itemIQ: 0.65 },
  { id: 2, name: "どっかん級", speed: 31.5, ai: 1.0, rubber: 1, itemIQ: 0.95 },
];
// ためダッシュのたまり具合（1段、2段、3段）
export const CHARGE = [0.75, 1.75, 3.0];
export const TURBO = [0, 0.7, 1.35, 2.15];

export function coeffs(stats, cls) {
  return {
    v: cls.speed * (0.955 + 0.015 * stats.speed),
    acc: 0.85 + 0.13 * stats.accel,
    turn: 1.4 + 0.07 * stats.handling,
    drift: 0.98 + 0.035 * stats.handling,
    mt: 0.84 + 0.065 * stats.turbo,
    mass: 0.7 + 0.15 * stats.weight,
  };
}

let _id = 0;
export class Kart {
  constructor(course, stats, cls) {
    this.uid = _id++;
    this.course = course;
    this.stats = stats;
    this.cls = cls;
    this.c = coeffs(stats, cls);
    this.loc = course.newLoc(0);
    this.events = []; // 音や見た目に渡す出来事
    this.reset(0, 0);
  }
  reset(s, d) {
    const f = this.course.main.frame(s, d);
    this.x = f.x;
    this.z = f.z;
    this.y = f.y;
    this.yaw = this.dir = f.yaw;
    this.v = 0;
    this.vy = 0;
    this.gvy = 0;
    this.kx = this.kz = 0;
    this.steer = 0;
    this.grounded = true;
    this.airT = 0;
    this.loc = this.course.newLoc(s);
    this.q = this.course.locate(this.loc, this.x, this.y, this.z);
    this.lastProg = this.q.prog;
    this.total = this.q.prog > this.course.L / 2 ? this.q.prog - this.course.L : this.q.prog;
    this.maxTotal = this.total;
    this.drifting = 0;
    this.charge = 0;
    this.level = 0;
    this.driftHeld = 0;
    this.driftBtn = false;
    this.boostT = 0;
    this.boostK = 1;
    this.boostKind = "";
    this.spinT = 0;
    this.spinDur = 1;
    this.spinKind = "";
    this.stickT = 0;
    this.squashT = 0;
    this.invuln = 0;
    this.shield = 0;
    this.daruma = 0;
    this.dragon = 0;
    this.smoke = 0;
    this.rescueT = 0;
    this.candy = 0;
    this.trick = 0;
    this.trickReady = 0;
    this.guard = false; // かんたん操作のとき、はしから落ちないようにする
    this.trickAnim = 0;
    this.gliding = false;
    this.glideAnim = 0;
    this.draft = 0;
    this.draftOn = false;
    this.offroad = false;
    this.lean = 0;
    this.pitch = 0;
    this.roll = 0;
    this.squish = 0;
    this.wheel = 0;
    this.speedK = 1; // CPUの強さや追い上げ
    this.wallT = 0;
    this.bumpT = 0;
    this.wrongT = 0;
    this.stallT = 0;
    this.lastSafe = s;
    this.input = { steer: 0, acc: false, brk: false, drift: false };
    this.finished = false;
    this.item = null;
    this.item2 = null;
    this.surfName = "asphalt";
  }
  emit(type, data = {}) {
    this.events.push({ type, ...data });
  }
  get invincible() {
    return this.daruma > 0 || this.dragon > 0;
  }
  get busy() {
    return this.spinT > 0 || this.rescueT > 0 || this.stallT > 0;
  }
  get speedRatio() {
    return this.v / this.c.v;
  }
  boost(t, k = 1.34, kind = "turbo") {
    if (this.rescueT > 0) return;
    this.boostT = Math.max(this.boostT, t);
    this.boostK = Math.max(this.boostT > 0 ? this.boostK : 1, k);
    this.boostKind = kind;
    this.emit("boost", { t, kind });
  }
  cancelDrift() {
    this.drifting = 0;
    this.charge = 0;
    this.level = 0;
    this.driftHeld = 9;
  }
  // 攻撃を受けた。当たったら true
  hit(kind, from = null) {
    if (this.rescueT > 0 || this.invuln > 0 || this.finishedGhost) return false;
    if (this.invincible) return false;
    if (this.shield > 0) {
      this.shield = 0;
      this.invuln = 0.6;
      this.emit("shieldPop");
      return false;
    }
    this.cancelDrift();
    this.boostT = 0;
    this.gliding = false;
    if (kind === "stick") {
      this.stickT = 1.5;
      this.invuln = 2.6;
    } else {
      this.spinDur = kind === "tumble" ? 1.55 : 1.15;
      this.spinT = this.spinDur;
      this.spinKind = kind;
      this.invuln = this.spinDur + 1.7;
      if (kind === "tumble") {
        this.vy = 9;
        this.grounded = false;
        this.v *= 0.25;
      } else this.v *= 0.6;
    }
    const lost = Math.min(this.candy, kind === "tumble" ? 3 : 2);
    this.candy -= lost;
    this.emit("hit", { kind, lost, from });
    return true;
  }
  startRescue() {
    if (this.rescueT > 0) return;
    this.rescueT = 2.5;
    this.rescuePlaced = false;
    this.cancelDrift();
    this.boostT = 0;
    this.spinT = 0;
    this.stickT = 0;
    this.gliding = false;
    this.daruma = 0;
    this.v = 0;
    this.kx = this.kz = 0;
    const lost = Math.min(this.candy, 2);
    this.candy -= lost;
    this.emit("fall", { lost });
  }
  stepRescue(dt) {
    const c = this.course;
    this.rescueT -= dt;
    if (!this.rescuePlaced) {
      this.vy -= GRAV * dt;
      this.y += Math.max(this.vy, -22) * dt;
      if (this.rescueT <= 1.9) {
        this.rescuePlaced = true;
        // 落ちた所の先の、道のある場所へ戻す
        const m = this.q.path;
        let i = this.q.i, s;
        let k = 0;
        while (k < m.n && (m.gap[m.near(i)] || m.gap[m.near(i + 2)] || m.gap[m.near(i - 2)])) {
          i = m.near(i + 1);
          k++;
          if (!m.closed && i >= m.n - 1) break;
        }
        s = (i + (k > 0 ? 3 : 0)) * m.ds;
        const f = m.frame(s, 0);
        this.x = f.x;
        this.z = f.z;
        this.groundY = f.y;
        this.y = f.y + 7;
        this.yaw = this.dir = f.yaw;
        this.loc.p = m.id;
        this.loc.i = f.i;
        this.q = c.locate(this.loc, this.x, f.y, this.z);
        this.trackProgress();
        this.emit("rescue");
      }
      return;
    }
    const t = clamp(1 - this.rescueT / 1.9, 0, 1);
    this.y = this.groundY + 7 * (1 - Math.pow(t, 0.75)) + 0.02;
    if (this.rescueT <= 0) {
      this.rescueT = 0;
      this.y = this.groundY;
      this.vy = 0;
      this.grounded = true;
      this.invuln = 1.8;
      this.emit("land", { vy: -4 });
      this.boost(0.35, 1.15, "rescue");
    }
  }
  // 龍に乗っている間は、道に沿って自動で飛ぶ
  stepDragon(dt) {
    const C = this.course;
    for (const k of ["invuln", "shield", "wallT", "bumpT", "squashT"]) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
    this.v = damp(this.v, this.c.v * 1.72, 4, dt);
    let p = this.q.path, s = this.q.s + this.v * dt, d = this.q.d;
    if (!p.closed && s > p.L - 1.5) {
      s = p.s1 + 1.5;
      p = C.main;
      d = p.project(this.x, this.z, p.near(Math.floor(p.wrapS(s) / p.ds)), {}).d;
    }
    const i = p.near(Math.floor(p.wrapS(s) / p.ds));
    d = damp(d, p.line[i] * 0.8, 1.8, dt);
    const f = p.frame(s, d, (this._f ??= {}));
    this.x = f.x;
    this.z = f.z;
    this.y = damp(this.y, f.y + 1.5, 7, dt);
    const o = this.yaw;
    this.yaw = this.dir = wrapAngle(this.yaw + wrapAngle(f.yaw - this.yaw) * (1 - Math.exp(-9 * dt)));
    this.lean = damp(this.lean, clamp(-wrapAngle(this.yaw - o) / dt / 1.6, -1, 1), 6, dt);
    this.pitch = damp(this.pitch, f.sy, 6, dt);
    this.roll = damp(this.roll, 0, 6, dt);
    this.squish = this.glideAnim = 0;
    this.kx = this.kz = 0;
    this.wheel += this.v * dt * 2.3;
    this.loc.p = p.id;
    this.loc.i = f.i;
    this.q = C.locate(this.loc, this.x, f.y, this.z);
    this.trackProgress();
    this.grounded = false;
    this.hop = false;
    this.vy = this.gvy = 0;
    this.airT = 0;
    this.trick = this.trickReady = 0;
    this.dragon = Math.max(0, this.dragon - dt);
    if (this.dragon === 0) {
      if (p.gap[f.i] || p.gap[p.near(f.i + 6)]) this.dragon = 0.05;
      else {
        this.emit("dragonEnd");
        this.boost(0.9, 1.28, "dragon");
        this.invuln = 1.2;
      }
    }
  }
  trackProgress() {
    const L = this.course.L;
    let d = this.q.prog - this.lastProg;
    if (d > L / 2) d -= L;
    else if (d < -L / 2) d += L;
    if (Math.abs(d) < 60 || this.rescueT > 0) this.total += d;
    this.lastProg = this.q.prog;
    if (this.total > this.maxTotal) this.maxTotal = this.total;
  }
  step(dt, inp) {
    this.input = inp;
    const S = this.c;
    const tick = (k) => {
      if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
    };
    tick("invuln");
    tick("shield");
    tick("smoke");
    tick("wallT");
    tick("bumpT");
    tick("squashT");
    tick("trickAnim");
    tick("stallT");
    if (this.daruma > 0) {
      tick("daruma");
      if (this.daruma === 0) this.emit("darumaEnd");
    }
    if (this.rescueT > 0) {
      this.stepRescue(dt);
      return;
    }
    let steer = clamp(inp.steer, -1, 1), acc = inp.acc, brk = inp.brk;
    let driftBtn = inp.drift;
    if (this.spinT > 0) {
      this.spinT = Math.max(0, this.spinT - dt);
      steer = 0;
      acc = false;
      brk = false;
      driftBtn = false;
    }
    if (this.stallT > 0) {
      acc = false;
      driftBtn = false;
    }
    if (this.stickT > 0) {
      this.stickT = Math.max(0, this.stickT - dt);
      driftBtn = false;
    }
    if (this.boostT > 0) {
      this.boostT -= dt;
      if (this.boostT <= 0) {
        this.boostT = 0;
        this.boostK = 1;
        this.boostKind = "";
      }
    }
    const pressed = driftBtn && !this.driftBtn;
    const released = !driftBtn && this.driftBtn;
    this.driftBtn = driftBtn;

    const q0 = this.q;
    const surf = SURF_PROPS[SURF_NAMES[q0.surf]];
    this.surfName = SURF_NAMES[q0.surf];
    const strong = this.boostT > 0 || this.invincible;
    this.offroad = this.grounded && !!surf.slow && !strong;

    // ---- 速さ ----
    let vmax = S.v * this.speedK * (1 + Math.min(10, this.candy) * 0.0075);
    if (this.daruma > 0) vmax *= 1.17;
    if (this.stickT > 0) vmax *= 0.42;
    if (this.smoke > 0 && !this.human) vmax *= 0.9;
    if (this.gliding) vmax *= 1.06;
    // 近道はすこし走りやすい。何もしないと本道と同じくらい、加速して入ると得をする
    let target = vmax * (this.grounded && !strong ? Math.max(surf.max, this.q.path.ease) : 1);
    this.steer = damp(this.steer, steer, Math.abs(steer) > Math.abs(this.steer) ? 11 : 15, dt);
    if (this.grounded && !this.drifting && !strong) target *= 1 - 0.075 * Math.abs(this.steer);
    if (this.boostT > 0) {
      const bt = vmax * this.boostK * (this.stickT > 0 ? 0.8 : 1);
      if (this.v < bt) this.v = damp(this.v, bt, 6.5, dt);
      else this.v = damp(this.v, bt, 2, dt);
    } else if (brk && !this.drifting) {
      if (this.v > 0.4) this.v = Math.max(0, this.v - 40 * dt);
      else this.v = damp(this.v, -8.5, 2.2, dt);
    } else if (acc) {
      if (this.v < target) this.v = Math.min(target, this.v + (target - this.v + 1.2) * (1 - Math.exp(-S.acc * dt)));
      else this.v = damp(this.v, target, this.offroad ? 2.9 : this.stickT > 0 ? 4 : 1.05, dt);
    } else {
      this.v = damp(this.v, 0, this.spinT > 0 ? 1.7 : 0.75, dt);
      if (Math.abs(this.v) < 0.15) this.v = 0;
    }
    // 坂道
    if (this.grounded && Math.abs(this.v) > 1) this.v -= q0.sy * 5.5 * dt * sign(this.v) * (strong ? 0.2 : 1);

    // ---- 曲がる ----
    const spd = Math.abs(this.v);
    const r = clamp(spd / S.v, 0, 1.4);
    if (pressed) {
      this.driftHeld = 0;
      if (this.trickReady > 0 && !this.trick) this.doTrick();
      else if (this.grounded && spd > S.v * 0.3) {
        this.vy = 3.7;
        this.grounded = false;
        this.hop = true;
        this.gvy = 0;
        this.emit("hop");
      }
    } else if (driftBtn) this.driftHeld += dt;
    if (this.grounded && driftBtn && !this.drifting && this.driftHeld < 1.1 && Math.abs(this.steer) > 0.22 && spd > S.v * 0.48 && this.stickT <= 0) {
      this.drifting = sign(this.steer);
      this.charge = 0;
      this.level = 0;
      this.yaw -= this.drifting * 0.2;
      this.emit("driftStart");
    }
    let yawRate = 0;
    if (this.drifting) {
      const inward = this.steer * this.drifting;
      yawRate = this.drifting * S.drift * (1.03 + 0.74 * inward) * clamp(r, 0.55, 1.12);
      if (this.grounded) {
        this.charge += dt * S.mt * (0.86 + 0.42 * Math.max(0, inward) + 0.28 * Math.min(0, inward));
        const lv = this.charge > CHARGE[2] ? 3 : this.charge > CHARGE[1] ? 2 : this.charge > CHARGE[0] ? 1 : 0;
        if (lv > this.level) {
          this.level = lv;
          this.emit("charge", { lv });
        }
      }
      if (released || !driftBtn) {
        const lv = this.level;
        this.drifting = 0;
        this.charge = 0;
        this.level = 0;
        if (lv > 0) this.boost(TURBO[lv], [1, 1.3, 1.34, 1.38][lv], "mini" + lv);
        this.emit("driftEnd", { lv });
      } else if (spd < S.v * 0.36) this.cancelDrift();
    } else {
      yawRate = this.steer * S.turn * clamp(spd / 6, 0, 1) * lerp(1.12, 0.86, clamp(r, 0, 1));
      if (this.v < -0.3) yawRate = -yawRate;
      if (this.daruma > 0) yawRate *= 1.12;
    }
    if (!this.grounded) yawRate *= this.gliding ? 0.62 : this.hop ? 1 : 0.42;
    this.yaw = wrapAngle(this.yaw - yawRate * dt);
    let grip = this.drifting ? 3.7 : 9.5;
    if (this.grounded || this.hop) grip *= this.drifting ? Math.sqrt(surf.grip) : surf.grip;
    else grip = this.gliding ? 3 : 2.2;
    if (this.spinT > 0) grip = 0;
    this.dir = wrapAngle(this.dir + wrapAngle(this.yaw - this.dir) * (1 - Math.exp(-grip * dt)));

    // ---- 進む ----
    const sx = Math.sin(this.dir), sz = Math.cos(this.dir);
    let mvx = sx * this.v + this.kx, mvz = sz * this.v + this.kz;
    if (this.grounded && q0.belt) {
      mvx += q0.hx * q0.belt;
      mvz += q0.hz * q0.belt;
    }
    this.x += mvx * dt;
    this.z += mvz * dt;
    const kd = Math.exp(-4.2 * dt);
    this.kx *= kd;
    this.kz *= kd;
    const q = (this.q = this.course.locate(this.loc, this.x, this.y, this.z));

    // ---- 壁 ----
    const rad = this.daruma > 0 ? 1.35 : RADIUS;
    if (q.edge !== "fall" && q.over > -rad) this.wall(q, q.over + rad, dt);
    else if (this.guard && q.edge === "fall" && q.over > -1.3) this.wind(q, q.over + 1.3, dt);
    this.staticHits();

    // ---- 高さ ----
    const g = q.y;
    const yb = this.y + this.vy * dt;
    if (this.grounded) {
      const ball = this.y + this.gvy * dt - 0.5 * GRAV * dt * dt;
      if (g > -1e8 && ball - g < 0.13) {
        const nv = (g - this.y) / Math.max(dt, 1e-4);
        this.gvy = clamp(damp(this.gvy, nv, 40, dt), -20, 16);
        this.y = g;
        this.vy = this.gvy;
        if (q.ramp) {
          this.onRamp = q.ramp;
          this.trickReady = 0.32;
        } else {
          this.onRamp = null;
          this.trickReady = 0;
        }
      } else {
        // 飛び出し
        this.grounded = false;
        this.hop = false;
        this.airT = 0;
        const rp = this.onRamp;
        this.vy = rp ? Math.max((rp.h * rp.curve) / rp.len * Math.max(this.v, S.v * 0.8), 4.5) : clamp(this.gvy, -4, 12);
        if (rp) {
          this.trickReady = 0.34;
          if (rp.glide) {
            this.gliding = true;
            this.vy = Math.max(this.vy, 10);
            this.v = Math.max(this.v, S.v * 1.05);
            this.emit("glide");
          } else this.emit("jump");
          if (!this.human && rnd() < 0.55) this.doTrick();
        }
        this.onRamp = null;
      }
    }
    if (!this.grounded) {
      this.airT += dt;
      const fallG = this.gliding ? (this.vy > 0 ? 9 : 5.5) : this.hop ? GRAV * 1.05 : GRAV * (this.course.def.gravity ?? 1);
      this.vy -= fallG * dt;
      if (this.gliding) this.vy = Math.max(this.vy, -5.5);
      const py = this.y;
      this.y += this.vy * dt;
      void yb;
      if (this.trickReady > 0) this.trickReady = Math.max(0, this.trickReady - dt);
      if (g > -1e8 && this.y <= g && py > g - 1.3) {
        const iv = this.vy;
        this.y = g;
        this.grounded = true;
        this.gvy = 0;
        this.vy = 0;
        const wasHop = this.hop && this.airT < 0.5;
        this.hop = false;
        this.gliding = false;
        this.squish = clamp(-iv * 0.028, 0, 0.42);
        if (!wasHop || iv < -7) this.emit("land", { vy: iv });
        if (this.trick) {
          this.trick = 0;
          this.boost(0.8, 1.32, "trick");
        }
        this.airT = 0;
      } else if (this.y < q.kill) {
        this.startRescue();
        return;
      }
    } else this.airT = 0;

    // ---- 加速板 ----
    const pad = this.grounded ? this.course.padAt(q) : null;
    if (pad && pad.kind === "boost") {
      if (this.pad !== pad) this.boost(1.05, 1.38, "pad");
      this.pad = pad;
      this.boostT = Math.max(this.boostT, 0.7);
    } else this.pad = null;

    this.trackProgress();
    if (this.grounded && !q.void && q.onRoad) this.lastSafe = q.s;

    // ---- 見た目用のゆれ ----
    this.glideAnim = damp(this.glideAnim, this.gliding ? 1 : 0, 9, dt);
    this.lean = damp(this.lean, (this.drifting ? this.drifting * (0.55 + 0.35 * this.steer * this.drifting) : this.steer * 0.55) * clamp(r, 0, 1), 9, dt);
    this.squish = damp(this.squish, 0, 9, dt);
    const slopeP = this.grounded ? q.sy * Math.cos(wrapAngle(this.yaw - Math.atan2(q.hx, q.hz))) + (q.ramp ? (q.ramp.h * q.ramp.curve * Math.pow(q.ramp.t, q.ramp.curve - 1)) / q.ramp.len : 0) : clamp(this.vy * 0.035, -0.4, 0.4);
    this.pitch = damp(this.pitch, slopeP, this.grounded ? 16 : 5, dt);
    this.roll = damp(this.roll, this.grounded ? q.sl * Math.cos(wrapAngle(this.yaw - Math.atan2(q.hx, q.hz))) : 0, 10, dt);
    this.wheel += this.v * dt * 2.3;
    // 逆走
    const along = Math.sin(this.yaw) * q.hx + Math.cos(this.yaw) * q.hz;
    this.wrongT = along < -0.35 && this.v > 3 ? this.wrongT + dt : Math.max(0, this.wrongT - dt * 3);
  }
  doTrick() {
    this.trick = 1;
    this.trickAnim = 0.6;
    this.trickKind = Math.floor(rnd() * 3);
    this.trickReady = 0;
    this.emit("trick");
  }
  wall(q, pen, dt) {
    const sg = q.d > 0 ? 1 : -1;
    const nx = -q.hz * sg, nz = q.hx * sg;
    this.x -= nx * pen;
    this.z -= nz * pen;
    this.bounce(nx, nz, 0.34, dt);
    q.d -= pen * sg;
    this.course.fill(q);
  }
  // かんたん操作のとき、落ちるはしで内がわへ押しもどす風
  wind(q, pen, dt) {
    const sg = q.d > 0 ? 1 : -1, nx = -q.hz * sg, nz = q.hx * sg, w = clamp(pen, 0, 1);
    if (pen > 1.2) {
      const m = Math.min(pen - 1.2, 16 * dt);
      this.x -= nx * m;
      this.z -= nz * m;
      q.d -= m * sg;
      this.course.fill(q);
    }
    let vx = Math.sin(this.dir) * this.v + this.kx, vz = Math.cos(this.dir) * this.v + this.kz;
    const vn = vx * nx + vz * nz;
    if (vn <= 0) return;
    if (vn > 4 && this.wallT <= 0 && !this.gliding) this.emit("wind", { nx, nz });
    this.wallT = 0.25;
    vx -= vn * nx * w;
    vz -= vn * nz * w;
    this.kx = this.kz = 0;
    if (this.v > 0) {
      const nd = Math.atan2(vx, vz);
      this.v = Math.hypot(vx, vz);
      this.yaw = wrapAngle(this.yaw + wrapAngle(nd - this.dir) * 0.8);
      this.dir = nd;
    }
  }
  // 法線 n（相手側へ向く）にぶつかって跳ね返る
  bounce(nx, nz, e, dt = 0.016) {
    let vx = Math.sin(this.dir) * this.v + this.kx, vz = Math.cos(this.dir) * this.v + this.kz;
    const vn = vx * nx + vz * nz;
    if (vn <= 0) return 0;
    vx -= (1 + e) * vn * nx;
    vz -= (1 + e) * vn * nz;
    this.kx = this.kz = 0;
    const sp0 = Math.max(1, Math.abs(this.v));
    const sev = clamp(vn / sp0, 0, 1);
    let nv = Math.hypot(vx, vz) * (1 - 0.32 * sev * sev) - 1.2 * dt;
    let nd = Math.atan2(vx, vz);
    if (Math.abs(wrapAngle(nd - this.yaw)) > Math.PI / 2) {
      this.v = -Math.min(nv, 9) * 0.55;
      this.dir = this.yaw;
    } else {
      this.v = Math.max(0, nv);
      this.dir = nd;
      this.yaw = wrapAngle(this.yaw + wrapAngle(nd - this.yaw) * (0.2 + 0.5 * sev));
    }
    if (vn > 5) {
      if (this.wallT <= 0) this.emit("wall", { vn, nx, nz });
      this.wallT = 0.25;
      if (vn > 11 && this.drifting) this.cancelDrift();
    } else if (vn > 0.8) this.scrape = 0.1;
    return vn;
  }
  staticHits() {
    const list = this.course.colliders;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o.off) continue;
      const dx = o.x - this.x, dz = o.z - this.z;
      const rr = o.r + RADIUS * 0.9;
      if (dx > rr || dx < -rr || dz > rr || dz < -rr) continue;
      const d2 = dx * dx + dz * dz;
      if (d2 >= rr * rr) continue;
      if (this.y > (o.y ?? 0) + (o.h ?? 3) || this.y < (o.y ?? 0) - 2) continue;
      const d = Math.sqrt(d2) || 1e-3;
      const nx = dx / d, nz = dz / d;
      if (o.onHit && o.onHit(this, nx, nz) === false) continue;
      this.x -= nx * (rr - d);
      this.z -= nz * (rr - d);
      this.bounce(nx, nz, 0.45);
    }
  }
}

// カート同士のぶつかり
export function collideKarts(a, b) {
  if (a.rescueT > 0 || b.rescueT > 0) return false;
  const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y;
  if (Math.abs(dy) > 1.7) return false;
  const ra = a.daruma > 0 ? 1.7 : a.dragon > 0 ? 2.2 : RADIUS, rb = b.daruma > 0 ? 1.7 : b.dragon > 0 ? 2.2 : RADIUS;
  const R = ra + rb;
  const d2 = dx * dx + dz * dz;
  if (d2 >= R * R) return false;
  const d = Math.sqrt(d2) || 1e-3;
  const nx = dx / d, nz = dz / d;
  if (a.invincible !== b.invincible) {
    const w = a.invincible ? a : b, l = a.invincible ? b : a;
    l.hit("tumble", w);
    const s = a.invincible ? 1 : -1;
    l.x += nx * s * (R - d);
    l.z += nz * s * (R - d);
    return true;
  }
  const ma = a.c.mass * (a.invincible ? 4 : 1), mb = b.c.mass * (b.invincible ? 4 : 1);
  const t = mb / (ma + mb);
  const pen = R - d;
  a.x -= nx * pen * t;
  a.z -= nz * pen * t;
  b.x += nx * pen * (1 - t);
  b.z += nz * pen * (1 - t);
  const va = [Math.sin(a.dir) * a.v + a.kx, Math.cos(a.dir) * a.v + a.kz];
  const vb = [Math.sin(b.dir) * b.v + b.kx, Math.cos(b.dir) * b.v + b.kz];
  const rel = (va[0] - vb[0]) * nx + (va[1] - vb[1]) * nz;
  if (rel < 0) return false;
  const j = rel * 0.75 + 2.6;
  a.kx -= nx * j * t * 1.25;
  a.kz -= nz * j * t * 1.25;
  b.kx += nx * j * (1 - t) * 1.25;
  b.kz += nz * j * (1 - t) * 1.25;
  if (a.bumpT <= 0 && b.bumpT <= 0) {
    a.emit("bump", { j, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: a.y + 0.6 });
  }
  a.bumpT = b.bumpT = 0.25;
  return true;
}
export { lerp, mod };
