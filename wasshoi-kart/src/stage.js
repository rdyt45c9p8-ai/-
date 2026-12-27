// レーサー選びの舞台と、表彰台
import * as THREE from "three";
import { Geo, shade } from "./geo.js";
import { RacerModel } from "./models.js";
import { bakeSky, bakeEnv } from "./sky.js";
import { propMat, toyMat, U } from "./materials.js";
import { patternTex, softTex } from "./textures.js";
import { FX, FIREWORK } from "./fx.js";
import { TAU, damp, ease, clamp, rnd } from "./util.js";

function drumStage(g, r, h, c = 0xc8352b) {
  g.lathe([[0, 0], [r * 0.92, 0], [r, h * 0.2], [r * 1.02, h * 0.5], [r, h * 0.8], [r * 0.94, h], [0, h]], { c, c2: shade(c, -0.3), seg: 48, rough: 0.4 });
  g.cyl(r * 0.93, r * 0.93, 0.05, { p: [0, h + 0.02, 0], c: 0xf7e7c6, seg: 48, rough: 0.8 });
  g.torus(r * 0.93, 0.07, { p: [0, h + 0.03, 0], r: [Math.PI / 2, 0, 0], c: 0x3a2a2a, seg: 48, tube: 6 });
  for (let i = 0; i < 30; i++) g.sphere(0.07, { p: [Math.cos((i / 30) * TAU) * r * 1.0, h * 0.8, Math.sin((i / 30) * TAU) * r * 1.0], c: 0xffc61a, metal: 0.6, rough: 0.3, seg: 7 });
}

