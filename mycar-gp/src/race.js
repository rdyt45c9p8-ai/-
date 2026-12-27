// レースの進行。スタート、周回、順位、ぶつかり、ゴール
import { clamp, damp, makeRng, mod, wrapAngle } from "./util.js";
import { Car, collide } from "./car/physics.js";
import { Driver, speedPlan, lapEstimate } from "./ai.js";
import { Assist } from "./assist.js";

export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
export const LEVELS = [
  { id: 0, name: "やさしい", k: 1.075, spread: 0.05 },
  { id: 1, name: "ふつう", k: 1.03, spread: 0.035 },
  { id: 2, name: "つよい", k: 0.995, spread: 0.022 },
];
const DT = 1 / 120, NOINP = { steer: 0, thr: 0, brk: 0 };

export class Race {
  // entries: [{ info, dims, human: 0か1（人）または-1, name }]。並び順がスタートの順番
  constructor({ course, entries, laps, mode = "race", easy = [true, true], manual = [false, false], level = 1, seed = 1 }) {
    this.course = course;
    this.p = course.main;
    this.laps = laps;
    this.mode = mode; // race / ta / demo
    this.rng = makeRng(seed);
    this.t = 0;
    this.time = 0;
    this.state = "grid";
    this.ev = []; // 音や演出のための出来事
    this.acc = 0;
    const L = course.L, R = this.rng;
    this.racers = entries.map((e, i) => {
      const car = new Car(e.info, e.dims, course);
      const row = mode === "ta" ? 1 : i;
      const s = -7 - row * 8.2, d = mode === "ta" ? 0 : (i % 2 ? 1 : -1) * Math.min(3.4, this.p.hw[0] * 0.45);
      car.reset(mod(s, L), d);
      const r = { id: i, car, info: e.info, name: e.name ?? e.info.name, human: e.human ?? -1, lap: 0, total: s, prev: car.q.s, laps: [], lapT: 0, best: 0, rank: i, done: false, finish: 0, wrong: 0, off: 0, ghostT: 0, draft: 0 };
      car.manual = r.human >= 0 && !easy[r.human] && !!manual[r.human];
      r.plan = speedPlan(this.p, car);
      r.est = lapEstimate(this.p, car, r.plan);
      r.driver = new Driver(car, r.plan, { skill: 0.94, side: (R() - 0.5) * 1.1, seed: i + 1 + Math.floor(R() * 50) });
      if (r.human >= 0) r.assist = new Assist(car, r.plan, easy[r.human]);
      return r;
    });
    this.humans = this.racers.filter((r) => r.human >= 0).sort((a, b) => a.human - b.human);
    // CPUの速さを、人の車に合わせて決める。どの車を選んでも勝負になる
    const lv = LEVELS[level] ?? LEVELS[1], me = this.humans[0], cpu = this.racers.filter((r) => r.human < 0);
    // かんたん操作のときは、その操作で走れる速さをもとにする
    const base = me ? (me.assist.easy ? lapEstimate(this.p, me.car, me.assist.profile()) * 1.004 : me.est) : 0;
    this.base = base;
    const order = cpu.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    cpu.forEach((r, i) => {
      const f = cpu.length > 1 ? order[i] / (cpu.length - 1) : 0.5;
      r.goal = me ? base * (lv.k + (f - 0.4) * lv.spread) : r.est * 1.05;
      this.setPace(r, r.goal);
    });
    this.order = [...this.racers];
    this.rankT = 0;
    this.finished = 0;
    this.lamps = 0;
  }
  // 1周の目標の時間に合うように、速さの割合と力を決める
  setPace(r, goal) {
    const k = clamp(r.est / goal, 0.7, 1.12);
    r.driver.skill = clamp(k * 0.985, 0.72, 0.985);
    r.car.boost = clamp(1 + (k - 0.97) * 2.2, 0.72, 1.25);
    r.car.muK = clamp(1 + (k - 0.985) * 1.3, 1, 1.14);
    r.base = r.driver.skill;
  }
  start() {
    this.state = "count";
    this.t = 0;
    this.lamps = 0;
  }
  // inputs: 人ごとの操作
  step(dt, inputs = []) {
    this.t += dt;
    if (this.state === "count") {
      // 赤いランプが1つずつつき、全部消えたらスタート
      const n = Math.min(5, Math.floor((this.t - 0.5) / 0.75) + 1);
      if (n > this.lamps) {
        this.lamps = n;
        this.ev.push({ k: "lamp", n });
      }
      if (this.t > 0.5 + 5 * 0.75 + 0.55) {
        this.state = "go";
        this.lamps = 0;
        this.t = 0;
        this.time = 0;
        this.ev.push({ k: "go" });
      }
      for (const r of this.racers) r.car.rev(dt, r.human >= 0 ? (r.assist.easy ? 0.35 + 0.3 * Math.sin(this.t * 5) : inputs[r.human]?.thr ?? 0) : 0.3 + 0.3 * Math.sin(this.t * 4 + r.id * 1.7));
      if (this.state === "count") return;
    }
    if (this.state === "grid") return;
    // ---- 運転 ----
    for (const r of this.racers) {
      const c = r.car;
      r.hand = r.human >= 0 && !r.done && !r.auto;
      if (r.hand) r.assist.look();
      else {
        c.yawT = null;
        r.cmd = r.driver.update(dt, this.racers);
        if (r.done) {
          // ゴールしたあとは、ゆっくり流す
          const v = Math.min(r.driver.at(r.plan.v, c.q.s) * 0.72, 34);
          if (c.u > v) {
            r.cmd.thr = 0;
            r.cmd.brk = Math.max(r.cmd.brk, clamp((c.u - v) * 0.04, 0, 0.4));
          }
        }
      }
      // CPUは人の車との差で、少しだけ速さが変わる
      if (r.human < 0 && this.humans.length && this.mode === "race") {
        const me = this.humans[0], gap = r.total - me.total;
        r.driver.pace = damp(r.driver.pace, me.done ? 1 : clamp(1 - gap / 5200, 0.965, 1.025), 0.5, dt);
      }
    }
    this.draft(dt);
    // ---- 計算 ----
    this.acc += dt;
    let n = 0;
    while (this.acc >= DT * 0.5 && n < 12) {
      const h = Math.min(DT, this.acc);
      this.acc -= h;
      n++;
      for (const r of this.racers) {
        if (r.hand) {
          const inp = inputs[r.human] ?? NOINP;
          r.cmd = r.assist.update(h, inp);
          if (n > 1) r.cmd.up = r.cmd.down = false;
        }
        r.car.step(h, r.cmd);
        r.cmd.up = r.cmd.down = false;
      }
      const R = this.racers;
      for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
        if (R[i].ghostT > 0 || R[j].ghostT > 0) continue;
        const v = collide(R[i].car, R[j].car);
        if (v > 1.2) this.ev.push({ k: "bump", a: R[i], b: R[j], v });
      }
    }
    if (this.acc > 0.1) this.acc = 0;
    this.time += dt;
    for (const r of this.racers) this.track(r, dt);
    this.ranks(dt);
  }
  // 前の車のうしろは、風が弱い
  draft(dt) {
    const L = this.course.L;
    for (const r of this.racers) {
      const c = r.car;
      let d = 0;
      if (c.u > 18) for (const e of this.racers) {
        if (e === r) continue;
        const k = e.car, g = mod(k.q.s - c.q.s, L);
        if (g < 4 || g > 48 || k.u < 14) continue;
        const o = Math.abs(k.q.d - c.q.d);
        d = Math.max(d, clamp(1.35 - o / 1.6, 0, 1) * clamp(1.25 - g / 44, 0, 1));
      }
      c.draft = damp(c.draft, d, d > c.draft ? 2.2 : 1.6, dt);
    }
  }
  track(r, dt) {
    const c = r.car, L = this.course.L;
    r.total += c.progress(r.prev, c.q.s);
    r.prev = c.q.s;
    r.ghostT = Math.max(0, r.ghostT - dt);
    if (!r.done) r.lapT += dt;
    const lap = Math.floor(r.total / L);
    if (lap > r.lap) {
      // 線をこえた瞬間の時間に直す
      const over = (r.total - lap * L) / Math.max(8, c.u);
      if (!r.done) {
        const t = r.lapT - over;
        if (r.lap >= 0) {
          r.laps.push(t);
          if (!r.best || t < r.best) {
            r.best = t;
            if (r.laps.length > 1) this.ev.push({ k: "best", r, t });
          }
        }
        r.lapT = over;
        this.ev.push({ k: "lap", r, n: lap, t });
        if (lap >= this.laps && this.mode !== "demo") {
          r.done = true;
          r.finish = this.time - over;
          this.finished++;
          this.ev.push({ k: "finish", r, n: this.finished });
          r.auto = true;
        }
      }
      r.lap = lap;
    }
    // 逆走
    const bad = c.u * (Math.sin(c.yaw) * c.q.hx + Math.cos(c.yaw) * c.q.hz) < -2.5;
    r.wrong = bad ? r.wrong + dt : 0;
    // 動けなくなったら、道のまんなかへもどす
    const far = Math.abs(c.q.d) > c.q.lim + 3;
    r.off = far || (r.driver.tries ?? 0) > 2 ? r.off + dt : 0;
    if (r.off > 0.6 || Number.isNaN(c.x)) this.rescue(r);
  }
  rescue(r) {
    const c = r.car, s = Number.isNaN(c.x) ? 0 : c.q.s, keep = { total: r.total };
    const d = clamp(r.driver.at(this.p.line, s), -3, 3);
    c.reset(s, d);
    r.prev = c.q.s;
    r.total = keep.total;
    r.off = 0;
    r.driver.tries = 0;
    r.driver.stuck = r.driver.back = 0;
    r.ghostT = 2.2;
    this.ev.push({ k: "rescue", r });
  }
  ranks(dt) {
    this.order.sort((a, b) => (a.done && b.done ? a.finish - b.finish : a.done ? -1 : b.done ? 1 : b.total - a.total));
    this.order.forEach((r, i) => {
      if (r.rank !== i) {
        r.prevRank = r.rank;
        r.rank = i;
      }
    });
    void dt;
    if (this.state === "go" && this.humans.length && this.humans.every((r) => r.done)) {
      this.state = "over";
      this.t = 0;
    }
  }
  // 結果。まだ走っている車の時間は、残りの長さから見積もる
  results() {
    const L = this.course.L, need = this.laps * L;
    return this.racers
      .map((r) => ({ r, t: r.done ? r.finish : this.time + Math.max(0, need - r.total) / Math.max(14, (L / r.est) * 0.93), est: !r.done }))
      .sort((a, b) => a.t - b.t);
  }
  near(r, n = 3) {
    return this.racers.filter((e) => e !== r).map((e) => ({ e, d: (e.car.x - r.car.x) ** 2 + (e.car.z - r.car.z) ** 2 })).sort((a, b) => a.d - b.d).slice(0, n);
  }
}
export { wrapAngle };
