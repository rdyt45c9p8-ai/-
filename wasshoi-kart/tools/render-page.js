import * as THREE from "three";
import { CHARS, KARTS } from "../src/characters.js";
import { charGeo, kartGeo, RacerModel } from "../src/models.js";
import { ITEMS, itemGeo } from "../src/itemdefs.js";
import { bakeSky, bakeEnv } from "../src/sky.js";
import { toyMat, U } from "../src/materials.js";
import { TRACKS } from "../src/tracks/index.js";
import { World } from "../src/world.js";
import { setAniso } from "../src/textures.js";
const cv = document.querySelector("canvas");
const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
r.toneMapping = THREE.NeutralToneMapping;
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFSoftShadowMap;
setAniso(8);
const grab = (w, h, W, H, q = 0.86, type = "image/webp") => {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(cv, 0, 0, w, h, 0, 0, W, H);
  return c.toDataURL(type, q);
};
globalThis.renderIcons = () => {
  U.sunDir.value.set(0.5, 0.75, 0.6).normalize();
  U.rim.value.set(0xa8c8ff);
  const sky = bakeSky(r, { top: 0x2f7fe0, mid: 0x9ad4ff, horizon: 0xfff4dc, clouds: 0.3, puffs: 1, sunDir: [0.5, 0.75, 0.6], sunColor: 0xfff0d0 }, 512);
  const env = bakeEnv(r, sky.texture, {});
  const s = new THREE.Scene();
  s.environment = env.texture;
  s.environmentIntensity = 0.95;
  const d = new THREE.DirectionalLight(0xfff4e0, 2.8);
  d.position.set(4, 7, 6);
  s.add(d, new THREE.HemisphereLight(0xdcecff, 0xc09a80, 1.5));
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  const out = { chars: {}, karts: {}, items: {} };
  const shot = (o, w, h, box, dir, k, W, H, q) => {
    r.setSize(w, h, false);
    r.setClearColor(0, 0);
    s.add(o);
    const c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3());
    cam.aspect = w / h;
    const R = Math.max(z.y, Math.hypot(z.x, z.z) / cam.aspect * 0.82) * k;
    const D = R / 2 / Math.tan((cam.fov * Math.PI) / 360);
    cam.position.copy(c).add(new THREE.Vector3(...dir).normalize().multiplyScalar(D + z.z * 0.3));
    cam.lookAt(c);
    cam.updateProjectionMatrix();
    r.render(s, cam);
    s.remove(o);
    return grab(w, h, W, H, q);
  };
  for (const c of CHARS) {
    const m = new RacerModel(c.id, c.kart);
    m.update(0.4, { cheer: 0, steer: 0 });
    // 顔のまわりだけを写す
    const g = new THREE.Group(), body = m.torso;
    body.removeFromParent();
    body.position.set(0, 0, 0);
    g.add(body);
    g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(m.headP);
    const mid = (b.min.x + b.max.x) / 2;
    b.min.y -= 0.22;
    b.min.x = Math.max(b.min.x, mid - 0.72);
    b.max.x = Math.min(b.max.x, mid + 0.72);
    out.chars[c.id] = shot(g, 512, 512, b, [0.42, 0.14, 1], 1.02, 192, 192, 0.86);
  }
  for (const k of KARTS) {
    const m = new RacerModel("kohaku", k.id);
    m.driver.removeFromParent();
    m.update(0.2, { steer: 0.5 });
    const g = new THREE.Group();
    g.add(m.root);
    g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g);
    out.karts[k.id] = shot(g, 720, 480, b, [0.9, 0.55, 1], 1.16, 216, 144, 0.86);
  }
  const seen = new Set();
  for (const id in ITEMS) {
    const gid = ITEMS[id].geo ?? id;
    if (seen.has(gid)) continue;
    seen.add(gid);
    const me = new THREE.Mesh(itemGeo(gid), toyMat());
    const g = new THREE.Group();
    g.add(me);
    const b = new THREE.Box3().setFromObject(g);
    out.items[gid] = shot(g, 512, 512, b, [0.45, 0.4, 1], 1.12, 160, 160, 0.88);
  }
  return out;
};
globalThis.trackIds = () => TRACKS.map((t) => t.id);
globalThis.renderThumb = (id) => {
  const def = TRACKS.find((t) => t.id === id);
  r.setClearColor(0, 1);
  const w = new World(r, def, { Q: { shadow: true, shadowSize: 2048, shadowR: 60, sky: 1024, terrain: 5 } });
  const W = 960, H = 576;
  r.setSize(W, H, false);
  const t = w.theme.thumb ?? { u: -0.55, d: 0, h: 5, look: 34 };
  const cam = new THREE.PerspectiveCamera(t.fov ?? 58, W / H, 0.3, w.far);
  const m = w.course.main, f = {}, q = {};
  if (t.p) {
    cam.position.set(...t.p);
    cam.lookAt(...t.t);
  } else {
    const s = m.sOfU(t.u);
    m.frame(s, t.d ?? 0, f);
    m.frame(s + (t.look ?? 34), t.ld ?? 0, q);
    cam.position.set(f.x, f.y + t.h, f.z);
    cam.lookAt(q.x, q.y + (t.ly ?? 2), q.z);
  }
  cam.updateProjectionMatrix();
  const fwd = cam.getWorldDirection(new THREE.Vector3());
  // 走っている姿も入れる
  const cast = t.cast ?? [["kohaku", -2.2, 13], ["mike", 2.6, 18], ["gen", -0.4, 24], ["omochi", 3.6, 29]];
  if (t.u !== undefined) for (const [c, d, ds] of cast) {
    const ch = CHARS.find((x) => x.id === c), mo = new RacerModel(c, ch.kart);
    m.frame(m.sOfU(t.u) + ds, d, f);
    mo.root.position.set(f.x, f.y, f.z);
    mo.root.rotation.set(0, Math.atan2(f.hx, f.hz) + (t.back ? 0 : 0), 0);
    mo.update(0.2, { steer: 0.3, wheel: 1, speed: 1 });
    w.scene.add(mo.root);
  }
  U.time.value = 3;
  const race = { racers: [], order: [], humans: [], time: 3, t: 3 };
  for (let i = 0; i < 30; i++) w.update(1 / 30, race);
  const tgt = new THREE.Vector3(cam.position.x + fwd.x * 26, cam.position.y, cam.position.z + fwd.z * 26);
  w.aimShadow(tgt, fwd);
  r.render(w.scene, cam);
  const u = grab(W, H, 480, 288, 0.8);
  w.dispose();
  return u;
};
