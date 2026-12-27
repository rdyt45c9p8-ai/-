// 車の絵を読みこんで、画面に出せる形に組み立てる
import * as THREE from "three";
import { ASSETS } from "virtual:assets";
import { buildBody, buildWheel, dims } from "./body.js";
import { carMaterial } from "./material.js";
import { memo, canvas, tex } from "../textures.js";
import { clamp } from "../util.js";

const cache = new Map();
export const carDims = (id) => dims(ASSETS.carData[id]);
export const thumb = (id) => ASSETS.thumbs[id] ?? "";
// 車1台ぶんの形と絵。half=true なら絵を半分の細かさにして、メモリーをへらす
export async function loadCar(id, half = false, aniso = 8) {
  const key = id + (half ? "|h" : "");
  if (cache.has(key)) return cache.get(key);
  const p = (async () => {
    const json = ASSETS.carData[id], im = new Image();
    im.src = ASSETS.cars[id];
    await im.decode();
    let src = im;
    if (half) {
      const [c, g] = canvas(im.width >> 1, im.height >> 1);
      g.imageSmoothingQuality = "high";
      g.drawImage(im, 0, 0, c.width, c.height);
      src = c;
    }
    const t = new THREE.Texture(src);
    t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    t.anisotropy = aniso;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true;
    const { geometry, dims: D } = buildBody(json);
    return { id, json, tex: t, geo: geometry, dims: D, wheels: [buildWheel(json, 0), buildWheel(json, 1)], half };
  })();
  cache.set(key, p);
  return p;
}
// 使わない車を片づける
export function dropCars(keep) {
  for (const [k, p] of cache) if (!keep.has(k.split("|")[0])) {
    cache.delete(k);
    p.then((a) => {
      a.tex.dispose();
      a.geo.dispose();
      for (const w of a.wheels) w.geometry.dispose();
    });
  }
}
const shadowTex = () => memo("t:carshadow", () => {
  const [c, g] = canvas(128, 256);
  g.fillStyle = "#000";
  // ぼかしの機能がないブラウザでは、うすい段を重ねてぼかす
  if ("filter" in g) {
    g.filter = "blur(13px)";
    g.beginPath();
    g.roundRect(26, 28, 76, 200, 18);
    g.fill();
    g.filter = "blur(5px)";
    g.globalAlpha = 0.55;
    g.fillRect(34, 40, 60, 176);
  } else {
    g.globalAlpha = 0.085;
    for (let i = 0; i < 16; i++) {
      g.beginPath();
      g.roundRect(6 + i * 2.2, 8 + i * 2.6, 116 - i * 4.4, 240 - i * 5.2, 22);
      g.fill();
    }
  }
  return tex(c, { repeat: false, srgb: false });
});
const beamTex = () => memo("t:beam", () => {
  const [c, g] = canvas(128, 256), d = g.createImageData(128, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) {
    const v = 1 - y / 255, u = (x - 63.5) / 64, w = 0.16 + v * 0.8, a = Math.exp(-Math.pow(u / w, 2) * 2.6) * Math.pow(1 - v, 1.5) * Math.min(1, v * 9), l = 0.75 + 0.25 * Math.exp(-Math.pow((Math.abs(u) - w * 0.42) / 0.16, 2));
    const q = clamp(a * l, 0, 1) * 255;
    d.data.set([q, q * 0.95, q * 0.84, 255], (y * 128 + x) * 4);
  }
  g.putImageData(d, 0, 0);
  return tex(c, { repeat: false });
});
const plane = memo("g:plane", () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));

