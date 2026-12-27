// 追いかけるカメラ、コース紹介、ゴール後の回りこみ
import * as THREE from "three";
import { clamp, damp, dampAngle, lerp, wrapAngle, TAU, ease, mod } from "./util.js";

export class ChaseCam {
  constructor(aspect, far) {
    this.cam = new THREE.PerspectiveCamera(60, aspect, 0.25, far);
    this.yaw = 0;
    this.y = 0;
    this.pos = new THREE.Vector3();
    this.look = new THREE.Vector3();
    this.fov = 60;
    this.shake = 0;
    this.kick = 0;
    this.t = 0;
    this.first = true;
    this.fwd = new THREE.Vector3();
    this.back = false;
    this.roll = 0;
    this.dist = 1;
  }
  setAspect(a) {
    this.cam.aspect = a;
    this.applyFov();
  }
  applyFov() {
    const a = this.cam.aspect;
    let f = this.fov;
    // 縦長の画面では横の見える広さを保つ
    if (a < 1.25) {
      const hf = 2 * Math.atan(Math.tan((f * Math.PI) / 360) * 1.25);
      f = clamp((2 * Math.atan(Math.tan(hf / 2) / a) * 180) / Math.PI, f, a < 0.75 ? 84 : 78);
    }
    if (Math.abs(this.cam.fov - f) > 0.01 || this.aspect0 !== a) {
      this.cam.fov = f;
      this.aspect0 = a;
      this.cam.updateProjectionMatrix();
    }
  }
  bump(k) {
    this.shake = Math.min(1, this.shake + k);
  }
  follow(k, dt, o = {}) {
    this.t += dt;
    const back = !!o.back;
    const tall = clamp((1.25 - this.cam.aspect) / 0.7, 0, 1);
    const target = k.rescueT > 0 ? k.yaw : wrapAngle(k.dir + wrapAngle(k.yaw - k.dir) * (k.drifting ? 0.32 : 0.55));
    if (this.first) {
      this.yaw = target;
      this.y = k.y;
      this.first = false;
    }
    this.yaw = dampAngle(this.yaw, target, k.spinT > 0 ? 1.6 : k.drifting ? 4.6 : 7, dt);
    this.y = damp(this.y, k.y, k.grounded ? 13 : 7, dt);
    if (Math.abs(this.y - k.y) > 5) this.y = k.y + Math.sign(this.y - k.y) * 5;
    const sp = clamp(k.v / k.c.v, 0, 1.6);
    const boost = k.boostT > 0 || k.daruma > 0 || k.dragon > 0 ? 1 : 0;
    this.kick = damp(this.kick, boost, boost ? 9 : 3, dt);
    this.fov = 58 + sp * 6 + this.kick * 11;
    const big = k.dragon > 0 ? 1.45 : k.gliding ? 1.18 : 1;
    this.dist = damp(this.dist, big, 3, dt);
    const D = (5.7 + sp * 0.5 - this.kick * 0.35 + tall * 0.9) * this.dist, H = (2.5 + tall * 0.95) * (0.75 + 0.25 * this.dist);
    const yaw = this.yaw + (back ? Math.PI : 0);
    const sx = Math.sin(yaw), sz = Math.cos(yaw);
    const pitch = clamp(k.pitch, -0.35, 0.35) * (back ? -1 : 1);
    this.py = damp(this.py ?? 0, pitch, 4, dt);
    const cx = k.x - sx * D, cz = k.z - sz * D, cy = this.y + H - this.py * D * 0.75;
    this.pos.set(cx, cy, cz);
    if (o.floor) this.pos.y = Math.max(this.pos.y, o.floor(cx, cz) + 0.9);
    this.look.set(k.x + sx * 4.2, this.y + 1.15 + this.py * 3.4 - tall * 0.1, k.z + sz * 4.2);
    this.shake = damp(this.shake, 0, 5, dt);
    const j = this.shake * 0.35 + this.kick * 0.018;
    if (j > 0.001) {
      this.pos.x += Math.sin(this.t * 53) * j;
      this.pos.y += Math.sin(this.t * 47 + 1) * j * 0.8;
    }
    this.cam.position.copy(this.pos);
    this.cam.up.set(0, 1, 0);
    this.cam.lookAt(this.look);
    this.roll = damp(this.roll, -k.lean * 0.035, 5, dt);
    this.cam.rotateZ(this.roll);
    this.applyFov();
    this.fwd.set(sx, 0, sz);
  }
  // ゴールしたあと、横から回りこむ
  orbit(k, dt, t) {
    const a = k.yaw + Math.PI * 0.86 + Math.sin(t * 0.33) * 0.7 + smooth01(t / 1.4) * Math.PI * 0.0;
    const tall = clamp((1.25 - this.cam.aspect) / 0.7, 0, 1);
    const D = 5.8 + tall * 1.6;
    const px = k.x - Math.sin(a) * D, pz = k.z - Math.cos(a) * D, py = k.y + 1.75;
    const e = 1 - Math.exp(-3.2 * dt);
    this.pos.lerp(_v.set(px, py, pz), t < 0.05 ? 0 : e * 1.8 > 1 ? 1 : e * 1.8);
    this.look.lerp(_v.set(k.x, k.y + 1.05, k.z), e * 3 > 1 ? 1 : e * 3);
    this.fov = damp(this.fov, 48, 2, dt);
    this.cam.position.copy(this.pos);
    this.cam.up.set(0, 1, 0);
    this.cam.lookAt(this.look);
    this.applyFov();
    this.fwd.set(k.x - px, 0, k.z - pz).normalize();
    this.first = true;
  }
  // コース紹介。3つの場面をつなぐ
  intro(course, t, shots, floor) {
    const n = shots.length, dur = 2.5;
    const i = clamp(Math.floor(t / dur), 0, n - 1), f = clamp(t / dur - i, 0, 1);
    const s = shots[i];
    const p = course.main;
    const a = p.frame(p.sOfU(s.u) + lerp(0, s.go ?? 26, f), s.d ?? 0, {});
    const side = s.side ?? 14;
    const wx = a.x - a.hz * side, wz = a.z + a.hx * side;
    let y = a.cy + (s.h ?? 9);
    if (floor) y = Math.max(y, floor(wx, wz) + 2.4);
    const b = p.frame(a.s + (s.look ?? 30), 0, {});
    this.cam.position.set(wx, y, wz);
    this.cam.up.set(0, 1, 0);
    this.look.set(b.x, b.cy + (s.ly ?? 2.5), b.z);
    this.cam.lookAt(this.look);
    this.fov = s.fov ?? 55;
    this.applyFov();
    this.fwd.set(this.look.x - wx, 0, this.look.z - wz).normalize();
    this.first = true;
    return t >= n * dur;
  }
}
const _v = new THREE.Vector3();
const smooth01 = (t) => ease.inOut(clamp(t, 0, 1));

