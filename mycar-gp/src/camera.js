// 追いかけるカメラ、運転席の前からのカメラ、中継のようなカメラ
import * as THREE from "three";
import { clamp, damp, dampAngle, lerp, wrapAngle, TAU, mod } from "./util.js";

const _v = new THREE.Vector3();
export const VIEWS = ["うしろ", "近く", "前"];
export class ChaseCam {
  constructor(aspect, far) {
    this.cam = new THREE.PerspectiveCamera(58, aspect, 0.2, far);
    this.yaw = 0;
    this.y = 0;
    this.look = new THREE.Vector3();
    this.fov = 58;
    this.shake = 0;
    this.t = 0;
    this.first = true;
    this.fwd = new THREE.Vector3(0, 0, 1);
    this.roll = 0;
    this.gp = 0;
    this.lag = 0;
  }
  setAspect(a) {
    this.cam.aspect = a;
    this.applyFov();
  }
  applyFov() {
    const a = this.cam.aspect;
    let f = this.fov;
    // 縦長の画面では、横に見える広さを保つ
    if (a < 1.3) f = clamp((2 * Math.atan((Math.tan((f * Math.PI) / 360) * 1.3) / a) * 180) / Math.PI, f, a < 0.75 ? 86 : 78);
    if (Math.abs(this.cam.fov - f) > 0.01 || this.a0 !== a) {
      this.cam.fov = f;
      this.a0 = a;
      this.cam.updateProjectionMatrix();
    }
  }
  bump(k) {
    this.shake = Math.min(1, this.shake + k);
  }
  follow(c, dt, { view = 0, back = false, floor = null } = {}) {
    this.t += dt;
    const D = c.dims, u = Math.max(0, c.u), sp = clamp(u / 62, 0, 1.15), tall = clamp((1.3 - this.cam.aspect) / 0.7, 0, 1);
    const mv = u > 4 ? wrapAngle(Math.atan2(c.vx, c.vz) - c.yaw) : 0;
    const target = wrapAngle(c.yaw + clamp(mv, -0.6, 0.6) * 0.45);
    if (this.first) {
      this.yaw = target;
      this.y = c.y;
      this.gp = c.gp;
      this.first = false;
    }
    // 少しおくれて回ると、車の向きが変わったことが見える
    this.yaw = dampAngle(this.yaw, target, 3.6, dt);
    this.yaw = wrapAngle(target + clamp(wrapAngle(this.yaw - target), -0.24, 0.24));
    this.y = damp(this.y, c.y, 11, dt);
    this.gp = damp(this.gp, c.gp, 4.5, dt);
    this.shake = damp(this.shake, 0, 5, dt);
    // 加速すると少しはなれ、ブレーキで近づく
    this.lag = damp(this.lag, clamp(c.ax * 0.045, -0.42, 0.34), 3, dt);
    const j = this.shake * 0.24 + (c.q.onRoad ? 0 : 0.02) * clamp(u / 15, 0, 1) + sp * sp * 0.006, jx = Math.sin(this.t * 53) * j, jy = Math.sin(this.t * 47 + 1) * j;
    const cam = this.cam;
    cam.up.set(0, 1, 0);
    if (view === 2 && !back) {
      // 車の先から見る
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), z = D.front + 0.12, h = 0.82, gp = c.gp - c.pitch * 0.35;
      cam.position.set(c.x + fx * z, c.y + h + Math.sin(gp) * z + jy * 0.5, c.z + fz * z);
      this.look.set(cam.position.x + fx * 20, cam.position.y + Math.tan(gp) * 20 - 0.5, cam.position.z + fz * 20);
      cam.lookAt(this.look);
      cam.rotateZ(c.gr * 0.8 - c.lean * 0.4);
      this.fov = 64 + sp * 13;
      this.applyFov();
      this.fwd.set(fx, 0, fz);
      return;
    }
    const near = view === 1, L = D.front - D.back, yaw = this.yaw + (back ? Math.PI : 0), sx = Math.sin(yaw), sz = Math.cos(yaw), sl = this.gp * (back ? -1 : 1);
    const R = L / 2 + (near ? 2.5 : 4.3) + tall * 1.6 + sp * 0.5 + this.lag, H = Math.max(1.4, D.height * 0.8 + (near ? 0.34 : 0.92)) + tall * 0.75;
    const cz = (D.front + D.back) / 2, ox = c.x + Math.sin(c.yaw) * cz, oz = c.z + Math.cos(c.yaw) * cz;
    let y = this.y + H - Math.sin(sl) * R * 0.86;
    const px = ox - sx * R + jx, pz = oz - sz * R;
    if (floor) y = Math.max(y, floor(px, pz) + 0.75);
    cam.position.set(px, y + jy, pz);
    this.look.set(ox + sx * 7, this.y + H * 0.5 + Math.sin(sl) * 7 - tall * 0.1, oz + sz * 7);
    cam.lookAt(this.look);
    this.roll = damp(this.roll, c.gr * 0.45, 5, dt);
    cam.rotateZ(this.roll);
    this.fov = (near ? 56 : 51) + sp * 15 + tall * 3;
    this.applyFov();
    this.fwd.set(sx, 0, sz);
  }
}

