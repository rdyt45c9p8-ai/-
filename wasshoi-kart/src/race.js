// レースの進行。順位、周回、アイテム、CPU、音と見た目へのつなぎ
import * as THREE from "three";
import { Kart, CLASSES, collideKarts } from "./kart.js";
import { Driver } from "./ai.js";
import { EasyDriver } from "./easy.js";
import { gridSlot } from "./trackmesh.js";
import { RacerModel } from "./models.js";
import { Pickups } from "./pickups.js";
import { Items, Aura } from "./items.js";
import { rollItem } from "./itemdefs.js";
import { charById, kartById, totalStats } from "./characters.js";
import { SURF_PROPS } from "./path.js";
import { Geo } from "./geo.js";
import { toyMat, ghostMat } from "./materials.js";
import { makeRng, clamp, damp, mod, TAU, ease, wrapAngle, rnd } from "./util.js";
import { FIREWORK } from "./fx.js";

export const POINTS = [15, 12, 10, 9, 8, 7, 6, 5, 4, 3];
const COUNT = 3.9;
const NOSKID = new Set(["ice", "cloud", "shell", "belt"]);

let blobG, blobM = [];
const blobGeo = () => (blobG ??= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
// 足もとの丸い影（影を描かない設定のときは濃くする）
const blobMat = (dark) =>
  (blobM[+dark] ??= new THREE.ShaderMaterial({
    uniforms: { k: { value: dark ? 0.62 : 0.4 } },
    vertexShader: "varying vec2 v; void main(){ v = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float k; varying vec2 v; void main(){ float d = length(v) * 2.0; gl_FragColor = vec4(0.03, 0.03, 0.1, smoothstep(1.0, 0.25, d) * k); }",
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
  }));
let kiteG;
function kiteGeo() {
  if (kiteG) return kiteG;
  const g = new Geo();
  // 助けにくる大きな凧
  g.box(3.4, 4.2, 0.08, { p: [0, 0, 0], c: 0xfffaf0, c2: 0xffe7c0 });
  g.box(3.4, 0.7, 0.1, { p: [0, 1.6, 0], c: 0xe5352b });
  g.box(3.4, 0.7, 0.1, { p: [0, -1.6, 0], c: 0x1f6fd1 });
  g.disc(0.95, { p: [0, 0, 0.07], c: 0xe5352b, seg: 24 });
  g.disc(0.95, { p: [0, 0, -0.07], r: [0, Math.PI, 0], c: 0xe5352b, seg: 24 });
  for (const s of [-1, 1]) {
    g.sphere(0.16, { p: [s * 0.32, 0.12, -0.1], s: [1, 1.3, 0.3], c: 0xffffff, seg: 10 });
    g.sphere(0.08, { p: [s * 0.32, 0.1, -0.15], s: [1, 1.3, 0.3], c: 0x241a2e, seg: 8 });
    g.tube([[s * 1.2, -2.1, 0], [s * 1.5, -3.2, 0.3], [s * 1.0, -4.2, 0], [s * 1.4, -5.2, 0.3]], 0.12, { c: s > 0 ? 0xffc61a : 0xe5352b, seg: 14, radial: 5, s: [1, 1, 0.3] });
    g.tube([[s * 1.2, -1.2, 0.1], [s * 0.6, -3.0, 1.0], [s * 0.4, -4.4, 1.5]], 0.03, { c: 0x4a3a2a, seg: 6, radial: 4 });
  }
  g.cyl(0.05, 0.05, 4.6, { r: [0, 0, 0.68], c: 0xc99a5a, seg: 5, p: [0, 0, 0.05] });
  g.cyl(0.05, 0.05, 4.6, { r: [0, 0, -0.68], c: 0xc99a5a, seg: 5, p: [0, 0, 0.05] });
  return (kiteG = g.build());
}

export class Race {
  constructor(o) {
    this.o = o;
    this.world = o.world;
    this.course = o.world.course;
    this.scene = o.world.scene;
    this.fx = o.fx;
    this.audio = o.audio ?? null;
    this.mode = o.mode ?? "race"; // race, time, demo
    this.cls = CLASSES[o.cls ?? 1];
    this.laps = o.laps ?? 3;
    this.L = this.course.L;
    this.rng = makeRng(o.seed ?? (Math.random() * 1e9) | 0);
    this.hud = o.hud ?? (() => {});
    this.state = "ready";
    this.t = 0;
    this.cd = COUNT;
    this.fin = 0;
    this.time = 0;
    this.racers = o.entries.map((e, i) => this.makeRacer(e, i));
    this.order = [...this.racers];
    this.humans = this.racers.filter((r) => r.human >= 0).sort((a, b) => a.human - b.human);
    this.items = new Items(this);
    this.pickups = new Pickups(this.scene, this.course, { items: this.mode !== "time" && o.items !== false, fx: this.fx });
    this.pickups.onCap = (k) => this.gotCapsule(this.byKart(k));
    this.pickups.onCandy = (k) => {
      const r = this.byKart(k);
      if (r.human >= 0) this.sound("candy", k, 0.8, 1 + k.candy * 0.035);
    };
    if (this.mode === "time") for (const r of this.racers) r.kart.item = { id: "chili3", n: 3 };
    if (this.mode === "demo") {
      this.state = "race";
      this.cd = 0;
      // 走っている途中から始める
      this.racers.forEach((r, i) => {
        r.kart.reset(o.demoS ?? this.L * 0.3 - i * 9, (i % 3) * 3 - 3);
        r.kart.v = r.kart.c.v * 0.9;
        r.kart.total = r.kart.maxTotal = r.kart.q.prog;
      });
    }
    this.ghost = o.ghost ? this.makeGhost(o.ghost) : null;
    this.rec = this.mode === "time" ? [] : null;
    this.recT = 0;
    this.rank();
    for (const r of this.racers) this.pose(r, 0.016);
  }
  makeRacer(e, i) {
    const ch = charById(e.char), kt = kartById(e.kart ?? ch.kart);
    const kart = new Kart(this.course, totalStats(ch, kt), this.cls);
    const g = gridSlot(i);
    kart.reset(this.mode === "time" ? -8 : g.s, this.mode === "time" ? 0 : g.d);
    kart.human = (e.human ?? -1) >= 0;
    const model = new RacerModel(ch.id, kt.id);
    this.scene.add(model.root);
    const r = { i, e, ch, kt, kart, model, human: e.human ?? -1, skill: e.skill ?? 0.8, rival: !!e.rival, rank: i, lap: 1, lapT: [], lapS: 0, finished: false, time: 0, itemT: 0, roul: null, fire: 0, press: null, cheer: 0, aiUse: 2 + rnd() * 4, sm: 0 };
    r.driver = new Driver(kart, r.skill, makeRng((this.rng() * 1e9) | 0));
    r.aura = new Aura(this.scene, model.root);
    r.inp = { steer: 0, acc: false, brk: false, drift: false };
    const b = (r.blob = new THREE.Mesh(blobGeo(), blobMat(!!this.o.softShadow)));
    b.renderOrder = 2;
    b.userData.live = true;
    this.scene.add(b);
    return r;
  }
  byKart(k) {
    return this.racers.find((r) => r.kart === k);
  }
  start() {
    this.state = "count";
    this.cd = COUNT;
    this.lamp = 4;
  }
  // 音：近いほど大きい
  sound(name, src, vol = 1, rate = 1) {
    if (!this.audio || this.mode === "demo") return;
    const r = src instanceof Kart ? this.byKart(src) : null;
    if (r && r.human >= 0) return this.audio.play(name, { vol, rate });
    let best = 1e9, pan = 0;
    for (const h of this.humans) {
      const dx = src.x - h.kart.x, dz = src.z - h.kart.z, d = Math.hypot(dx, dz);
      if (d < best) {
        best = d;
        pan = clamp((-dx * Math.cos(h.kart.yaw) + dz * Math.sin(h.kart.yaw)) / 22, -0.8, 0.8);
      }
    }
    const k = clamp(1 - best / 75, 0, 1);
    if (k > 0.02) this.audio.play(name, { vol: vol * k * k * 0.75, rate, pan: this.humans.length > 1 ? 0 : pan });
  }
  shakeAll(p, k) {
    for (const h of this.humans) {
      const d = Math.hypot(p.x - h.kart.x, p.z - h.kart.z);
      if (d < 60) this.hud("shake", h, { k: k * (1 - d / 60) });
    }
  }
  warn(r, text) {
    this.hud("warn", r, { text });
  }
  ahead(r) {
    return r.rank > 0 ? this.order.slice(0, r.rank).reverse().find((q) => !q.finished) ?? null : null;
  }
  onHit(r, from, type) {
    const f = from ? this.byKart(from) : null;
    if (f && f.human >= 0 && f !== r) this.hud("scored", f, { who: r.ch.name, type });
    if (f && f !== r) f.cheer = 1.4;
  }
  gotCapsule(r) {
    const k = r.kart;
    if (r.human >= 0) this.sound("capsule", k);
    if (r.roul || (k.item && k.item2)) return;
    r.roul = { t: 0, dur: r.human >= 0 ? 2.1 : 1.6 };
    if (r.human >= 0) this.sound("roulette", k, 0.8);
  }
  decideItem(r) {
    const N = this.racers.length, pos = N > 1 ? r.rank / (N - 1) : 0.4;
    const lead = this.order[0].kart.total - r.kart.total;
    const ban = { hanabi: this.t - this.items.lastBig < 24 || this.t < 18 || r.rank < 2, ryu: lead < 70 || this.racers.some((q) => q.kart.dragon > 0), daruma: this.t < 6 };
    // 直線で差が開いているほど、よい物が出やすい
    const p = clamp(pos * 0.75 + clamp(lead / 260, 0, 1) * 0.3, 0, 1);
    const id = rollItem(N > 2 ? p : pos * 0.8, this.rng, ban);
    return { id, n: id === "chili3" ? 3 : 1 };
  }
  // CPUがアイテムを使うか考える
  aiItem(r, dt) {
    const k = r.kart;
    if (!k.item || r.roul || k.busy || !k.grounded || k.dragon > 0 || k.daruma > 0) return;
    r.aiUse -= dt;
    if (r.aiUse > 0) return;
    const iq = this.cls.itemIQ, id = k.item.id;
    let go = false, back = false;
    r.hold = (r.hold ?? 0) + dt;
    const near = (d0, d1, w) => this.racers.find((o) => {
      if (o === r || o.finished || o.kart.invincible) return false;
      const dx = o.kart.x - k.x, dz = o.kart.z - k.z;
      const f = dx * Math.sin(k.yaw) + dz * Math.cos(k.yaw), s = Math.abs(-dx * Math.cos(k.yaw) + dz * Math.sin(k.yaw));
      return f > d0 && f < d1 && s < w + Math.abs(f) * 0.06;
    });
    if (id === "chili" || id === "chili3") go = Math.abs(r.driver.curvAt(k.q.path, k.q.s, 2, 26)) < 0.012 && k.boostT <= 0 && !k.drifting;
    else if (id === "suika") {
      if (near(3, 30, 1.3)) go = true;
      else if (near(-14, -3, 1.6)) go = back = true;
      else go = r.hold > 9;
    } else if (id === "nezumi") go = r.rank > 0 && r.hold > (1 - iq) * 5;
    else if (id === "mochi") go = !!near(-16, -2.5, 3) || r.hold > 7;
    else if (id === "taiko") go = !!near(-10, 10, 9) || r.hold > 12;
    else if (id === "neko") go = r.hold > 1;
    else go = r.hold > 0.8 + (1 - iq) * 3;
    if (go) {
      this.items.use(r, back);
      r.hold = 0;
      r.aiUse = 0.9 + rnd() * 2.5 * (1.4 - iq);
    }
  }
  // CPUのよけ方
  avoid(k, p, s, d, look, skill) {
    let push = 0;
    const L = p.L;
    const rel = (s1) => {
      let r = s1 - s;
      if (p.closed && r < -L / 2) r += L;
      return r;
    };
    if (!k.invincible) {
      for (const o of this.items.list) {
        if (o.type !== "mochi" || o.fly || o.path !== p) continue;
        const r = rel(o.s);
        if (r > 2 && r < look + 10 && Math.abs(o.d - d) < 2.5) push += (d >= o.d ? 1 : -1) * 3 * skill;
      }
      for (const h of this.world.hazards) {
        if (h.path && h.path !== p) continue;
        if (h.s === undefined) continue;
        const r = rel(h.s);
        if (r > 1 && r < look + 16 && Math.abs((h.d ?? 0) - d) < h.r + 2) push += (d >= (h.d ?? 0) ? 1 : -1) * (h.r + 2.2) * skill;
      }
    }
    for (const q of this.racers) {
      const o = q.kart;
      if (o === k || o.q.path !== p) continue;
      const r = rel(o.q.s);
      if (r > 1.5 && r < 9 && o.v < k.v - 0.5 && Math.abs(o.q.d - d) < 1.9) push += (d >= o.q.d ? 1 : -1) * 1.9;
    }
    return clamp(push, -5, 5);
  }
  rubber(r) {
    const k = r.kart;
    const base = this.cls.ai * (0.945 + 0.065 * r.skill);
    if (!this.humans.length) return base * (1 + 0.05 * clamp((this.order[0].kart.total - k.total) / 120, 0, 1));
    let ref = -1e9;
    for (const h of this.humans) ref = Math.max(ref, h.finished ? h.kart.total + 0 : h.kart.total);
    const gap = k.total - ref, R = this.cls.rubber * (r.rival ? 0.6 : 1);
    if (this.humans.every((h) => h.finished)) return base;
    if (gap > 0) return base * (1 - 0.085 * R * clamp((gap - 6) / 110, 0, 1));
    return base * (1 + 0.075 * this.cls.rubber * clamp((-gap - 12) / 150, 0, 1));
  }
  // 道からはみ出しそうなときに少しだけ助ける
  assist(r, steer, k0) {
    const k = r.kart, q = k.q, p = q.path;
    if (!k.grounded || k.v < 6 || k.busy) return steer;
    const look = 5 + k.v * 0.42;
    if (!p.closed && q.s + look > p.L - 2) return steer;
    const f = p.frame(q.s + look, 0, (this._f ??= {}));
    const px = k.x + Math.sin(k.dir) * look - f.x, pz = k.z + Math.cos(k.dir) * look - f.z;
    const dA = -px * f.hz + pz * f.hx;
    const lim = f.hw * 0.66;
    const over = Math.abs(dA) - lim;
    if (over <= 0) return steer;
    const edge = (dA > 0 ? p.edR : p.edL)[f.i];
    const c = -Math.sign(dA) * clamp(over / 6, 0, 1) * (edge === "fall" ? 1.05 : 0.62) * k0;
    return clamp(steer + c, -1, 1);
  }
  // かんたん操作で、アイテムを後ろと前のどちらへ投げるか
  easyDir(r) {
    const k = r.kart, id = k.item.id;
    const near = (d0, d1, w) => this.racers.some((o) => {
      if (o === r || o.finished || o.kart.invincible) return false;
      const dx = o.kart.x - k.x, dz = o.kart.z - k.z, sn = Math.sin(k.yaw), cs = Math.cos(k.yaw);
      const f = dx * sn + dz * cs;
      return f > d0 && f < d1 && Math.abs(dz * sn - dx * cs) < w + Math.abs(f) * 0.08;
    });
    if (id === "suika") return [near(-22, -2, 2.2) && !near(2, 40, 2.6), false];
    if (id === "mochi") return [false, !near(-22, -2, 3.4) && near(9, 34, 3)];
    return [false, false];
  }
  update(dt, inputs, opts) {
    this.time += dt;
    const N = this.racers;
    if (this.state === "count") this.countdown(dt, inputs, opts);
    const running = this.state === "race" || this.state === "over";
    if (running) this.t += dt;
    if (running) {
      for (const r of N) {
        const k = r.kart;
        let inp;
        if (r.human >= 0 && !r.finished) {
          const s = inputs[r.human];
          k.guard = !!opts.easy;
          if (opts.easy) {
            const ez = (r.easy ??= new EasyDriver(k));
            inp = ez.think(dt, this, s.steer);
            if (s.brk) {
              inp.acc = inp.drift = false;
              inp.brk = true;
              ez.stuck = 0;
            }
          } else {
            r.easy = null;
            inp = r.inp;
            inp.acc = s.acc;
            inp.brk = s.brk;
            inp.drift = s.drift;
            inp.steer = opts.assist[r.human] ? this.assist(r, s.steer, 1) : s.steer;
          }
          if (s.item) {
            if (r.roul) r.roul.t += 0.5;
            else if (k.item) this.items.use(r, ...(opts.easy ? this.easyDir(r) : [s.itemBack, s.itemFwd]));
          }
          r.lookBack = s.look;
        } else {
          k.guard = false;
          k.speedK = r.human >= 0 ? 0.9 : this.rubber(r);
          inp = r.driver.think(dt, this);
          if (r.finished) inp.drift = false;
          else this.aiItem(r, dt);
        }
        r.cur = inp;
        if (r.roul) {
          r.roul.t += dt;
          if (r.roul.t >= r.roul.dur) {
            const it = this.decideItem(r);
            r.roul = null;
            if (!k.item) k.item = it;
            else k.item2 = it;
            if (r.human >= 0) this.sound("gotitem", k);
            r.hold = 0;
          }
        }
      }
      const n = Math.max(1, Math.ceil(dt / (1 / 90))), h = dt / n;
      for (let j = 0; j < n; j++) {
        for (const r of N) {
          if (r.kart.dragon > 0) r.kart.stepDragon(h);
          else r.kart.step(h, r.cur);
        }
        for (let a = 0; a < N.length; a++)
          for (let b = a + 1; b < N.length; b++) {
            const A = N[a].kart, B = N[b].kart;
            if (Math.abs(A.x - B.x) < 4 && Math.abs(A.z - B.z) < 4) {
              const ia = A.invincible, ib = B.invincible;
              if (collideKarts(A, B) && ia !== ib) this.onHit(ia ? N[b] : N[a], ia ? A : B, "daruma");
            }
          }
      }
      for (const r of N) {
        this.pickups.touch(r.kart);
        this.draft(r, dt);
        this.hazard(r);
        this.lapCheck(r);
      }
      this.items.update(dt);
      this.rank();
      if (this.rec && !this.humans[0].finished) this.record(dt);
    }
    this.pickups.update(dt);
    for (const r of N) {
      this.events(r);
      this.effects(r, dt);
      this.pose(r, dt);
    }
    if (this.ghost) this.playGhost(dt);
  }
  countdown(dt, inputs, opts) {
    const p0 = this.cd;
    this.cd -= dt;
    for (const h of this.humans) {
      // かんたん操作では、よいころあいに自動でアクセルをふむ（小さなロケットスタート）
      const on = opts.easy ? this.cd < 0.4 : inputs[h.human].pressAcc;
      if (on && h.press === null) h.press = this.cd;
      if (!on) h.press = null;
      h.rev = damp(h.rev ?? 0, on || (opts.easy && this.cd < 2) ? 1 : 0, 6, dt);
    }
    for (let n = 3; n >= 1; n--)
      if (p0 > n && this.cd <= n) {
        this.world.startGate?.set(4 - n);
        this.audio?.play("count", { vol: 1, rate: 1 });
        this.hud("count", null, { n });
      }
    if (this.cd <= 0) {
      this.state = "race";
      this.world.startGate?.set(3, true);
      this.audio?.play("go", { vol: 1 });
      this.hud("go", null, {});
      for (const r of this.racers) {
        const k = r.kart;
        if (r.human >= 0) {
          const t = r.press;
          if (t === null) continue;
          if (t <= 1.25 && t >= 0.42) {
            k.boost(1.25, 1.42, "start");
            this.hud("rocket", r, { big: true });
          } else if (t < 0.42) k.boost(0.55, 1.28, "start");
          else if (t < 2.3) {
            k.stallT = 0.75;
            this.hud("stall", r, {});
            this.sound("stall", k);
          }
        } else if (rnd() < r.skill * 0.55) k.boost(0.35 + rnd() * 0.7, 1.32, "start");
      }
      for (const [x, s] of [[-1, 0], [1, 0]]) {
        const f = this.course.main.frame(1.5, x * (this.course.main.hw[0] + 1.6), {});
        this.fx.confetti(f.x, f.y + 5, f.z, 34, 3);
        void s;
      }
    }
  }
  draft(r, dt) {
    const k = r.kart;
    let on = false;
    if (k.grounded && k.v > k.c.v * 0.72 && k.boostT <= 0)
      for (const o of this.racers) {
        const q = o.kart;
        if (q === k || q.v < k.c.v * 0.6) continue;
        const dx = q.x - k.x, dz = q.z - k.z;
        const f = dx * Math.sin(k.dir) + dz * Math.cos(k.dir);
        if (f < 3 || f > 13 || Math.abs(q.y - k.y) > 2) continue;
        const s = Math.abs(-dx * Math.cos(k.dir) + dz * Math.sin(k.dir));
        if (s < 1.5 && Math.abs(wrapAngle(q.dir - k.dir)) < 0.5) {
          on = true;
          break;
        }
      }
    k.draftOn = on;
    k.draft = on ? k.draft + dt : Math.max(0, k.draft - dt * 2);
    if (k.draft > 1.35) {
      k.draft = 0;
      k.boost(0.85, 1.2, "draft");
    }
  }
  hazard(r) {
    const k = r.kart;
    if (k.rescueT > 0) return;
    for (const h of this.world.hazards) {
      if (h.off) continue;
      const dx = h.x - k.x, dz = h.z - k.z, y = h.y ?? 0;
      if (k.y > y + (h.h ?? 3) || k.y < y - 2) continue;
      let hit;
      if (h.box) {
        // 向きのある長い物（電車など）
        const c = Math.cos(h.yaw), s = Math.sin(h.yaw);
        const lx = dx * c - dz * s, lz = dx * s + dz * c;
        hit = Math.abs(lx) < h.box[0] + 0.9 && Math.abs(lz) < h.box[1] + 0.9;
      } else hit = dx * dx + dz * dz < (h.r + 0.9) ** 2;
      if (!hit) continue;
      const d = Math.hypot(dx, dz) || 1;
      if (k.invincible && !h.solid) {
        h.onSmash?.(k);
        continue;
      }
      if (k.hit(h.kind ?? "spin", null)) {
        this.sound("crash", k);
        k.kx -= (dx / d) * 9;
        k.kz -= (dz / d) * 9;
      } else if (k.invuln <= 0 || h.solid) {
        k.x -= (dx / d) * 0.3;
        k.z -= (dz / d) * 0.3;
      }
    }
  }
  lapCheck(r) {
    if (r.finished || this.mode === "demo") return;
    const k = r.kart, done = Math.floor(k.maxTotal / this.L);
    if (done >= r.lap) {
      const lt = this.t - r.lapS;
      r.lapT.push(lt);
      r.lapS = this.t;
      r.lap = done + 1;
      if (done >= this.laps) {
        r.finished = true;
        r.time = this.t;
        r.place = this.fin++;
        r.cheer = 9;
        r.kart.item = r.kart.item2 = null;
        r.roul = null;
        this.hud("finish", r, { place: r.place, lap: lt });
        if (r.human >= 0) {
          this.fx.confetti(k.x, k.y + 2.4, k.z, 80, 8);
          this.party = 5;
        }
        if (this.state === "race" && this.humans.length && this.humans.every((h) => h.finished)) {
          this.state = "over";
          this.overT = this.t;
        }
      } else this.hud("lap", r, { lap: r.lap, time: lt, last: r.lap === this.laps });
    }
  }
  rank() {
    this.order.sort((a, b) => (a.finished && b.finished ? a.place - b.place : a.finished ? -1 : b.finished ? 1 : b.kart.total - a.kart.total));
    this.order.forEach((r, i) => (r.rank = i));
  }
  // 結果。まだ走っているCPUは、残りの道のりから時間を見積もる
  results() {
    const T = this.laps * this.L;
    const list = this.order.map((r) => ({ r, time: r.finished ? r.time : this.t + (T - r.kart.total) / (r.kart.c.v * 0.86) + r.i * 0.03, est: !r.finished }));
    list.sort((a, b) => a.time - b.time);
    return list.map((q, i) => ({ place: i, ch: q.r.ch, kt: q.r.kt, human: q.r.human, time: q.time, lapT: q.r.lapT, entry: q.r.e }));
  }
  // ---- 出来事を音と見た目に ----
  events(r) {
    const k = r.kart, fx = this.fx, me = r.human >= 0;
    const S = (n, v = 1, p = 1) => this.sound(n, k, v, p);
    for (const e of k.events) {
      if (e.type === "hop") S("hop", 0.5);
      else if (e.type === "charge") {
        S("charge", 0.75, [1, 1, 1.2, 1.45][e.lv]);
        for (const s of [-1, 1]) {
          const w = this.wheelPos(k, s, r);
          fx.levelUp(w[0], w[1], w[2], e.lv);
        }
      } else if (e.type === "boost") {
        if (e.kind === "chili") continue;
        S(e.kind === "pad" ? "pad" : e.kind === "start" ? "rocket" : e.kind === "rescue" ? "land" : "boost", me ? 0.9 : 0.5, e.kind === "mini3" ? 1.15 : e.kind === "mini1" ? 0.9 : 1);
        r.fire = Math.max(r.fire, e.t);
      } else if (e.type === "hit") {
        fx.hitStars(k.x, k.y, k.z, 10);
        if (e.lost) fx.candyDrop(k.x, k.y, k.z, e.lost);
        S(e.kind === "stick" ? "stuck" : "hit");
        r.cheer = 0;
        if (me) this.hud("hit", r, e);
      } else if (e.type === "shieldPop") {
        fx.pop(k.x, k.y + 1, k.z, [0xaeeaff, 0xffffff], 22, 0.24);
        S("pop");
      } else if (e.type === "fall") {
        S("fall");
        if (me) this.hud("fall", r, e);
      } else if (e.type === "land") {
        const v = -e.vy;
        if (v > 5) {
          const sp = SURF_PROPS[k.surfName];
          fx.land(k.x, k.y, k.z, sp?.dust ?? 0xffffff);
          S("land", clamp(v / 22, 0.2, 0.9));
          if (me && v > 10) this.hud("shake", r, { k: 0.3 });
        }
      } else if (e.type === "jump" || e.type === "glide") S(e.type === "glide" ? "umbrella" : "jump", 0.8);
      else if (e.type === "trick") {
        S("trick", 0.8);
        for (let i = 0; i < 8; i++) fx.pop(k.x, k.y + 1.2, k.z, FIREWORK, 3, 0.2);
        r.cheer = 0.8;
      } else if (e.type === "wall") {
        fx.wallSpark(k.x, k.y, k.z, e.nx, e.nz, clamp(e.vn / 12, 0.4, 1.6));
        S("wall", clamp(e.vn / 16, 0.2, 0.9));
        if (me) this.hud("shake", r, { k: clamp(e.vn / 30, 0.05, 0.5) });
      } else if (e.type === "wind") {
        fx.pop(k.x + e.nx * 1.3, k.y + 0.5, k.z + e.nz * 1.3, [0xffffff, 0xbfeaff], 9, 0.2);
        S("hop", 0.4, 0.7);
      } else if (e.type === "bump") {
        fx.wallSpark(e.x, e.y, e.z, 0, 0, 0.5);
        S("bump", clamp(e.j / 12, 0.2, 0.8));
      } else if (e.type === "darumaEnd") fx.pop(k.x, k.y + 1, k.z, [0xe5352b, 0xffffff], 16);
      else if (e.type === "dragonEnd") fx.pop(k.x, k.y + 1, k.z, [0x1fae7a, 0xffc61a, 0xffffff], 26, 0.3);
      else if (e.type === "driftStart") S("drift0", 0.3);
    }
    k.events.length = 0;
  }
  wheelPos(k, s, r) {
    const w = r.model.k.wr, c = Math.cos(k.yaw), n = Math.sin(k.yaw), lx = -s * w[0], lz = w[2];
    return [k.x + c * lx + n * lz, k.y, k.z - n * lx + c * lz];
  }
  effects(r, dt) {
    const k = r.kart, fx = this.fx;
    r.fire = Math.max(0, r.fire - dt);
    r.cheer = Math.max(0, r.cheer - dt);
    // 遠いカートは細かい粒を省く
    let near = this.mode === "demo";
    for (const h of this.humans) if (Math.abs(h.kart.x - k.x) + Math.abs(h.kart.z - k.z) < 85) near = true;
    if (!near || k.rescueT > 0) return;
    const mvx = Math.sin(k.dir) * k.v, mvz = Math.cos(k.dir) * k.v;
    const under = !!this.world.theme.under_sea;
    if (k.drifting && k.grounded) {
      const rx = -Math.cos(k.yaw), rz = Math.sin(k.yaw);
      for (const s of [-1, 1]) {
        const w = this.wheelPos(k, s, r);
        fx.driftSpark(w[0], w[1], w[2], mvx, mvz, k.level, [-rx * k.drifting, -rz * k.drifting]);
        if (!NOSKID.has(k.surfName)) fx.skid.mark(k.uid * 2 + (s > 0 ? 1 : 0), w[0], w[1], w[2], rx, rz, 0.3, 0.12);
      }
      if (rnd() < 0.4) fx.dust(k.x - Math.sin(k.yaw), k.y, k.z - Math.cos(k.yaw), SURF_PROPS[k.surfName]?.dust ?? 0xd8d4de, 0.6, 0.8);
    }
    const dust = SURF_PROPS[k.surfName]?.dust;
    if (dust && k.grounded && k.v > 6) {
      for (const s of [-1, 1]) {
        if (rnd() > (k.offroad ? 0.7 : 0.22)) continue;
        const w = this.wheelPos(k, s, r);
        fx.dust(w[0], w[1], w[2], dust, 1, k.offroad ? 1 : 0.7);
        if (k.offroad) fx.clods(w[0], w[1], w[2], dust, 0.7);
      }
    }
    if ((k.boostT > 0 || r.fire > 0) && !k.daruma) {
      const n = Math.sin(k.yaw), c = Math.cos(k.yaw), hot = k.boostKind === "chili" ? 1.5 : 1.1;
      for (const [lx, ly, lz] of r.model.k.ex) {
        const x = k.x + c * lx + n * lz, z = k.z - n * lx + c * lz;
        const hue = k.boostKind === "mini3" ? 0xff5a8a : k.boostKind === "mini1" ? 0x7affb0 : k.boostKind === "draft" ? 0x9fd8ff : 0xff8a1f;
        fx.jet(x, k.y + ly, z, -n, -c, mvx, mvz, hot, hue);
      }
    }
    if (k.boostKind === "chili" && k.boostT > 0) {
      const n = Math.sin(k.yaw), c = Math.cos(k.yaw);
      fx.flame(k.x + n * 0.9, k.y + 1.6, k.z + c * 0.9, mvx * 1.25, 1.2, mvz * 1.25, 1.0, 0xff4a1f);
    }
    if (k.stickT > 0 && rnd() < 0.3) fx.dust(k.x, k.y, k.z, 0xfff3dc, 1, 0.8);
    if (k.draftOn && rnd() < 0.7) {
      const s = rnd() < 0.5 ? -1 : 1, rx = -Math.cos(k.yaw) * s * (0.9 + rnd() * 0.6), rz = Math.sin(k.yaw) * s * (0.9 + rnd() * 0.6);
      fx.add({ x: k.x + rx + mvx * 0.12, y: k.y + 0.4 + rnd() * 1.4, z: k.z + rz + mvz * 0.12, vx: mvx * 0.25, vz: mvz * 0.25, life: 0.22, s: 0.07, a: 0.7, kind: 11, st: 0.13 });
    }
    if (under && rnd() < 0.35) fx.bubbles(k.x - Math.sin(k.yaw), k.y + 0.7, k.z - Math.cos(k.yaw), 1, 0.8);
    if (k.smoke > 0 && rnd() < 0.6) fx.smokeBall(k.x + Math.sin(k.yaw) * 1.4, k.y + 0.6, k.z + Math.cos(k.yaw) * 1.4, 0.6);
    if (this.party > 0 && r.human >= 0 && r.finished) {
      this.party -= dt;
      this.partyT = (this.partyT ?? 0) - dt;
      if (this.partyT <= 0) {
        this.partyT = 0.32 + rnd() * 0.3;
        const a = rnd() * TAU, d = 24 + rnd() * 26;
        fx.firework(k.x + Math.cos(a) * d, k.y + 18 + rnd() * 12, k.z + Math.sin(a) * d, FIREWORK[Math.floor(rnd() * 6)], 0.9, 46);
        this.audio?.play("bang", { vol: 0.35, rate: 0.7 + rnd() * 0.5 });
      }
    }
  }
  pose(r, dt) {
    const k = r.kart, m = r.model, G = m.root;
    G.position.set(k.x, k.y, k.z);
    let yaw = k.yaw - (k.drifting ? k.drifting * 0.14 : 0), px = -k.pitch, rz = -k.roll, lift = 0;
    if (k.spinT > 0) {
      const t = 1 - k.spinT / k.spinDur;
      if (k.spinKind === "tumble") {
        yaw += ease.outCubic(t) * TAU;
        px += ease.inOut(clamp(t * 1.35, 0, 1)) * TAU;
        lift = Math.sin(clamp(t * 1.35, 0, 1) * Math.PI) * 0.9;
      } else yaw += ease.outCubic(t) * TAU * 2;
    }
    if (k.trickAnim > 0) {
      const t = ease.inOut(1 - k.trickAnim / 0.6);
      if (k.trickKind === 0) yaw += t * TAU;
      else if (k.trickKind === 1) rz += t * TAU;
      else px -= t * TAU;
      lift += Math.sin(t * Math.PI) * 0.4;
    }
    G.rotation.order = "YXZ";
    G.rotation.set(px, yaw, rz);
    G.position.y += lift;
    r.look = damp(r.look ?? 0, r.lookBack && !r.finished ? 1 : 0, 10, dt);
    const inp = r.cur ?? r.inp;
    m.update(dt, { steer: this.state === "count" ? 0 : k.drifting ? k.drifting * 0.55 + inp.steer * 0.5 : inp.steer, speed: clamp(k.v / k.c.v, 0, 1.3), lean: k.lean, wheel: k.wheel, squish: k.squish + (r.rev ? Math.sin(this.time * 60) * 0.03 * r.rev : 0), cheer: r.cheer > 0 || (r.finished && r.place < 3) ? 1 : 0, hurt: k.spinT > 0 ? 1 : 0, look: r.look, boost: k.boostT > 0 ? 1 : 0, glide: k.glideAnim, brake: inp.brk ? 1 : 0 });
    // 点滅（当たった直後）
    r.shown = m.root.visible = !(k.invuln > 0 && k.spinT <= 0 && k.rescueT <= 0 && k.shield <= 0 && !k.finished && Math.sin(this.time * 34) > 0.55);
    r.aura.update(r, dt, this.time, this.fx);
    const gy = k.q.void ? -1e9 : k.q.y, up = k.y - gy;
    r.blob.visible = up < 9 && k.rescueT <= 0;
    if (r.blob.visible) {
      const z = 1 + up * 0.12;
      r.blob.position.set(k.x, gy + 0.05, k.z);
      r.blob.rotation.set(px * (k.grounded ? 1 : 0), k.yaw, rz, "YXZ");
      r.blob.scale.set(2.5 * z, 1, 3.6 * z);
    }
    // 凧
    if (k.rescueT > 0 && k.rescuePlaced) {
      if (!r.kite) {
        r.kite = new THREE.Mesh(kiteGeo(), toyMat());
        r.kite.userData.live = true;
        this.scene.add(r.kite);
      }
      r.kite.visible = true;
      r.kite.position.set(k.x - Math.sin(k.yaw) * 1.6, k.y + 6.4, k.z - Math.cos(k.yaw) * 1.6);
      r.kite.rotation.set(0.35, k.yaw, Math.sin(this.time * 3) * 0.1);
      r.kiteT = 1;
    } else if (r.kite?.visible) {
      r.kiteT -= dt;
      r.kite.position.y += dt * 14;
      if (r.kiteT <= 0) r.kite.visible = false;
    }
  }
  // ---- タイムアタックの影 ----
  record(dt) {
    this.recT -= dt;
    if (this.recT > 0) return;
    this.recT += 0.1;
    const k = this.humans[0].kart;
    this.rec.push(Math.round(k.x * 20), Math.round(k.y * 20), Math.round(k.z * 20), Math.round(mod(k.yaw, TAU) * 5000));
  }
  makeGhost(g) {
    const m = new RacerModel(g.char, g.kart, { mat: ghostMat() });
    m.root.traverse((o) => {
      o.castShadow = false;
      o.renderOrder = 5;
    });
    this.scene.add(m.root);
    return { m, d: g.data, n: g.data.length / 4 };
  }
  playGhost(dt) {
    const g = this.ghost, t = this.t * 10, i = Math.floor(t);
    if (i >= g.n - 1) {
      g.m.root.visible = false;
      return;
    }
    const f = t - i, a = i * 4, b = a + 4, D = g.d;
    const L = (k) => (D[a + k] + (D[b + k] - D[a + k]) * f) / 20;
    const y0 = D[a + 3] / 5000, y1 = D[b + 3] / 5000;
    const yaw = y0 + wrapAngle(y1 - y0) * f;
    g.m.root.position.set(L(0), L(1), L(2));
    g.m.root.rotation.set(0, yaw, 0);
    const me = this.humans[0].kart;
    const d = Math.hypot(L(0) - me.x, L(2) - me.z);
    g.m.root.visible = d > 3.2 || this.t < 1;
    g.m.update(dt, { speed: 1, wheel: this.t * 60 });
  }
  dispose() {
    this.items.dispose();
    this.pickups.dispose();
    for (const r of this.racers) r.aura.dispose();
  }
}