export class Stage {
  constructor(renderer, kind, Q) {
    this.r = renderer;
    this.kind = kind;
    const s = (this.scene = new THREE.Scene());
    const night = kind === "podium";
    U.night.value = night ? 1 : 0;
    U.sunDir.value.set(0.4, 0.7, 0.6).normalize();
    U.rim.value.set(night ? 0x6a7ad8 : 0xa8c8ff);
    this.sky = bakeSky(renderer, night ? { top: 0x0b1244, mid: 0x28318a, horizon: 0x7a4fb0, low: 0x2a1c58, stars: 1, milky: 0.7, clouds: 0.1, puffs: 0, cloudColor: 0xb090e8, sunSize: 0, sunGlow: 0, sunDir: [0.4, 0.7, 0.6], sunColor: 0xffffff } : { top: 0x2f7fe0, mid: 0x7cc4f5, horizon: 0xfff0c8, clouds: 0.3, puffs: 1, sunDir: [0.4, 0.7, 0.6], sunColor: 0xfff0d0 }, 512);
    this.env = bakeEnv(renderer, this.sky.texture, {});
    s.environment = this.env.texture;
    s.environmentIntensity = night ? 0.55 : 0.85;
    s.background = this.sky.texture;
    const sun = (this.sun = new THREE.DirectionalLight(night ? 0xfff0dc : 0xfff2dc, night ? 2.4 : 2.9));
    sun.position.set(6, 10, 9);
    if (Q.shadow) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 8, bottom: -6, near: 1, far: 34 });
      sun.shadow.normalBias = 0.03;
    }
    s.add(sun, new THREE.HemisphereLight(night ? 0x8a94e8 : 0xcfe6ff, night ? 0x4a3560 : 0xb08a6a, night ? 1.3 : 1.35));
    this.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    this.t = 0;
    this.models = [];
    this.live = new THREE.Group();
    s.add(this.live);
    this.lamps = [];
    const g = new Geo();
    if (kind === "select") {
      drumStage(g, 2.7, 0.75);
      g.cyl(16, 16, 0.2, { p: [0, -0.1, 0], c: 0xd9b27a, c2: 0xb98a52, seg: 40, rough: 0.9 });
      // 奥の幕と柱
      const w = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 6.4, 40, 1, true, Math.PI * 0.62, Math.PI * 0.76), new THREE.MeshLambertMaterial({ map: patternTex("wave", "#1b378a", "#2b4aa3", 64), side: THREE.BackSide }));
      w.material.map.repeat.set(9, 3);
      w.position.set(0, 3.2, 0);
      s.add(w);
      for (let i = 0; i <= 4; i++) {
        const a = Math.PI * (0.62 + 0.19 * i);
        g.cyl(0.18, 0.2, 7.2, { p: [Math.sin(a) * 8.8, 3.6, Math.cos(a) * 8.8], c: 0xe5352b, c2: 0xa81f18, seg: 12 });
        g.sphere(0.28, { p: [Math.sin(a) * 8.8, 7.3, Math.cos(a) * 8.8], c: 0xffc61a, metal: 0.5, rough: 0.3, seg: 12 });
      }
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.66 + (0.68 * i) / 8);
        this.lamp(Math.sin(a) * 7.9, 5.9 - Math.sin((i / 8) * Math.PI) * 0.7, Math.cos(a) * 7.9, i % 2 ? 0xffffff : 0xff5a3a, 0.62);
      }
    } else {
      g.cyl(30, 30, 0.2, { p: [0, -0.1, 0], c: 0x5a4a72, c2: 0x3a3058, seg: 48, rough: 0.9 });
      const H = [1.9, 1.25, 0.8], X = [0, 3.5, -3.5];
      this.top = X.map((x, i) => [x, H[i], i ? 0.35 : 0]);
      X.forEach((x, i) => {
        g.push({ p: [x, 0, i ? 0.35 : 0] });
        drumStage(g, 1.72, H[i], [0xe5352b, 0x2c4fb3, 0x12a19c][i]);
        g.disc(0.5, { p: [0, H[i] * 0.5, 1.78], c: 0xffffff, seg: 24 });
        const c = [0xffb300, 0x7f93b8, 0xc87a3a][i];
        // 数字を立体で
        const B = (x0, y, w, h) => g.box(w, h, 0.06, { p: [x0, H[i] * 0.5 + y, 1.81], c });
        if (i === 0) B(0, 0, 0.13, 0.56);
        else {
          B(0, 0.23, 0.36, 0.1);
          B(0, 0, 0.36, 0.1);
          B(0, -0.23, 0.36, 0.1);
          B(0.13, 0.12, 0.1, 0.2);
          B(i === 1 ? -0.13 : 0.13, -0.12, 0.1, 0.2);
        }
        g.pop();
      });
      for (const s2 of [-1, 1]) {
        g.cyl(0.24, 0.28, 8, { p: [s2 * 7, 4, -2.4], c: 0xe5352b, c2: 0xa81f18, seg: 12 });
        g.sphere(0.4, { p: [s2 * 7, 8.2, -2.4], c: 0xffc61a, metal: 0.5, rough: 0.3, seg: 12 });
      }
      g.box(15.6, 0.4, 0.5, { p: [0, 7.4, -2.4], c: 0xe5352b });
      for (let i = 0; i < 11; i++) this.lamp(-6 + i * 1.2, 6.5, -2.3, i % 2 ? 0xffe0a0 : 0xff5a3a, 0.55);
      // 優勝の杯
      const cup = new Geo();
      const gold = { c: 0xffc61a, metal: 0.95, rough: 0.16 };
      cup.lathe([[0, 0], [0.42, 0], [0.42, 0.1], [0.16, 0.2], [0.1, 0.5], [0.2, 0.62], [0.52, 0.86], [0.62, 1.3], [0.55, 1.3], [0.45, 0.95], [0, 0.8]], { ...gold, seg: 30 });
      for (const q of [-1, 1]) cup.torus(0.24, 0.05, { p: [q * 0.68, 1.04, 0], ...gold, seg: 18, tube: 7 });
      cup.sphere(0.16, { p: [0, 1.0, 0.52], s: [1, 1, 0.35], c: 0xe5352b, seg: 12, rough: 0.3 });
      this.cup = new THREE.Mesh(cup.build(), toyMat());
      this.cup.castShadow = true;
      s.add(this.cup);
      this.fx = new FX(s, { density: 1, max: 1400 });
    }
    const m = new THREE.Mesh(g.build(), propMat());
    m.receiveShadow = m.castShadow = true;
    s.add(m);
    this.yaw = 0.5;
  }
  lamp(x, y, z, c, s) {
    const g = new Geo();
    g.lathe([[0, -0.9], [0.4, -0.9], [0.76, -0.6], [0.88, 0], [0.76, 0.6], [0.4, 0.9], [0, 0.9]], { c, glow: 0.75, seg: 16 });
    for (const q of [-1, 1]) g.cyl(0.42, 0.42, 0.14, { p: [0, q * 0.94, 0], c: 0x1a1530, seg: 12 });
    g.cyl(0.03, 0.03, 1.4, { p: [0, 1.6, 0], c: 0x1a1530, seg: 4 });
    const m = new THREE.Mesh(g.build(), propMat());
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    this.scene.add(m);
    this.lamps.push(m);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color: c, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.35, depthWrite: false }));
    sp.position.set(x, y, z);
    sp.scale.setScalar(s * 4.2);
    this.scene.add(sp);
  }
  // レーサーを入れかえる
  show(char, kart) {
    const key = char + kart;
    if (this.key === key) return;
    const same = this.key?.startsWith(char);
    this.key = key;
    for (const m of this.models) this.live.remove(m.root);
    const m = new RacerModel(char, kart);
    this.live.add(m.root);
    m.root.position.y = 0.8;
    this.models = [m];
    this.pop = 0;
    this.cheer = same ? 0.5 : 1.1;
  }
  podium(list) {
    this.models = list.slice(0, 3).map((e, i) => {
      const m = new RacerModel(e.char, e.kart);
      const p = this.top[i];
      m.root.position.set(p[0], p[1] + 0.05, p[2]);
      m.root.rotation.y = i ? -Math.sign(p[0]) * 0.22 : 0;
      m.root.scale.setScalar(0.92);
      this.live.add(m.root);
      return m;
    });
  }
  // off: 画面のどこに立たせるか（-1〜1）
  update(dt, aspect, o = {}) {
    this.t += dt;
    const t = this.t, c = this.cam;
    c.aspect = aspect;
    for (const [i, l] of this.lamps.entries()) l.rotation.z = Math.sin(t * 1.3 + i) * 0.06;
    if (this.kind === "select") {
      this.pop = Math.min(1, (this.pop ?? 1) + dt * 2.6);
      this.cheer = Math.max(0, (this.cheer ?? 0) - dt);
      this.yaw += dt * 0.42 + (o.spin ?? 0);
      const m = this.models[0];
      if (m) {
        m.root.rotation.y = this.yaw;
        m.root.scale.setScalar(ease.outBack(this.pop));
        m.update(dt, { cheer: this.cheer > 0 ? 1 : 0, wheel: t * 2, speed: 0.12, steer: Math.sin(t * 0.8) * 0.4 });
      }
      const tall = aspect < 1;
      c.fov = tall ? 38 : 31;
      const D = tall ? 10.4 : 10.2;
      c.position.set(0, tall ? 3.7 : 3.2, D);
      c.setViewOffset(1000, 1000 / aspect, (o.ox ?? 0) * 500, ((o.oy ?? 0) * 500) / aspect, 1000, 1000 / aspect);
      c.lookAt(0, tall ? 1.7 : 1.75, 0);
    } else {
      const e = ease.inOut(clamp(t / 4, 0, 1));
      const a = Math.sin(t * 0.22) * 0.3, D = (aspect < 1 ? 19 : 11.5) + (1 - e) * 6;
      c.fov = aspect < 1 ? 42 : 38;
      c.position.set(Math.sin(a) * D, 3 + (1 - e) * 3, Math.cos(a) * D);
      c.lookAt(0, aspect < 1 ? 2.6 : 2.4, 0);
      this.models.forEach((m, i) => m.update(dt, { cheer: 1, wheel: t, speed: 0.05, look: 0, steer: Math.sin(t + i) * 0.2 }));
      this.cup.position.set(0, this.top[0][1] + 3.4 + Math.sin(t * 2) * 0.1 + (1 - ease.outBounce(clamp(t / 1.6, 0, 1))) * 6, 0.1);
      this.cup.rotation.y = t * 1.2;
      this.next = (this.next ?? 0.6) - dt;
      if (this.next <= 0) {
        this.next = 0.35 + rnd() * 0.5;
        this.fx.firework((rnd() - 0.5) * 34, 9 + rnd() * 9, -14 - rnd() * 8, FIREWORK[Math.floor(rnd() * 7)], 0.85, 44);
        if (rnd() < 0.6) this.fx.confetti((rnd() - 0.5) * 9, 6, 1, 16, 4);
        this.onBang?.();
      }
      this.fx.update(dt);
    }
    c.updateProjectionMatrix();
  }
  dispose() {
    this.sky.dispose();
    this.env.dispose();
    this.fx?.dispose();
    this.sun.shadow.map?.dispose();
    this.scene.clear();
  }
}
export { damp };
