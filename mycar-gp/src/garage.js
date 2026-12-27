// 車をえらぶ場所。屋根つきの駐車場に1台を置いて、まわりから見る
import * as THREE from "three";
import { CarView, loadCar } from "./car/model.js";
import { canvas, tex, concreteTex, FONT_N } from "./textures.js";
import { clamp, damp } from "./util.js";

export class Garage {
  constructor(renderer, Q) {
    this.Q = Q;
    const s = (this.scene = new THREE.Scene());
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
    this.scene.background = new THREE.Color(0x2a2f33);
    // 天井の明かりが車体に映る
    const e = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
    e.background = new THREE.Color(0x15181a);
    const box = (w, h, d, x, y, z, c, k = 1) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      e.add(m);
    };
    box(40, 0.1, 40, 0, -1, 0, 0x4a4d4e, 0.6);
    for (const x of [-7.5, -2.5, 2.5, 7.5]) box(0.7, 0.1, 24, x, 5.4, 0, 0xffffff, 15);
    box(26, 4.5, 0.2, 0, 1.6, -15, 0xc8cdd0, 0.8);
    box(26, 4.5, 0.2, 0, 1.6, 15, 0xc8cdd0, 1.7);
    box(0.2, 4.5, 26, 15, 1.6, 0, 0x9fb6c9, 1.3);
    box(0.2, 4.5, 26, -15, 1.6, 0, 0x8d9296, 0.8);
    this.env = pm.fromScene(e, 0.02);
    pm.dispose();
    e.traverse((o) => (o.geometry?.dispose(), o.material?.dispose()));
    s.environment = this.env.texture;
    s.environmentIntensity = 0.95;
    const key = new THREE.DirectionalLight(0xfff6ea, 1.5);
    key.position.set(5, 11, 6);
    if (Q.shadow) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 2, far: 26 });
      key.shadow.bias = -0.0006;
      key.shadow.radius = 5;
      key.shadow.intensity = 0.6;
    }
    s.add(key, new THREE.HemisphereLight(0xdfe8ee, 0x3a3c3c, 0.7));
    // 床：白い枠と番号
    const [c, g] = canvas(1024, 1024);
    g.fillStyle = "#54585a";
    g.fillRect(0, 0, 1024, 1024);
    const con = concreteTex?.().image;
    if (con) {
      g.globalCompositeOperation = "multiply";
      g.drawImage(con, 0, 0, 1024, 1024);
      g.globalCompositeOperation = "source-over";
    }
    g.fillStyle = "#e9e9e4";
    const M = 1024 / 24;
    for (const x of [-7.6, -2.55, 2.4, 7.45]) g.fillRect((12 + x) * M, (12 - 3.6) * M, 0.15 * M, 6.6 * M);
    g.fillRect((12 - 9) * M, (12 - 3.75) * M, 18 * M, 0.15 * M);
    this.num = [c, g];
    this.floor0 = canvas(1024, 1024)[0];
    this.floor0.getContext("2d").drawImage(c, 0, 0);
    this.floorT = tex(c, { repeat: false });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: this.floorT, roughness: 0.42, metalness: 0 }));
    floor.receiveShadow = true;
    s.add(floor);
    // 部屋。手前の壁は、裏から見ると消える
    const M2 = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.BackSide }), add = (geo, m, x, y, z) => {
      const q = new THREE.Mesh(geo, m);
      q.position.set(x, y, z);
      s.add(q);
      return q;
    };
    add(new THREE.BoxGeometry(34, 5.2, 30), [M2(0xb6bcbe), M2(0xb6bcbe), M2(0x666c70), M2(0x4b5052, 0.6), M2(0xb6bcbe), M2(0xb6bcbe)], 0, 2.59, 0);
    add(new THREE.BoxGeometry(33.9, 0.8, 29.9), [M2(0x0b57a4), M2(0x0b57a4), new THREE.MeshBasicMaterial({ visible: false }), new THREE.MeshBasicMaterial({ visible: false }), M2(0x0b57a4), M2(0x0b57a4)], 0, 0.95, 0);
    const wall = new THREE.MeshStandardMaterial({ color: 0xc3c8ca, roughness: 0.85 }), band = new THREE.MeshStandardMaterial({ color: 0x0b57a4, roughness: 0.7 });
    const col = new THREE.BoxGeometry(0.7, 5.2, 0.7), cb = new THREE.BoxGeometry(0.72, 0.8, 0.72);
    this.cols = [];
    for (const [x, z] of [[-10.1, -7.5], [-5.05, -7.5], [5.05, -7.5], [10.1, -7.5], [-10.1, 7.5], [-5.05, 7.5], [5.05, 7.5], [10.1, 7.5]]) this.cols.push(add(col, wall, x, 2.6, z), add(cb, band, x, 0.95, z));
    const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.3), fog: false });
    for (const x of [-7.5, -2.5, 2.5, 7.5]) add(new THREE.BoxGeometry(0.22, 0.08, 20), lm, x, 5.1, 0);
    this.a = 0.7;
    this.h = 0.2;
    this.R = 11;
    this.shift = [0, 0];
    this.sh = [0, 0];
    this.yaw = 0;
    this.auto = 1;
    this.t = 0;
  }
  async show(id, no) {
    const tk = (this.tk = (this.tk ?? 0) + 1), a = await loadCar(id, !!this.Q.half);
    if (tk !== this.tk) return null;
    this.v?.dispose();
    this.v = new CarView(a, { shadow: true });
    this.scene.add(this.v.g);
    this.L = a.dims.front - a.dims.back;
    this.cz = (a.dims.front + a.dims.back) / 2;
    this.H = a.dims.height;
    this.drop = 0;
    // 床の番号を書きかえる
    const [c, g] = this.num, M = 1024 / 24;
    void c;
    g.drawImage(this.floor0, 0, 0);
    if (no) {
      g.fillStyle = "#e9e9e4";
      g.font = `800 ${1.9 * M}px "${FONT_N}"`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(no), 12 * M, (12 + 3.75) * M);
    }
    this.floorT.needsUpdate = true;
    return this.v;
  }
  lamp(on) {
    this.v?.lamp(on ? 1 : 0, on ? 1 : 0, 0);
  }
  update(dt, w, h, drag = 0) {
    this.t += dt;
    this.auto = drag ? 0 : Math.min(1, this.auto + dt * 0.5);
    this.a += drag + dt * 0.26 * this.auto;
    const c = this.cam, asp = w / h;
    this.drop = Math.min(1, (this.drop ?? 0) + dt * 3.2);
    if (this.v) {
      const q = 1 - (1 - this.drop) ** 3;
      this.v.pose(0, 0, -this.cz + (1 - q) * -2.2, 0, q * 4);
      this.v.tilt.rotation.x = Math.sin(q * Math.PI) * 0.018;
    }
    for (const i of [0, 1]) this.sh[i] = damp(this.sh[i], this.shift[i], 7, dt);
    const need = (this.L ?? 4.8) * 1.28, vis = asp * (1 - Math.abs(this.shift[0]) * 1.7);
    const f = 30, R = clamp(need / (2 * Math.tan((f * Math.PI) / 360) * Math.min(vis, 1.62 * (1 - Math.abs(this.shift[1]) * 1.3))), 8.2, 21);
    this.R = damp(this.R, R, 5, dt);
    c.position.set(Math.sin(this.a) * this.R, 1.35 + this.R * this.h * 0.62, Math.cos(this.a) * this.R);
    // 天井や壁より手前にいる
    c.position.y = Math.min(c.position.y, 4.6);
    for (const q of this.cols) q.visible = q.position.x * c.position.x + q.position.z * c.position.z < 0;
    c.lookAt(0, (this.H ?? 1.5) * 0.44, 0);
    c.fov = f;
    c.aspect = asp;
    c.setViewOffset(w, h, -this.sh[0] * w, -this.sh[1] * h, w, h);
    c.updateProjectionMatrix();
  }
  dispose() {
    this.v?.dispose();
    this.scene.traverse((o) => (o.geometry?.dispose(), o.material?.dispose?.()));
    this.floorT.dispose();
    this.env.dispose();
  }
}