// タイトル画面などの自動カメラ。先頭争いを追いかける
export class ShowCam {
  constructor(aspect, far) {
    this.c = new ChaseCam(aspect, far);
    this.cam = this.c.cam;
    this.t = 0;
    this.mode = 0;
    this.k = null;
    this.fixed = new THREE.Vector3();
  }
  update(race, dt, floor) {
    this.t -= dt;
    if (this.t <= 0 || !this.k) {
      this.t = 5 + Math.random() * 2.5;
      this.mode = (this.mode + 1) % 3;
      this.k = race.racers[Math.floor(Math.random() * Math.min(5, race.racers.length))].kart;
      this.c.first = true;
      if (this.mode === 1) {
        const p = this.k.course.main, f = p.frame(this.k.q.s + 62, 0, {});
        const sd = Math.random() < 0.5 ? -1 : 1, d = sd * ((sd > 0 ? f.wr : f.wl) + 1.5);
        this.fixed.set(f.x - f.hz * d, f.cy + 2.4 + Math.random() * 3, f.z + f.hx * d);
        if (floor) this.fixed.y = Math.max(this.fixed.y, floor(this.fixed.x, this.fixed.z) + 1.6);
      }
      this.a = Math.random() * TAU;
    }
    const k = this.k, c = this.c;
    if (this.mode === 0) c.follow(k, dt, { floor });
    else if (this.mode === 1) {
      c.cam.position.copy(this.fixed);
      c.look.lerp(_v.set(k.x, k.y + 0.9, k.z), 1 - Math.exp(-9 * dt));
      c.cam.lookAt(c.look);
      const d = c.cam.position.distanceTo(c.look);
      c.fov = damp(c.fov, clamp(900 / Math.max(8, d), 24, 62), 3, dt);
      c.applyFov();
      c.fwd.subVectors(c.look, c.cam.position).setY(0).normalize();
      if (d > 95) this.t = Math.min(this.t, 0.1);
    } else {
      this.a += dt * 0.35;
      const D = 6.4;
      const px = k.x + Math.sin(k.yaw + this.a) * D, pz = k.z + Math.cos(k.yaw + this.a) * D;
      c.cam.position.set(px, Math.max(k.y + 1.5, floor ? floor(px, pz) + 0.6 : -99), pz);
      c.look.set(k.x, k.y + 1, k.z);
      c.cam.lookAt(c.look);
      c.fov = 50;
      c.applyFov();
      c.fwd.set(k.x - px, 0, k.z - pz).normalize();
    }
    return c;
  }
}
export { mod };
