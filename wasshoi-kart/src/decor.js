// 飾りつけの道具。同じ物はまとめて描き、近い物どうしは1つに固める
import * as THREE from "three";
import { Geo } from "./geo.js";
import { propMat, leafMat, leafMat2, propMat2, crowdMat, toyMat, glowMat } from "./materials.js";
import { softTex } from "./textures.js";
import { makeRng, clamp, TAU } from "./util.js";

const CELL = 90;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _u = new THREE.Vector3();
const MATS = { prop: propMat, prop2: propMat2, leaf: leafMat, leaf2: leafMat2, crowd: crowdMat, toy: toyMat };

export class Decor {
  constructor(course, terrain, theme, Q, seed = 1) {
    this.course = course;
    this.terrain = terrain;
    this.theme = theme;
    this.Q = Q;
    this.r = makeRng(seed);
    this.group = new THREE.Group();
    this.kinds = new Map();
    this.cells = new Map();
    this.anim = [];
    this.taken = []; // 物どうしが重ならないように
    this.glows = [];
  }
  // くり返し置く物を登録
  def(name, geoFn, mat = "prop", o = {}) {
    if (!this.kinds.has(name)) this.kinds.set(name, { geoFn, mat, o, list: [] });
    return name;
  }
  put(name, x, y, z, ry = 0, s = 1, color = null, rx = 0, rz = 0) {
    const k = this.kinds.get(name);
    _p.set(x, y, z);
    _q.setFromEuler(_e.set(rx, ry, rz, "YXZ"));
    if (Array.isArray(s)) _s.set(s[0], s[1], s[2]);
    else _s.set(s, s, s);
    k.list.push({ m: new THREE.Matrix4().compose(_p, _q, _s), c: color, x, z });
  }
  // 1つだけの物。近くの物と1つの形にまとめる
  one(fn, x, y, z, ry = 0, s = 1, mat = "prop") {
    const key = `${mat}|${Math.floor(x / CELL)}|${Math.floor(z / CELL)}`;
    if (!this.cells.has(key)) this.cells.set(key, { g: new Geo(), mat });
    const c = this.cells.get(key);
    c.g.push({ p: [x, y, z], r: [0, ry, 0], s });
    fn(c.g);
    c.g.pop();
  }
  // 自分で動かす物
  live(geoFn, mat = "prop", o = {}) {
    const g = new Geo();
    geoFn(g);
    const m = new THREE.Mesh(g.build(), typeof mat === "string" ? MATS[mat]() : mat);
    m.castShadow = o.cast !== false;
    m.receiveShadow = !!o.receive;
    this.group.add(m);
    return m;
  }
  mesh(geo, mat, o = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = !!o.cast;
    m.receiveShadow = !!o.receive;
    if (o.order) m.renderOrder = o.order;
    this.group.add(m);
    return m;
  }
  // 道に沿った位置。u は角の番号、d は横ずれ（道の外は壁の外側からの距離で指定できる）
  at(u, d = 0, o = {}) {
    const p = o.branch !== undefined ? this.course.branches[o.branch] : this.course.main;
    const m = this.course.mirror ? -1 : 1;
    const f = p.frame(p.sOfU(u) + (o.ds ?? 0), 0, {});
    let dd = d * m;
    if (o.out) dd = Math.sign(dd) * ((dd > 0 ? f.wr : f.wl) + Math.abs(dd));
    return this.frameXZ(p.frame(f.s, dd, {}), o);
  }
  frameXZ(f, o = {}) {
    f.ty = this.terrain ? this.terrain.height(f.x, f.z) : f.y;
    f.gy = o.ground ? f.ty : f.y;
    return f;
  }
  h(x, z) {
    return this.terrain.height(x, z);
  }
  // 座標指定（左右反転コースにも対応）
  xz(x) {
    return this.course.mirror ? -x : x;
  }
  free(x, z, r) {
    if (this.terrain.dist(x, z) < r) return false;
    for (const t of this.taken) if ((t[0] - x) ** 2 + (t[1] - z) ** 2 < (t[2] + r) ** 2) return false;
    return true;
  }
  take(x, z, r) {
    this.taken.push([x, z, r]);
  }
  // いちばん近い本道の場所
  near(x, z) {
    const p = this.course.main;
    let b = 0, bd = 1e18;
    for (let i = 0; i < p.n; i += 2) {
      const e = (p.px[i] - x) ** 2 + (p.pz[i] - z) ** 2;
      if (e < bd) {
        bd = e;
        b = i;
      }
    }
    return p.frame(b * p.ds, 0, {});
  }
  // 近い道の方を向く角度
  faceTo(x, z) {
    const f = this.near(x, z);
    return Math.atan2(f.x - x, f.z - z);
  }
  // ばらまく。fn(x, z, y, r) を呼ぶ
  scatter(n, { min = 2, max = 60, r = 1.5, test = null, keep = true, box = null, tries = 12 }, fn) {
    const b = box ?? this.terrain.box, R = this.r;
    let c = 0;
    for (let i = 0; i < n * tries && c < n; i++) {
      const x = R.range(b.x0, b.x1), z = R.range(b.z0, b.z1);
      const e = this.terrain.dist(x, z);
      if (e < min || e > max) continue;
      if (keep && !this.free(x, z, r)) continue;
      const y = this.terrain.height(x, z);
      if (test && !test(x, z, y, e)) continue;
      if (keep) this.take(x, z, r);
      fn(x, z, y, R);
      c++;
    }
    return c;
  }
  // 道に沿って並べる
  along(u0, u1, step, d, fn, o = {}) {
    const p = o.branch !== undefined ? this.course.branches[o.branch] : this.course.main;
    const m = this.course.mirror ? -1 : 1;
    const s0 = p.sOfU(u0);
    let s1 = p.sOfU(u1);
    if (p.closed && s1 <= s0) s1 += p.L;
    let k = 0;
    for (let s = s0 + (o.off ?? step / 2); s < s1; s += step) {
      const c = p.frame(s, 0, {});
      const dd = d * m;
      const lat = o.out === false ? dd : Math.sign(dd) * ((dd > 0 ? c.wr : c.wl) + Math.abs(dd));
      const f = this.frameXZ(p.frame(s, lat, {}));
      f.k = k++;
      f.side = Math.sign(dd);
      f.face = Math.atan2(-f.side * -c.hz, -f.side * c.hx); // 道の方を向く角度
      f.path = p;
      fn(f, this.r);
    }
  }
  // ぼうっと光る玉（ちょうちんの光など）
  glow(x, y, z, color, size = 3) {
    this.glows.push([x, y, z, color, size]);
  }
  // 地面を照らす明かり
  // fr を渡すと、道の傾きに合わせて寝かせる
  pool(x, y, z, color, size = 9, fr = null) {
    const gx = fr ? fr.hx * fr.sy - fr.hz * fr.sl : 0, gz = fr ? fr.hz * fr.sy + fr.hx * fr.sl : 0;
    (this.pools ??= []).push([x, y, z, color, size, gx, gz]);
  }
  buildPools() {
    const cells = new Map();
    for (const g of this.pools) {
      const key = `${Math.floor(g[0] / 120)}|${Math.floor(g[2] / 120)}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(g);
    }
    const mat = new THREE.MeshBasicMaterial({ map: poolTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: false });
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    for (const list of cells.values()) {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((g, i) => {
        _q.setFromUnitVectors(_u.set(0, 1, 0), _p.set(-g[5], 1, -g[6]).normalize());
        im.setMatrixAt(i, _m.compose(_p.set(g[0], g[1], g[2]), _q, _s.set(g[4], 1, g[4])));
        im.setColorAt(i, _c.set(g[3]));
      });
      im.computeBoundingSphere();
      im.renderOrder = 1;
      this.group.add(im);
    }
  }
  flush() {
    const Q = this.Q;
    if (this.pools) this.buildPools();
    for (const [name, k] of this.kinds) {
      if (!k.list.length) continue;
      const g = new Geo();
      k.geoFn(g, this.r);
      const geo = g.build();
      const mat = typeof k.mat === "string" ? MATS[k.mat]() : k.mat;
      const cells = new Map();
      const CS = k.o.cell ?? CELL;
      for (const it of k.list) {
        const key = `${Math.floor(it.x / CS)}|${Math.floor(it.z / CS)}`;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(it);
      }
      for (const list of cells.values()) {
        const im = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach((it, i) => {
          im.setMatrixAt(i, it.m);
          if (it.c !== null) im.setColorAt(i, _c.set(it.c));
        });
        if (list[0].c !== null) im.instanceColor.needsUpdate = true;
        im.castShadow = k.o.cast !== false;
        im.receiveShadow = !!k.o.receive;
        im.computeBoundingSphere();
        im.name = name;
        im.userData.far = k.o.far ?? 0;
        if (k.o.order) im.renderOrder = k.o.order;
        this.group.add(im);
      }
    }
    for (const c of this.cells.values()) {
      const m = new THREE.Mesh(c.g.build(), MATS[c.mat]());
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);
    }
    if (this.glows.length) this.buildGlows();
    void Q;
    void clamp;
    return this.group;
  }
  buildGlows() {
    // 向きをカメラに合わせる光の玉をまとめて描く
    const cells = new Map();
    for (const g of this.glows) {
      const key = `${Math.floor(g[0] / 120)}|${Math.floor(g[2] / 120)}`;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(g);
    }
    const mat = glowSpriteMat();
    for (const list of cells.values()) {
      const base = new THREE.PlaneGeometry(1, 1);
      const geo = new THREE.InstancedBufferGeometry();
      geo.index = base.index;
      geo.setAttribute("position", base.attributes.position);
      geo.setAttribute("uv", base.attributes.uv);
      const p = new Float32Array(list.length * 4), c = new Float32Array(list.length * 3);
      const bs = new THREE.Box3();
      list.forEach((g, i) => {
        p.set([g[0], g[1], g[2], g[4]], i * 4);
        _c.set(g[3]);
        c.set([_c.r, _c.g, _c.b], i * 3);
        bs.expandByPoint(_p.set(g[0], g[1], g[2]));
      });
      geo.setAttribute("ip", new THREE.InstancedBufferAttribute(p, 4));
      geo.setAttribute("ic", new THREE.InstancedBufferAttribute(c, 3));
      geo.instanceCount = list.length;
      geo.boundingSphere = bs.getBoundingSphere(new THREE.Sphere());
      geo.boundingSphere.radius += 4;
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = 8;
      this.group.add(m);
    }
  }
}
const _c = new THREE.Color();
let _ptx;
function poolTex() {
  if (_ptx) return _ptx;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d"), q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, v = Math.round(150 * (1 - t) * (1 - t));
    q.addColorStop(t, `rgb(${v},${v},${v})`);
  }
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
  _ptx = new THREE.CanvasTexture(c);
  _ptx.colorSpace = THREE.SRGBColorSpace;
  return _ptx;
}
let _gsm;
function glowSpriteMat() {
  return (_gsm ??= new THREE.ShaderMaterial({
    uniforms: { t: { value: softTex() } },
    vertexShader: /* glsl */ `attribute vec4 ip; attribute vec3 ic; varying vec2 vUv; varying vec3 vC; varying float vA;
      void main(){ vUv = uv; vC = ic; vec4 mv = viewMatrix * vec4(ip.xyz,1.0); float d = -mv.z; vA = smoothstep(260.0, 120.0, d) * smoothstep(1.5, 6.0, d); mv.xy += position.xy * ip.w; mv.z += 0.4; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform sampler2D t; varying vec2 vUv; varying vec3 vC; varying float vA;
      void main(){ float a = smoothstep(0.5, 0.0, length(vUv - 0.5)); gl_FragColor = vec4(vC * a * a * a * vA * 0.62, 1.0); 
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
}
export { TAU, _m };