// 画面の中の1台
export class CarView {
  constructor(a, { ghost = false, night = 0, spot = false, shadow = true } = {}) {
    this.a = a;
    this.night = night;
    const D = a.dims, g = (this.g = new THREE.Group());
    this.mat = carMaterial(a.json, a.tex, D);
    if (ghost) {
      this.mat.transparent = true;
      this.mat.opacity = 0.42;
      this.mat.depthWrite = true;
    }
    g.userData.live = true;
    g.rotation.order = "YXZ";
    this.tilt = new THREE.Group();
    this.body = new THREE.Mesh(a.geo, this.mat);
    this.body.castShadow = shadow && !ghost;
    this.body.receiveShadow = !ghost;
    this.body.userData.live = true;
    this.tilt.add(this.body);
    g.add(this.tilt);
    this.wheels = [];
    for (const rear of [0, 1]) for (const s of [1, -1]) for (let k = 0; k <= (rear && a.json.dual ? 1 : 0); k++) {
      const w = a.wheels[rear], hub = new THREE.Group(), m = new THREE.Mesh(w.geometry, this.mat);
      hub.position.set(s * (D.track - k * 0.3), w.r, rear ? D.zR : D.zF);
      hub.rotation.order = "YXZ";
      if (s < 0) m.rotation.y = Math.PI;
      m.castShadow = shadow && !ghost;
      m.userData.live = true;
      const roll = new THREE.Group();
      roll.add(m);
      hub.add(roll);
      g.add(hub);
      this.wheels.push({ hub, roll, rear, s });
    }
    const L = D.front - D.back, cz = (D.front + D.back) / 2;
    if (!ghost) {
      this.sh = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, opacity: 0.86, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, toneMapped: false }));
      this.sh.scale.set(D.half * 2 * 1.68, 1, L * 1.27);
      this.sh.position.set(0, 0.035, cz);
      this.sh.renderOrder = 2;
      this.sh.userData.live = true;
      g.add(this.sh);
    }
    if (night && !ghost) {
      if (spot) {
        // 自分の車は、本当に照らす光
        const q = (this.spot = new THREE.SpotLight(0xfff0d8, 210 * night, 95, 0.5, 0.75, 1.35));
        q.position.set(0, 0.95, D.front - 0.4);
        q.target.position.set(0, -0.6, D.front + 22);
        g.add(q, q.target);
      }
      {
        const b = (this.beam = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: beamTex(), transparent: true, opacity: (spot ? 0.52 : 0.4) * night, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: false })));
        b.scale.set(9.5, 1, 19);
        b.position.set(0, 0.06, D.front + 9);
        b.renderOrder = 2;
        b.userData.live = true;
        g.add(b);
      }
    }
    this.lamp(night ? 1 : 0, night ? 1 : 0, 0);
  }
  lamp(h, t, b) {
    this.mat.userData.u.uLamp.value.set(h, t, b);
  }
  // 走りの状態を形に写す
  sync(c) {
    const g = this.g;
    g.position.set(c.x, c.y, c.z);
    // 道の坂と横の傾きに合わせる
    g.rotation.set(-c.gp, c.yaw, -c.gr);
    this.tilt.position.y = c.heave;
    this.tilt.rotation.set(c.pitch, 0, c.lean); // ブレーキで前が沈み、カーブでは外へかたむく
    for (const w of this.wheels) {
      w.roll.rotation.x = c.wa * (w.rear && c.spin > 0.1 ? 1.35 : 1);
      if (!w.rear) w.hub.rotation.y = -c.delta;
    }
    this.lamp(this.night, this.night ? 1 : 0, c.brk > 0.06 ? 1 : 0);
  }
  pose(x, y, z, yaw, wa = 0, gp = 0) {
    this.g.position.set(x, y, z);
    this.g.rotation.set(-gp, yaw, 0);
    for (const w of this.wheels) w.roll.rotation.x = wa;
  }
  // カメラのすぐ前をふさぐ車は、網目ですけさせる。to は見せたい車の場所（なければカメラのまわりだけを見る）
  fade(p, to) {
    const D = this.a.dims, g = this.g, s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y);
    let m = 1e9;
    for (let i = 0, n = to ? 6 : 1; i < n; i++) {
      const t = i / 6, dx = (to ? p.x + (to.x - p.x) * t : p.x) - g.position.x, dz = (to ? p.z + (to.z - p.z) * t : p.z) - g.position.z, y = (to ? p.y + (to.y - p.y) * t : p.y) - g.position.y;
      const z = dx * s + dz * c;
      m = Math.min(m, Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - D.half), Math.max(0, y - D.height), Math.max(0, z - D.front, D.back - z)));
    }
    const k = clamp((m - 0.12) / 0.5, 0, 1);
    this.body.visible = k > 0.03;
    for (const w of this.wheels) w.hub.visible = k > 0.03;
    this.mat.userData.u.uFade.value = k;
  }
  dispose() {
    this.mat.dispose();
    this.sh?.material.dispose();
    this.beam?.material.dispose();
    this.spot?.dispose();
    this.g.removeFromParent();
  }
}
