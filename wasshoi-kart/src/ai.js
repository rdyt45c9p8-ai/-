// CPUの運転。人と同じ操作（ハンドル、ドリフト、アイテム）だけで走る
import { clamp, wrapAngle, mod, sign, lerp } from "./util.js";
import { SURF } from "./path.js";

export class Driver {
  constructor(kart, skill, rng) {
    this.k = kart;
    this.skill = skill;
    this.rng = rng;
    this.inp = { steer: 0, acc: true, brk: false, drift: false, item: false, back: false };
    this.lane = rng.range(-0.7, 0.7);
    this.laneGoal = this.lane;
    this.laneT = 0;
    this.pick = new Map();
    this.driftT = 0;
    this.noDrift = 0;
    this.stuck = 0;
    this.rev = 0;
    this.avoid = 0;
    this.itemT = rng.range(1.5, 5);
    this.t0 = {};
    this.t1 = {};
  }
  think(dt, race) {
    const k = this.k, q = k.q, inp = this.inp;
    const S = k.c;
    const v = Math.max(7, k.v);
    inp.acc = true;
    inp.brk = false;
    // 走る位置のゆらぎ
    this.laneT -= dt;
    if (this.laneT <= 0) {
      this.laneT = this.rng.range(1.6, 4.2);
      this.laneGoal = this.rng.range(-1, 1) * lerp(0.8, 0.32, this.skill);
    }
    this.lane += (this.laneGoal - this.lane) * Math.min(1, dt * 1.2);

    const course = k.course, main = course.main;
    const look = clamp(5 + v * 0.4, 7, 22) * (q.surf === SURF.ice ? 1.25 : 1);
    const p = q.path;
    let tgt;
    if (p.id === 0) {
      // 分かれ道へ入るか決める
      let br = null;
      for (const b of course.branches) {
        const rel = mod(b.s0 - q.s, main.L);
        if (rel < 46) {
          if (!this.pick.has(b)) {
            const can = !b.needBoost || k.boostT > 0.5 || (k.item && k.item.id === "chili");
            this.pick.set(b, can && this.rng() < b.aiRate);
          }
          if (this.pick.get(b)) br = [b, rel];
        } else if (rel > 60 && rel < main.L - 30) this.pick.delete(b);
      }
      if (br && br[1] < look) tgt = br[0].frame(look - br[1], 0, this.t0);
      else if (br && br[1] < 40) {
        const f0 = br[0].frame(0, 0, this.t1);
        const m = main.project(f0.x, f0.z, main.near(Math.floor(br[0].s0 / main.ds)), this.t0);
        tgt = main.frame(q.s + look, m.d, this.t0);
      } else tgt = this.lineAt(main, q.s + look, race, look);
    } else if (q.s + look > p.L - 1) {
      tgt = this.lineAt(main, p.s1 + (q.s + look - p.L), race, look);
    } else tgt = this.lineAt(p, q.s + look, race, look);

    const dx = tgt.x - k.x, dz = tgt.z - k.z;
    const dist = Math.max(3, Math.hypot(dx, dz));
    const want = Math.atan2(dx, dz);
    const ref = k.drifting ? k.dir : k.dir + wrapAngle(k.yaw - k.dir) * 0.5;
    const err = wrapAngle(want - ref);
    let need = (-2 * v * Math.sin(clamp(err, -1.5, 1.5))) / dist;
    if (Math.abs(err) > 1.5) need = -sign(err) * 3;

    // この先の曲がり具合
    const kAhead = this.curvAt(p, q.s, 5, 20);
    const nd = kAhead * v;
    this.noDrift = Math.max(0, this.noDrift - dt);
    // この角でドリフトするか（上手いCPUほどよく使う）
    const cn = p.cornerAt(q.s, 5, 7);
    if (cn !== this.corner) {
      this.corner = cn;
      this.useDrift = !!cn && this.rng() < 0.3 + 0.75 * this.skill;
    }
    if (!k.drifting) {
      const cap = S.turn * lerp(1.1, 0.86, clamp(v / S.v, 0, 1));
      inp.steer = clamp(need / cap, -1, 1);
      const wantDrift = cn && this.useDrift && need * cn.dir > -0.05 && k.v > S.v * 0.62 && this.noDrift <= 0 && k.stickT <= 0;
      if (wantDrift && k.grounded && !inp.drift) {
        inp.drift = true;
        this.driftT = 0;
      } else if (inp.drift) {
        this.driftT += dt;
        if (this.driftT > 0.55) {
          inp.drift = false;
          this.noDrift = 0.5;
        }
        inp.steer = (cn ? cn.dir : sign(need)) * Math.max(0.5, Math.abs(inp.steer));
      }
    } else {
      this.driftT += dt;
      const rf = clamp(k.v / S.v, 0.55, 1.12);
      const inward = (need * k.drifting) / (S.drift * rf) / 0.74 - 1.03 / 0.74;
      inp.steer = clamp(inward, -1, 1) * k.drifting;
      inp.drift = true;
      const out = !cn || cn.dir !== k.drifting;
      if ((out && this.driftT > 0.3) || need * k.drifting < -0.3) {
        inp.drift = false;
        this.noDrift = 0.35;
      }
    }
    // 曲がりきれない速さならアクセルをゆるめる
    const lim = (S.drift * 1.85) / Math.max(1e-3, Math.abs(this.maxCurv(p, q.s, 4, 16)));
    if (k.v > lim * 1.12 && k.boostT <= 0) {
      inp.acc = false;
      if (k.v > lim * 1.4) inp.brk = !k.drifting;
    }
    if (Math.abs(err) > 1.2) {
      inp.acc = k.v < 9;
      inp.brk = k.v > 12;
    }
    // ふみきりでは電車が行くまで待つ
    let wait = false;
    const stops = race.world?.stops;
    if (stops?.length && p.id === 0 && !k.invincible) for (const s of stops) {
      const r = mod(s - q.s, main.L);
      if (r < 5 + k.v * 1.15 && r > 1.5) {
        wait = true;
        if (k.boostT > 0 && r < k.v * 0.45) continue;
        inp.acc = k.v < (r - 5) * 0.9;
        inp.brk = k.v > Math.max(1.2, (r - 4) * 1.2);
        inp.drift = false;
      }
    }
    // はまったとき
    if (wait) this.stuck = 0;
    else if (k.v < 2.5 && !k.busy && race.state === "race") this.stuck += dt;
    else this.stuck = Math.max(0, this.stuck - dt * 2);
    if (this.rev > 0) {
      this.rev -= dt;
      inp.acc = false;
      inp.brk = true;
      inp.drift = false;
      inp.steer = -inp.steer;
    } else if (this.stuck > 1.1) {
      this.rev = 0.9;
      this.stuck = 0;
      this.stuckN = (this.stuckN ?? 0) + 1;
      if (this.stuckN > 3) {
        this.stuckN = 0;
        k.startRescue();
      }
    } else if (k.v > 12) this.stuckN = 0;
    if (!k.grounded && !k.hop && !k.drifting) inp.drift = false;
    return inp;
  }
  curvAt(p, s, a, b) {
    let c = 0, n = 0;
    for (let d = a; d <= b; d += 3) {
      const i = p.near(Math.floor((s + d) / p.ds));
      c += p.curv[i];
      n++;
    }
    return c / n;
  }
  maxCurv(p, s, a, b) {
    let c = 0;
    for (let d = a; d <= b; d += 3) {
      const i = p.near(Math.floor((s + d) / p.ds));
      if (Math.abs(p.curv[i]) > Math.abs(c)) c = p.curv[i];
    }
    return c;
  }
  lineAt(p, s, race, look) {
    s = p.wrapS(s);
    const i = p.near(Math.floor(s / p.ds));
    const hw = p.hw[i];
    const room = Math.max(0.4, hw - 1.7);
    let d = p.line[i] * lerp(0.7, 1, this.skill) + this.lane * room * 0.55;
    const k = this.k;
    // アイテムとこんぺいとうを取りに行く
    if (race.pickups && !k.invincible) {
      const g = race.pickups.attract(k, p, k.q.s, 9, 42, d);
      if (g !== null) d = lerp(d, g, 0.85);
    }
    // 罠や障害物、前のカートをよける
    const push = race.avoid ? race.avoid(k, p, k.q.s, d, look, this.skill) : 0;
    this.avoid = lerp(this.avoid, push, 0.18);
    d = clamp(d + this.avoid, -room, room);
    return p.frame(s, d, this.t0);
  }
}
