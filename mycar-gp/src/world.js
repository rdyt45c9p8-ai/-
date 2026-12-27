// 1つのコースの世界。空、光、もや、道、地形、景色をまとめる
import * as THREE from "three";
import { Course } from "./path.js";
import { buildTrack } from "./trackmesh.js";
import { Terrain } from "./terrain.js";
import { Decor } from "./decor.js";
import { bakeSky, bakeEnv } from "./sky.js";
import { U } from "./materials.js";
import { SCENERY } from "./scenery/index.js";

export class World {
  constructor(renderer, def, { mirror = false, Q, course = null }) {
    this.def = def;
    this.Q = Q;
    this.renderer = renderer;
    const sc = SCENERY[def.id], theme = (this.theme = sc.theme());
    this.course = course ?? new Course(def, { mirror });
    this.scene = new THREE.Scene();
    this.anim = [];
    const mx = mirror ? -1 : 1, sd = [...theme.sun.dir];
    sd[0] *= mx;
    U.sunDir.value.set(...sd).normalize();
    U.sunCol.value.set(theme.sun.color).multiplyScalar(theme.sun.spark ?? 1);
    U.wind.value = theme.wind ?? 1;
    this.sky = bakeSky(renderer, { sunDir: sd, sunColor: theme.sun.color, ...theme.sky }, Q.sky ?? 768);
    this.scene.background = this.sky.texture;
    this.scene.backgroundIntensity = theme.bg ?? 1;
    this.env = bakeEnv(renderer, this.sky.texture, theme.env);
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = theme.envInt ?? 0.8;
    this.scene.fog = new THREE.FogExp2(theme.fog[0], theme.fog[1]);
    this.far = theme.far ?? 3200;
    this.sun = new THREE.DirectionalLight(theme.sun.color, theme.sun.intensity);
    this.sunOff = new THREE.Vector3(...sd).normalize().multiplyScalar(170);
    this.scene.add(this.sun, this.sun.target);
    this.shR = Q.shadowR ?? 46;
    if (Q.shadow) {
      this.sun.castShadow = true;
      const s = this.sun.shadow;
      s.mapSize.set(Q.shadowSize, Q.shadowSize);
      s.camera.left = s.camera.bottom = -this.shR;
      s.camera.right = s.camera.top = this.shR;
      s.camera.near = 20;
      s.camera.far = 380;
      s.bias = -0.0005;
      s.normalBias = 0.06;
      s.intensity = theme.shadow ?? 0.92;
    }
    this.hemi = new THREE.HemisphereLight(theme.hemi[0], theme.hemi[1], theme.hemi[2]);
    this.scene.add(this.hemi);
    if (theme.water) theme.water.sky = this.sky.texture;
    this.terrain = new Terrain(this.course, theme, { step: Q.terrain ?? 8, margin: theme.margin ?? 240 });
    for (const m of [this.terrain.mesh, this.terrain.farMesh, this.terrain.water]) if (m) this.scene.add(m);
    this.track = buildTrack(this.course, theme).group;
    this.scene.add(this.track);
    this.decor = new Decor(this.course, this.terrain, theme, Q, def.no * 131 + 7);
    const ctx = { world: this, course: this.course, p: this.course.main, terrain: this.terrain, d: this.decor, r: this.decor.r, theme, Q, scene: this.scene, anim: this.anim, mx, den: Q.trees ?? 1 };
    sc.build(ctx);
    this.scene.add(this.decor.flush());
    this.gate = ctx.gate ?? null;
    this.t = 0;
    this.focus = new THREE.Vector3();
    for (const g of [this.track, this.decor.group]) g.traverse((o) => {
      if (o.isMesh && !o.userData.live) {
        o.updateMatrix();
        o.matrixAutoUpdate = false;
      }
    });
  }
  // 影は見ている場所のまわりだけ描く
  aimShadow(p, fwd = null) {
    const f = this.focus.set(p.x, p.y, p.z);
    if (fwd) f.addScaledVector(fwd, this.shR * 0.62);
    if (this.Q.shadow) {
      const t = (this.shR * 2) / this.Q.shadowSize;
      f.x = Math.round(f.x / t) * t;
      f.y = Math.round(f.y / t) * t;
      f.z = Math.round(f.z / t) * t;
    }
    this.sun.target.position.copy(f);
    this.sun.position.copy(f).add(this.sunOff);
    this.sun.target.updateMatrixWorld();
  }
  update(dt, race) {
    this.t += dt;
    U.time.value += dt;
    for (const a of this.anim) a(dt, this.t, race);
  }
  dispose() {
    this.scene.traverse((o) => {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
      for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) if (!m.userData.shared) {
        if (m.map && !m.map.userData.shared) m.map.dispose();
        m.dispose();
      }
    });
    this.sky.dispose();
    this.env.dispose();
    this.sun.shadow.map?.dispose();
    this.scene.clear();
  }
}
