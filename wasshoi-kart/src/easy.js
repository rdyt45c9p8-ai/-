// かんたん操作。遊ぶ人は左右をおすだけで、道なりのハンドル、ドリフト、減速、脱出はここが受けもつ
import { clamp, wrapAngle, mod, sign, lerp } from "./util.js";
import { SURF } from "./path.js";

export class EasyDriver {
  constructor(kart) {
    this.k = kart;
    this.inp = { steer: 0, acc: true, brk: false, drift: false };
    this.path = null;
    this.lane = 0; // 走りたい位置（道の真ん中から右へ何メートルか）
    this.side = 0; // おしている向き
    this.held = 0;
    this.off = 9;
    this.take = null; // 入ろうとしている分かれ道
    this.driftT = 0;
    this.noDrift = 0;
    this.stuck = this.stuckN = this.rev = 0;
    this.f = {};
    this.g = {};
    this.m = {};
    this.mq = {};
  }
  // x: 左右（-1〜1）
  think(dt, race, x) {
    const k = this.k, S = k.c, inp = this.inp;
    const course = k.course, main = course.main, v = Math.max(7, k.v);
    let q = k.q, p = q.path;
    // わき道へうっかり入りかけただけなら、本道を走っているものとして考える
    if (p.id && this.take !== p) {
      const m = main.project(k.x, k.z, main.near(Math.floor(q.prog / main.ds)), this.m);
      if (q.s < 30 && Math.abs(m.d) < main.hw[main.near(m.i ?? 0)] + 2.5) {
        q = Object.assign(this.mq, { s: m.s, d: m.d, hx: m.hx, hz: m.hz, surf: q.surf });
        p = main;
      } else this.take = p;
    }
    inp.acc = true;
    inp.brk = false;
    const sd = Math.abs(x) > 0.25 ? sign(x) : 0;
    if (sd !== this.side) {
      this.side = sd;
      this.held = 0;
    }
    this.held += dt;
    this.off = sd ? 0 : this.off + dt;
    const look = clamp(5 + v * 0.4, 7, 22) * (q.surf === SURF.ice ? 1.25 : 1);

    // ---- 走る位置を決める ----
    const latV = k.v * (Math.cos(k.dir) * q.hx - Math.sin(k.dir) * q.hz);
    if (this.path !== p) {
      this.path = p;
      this.lane = q.d;
    }
    if (sd) this.lane = q.d + latV * 0.14;
    else {
      // 何もおさないと、カーブで少しずつ外へふくらむ
      const c = this.curv(p, q.s, 0, 9);
      this.lane -= sign(c) * clamp(Math.abs(c) * 42 - 0.55, 0, 1) * 2.4 * dt;
      // すぐ近くを通るカプセルやこんぺいとうには、少しだけ寄る
      const at = this.off > 0.25 ? race?.pickups?.attract(k, p, q.s, look, look + 24, this.lane) ?? null : null;
      if (at !== null && Math.abs(at - this.lane) < 2.7) this.lane += clamp(at - this.lane, -2.6 * dt, 2.6 * dt);
    }
    const goal = sd ? q.d + x * (4.5 + v * 0.17) : this.lane;

    // ---- 分かれ道。そちらへおしながら加速していれば入る ----
    if (p.id === 0) {
      if (this.take) {
        // 入り口をすぎても、しばらくは道が重なっているので、わき道をねらい続ける
        const rel = mod(this.take.s0 - q.s, main.L);
        if ((rel > 60 && rel < main.L - 45) || sd === -this.takeD?.side) this.take = null;
      }
      if (!this.take && sd) for (const b of course.branches) {
        const rel = mod(b.s0 - q.s, main.L);
        if (rel > 36 || rel < 3) continue;
        const e = this.entry(b, main);
        if (e.side === sd && (!b.needBoost || k.boostT > 0.35 || k.invincible)) {
          this.take = b;
          this.takeD = e;
        }
      }
    }
    let t;
    if (this.take && p.id === 0) {
      const rel = mod(this.take.s0 - q.s + main.L / 2, main.L) - main.L / 2;
      t = rel < look ? this.take.frame(look - rel, 0, this.f) : main.frame(q.s + look, this.takeD.d, this.f);
    } else if (p.id && q.s + look > p.L - 1) t = this.at(main, p.s1 + (q.s + look - p.L), goal);
    else t = this.at(p, q.s + look, goal);

    // ---- そこへ向かうハンドル ----
    const dx = t.x - k.x, dz = t.z - k.z, dist = Math.max(3, Math.hypot(dx, dz));
    const ref = k.drifting ? k.dir : k.dir + wrapAngle(k.yaw - k.dir) * 0.5;
    const err = wrapAngle(Math.atan2(dx, dz) - ref);
    let need = (-2 * v * Math.sin(clamp(err, -1.5, 1.5))) / dist;
    if (Math.abs(err) > 1.5) need = -sign(err) * 3;
    const cap = S.turn * lerp(1.1, 0.86, clamp(v / S.v, 0, 1));
    const cn = p.cornerAt(q.s, 6, 9);
    this.noDrift = Math.max(0, this.noDrift - dt);
    if (!k.drifting) {
      inp.steer = clamp(need / cap, -1, 1);
      // カーブの向きへおしていると、ドリフトが始まる
      const push = cn && sd === cn.dir && this.held > 0.08;
      const save = cn && need * cn.dir > cap * 1.12 && k.v > S.v; // 速すぎて曲がりきれないとき
      if (inp.drift) {
        this.driftT += dt;
        if (this.driftT > 0.55 || !cn) {
          inp.drift = false;
          this.noDrift = 0.4;
        } else inp.steer = cn.dir * Math.max(0.5, Math.abs(inp.steer));
      } else if ((push || save) && !this.rampAhead(p, q.s, 3 + k.v * 0.8) && k.grounded && this.noDrift <= 0 && k.stickT <= 0 && k.v > S.v * 0.6 && need * cn.dir > -0.35) {
        inp.drift = true;
        this.driftT = 0;
        this.save = !push;
      }
    } else {
      this.driftT += dt;
      const rf = clamp(k.v / S.v, 0.55, 1.12);
      inp.steer = clamp((need * k.drifting) / (S.drift * rf) / 0.74 - 1.03 / 0.74, -1, 1) * k.drifting;
      inp.drift = true;
      if (sd === k.drifting) this.save = false;
      const over = !cn || cn.dir !== k.drifting;
      const let_go = this.save ? need * k.drifting < cap * 0.55 : sd !== k.drifting && (this.off > 0.14 || sd !== 0);
      if ((over && this.driftT > 0.3) || let_go || need * k.drifting < -0.35) {
        inp.drift = false;
        this.noDrift = 0.35;
      }
    }

    // ---- 曲がりきれない速さなら、ひかえめに走る ----
    const mc = Math.max(1e-3, Math.abs(this.maxCurv(p, q.s, 3, 7 + k.v * 0.42)));
    const lim = (k.drifting || inp.drift ? S.drift * 1.85 : S.turn * 0.95) / mc;
    if (k.boostT <= 0 && k.v > lim) {
      inp.acc = false;
      if (k.v > lim * 1.3) inp.brk = !k.drifting;
    }
    // 外へ飛び出しそうなら、ハンドルを内がわへ切ってアクセルをゆるめる
    if (k.grounded && !this.take) {
      const d1 = q.d + latV * 0.42, i1 = p.near(Math.floor(p.wrapS(q.s + k.v * 0.3) / p.ds)), fall = (d1 > 0 ? p.edR : p.edL)[i1] === "fall";
      const ov = Math.abs(d1) - p.hw[i1] + (fall ? 0.9 : -0.6);
      if (ov > 0 && latV * d1 > 0) {
        inp.steer = -sign(d1);
        if (k.drifting === sign(d1)) inp.drift = false;
        if (k.boostT <= 0) {
          inp.acc = false;
          inp.brk = ov > 1.2 && !k.drifting && k.v > S.v * 0.55;
        }
      }
    }
    if (Math.abs(err) > 1.2 && !k.drifting) {
      inp.acc = k.v < 9;
      inp.brk = k.v > 12;
    }

    // ---- ふみきりでは電車を待つ ----
    let wait = false;
    const stops = race?.world?.stops;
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

    // ---- ジャンプ技は自動 ----
    if (k.trickReady > 0 && !k.trick && !k.grounded) inp.drift = !k.driftBtn;

    // ---- はまったら下がって向きを直す ----
    if (wait) this.stuck = 0;
    else if (k.v < 2.5 && !k.busy && race?.state === "race") this.stuck += dt;
    else this.stuck = Math.max(0, this.stuck - dt * 2);
    if (this.rev > 0) {
      this.rev -= dt;
      inp.acc = false;
      inp.brk = true;
      inp.drift = false;
      inp.steer = -inp.steer;
    } else if (this.stuck > 0.7) {
      this.rev = 0.8;
      this.stuck = 0;
      if (++this.stuckN > 3) {
        this.stuckN = 0;
        k.startRescue();
      }
    } else if (k.v > 12) this.stuckN = 0;
    return inp;
  }
  // 道のはしを守って、道のり s・横 d の場所を返す
  at(p, s, d) {
    s = p.wrapS(s);
    const i = p.near(Math.floor(s / p.ds)), c = p.curv[i];
    // カーブの外がわは、ふくらむ分だけ手前で止める。落ちる所はもっと手前
    const room = (e, sg) => Math.max(0.4, p.hw[i] - (e[i] === "fall" ? 2.6 : 1.6) - clamp(-c * sg * 48, 0, 1) * (e[i] === "fall" ? 2.2 : 1.3));
    return p.frame(s, clamp(d, -room(p.edL, -1), room(p.edR, 1)), this.f);
  }
  // ジャンプ台の手前では、はねて飛びこえてしまわないようにする
  rampAhead(p, s, len) {
    for (let d = 0; d <= len; d += p.ds) if (p.rampAt[p.near(Math.floor(p.wrapS(s + d) / p.ds))]) return true;
    return false;
  }
  entry(b, main) {
    if (!b.entry) {
      const f = b.frame(0, 0, this.g), m = main.project(f.x, f.z, main.near(Math.floor(b.s0 / main.ds)), {});
      b.entry = { d: m.d, side: sign(m.d) };
    }
    return b.entry;
  }
  curv(p, s, a, b) {
    let c = 0, n = 0;
    for (let d = a; d <= b; d += 3) {
      c += p.curv[p.near(Math.floor((s + d) / p.ds))];
      n++;
    }
    return c / n;
  }
  maxCurv(p, s, a, b) {
    let c = 0;
    for (let d = a; d <= b; d += 3) {
      const x = p.curv[p.near(Math.floor((s + d) / p.ds))];
      if (Math.abs(x) > Math.abs(c)) c = x;
    }
    return c;
  }
}
