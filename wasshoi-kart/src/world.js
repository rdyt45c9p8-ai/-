// 1つのコースの世界。空、光、霧、道、地形、飾り、仕掛けをまとめる
import * as THREE from "three";
import { Course } from "./path.js";
import { buildTrack } from "./trackmesh.js";
import { Terrain } from "./terrain.js";
import { Decor } from "./decor.js";
import { bakeSky, bakeEnv } from "./sky.js";
import { U } from "./materials.js";
import { SCENERY } from "./scenery/index.js";
import { damp } from "./util.js";

export class World {
  constructor(renderer, def, { mirror = false, Q }) {
    this.def = def;
    this.Q = Q;
    this.renderer = renderer;
    const sc = SCENERY[def.id];
    const theme = (this.theme = sc.theme);
    this.course = new Course(def, { mirror });
    this.scene = new THREE.Scene();
    this.anim = [];
    this.hazards = []; // 動く障害物
    this.mirror = mirror;
    const mx = mirror ? -1 : 1;
    const sd = [...theme.sun.dir];
    sd[0] *= mx;
    U.sunDir.value.set(...sd).normalize();
    U.rim.value.set(theme.rim ?? 0x8fb4dd);
    U.wind.value = theme.wind ?? 1;
    U.night.value = theme.night ? 1 : 0;

    const sky = { sunDir: sd, sunColor: theme.sun.color, ...theme.sky };
    this.sky = bakeSky(renderer, sky, Q.sky ?? 768);
    this.scene.background = this.sky.texture;
    this.scene.backgroundIntensity = theme.bgInt ?? 1;
    this.env = bakeEnv(renderer, this.sky.texture, theme.env);
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = theme.envInt ?? 0.75;
    this.scene.fog = new THREE.Fog(theme.fog[0], theme.fog[1], theme.fog[2]);
    this.far = theme.far ?? Math.max(theme.fog[2] * 1.15, 420);

    this.sun = new THREE.DirectionalLight(theme.sun.color, theme.sun.intensity);
    this.sunOff = new THREE.Vector3(...sd).normalize().multiplyScalar(120);
    this.scene.add(this.sun, this.sun.target);
    if (Q.shadow) {
      this.sun.castShadow = true;
      const s = this.sun.shadow;
      s.mapSize.set(Q.shadowSize, Q.shadowSize);
      this.shR = Q.shadowR ?? 46;
      s.camera.left = s.camera.bottom = -this.shR;
      s.camera.right = s.camera.top = this.shR;
      s.camera.near = 20;
      s.camera.far = 260;
      s.bias = -0.0006;
      s.normalBias = 0.05;
      s.intensity = theme.shadow ?? 0.85;
    }
    this.hemi = new THREE.HemisphereLight(theme.hemi[0], theme.hemi[1], theme.hemi[2]);
    this.scene.add(this.hemi);

    if (theme.water) theme.water.sky = this.sky.texture;
    this.terrain = new Terrain(this.course, theme, { step: Q.terrain ?? 5 });
    if (this.terrain.mesh) this.scene.add(this.terrain.mesh);
    if (this.terrain.water) this.scene.add(this.terrain.water);

    const tr = buildTrack(this.course, theme, Q);
    this.track = tr.group;
    this.scene.add(tr.group);

    this.decor = new Decor(this.course, this.terrain, theme, Q, def.id.length * 131 + 7);
    const ctx = { world: this, course: this.course, terrain: this.terrain, d: this.decor, r: this.decor.r, theme, Q, scene: this.scene, anim: this.anim, mx };
    sc.build(ctx);
    this.scene.add(this.decor.flush());
    this.startGate = ctx.startGate ?? null;
    this.t = 0;
    this.focus = new THREE.Vector3();
    this.freeze(this.track);
    this.freeze(this.decor.group);
  }
  freeze(g) {
    g.traverse((o) => {
      if (o.userData.live) return;
      if (o.isMesh && !o.userData.moves) {
        o.updateMatrix();
        o.matrixAutoUpdate = !!o.userData.auto;
      }
    });
  }
  // 影は見ている場所のまわりだけ描く
  aimShadow(p, fwd = null) {
    if (!this.Q.shadow) {
      this.sun.target.position.set(p.x, p.y, p.z);
      this.sun.position.copy(this.sun.target.position).add(this.sunOff);
      this.sun.target.updateMatrixWorld();
      return;
    }
    const f = this.focus.set(p.x, p.y, p.z);
    if (fwd) f.addScaledVector(fwd, this.shR * 0.55);
    const t = (this.shR * 2) / this.Q.shadowSize;
    f.x = Math.round(f.x / t) * t;
    f.y = Math.round(f.y / t) * t;
    f.z = Math.round(f.z / t) * t;
    this.sun.target.position.copy(f);
    this.sun.position.copy(f).add(this.sunOff);
    this.sun.target.updateMatrixWorld();
  }
  update(dt, race) {
    this.t += dt;
    for (const a of this.anim) a(dt, this.t, race);
  }
  dispose() {
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
      if (o.material && !o.material.userData.shared) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of ms) if (!m.customProgramCacheKey?.().startsWith?.("wk|")) m.dispose();
      }
    });
    this.sky.dispose();
    this.env.dispose();
    this.sun.shadow.map?.dispose();
    this.scene.clear();
  }
}
export { damp };
