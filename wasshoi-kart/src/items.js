// 投げる、置く、飛ぶアイテムの動き
import * as THREE from "three";
import { Geo } from "./geo.js";
import { propMat, toyMat } from "./materials.js";
import { itemGeo, darumaShape, dragonHead, dragonSegment, ITEMS } from "./itemdefs.js";
import { clamp, damp, wrapAngle, mod, TAU, ease, lerp } from "./util.js";
import { FIREWORK, P, col } from "./fx.js";

const memo = new Map();
const geo = (k, f) => {
  if (!memo.has(k)) {
    const g = new Geo();
    f(g);
    memo.set(k, g.build());
  }
  return memo.get(k);
};

export class Items {
  constructor(race) {
    this.race = race;
    this.scene = race.world.scene;
    this.course = race.world.course;
    this.fx = race.fx;
    this.list = [];
    this.lastBig = -99;
  }
  mesh(g, mat = toyMat()) {
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    m.userData.live = true;
    this.scene.add(m);
    return m;
  }
  kill(o) {
    o.dead = true;
  }
  // 使う。back=後ろへ
  use(r, back = false, fwd = false) {
    const k = r.kart, it = k.item;
    if (!it || k.rescueT > 0 || k.spinT > 0 || k.dragon > 0) return false;
    const id = it.id === "chili3" ? "chili" : it.id;
    const R = this.race, snd = (n, v = 1) => R.sound(n, k, v);
    const fx = Math.sin(k.yaw), fz = Math.cos(k.yaw);
    if (id === "chili") {
      k.boost(1.25, 1.4, "chili");
      snd("chili");
      r.fire = 1.25;
    } else if (id === "suika") {
      const s = back ? -1 : 1;
      const m = this.mesh(itemGeo("suika"));
      const loc = { p: k.loc.p, i: k.loc.i, q: {} };
      this.list.push({ type: "suika", m, loc, x: k.x + fx * 2.3 * s, y: k.y + 0.7, z: k.z + fz * 2.3 * s, vy: 0, dir: back ? k.yaw + Math.PI : k.yaw, v: Math.max(R.cls.speed * 1.5, back ? 0 : k.v + 12), life: 9, owner: k, own: 0.45, roll: 0, bn: 0, rad: 1.0 });
      snd("throw");
    } else if (id === "nezumi") {
      const m = this.mesh(itemGeo("nezumi"));
      const t = R.ahead(r);
      const loc = { p: k.loc.p, i: k.loc.i, q: {} };
      this.list.push({ type: "nezumi", m, loc, x: k.x + fx * 2.2, y: k.y + 0.6, z: k.z + fz * 2.2, vy: 0, dir: k.yaw, v: R.cls.speed * 1.5, life: 11, owner: k, own: 0.5, target: t?.kart ?? null, roll: 0, rad: 0.95 });
      snd("nezumi");
    } else if (id === "mochi") {
      const m = this.mesh(itemGeo("mochi"));
      if (!fwd) {
        this.list.push({ type: "mochi", m, x: k.x - fx * 2.4, y: k.y + 0.2, z: k.z - fz * 2.4, vy: 1.5, vx: 0, vz: 0, life: 60, owner: k, own: 0.7, fly: true, loc: { p: k.loc.p, i: k.loc.i, q: {} }, t: 0, rad: 1.1 });
      } else {
        const v = Math.max(14, k.v + 13);
        this.list.push({ type: "mochi", m, x: k.x + fx * 1.6, y: k.y + 1.6, z: k.z + fz * 1.6, vy: 9, vx: fx * v, vz: fz * v, life: 60, owner: k, own: 0.7, fly: true, loc: { p: k.loc.p, i: k.loc.i, q: {} }, t: 0, rad: 1.1 });
      }
      snd("drop");
    } else if (id === "kemuri") {
      this.fx.smokeBall(k.x, k.y, k.z, 16);
      snd("smoke");
      for (const o of R.racers) {
        if (o === r || o.rank > r.rank || o.finished) continue;
        const q = o.kart;
        if (q.invincible) continue;
        if (q.shield > 0) {
          q.shield = 0;
          q.emit("shieldPop");
          continue;
        }
        q.smoke = 5.2;
        this.fx.smokeBall(q.x + Math.sin(q.yaw) * 2, q.y, q.z + Math.cos(q.yaw) * 2, 10);
        if (o.human >= 0) R.sound("smoke", q, 1);
      }
    } else if (id === "shabon") {
      k.shield = 12;
      snd("bubble");
    } else if (id === "taiko") {
      snd("taiko");
      r.drum = 0.9;
      const rad = 17;
      this.fx.ring(k.x, k.y + 0.5, k.z, rad, 0xffc61a, 0.55, 1.5);
      this.fx.after(0.12, () => this.fx.ring(k.x, k.y + 0.6, k.z, rad * 0.9, 0xff5a3a, 0.5, 1));
      this.fx.after(0.24, () => this.fx.ring(k.x, k.y + 0.7, k.z, rad * 0.75, 0xffffff, 0.45, 1));
      k.boost(0.45, 1.2, "taiko");
      for (const o of R.racers) {
        if (o === r) continue;
        const q = o.kart, dx = q.x - k.x, dz = q.z - k.z, d = Math.hypot(dx, dz);
        if (d < rad && Math.abs(q.y - k.y) < 6 && q.hit("spin", k)) {
          q.kx += (dx / (d || 1)) * 9;
          q.kz += (dz / (d || 1)) * 9;
        }
      }
      for (const o of this.list) {
        if (o.owner === k && o.type === "mochi") continue;
        if (Math.hypot(o.x - k.x, o.z - k.z) < rad + 3 && Math.abs(o.y - k.y) < 22) {
          this.fx.pop(o.x, o.y, o.z, [0xffffff, 0xffc61a], 12);
          this.kill(o);
        }
      }
    } else if (id === "daruma") {
      k.daruma = 7.5;
      k.spinT = k.stickT = k.smoke = 0;
      snd("daruma");
      this.fx.pop(k.x, k.y + 1, k.z, [0xe5352b, 0xffc61a, 0xffffff], 26, 0.3);
    } else if (id === "hanabi") {
      const m = this.mesh(itemGeo("hanabi"));
      const t = R.order.find((q) => !q.finished && q !== r) ?? null;
      this.list.push({ type: "hanabi", m, p: k.q.path.id ? this.course.main : k.q.path, s: k.q.prog, d: 0, x: k.x, y: k.y + 2.5, z: k.z, h: 2.5, life: 26, owner: k, own: 9, target: t?.kart ?? null, phase: 0, t: 0, rad: 0, v: R.cls.speed * 2.6 });
      this.lastBig = R.t;
      snd("launch");
      if (t?.human >= 0) R.warn(t, "大玉花火がくる！");
    } else if (id === "ryu") {
      k.dragon = 6.2;
      k.spinT = k.stickT = k.smoke = 0;
      k.cancelDrift();
      k.gliding = false;
      snd("dragon");
      this.fx.pop(k.x, k.y + 1, k.z, [0x1fae7a, 0xffc61a, 0xffffff], 26, 0.3);
    } else if (id === "neko") {
      k.magnet = 8;
      snd("neko");
      r.cat = 8;
    }
    if (it.n > 1) it.n--;
    else {
      k.item = k.item2;
      k.item2 = null;
    }
    r.itemT = 0;
    return true;
  }
  update(dt) {
    const R = this.race, C = this.course, fx = this.fx;
    for (const o of this.list) {
      if (o.dead) continue;
      o.life -= dt;
      o.own = Math.max(0, o.own - dt);
      if (o.life <= 0) {
        fx.pop(o.x, o.y, o.z, [0xffffff, 0xcfd6e6], 8);
        this.kill(o);
        continue;
      }
      if (o.type === "suika") {
        o.x += Math.sin(o.dir) * o.v * dt;
        o.z += Math.cos(o.dir) * o.v * dt;
        const q = C.locate(o.loc, o.x, o.y, o.z);
        this.fall(o, q, dt, 0.66);
        if (q.edge !== "fall" && q.over > -0.6 && !q.void) {
          const sg = q.d > 0 ? 1 : -1, nx = -q.hz * sg, nz = q.hx * sg;
          let vx = Math.sin(o.dir), vz = Math.cos(o.dir);
          const vn = vx * nx + vz * nz;
          if (vn > 0) {
            vx -= 2 * vn * nx;
            vz -= 2 * vn * nz;
            o.dir = Math.atan2(vx, vz);
            o.bn++;
            o.own = 0;
            fx.wallSpark(o.x, o.y - 0.4, o.z, nx, nz, 0.6);
            R.sound("bounce", o, 0.7);
          }
          o.x -= nx * (q.over + 0.6);
          o.z -= nz * (q.over + 0.6);
          if (o.bn > 7) {
            fx.pop(o.x, o.y, o.z, [0xe5352b, 0x2f9e4f, 0xffffff], 18, 0.26);
            R.sound("splat", o, 0.8);
            this.kill(o);
          }
        }
        o.roll += o.v * dt * 1.5;
        o.m.position.set(o.x, o.y, o.z);
        o.m.rotation.set(0, 0, 0);
        o.m.rotateY(o.dir);
        o.m.rotateX(o.roll);
        if (Math.random() < 0.3) fx.clods(o.x, o.y - 0.6, o.z, 0x58b84f, 0.5);
      } else if (o.type === "nezumi") {
        const q0 = o.loc.q.path ? o.loc.q : C.locate(o.loc, o.x, o.y, o.z);
        const p = q0.path;
        const T = o.target;
        let want;
        const dT = T ? Math.hypot(T.x - o.x, T.z - o.z) : 1e9;
        if (T && dT < 24 && Math.abs(T.y - o.y) < 5) want = Math.atan2(T.x - o.x, T.z - o.z);
        else {
          let f;
          if (p.id && q0.s + 9 > p.L) f = C.main.frame(p.s1 + 5, 0, {});
          else {
            const i = p.near(Math.floor(p.wrapS(q0.s + 9) / p.ds));
            f = p.frame(q0.s + 9, p.line[i] * 0.7, {});
          }
          want = Math.atan2(f.x - o.x, f.z - o.z);
        }
        o.dir = wrapAngle(o.dir + clamp(wrapAngle(want - o.dir), -4.4 * dt, 4.4 * dt));
        const v = dT < 24 && T ? Math.max(o.v * 0.92, T.v + 9) : o.v;
        o.x += Math.sin(o.dir) * v * dt;
        o.z += Math.cos(o.dir) * v * dt;
        const q = C.locate(o.loc, o.x, o.y, o.z);
        if (q.void) o.y = damp(o.y, q.cy + 0.8, 6, dt);
        else this.fall(o, q, dt, 0.5);
        if (q.edge !== "fall" && q.over > 0.2) {
          const sg = q.d > 0 ? 1 : -1;
          o.x -= -q.hz * sg * (q.over - 0.0);
          o.z -= q.hx * sg * (q.over - 0.0);
        }
        o.roll += dt * 26;
        o.m.position.set(o.x, o.y, o.z);
        o.m.rotation.set(-Math.PI / 2, 0, o.roll);
        o.m.scale.setScalar(1.25);
        for (let i = 0; i < 2; i++) {
          const a = Math.random() * TAU;
          fx.add({ x: o.x, y: o.y + 0.1, z: o.z, vx: Math.cos(a) * 7, vy: 1 + Math.random() * 4, vz: Math.sin(a) * 7, life: 0.3, s: 0.12, c: col(Math.random() < 0.5 ? 0xffc21f : 0xff6a2a, 2.4), kind: P.line, g: 10, st: 0.06 });
        }
        fx.glowAt(o.x, o.y + 0.2, o.z, 0xff9a3a, 2.2, 0.5);
        o.snd = (o.snd ?? 0) - dt;
        if (o.snd <= 0) {
          o.snd = 0.16;
          R.sound("fizz", o, 0.5);
        }
        if (T && T.finished) o.target = null;
      } else if (o.type === "mochi") {
        o.t += dt;
        if (o.fly) {
          o.x += o.vx * dt;
          o.z += o.vz * dt;
          const q = C.locate(o.loc, o.x, o.y, o.z);
          o.vy -= 30 * dt;
          o.y += o.vy * dt;
          if (q.edge !== "fall" && q.over > -0.8) {
            const sg = q.d > 0 ? 1 : -1;
            o.x += q.hz * sg * (q.over + 0.8);
            o.z -= q.hx * sg * (q.over + 0.8);
          }
          if (!q.void && o.y <= q.y + 0.14) {
            o.y = q.y + 0.14;
            o.fly = false;
            o.t = 0;
            o.path = q.path;
            o.s = q.s;
            o.d = q.d;
            R.sound("splat", o, 0.6);
          } else if (o.y < q.kill) this.kill(o);
        }
        const sq = o.fly ? 1 : 1 + Math.sin(o.t * 14) * Math.exp(-o.t * 5) * 0.35;
        o.m.position.set(o.x, o.y, o.z);
        o.m.scale.set(1.25 / sq, 1.25 * sq, 1.25 / sq);
      } else if (o.type === "hanabi") this.big(o, dt);
      // 当たり判定
      if (o.rad > 0 && !o.dead) {
        for (const r of R.racers) {
          const k = r.kart;
          if (k === o.owner && o.own > 0) continue;
          if (k.rescueT > 0) continue;
          const rr = o.rad + (k.daruma > 0 ? 1.6 : 0.95), dx = k.x - o.x, dz = k.z - o.z;
          if (dx * dx + dz * dz > rr * rr || Math.abs(k.y + 0.6 - o.y) > 2) continue;
          if (o.type === "mochi" && !k.grounded && k.y > o.y + 0.5) continue;
          if (k.invuln > 0 && !k.invincible && k.shield <= 0) continue;
          const ok = k.hit(o.type === "mochi" ? "stick" : "spin", o.owner);
          if (ok) R.onHit(r, o.owner, o.type);
          if (o.type === "suika") {
            fx.pop(o.x, o.y, o.z, [0xe5352b, 0x2f9e4f, 0xffffff, 0xe5352b], 26, 0.28);
            R.sound("splat", o, 1);
          } else if (o.type === "nezumi") {
            fx.pop(o.x, o.y, o.z, [0xffc21f, 0xff6a2a, 0xffffff], 24, 0.25);
            fx.firework(o.x, o.y + 1.2, o.z, 0xffc21f, 0.3, 20);
            R.sound("bang", o, 0.9);
          } else {
            fx.pop(o.x, o.y + 0.3, o.z, [0xfff6e6, 0xffffff], 14, 0.3);
            R.sound("splat", o, 0.9);
          }
          this.kill(o);
          break;
        }
      }
    }
    // アイテムどうし
    for (let i = 0; i < this.list.length; i++) {
      const a = this.list[i];
      if (a.dead || !a.rad) continue;
      for (let j = i + 1; j < this.list.length; j++) {
        const b = this.list[j];
        if (b.dead || !b.rad || (a.type === "mochi" && b.type === "mochi")) continue;
        const dx = a.x - b.x, dz = a.z - b.z;
        if (dx * dx + dz * dz < 3 && Math.abs(a.y - b.y) < 1.6) {
          fx.pop((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, [0xffffff, 0xffc21f, 0xe5352b], 20, 0.26);
          R.sound("splat", a, 0.8);
          this.kill(a);
          this.kill(b);
          break;
        }
      }
    }
    if (this.list.some((o) => o.dead)) {
      for (const o of this.list) if (o.dead) this.scene.remove(o.m);
      this.list = this.list.filter((o) => !o.dead);
    }
  }
  fall(o, q, dt, h) {
    const g = q.void ? -1e9 : q.y + h;
    if (o.y <= g + 0.25 && o.vy <= 0.01) {
      o.y = g;
      o.vy = 0;
    } else {
      o.vy -= 27 * dt;
      o.y += o.vy * dt;
      if (o.y < g) {
        o.y = g;
        o.vy = 0;
      }
    }
    if (o.y < q.kill) this.kill(o);
  }
  // 1位の頭の上まで飛んで開く
  big(o, dt) {
    const R = this.race, C = this.course, fx = this.fx, m = C.main;
    const T = R.order.find((q) => !q.finished && q.kart !== o.owner)?.kart ?? null;
    if (o.phase === 0) {
      if (T) o.target = T;
      if (!o.target) return this.explode(o);
      o.s += o.v * dt;
      o.h = damp(o.h, 8.5, 2.2, dt);
      const f = m.frame(o.s, 0, {});
      o.x = damp(o.x, f.x, 9, dt);
      o.z = damp(o.z, f.z, 9, dt);
      o.y = damp(o.y, f.cy + o.h, 6, dt);
      let gap = mod(o.target.q.prog - m.wrapS(o.s), m.L);
      if (gap > m.L / 2) gap -= m.L;
      if (gap < 20) {
        o.phase = 1;
        o.t = 0;
        o.x0 = o.x;
        o.y0 = o.y;
        o.z0 = o.z;
        R.sound("whistle", o, 1);
      }
    } else {
      o.t += dt / 1.15;
      const k = o.target, e = Math.min(1, o.t);
      const a = e * TAU * 1.0, rr = 3.2 * (1 - e);
      const tx = k.x + Math.sin(a) * rr, tz = k.z + Math.cos(a) * rr, ty = k.y + lerp(8.5, 1.6, ease.inCubic(e));
      const b = Math.min(1, e * 2.2);
      o.x = lerp(o.x0, tx, b);
      o.y = lerp(o.y0, ty, b);
      o.z = lerp(o.z0, tz, b);
      if (e >= 1) return this.explode(o);
    }
    o.m.position.set(o.x, o.y, o.z);
    o.m.rotation.set(0, o.life * 5, Math.sin(o.life * 9) * 0.2);
    o.m.scale.setScalar(1.5);
    fx.flame(o.x, o.y - 0.7, o.z, 0, -3, 0, 1.3, 0xffb03a);
    fx.add({ x: o.x, y: o.y, z: o.z, vx: (Math.random() - 0.5) * 3, vy: -1, vz: (Math.random() - 0.5) * 3, life: 0.7, s: 0.4, s1: 0.1, c: col(0xffe08a, 2), kind: P.spark });
  }
  explode(o) {
    const R = this.race, fx = this.fx;
    fx.firework(o.x, o.y + 1.5, o.z, 0xff4a3a, 0.9, 70);
    fx.after(0.12, () => fx.firework(o.x, o.y + 4, o.z, FIREWORK[1], 0.8, 50));
    fx.after(0.26, () => fx.firework(o.x, o.y + 7, o.z, FIREWORK[2], 0.7, 40));
    fx.ring(o.x, o.y - 1, o.z, 10, 0xffc61a, 0.6, 1);
    R.sound("bigbang", o, 1);
    R.shakeAll(o, 1);
    for (const r of R.racers) {
      const k = r.kart, d = Math.hypot(k.x - o.x, k.z - o.z);
      if (d > 9 || Math.abs(k.y - o.y) > 7) continue;
      if (k.hit(d < 4.5 ? "tumble" : "spin", o.owner)) R.onHit(r, o.owner, "hanabi");
    }
    this.kill(o);
  }
  dispose() {
    for (const o of this.list) this.scene.remove(o.m);
    this.list = [];
  }
}

// カートに重ねる見た目（あわ、だるま、龍、太鼓、ネコ）
export class Aura {
  constructor(scene, root) {
    this.scene = scene;
    this.root = root;
    this.segs = [];
    this.trail = [];
  }
  get(name, make) {
    if (!this[name]) {
      this[name] = make();
      this[name].userData.live = true;
    }
    return this[name];
  }
  update(r, dt, t, fx) {
    const k = r.kart, root = this.root;
    // シャボン
    if (k.shield > 0 || this.bub?.visible) {
      const b = this.get("bub", () => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(1.85, 26, 18), new THREE.MeshStandardMaterial({ color: 0xbfefff, transparent: true, opacity: 0.26, roughness: 0.03, metalness: 0.1, envMapIntensity: 2.2, depthWrite: false, emissive: 0x3a7fa8, emissiveIntensity: 0.25 }));
        m.renderOrder = 7;
        root.add(m);
        return m;
      });
      b.visible = k.shield > 0;
      const s = Math.min(1, (12 - k.shield) * 4) * (k.shield < 2 ? 0.94 + Math.sin(t * 20) * 0.05 : 1);
      b.position.set(0, 1.0, 0);
      b.scale.set(s * (1 + Math.sin(t * 5) * 0.025), s * (1 + Math.cos(t * 4.3) * 0.025), s * 1.06);
    }
    // だるま
    const dOn = k.daruma > 0;
    if (dOn || this.dar?.visible) {
      const d = this.get("dar", () => {
        const m = new THREE.Mesh(geo("darBig", (g) => darumaShape(g, 2.0)), toyMat());
        m.castShadow = true;
        root.add(m);
        return m;
      });
      d.visible = dOn;
      r.model.tilt.visible = !dOn;
      if (dOn) {
        const e = ease.outBack(clamp((7.5 - k.daruma) / 0.35, 0, 1)) * (k.daruma < 0.25 ? k.daruma / 0.25 : 1);
        d.position.set(0, 1.28 * e, 0);
        d.scale.setScalar(Math.max(0.01, e * (1 + Math.sin(t * 16) * 0.03)));
        d.rotation.set(Math.sin(t * 9) * 0.12, 0, Math.sin(t * 7) * 0.2 - k.lean * 0.3);
        if (Math.random() < 0.7) fx.add({ x: k.x + (Math.random() - 0.5) * 3, y: k.y + Math.random() * 2.6, z: k.z + (Math.random() - 0.5) * 3, vy: 1.5, life: 0.5, s: 0.5, s1: 0.05, c: col(Math.random() < 0.5 ? 0xffd94a : 0xff7a5a, 2), kind: P.spark, vr: 5 });
      } else r.model.tilt.visible = true;
    }
    // 龍
    const on = k.dragon > 0;
    if (on || this.head?.visible) {
      const h = this.get("head", () => {
        const m = new THREE.Mesh(geo("drHead", (g) => dragonHead(g, 1.45)), toyMat());
        m.castShadow = true;
        this.scene.add(m);
        return m;
      });
      if (!this.segs.length)
        for (let i = 0; i < 13; i++) {
          const m = new THREE.Mesh(geo("drSeg", (g) => dragonSegment(g, 0.92)), toyMat());
          m.castShadow = true;
          m.userData.live = true;
          this.scene.add(m);
          this.segs.push(m);
        }
      h.visible = on;
      for (const s of this.segs) s.visible = on;
      if (on) {
        const fx0 = Math.sin(k.yaw), fz0 = Math.cos(k.yaw), g = ease.outBack(clamp((6.2 - k.dragon) / 0.5, 0, 1));
        // 頭のうしろに、走った道すじに沿って胴体を並べる（カメラの前には来ない長さ）
        const T = this.trail, top = [k.x + fx0 * 2.5, k.y - 0.15, k.z + fz0 * 2.5];
        if (!T.length || Math.hypot(top[0] - T[0][0], top[2] - T[0][2]) > 0.3) T.unshift(top);
        if (T.length > 60) T.length = 60;
        const on2 = (w) => {
          let a = top;
          for (const b of T) {
            const l = Math.hypot(a[0] - b[0], a[2] - b[2]);
            if (l >= w && l > 1e-4) return [a[0] + ((b[0] - a[0]) * w) / l, a[1] + ((b[1] - a[1]) * w) / l, a[2] + ((b[2] - a[2]) * w) / l];
            w -= l;
            a = b;
          }
          return [a[0] - fx0 * w, a[1], a[2] - fz0 * w];
        };
        h.position.set(k.x + fx0 * 3.4, k.y + 0.6 + Math.sin(t * 5) * 0.18, k.z + fz0 * 3.4);
        h.rotation.set(Math.sin(t * 5) * 0.06, k.yaw, Math.sin(t * 3) * 0.1 - k.lean * 0.2);
        h.scale.setScalar(Math.max(0.01, g));
        this.segs.forEach((s, i) => {
          const p = on2(0.3 + i * 0.62), q = on2(i * 0.62);
          const w = Math.sin(t * 6 - i * 0.7) * 0.35 * Math.min(1, i * 0.25), hx = q[0] - p[0], hz = q[2] - p[2];
          s.position.set(p[0], p[1] + 0.1 + w, p[2]);
          if (hx * hx + hz * hz > 1e-4) s.rotation.set(0, Math.atan2(hx, hz), 0);
          s.scale.setScalar(Math.max(0.01, g * (1 - i * 0.06)));
        });
        if (Math.random() < 0.8) fx.add({ x: k.x + (Math.random() - 0.5) * 4, y: k.y + Math.random() * 1.4, z: k.z + (Math.random() - 0.5) * 4, vy: 0.8, life: 0.6, s: 0.9, s1: 2, c: col(0xffffff), a: 0.35, kind: P.puff, add: 0 });
      } else this.trail.length = 0;
    }
    // 太鼓
    r.drum = Math.max(0, (r.drum ?? 0) - dt);
    if (r.drum > 0 || this.drm?.visible) {
      const d = this.get("drm", () => {
        const m = new THREE.Mesh(itemGeo("taiko"), toyMat());
        root.add(m);
        return m;
      });
      d.visible = r.drum > 0;
      const e = ease.outBack(clamp((0.9 - r.drum) / 0.2, 0, 1)) * clamp(r.drum / 0.2, 0, 1);
      d.position.set(0, 3.3, 0);
      d.rotation.y = t * 3;
      d.scale.setScalar(Math.max(0.01, e * 1.7 * (1 + Math.sin(t * 40) * 0.08)));
    }
    // ネコ
    r.cat = Math.max(0, (r.cat ?? 0) - dt);
    k.magnet = Math.max(0, (k.magnet ?? 0) - dt);
    if (r.cat > 0 || this.catM?.visible) {
      const d = this.get("catM", () => {
        const m = new THREE.Mesh(itemGeo("neko"), toyMat());
        root.add(m);
        return m;
      });
      d.visible = r.cat > 0;
      const e = ease.outBack(clamp((8 - r.cat) / 0.3, 0, 1)) * clamp(r.cat / 0.3, 0, 1);
      d.position.set(0, 3.2 + Math.sin(t * 4) * 0.12, 0);
      d.rotation.set(0, Math.sin(t * 2) * 0.5 + Math.PI, Math.sin(t * 8) * 0.12);
      d.scale.setScalar(Math.max(0.01, e * 1.05));
    }
  }
  dispose() {
    for (const m of [this.head, ...this.segs]) if (m) this.scene.remove(m);
    this.bub?.material.dispose();
    this.bub?.geometry.dispose();
  }
}
export { propMat, ITEMS };