// 中継のカメラ。道ばた、車の横、上空などを切りかえる
export class ShowCam extends ChaseCam {
  constructor(aspect, far) {
    super(aspect, far);
    this.left = 0;
    this.mode = -1;
    this.fix = new THREE.Vector3();
    this.c = null;
  }
  cut(c, floor, mode) {
    this.mode = mode;
    this.c = c;
    this.left = [6.5, 4.2, 4.6, 5][mode];
    this.first = true;
    this.a = Math.random() < 0.5 ? 1 : -1;
    this.t2 = 0;
    const p = c.course.main, u = Math.max(10, c.u);
    // 横を走るカメラは、広くあいている側に置く
    if (mode === 1) {
      const f = p.frame(c.q.s, 0, {});
      this.a = f.wr - c.q.d > f.wl + c.q.d ? -1 : 1;
    }
    if (mode === 0 || mode === 3) {
      // 道ばたの三脚。低いほうは、壁やガードレールの内がわに置く
      const f = p.frame(c.q.s + u * (mode ? 1.7 : 2.6), 0, {}), k = p.curv[f.i], sd = Math.abs(k) > 0.004 ? -Math.sign(k) : this.a, d = sd * ((sd > 0 ? f.wr : f.wl) + (mode ? -0.55 : 3.2));
      this.fix.set(f.x - f.hz * d, f.cy + (mode ? 0.85 : 2.6 + Math.random() * 2.3), f.z + f.hx * d);
      if (floor) this.fix.y = Math.max(this.fix.y, floor(this.fix.x, this.fix.z) + 1.2);
    }
  }
  update(c, dt, floor) {
    this.left -= dt;
    this.t2 += dt;
    if (this.left <= 0 || this.mode < 0 || this.c !== c) this.cut(c, floor, this.mode < 0 ? 1 : mod(this.mode + 1 + Math.floor(Math.random() * 2), 4));
    const cam = this.cam, D = c.dims;
    cam.up.set(0, 1, 0);
    if (this.mode === 0 || this.mode === 3) {
      cam.position.copy(this.fix);
      _v.set(c.x, c.y + D.height * 0.45, c.z);
      if (this.t2 <= dt * 1.5) this.look.copy(_v);
      this.look.lerp(_v, 1 - Math.exp(-11 * dt));
      cam.lookAt(this.look);
      const d = cam.position.distanceTo(_v);
      const f = clamp((this.mode ? 1500 : 720) / Math.max(9, d), 9, this.mode ? 66 : 46);
      this.fov = this.t2 <= dt * 1.5 ? f : damp(this.fov, f, 4, dt);
      this.applyFov();
      if (d > 70 && this.t2 > 2.4 && (_v.x - cam.position.x) * c.vx + (_v.z - cam.position.z) * c.vz > 0) this.left = 0;
    } else if (this.mode === 1) {
      // 車のななめ前や横を、いっしょに走りながら写す
      const a = c.yaw + this.a * (2.45 - this.t2 * 0.16), R = 5.4 + D.front * 0.6;
      let y = c.y + 0.95 + this.t2 * 0.07;
      let px = c.x + Math.sin(a) * R, pz = c.z + Math.cos(a) * R;
      // 壁の外に出ないように、道の内がわへよせる
      const f = c.course.main.frame(c.q.s, 0, (this.f ??= {})), dc = c.q.d - (px - c.x) * f.hz + (pz - c.z) * f.hx, k = clamp(dc, 0.7 - f.wl, f.wr - 0.7) - dc;
      px -= f.hz * k;
      pz += f.hx * k;
      if (floor) y = Math.max(y, floor(px, pz) + 0.35);
      cam.position.set(px, y, pz);
      this.look.set(c.x, c.y + D.height * 0.42, c.z);
      cam.lookAt(this.look);
      this.fov = 44;
      this.applyFov();
    } else this.follow(c, dt, { view: 0, floor });
    this.fwd.set(c.x - cam.position.x, 0, c.z - cam.position.z);
    if (this.fwd.lengthSq() < 1e-4) this.fwd.set(0, 0, 1);
    this.fwd.normalize();
  }
  // コースの紹介。空から見わたす
  fly(p, t, dur, floor, from, to, h, side) {
    const k = clamp(t / dur, 0, 1), e = k * k * (3 - 2 * k), s = lerp(from, to, e), f = p.frame(s, 0, {}), g = p.frame(s + 62, 0, {});
    let y = f.cy + h;
    const x = f.x - f.hz * side, z = f.z + f.hx * side;
    if (floor) y = Math.max(y, floor(x, z) + 3);
    this.cam.up.set(0, 1, 0);
    this.cam.position.set(x, y, z);
    this.look.set(g.x, g.cy + 1.5, g.z);
    this.cam.lookAt(this.look);
    this.fov = 52;
    this.applyFov();
    this.fwd.set(g.x - x, 0, g.z - z).normalize();
    this.first = true;
    this.mode = -1;
  }
}
export { TAU };
