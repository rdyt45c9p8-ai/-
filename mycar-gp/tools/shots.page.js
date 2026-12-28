// 車の一覧の小さな写真と、コースの写真を作るためのページ
import * as THREE from "three";
import { ASSETS } from "virtual:assets";
import { loadCar, CarView } from "../src/car/model.js";
import { Garage } from "../src/garage.js";
import { World } from "../src/world.js";
import { Race } from "../src/race.js";
import { CARS, byId } from "../src/car/roster.js";
import { TRACKS } from "../src/tracks/index.js";
import { setAniso } from "../src/textures.js";
import { Post } from "../src/post.js";
import { FX, Weather } from "../src/fx.js";

const mk = (w, h) => {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(w, h);
  r.toneMapping = THREE.CustomToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.info.autoReset = false;
  return r;
};
const out = (c, w, h, q) => {
  const o = document.createElement("canvas");
  o.width = w;
  o.height = h;
  const g = o.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(c, 0, 0, w, h);
  return o.toDataURL("image/webp", q);
};
window.ids = Object.keys(ASSETS.carData);
window.tracks = TRACKS.map((t) => t.id);
let r1, g1;
window.thumb = async (id, o = {}) => {
  setAniso(8);
  r1 ??= mk(960, 540);
  new Post(r1);
  g1 ??= new Garage(r1, { shadow: false });
  const s = new THREE.Scene(), a = await loadCar(id), v = new CarView(a), D = a.dims, L = D.front - D.back;
  s.environment = g1.env.texture;
  s.environmentIntensity = 1.15;
  const k = new THREE.DirectionalLight(0xfff6ea, 1.7);
  k.position.set(4, 9, 6);
  s.add(k, new THREE.HemisphereLight(0xffffff, 0x55585a, 1.0), v.g);
  v.lamp(o.lamp ?? 0.35, 0.3, o.brk ?? 0);
  v.sh.visible = false;
  v.pose(0, 0, -(D.front + D.back) / 2, 0, 0.3);
  const cam = new THREE.PerspectiveCamera(11.4, 16 / 9, 0.1, 100), az = o.az ?? 0.62, R = Math.max(L * 3.5, D.height * 7.6) * (o.k ?? 1);
  cam.position.set(Math.sin(az) * R, 1.2 + R * (o.up ?? 0.1), Math.cos(az) * R);
  cam.lookAt(0, D.height * 0.46, 0);
  r1.setClearColor(0, 0);
  r1.toneMappingExposure = 1.05;
  r1.render(s, cam);
  const d = out(r1.domElement, o.w ?? 288, o.h ?? 162, 0.8);
  v.dispose();
  return d;
};
let r2, post;
window.course = async (id, o = {}) => {
  if (!r2) {
    r2 = mk(1280, 720);
    post = new Post(r2);
    post.on = true;
    post.setSize(1280, 720);
  }
  setAniso(8);
  const w = new World(r2, TRACKS.find((t) => t.id === id), { Q: { shadow: true, shadowSize: 2048, shadowR: 60, sky: 1024, terrain: 8, trees: 1 } });
  const ids = o.ids ?? ["kagaribi", "akatsuki", "ruribi", "aotaka", "shikon", "mameshiba"], A = await Promise.all(ids.map((i) => loadCar(i)));
  const R = new Race({ course: w.course, entries: ids.map((i, k) => ({ info: byId(i), dims: A[k].dims, human: -1 })), laps: 9, mode: "demo", seed: 5 });
  const night = w.theme.night ? 1 : w.theme.lamps ?? 0, V = R.racers.map((c, i) => new CarView(A[i], { night }));
  for (const v of V) w.scene.add(v.g);
  const fx = new FX(w.scene, { night: !!w.theme.night }), wx = w.petals ? new Weather(w.scene, w.petals) : null;
  R.start();
  R.t = 99;
  const p = w.course.main, goal = p.sOfU ? p.sOfU(o.u ?? 1) : 100;
  // 撮る場所の手前に車をならべて、少し走らせる
  const back = o.back ?? 46;
  R.racers.forEach((r, i) => {
    r.car.reset(goal - back + (2 - i) * (o.gap ?? 9), (i % 2 ? 1 : -1) * 1.9);
    const v = r.driver.at(r.plan.v, r.car.q.s) * 0.8;
    r.car.vx = r.car.q.hx * v;
    r.car.vz = r.car.q.hz * v;
    r.car.gear = 3;
    r.prev = r.car.q.s;
  });
  for (let i = 0; i < 60 * 12; i++) {
    R.step(1 / 60);
    for (const c of R.racers) (fx.car(c, 1 / 60, 5), (c.car.hits.length = 0));
    fx.update(1 / 60);
    wx?.aim(new THREE.PerspectiveCamera(), 0, 0);
    if (Math.abs(R.racers[o.n ?? 1].car.q.s - goal) < 1) break;
  }
  R.racers.forEach((c, i) => V[i].sync(c.car));
  const c = R.racers[o.n ?? 1].car, a = c.yaw + (o.a ?? 2.6), cam = new THREE.PerspectiveCamera(o.fov ?? 42, 16 / 9, 0.2, w.far);
  cam.position.set(c.x + Math.sin(a) * (o.R ?? 11), c.y + (o.h ?? 2.2), c.z + Math.cos(a) * (o.R ?? 11));
  cam.lookAt(c.x + Math.sin(c.yaw) * (o.f ?? 3), c.y + (o.ly ?? 0.9), c.z + Math.cos(c.yaw) * (o.f ?? 3));
  w.update(0.016, R);
  wx?.aim(cam, 0, 0);
  w.aimShadow(new THREE.Vector3(c.x, c.y, c.z));
  r2.toneMappingExposure = w.theme.exp ?? 1;
  post.render(w.scene, [{ camera: cam }], 0.016);
  const d = out(r2.domElement, 720, 405, 0.74);
  w.dispose();
  return d;
};
window.ready = true;
void CARS;
