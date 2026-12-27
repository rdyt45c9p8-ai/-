// 頂点カラーと質感（ざらつき、金属、光り）をまとめて持てるモデル作成ツール
import * as THREE from "three";
import { fbm, clamp01 } from "./util.js";

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
const _n = new THREE.Vector3();
const _nm = new THREE.Matrix3();
const _c = new THREE.Color();
const _c2 = new THREE.Color();

const cache = new Map();
function prim(key, make) {
  let g = cache.get(key);
  if (!g) {
    g = make();
    cache.set(key, g);
  }
  return g;
}

export class Geo {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.surf = [];
    this.sway = [];
    this.uv = [];
    this.idx = [];
    this.stack = [];
    this.base = new THREE.Matrix4();
    this.hasSway = false;
    this.hasUv = false;
    this.def = { r: 0.6, m: 0, e: 0 };
  }
  // 入れ子の位置決め
  push(o = {}) {
    this.stack.push(this.base.clone());
    this.base.multiply(mat(o));
    return this;
  }
  pop() {
    this.base = this.stack.pop();
    return this;
  }
  group(o, fn) {
    this.push(o);
    fn(this);
    this.pop();
    return this;
  }
  // o: {p:[x,y,z], r:[rx,ry,rz], s:数 or [x,y,z], c:色, c2:下側の色, rough, metal, glow, sway}
  add(geometry, o = {}) {
    const m = _m.copy(this.base).multiply(mat(o));
    const flip = m.determinant() < 0;
    _nm.getNormalMatrix(m);
    const p = geometry.attributes.position;
    const n = geometry.attributes.normal;
    const uv = geometry.attributes.uv;
    const gc = geometry.attributes.color;
    const start = this.pos.length / 3;
    const col = _c.set(o.c ?? 0xffffff);
    const hasC2 = o.c2 !== undefined;
    if (hasC2) _c2.set(o.c2);
    const c1r = col.r, c1g = col.g, c1b = col.b;
    const c2r = _c2.r, c2g = _c2.g, c2b = _c2.b;
    let minY = 0, spanY = 1;
    if (hasC2 || o.sway) {
      geometry.computeBoundingBox();
      minY = geometry.boundingBox.min.y;
      spanY = Math.max(1e-5, geometry.boundingBox.max.y - minY);
    }
    const rough = o.rough ?? this.def.r;
    const metal = o.metal ?? this.def.m;
    const glow = o.glow ?? this.def.e;
    if (o.sway) this.hasSway = true;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i), ly = p.getY(i), lz = p.getZ(i);
      _v.set(lx, ly, lz).applyMatrix4(m);
      _n.set(n.getX(i), n.getY(i), n.getZ(i)).applyMatrix3(_nm).normalize();
      this.pos.push(_v.x, _v.y, _v.z);
      this.nor.push(_n.x, _n.y, _n.z);
      let r = c1r, g = c1g, b = c1b;
      const t = (ly - minY) / spanY;
      if (hasC2) {
        r = c2r + (c1r - c2r) * t;
        g = c2g + (c1g - c2g) * t;
        b = c2b + (c1b - c2b) * t;
      }
      if (gc) {
        r *= gc.getX(i);
        g *= gc.getY(i);
        b *= gc.getZ(i);
      }
      if (o.colorFn) {
        const k = o.colorFn(_v, _n, lx, ly, lz);
        if (typeof k === "number") {
          r *= k; g *= k; b *= k;
        } else if (k) {
          _c.set(k);
          r = _c.r; g = _c.g; b = _c.b;
        }
      }
      this.col.push(r, g, b);
      this.surf.push(rough, metal, glow);
      this.sway.push(o.sway ? (typeof o.sway === "function" ? o.sway(_v, t) : o.sway * t) : 0);
      if (uv && o.uv) {
        this.hasUv = true;
        this.uv.push(uv.getX(i), uv.getY(i));
      } else this.uv.push(0, 0);
    }
    const ix = geometry.index;
    const cnt = ix ? ix.count : p.count;
    for (let i = 0; i < cnt; i += 3) {
      const a = start + (ix ? ix.getX(i) : i);
      const b = start + (ix ? ix.getX(i + 1) : i + 1);
      const c = start + (ix ? ix.getX(i + 2) : i + 2);
      if (flip) this.idx.push(a, c, b);
      else this.idx.push(a, b, c);
    }
    return this;
  }
  // 別の Geo を位置を変えて取り込む
  merge(other, o = {}) {
    const m = _m.copy(this.base).multiply(mat(o));
    const flip = m.determinant() < 0;
    _nm.getNormalMatrix(m);
    const start = this.pos.length / 3;
    const tint = o.c !== undefined ? _c.set(o.c) : null;
    for (let i = 0; i < other.pos.length; i += 3) {
      _v.set(other.pos[i], other.pos[i + 1], other.pos[i + 2]).applyMatrix4(m);
      _n.set(other.nor[i], other.nor[i + 1], other.nor[i + 2]).applyMatrix3(_nm).normalize();
      this.pos.push(_v.x, _v.y, _v.z);
      this.nor.push(_n.x, _n.y, _n.z);
      if (tint) this.col.push(other.col[i] * tint.r, other.col[i + 1] * tint.g, other.col[i + 2] * tint.b);
      else this.col.push(other.col[i], other.col[i + 1], other.col[i + 2]);
      this.surf.push(other.surf[i], other.surf[i + 1], other.surf[i + 2]);
    }
    for (const v of other.sway) this.sway.push(v);
    for (const v of other.uv) this.uv.push(v);
    this.hasSway ||= other.hasSway;
    this.hasUv ||= other.hasUv;
    for (let i = 0; i < other.idx.length; i += 3) {
      const a = other.idx[i] + start, b = other.idx[i + 1] + start, c = other.idx[i + 2] + start;
      if (flip) this.idx.push(a, c, b);
      else this.idx.push(a, b, c);
    }
    return this;
  }
  get tris() {
    return this.idx.length / 3;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("surf", new THREE.Float32BufferAttribute(this.surf, 3));
    if (this.hasSway) g.setAttribute("sway", new THREE.Float32BufferAttribute(this.sway, 1));
    if (this.hasUv) g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const n = this.pos.length / 3;
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  }

  // ---- 基本の形 ----
  box(w, h, d, o = {}) {
    return this.add(prim("box", () => new THREE.BoxGeometry(1, 1, 1)), { ...o, s: mulS(o.s, w, h, d) });
  }
  // 角の丸い箱
  rbox(w, h, d, r, o = {}) {
    const seg = o.seg ?? 3;
    return this.add(prim(`rb${w},${h},${d},${r},${seg}`, () => roundedBox(w, h, d, r, seg)), o);
  }
  sphere(r, o = {}) {
    const a = o.seg ?? 14, b = o.segH ?? Math.max(4, Math.round(a * 0.7));
    return this.add(prim(`sp${a},${b}`, () => new THREE.SphereGeometry(1, a, b)), { ...o, s: mulS(o.s, r, r, r) });
  }
  // 上半分だけの球
  dome(r, o = {}) {
    const a = o.seg ?? 14;
    const th = o.theta ?? Math.PI / 2;
    return this.add(prim(`dm${a},${th}`, () => new THREE.SphereGeometry(1, a, Math.max(3, a >> 1), 0, Math.PI * 2, 0, th)), { ...o, s: mulS(o.s, r, r, r) });
  }
  cyl(rt, rb, h, o = {}) {
    const a = o.seg ?? 12;
    const open = o.open ? 1 : 0;
    const hs = o.hs ?? 1;
    return this.add(prim(`cy${rt},${rb},${h},${a},${open},${hs}`, () => new THREE.CylinderGeometry(rt, rb, h, a, hs, !!open)), o);
  }
  cone(r, h, o = {}) {
    const a = o.seg ?? 10;
    return this.add(prim(`cn${a},${o.open ? 1 : 0}`, () => new THREE.ConeGeometry(1, 1, a, 1, !!o.open)), { ...o, s: mulS(o.s, r, h, r) });
  }
  capsule(r, len, o = {}) {
    const a = o.seg ?? 10, b = o.cap ?? 4;
    return this.add(prim(`cp${r},${len},${a},${b}`, () => new THREE.CapsuleGeometry(r, len, b, a)), o);
  }
  torus(R, r, o = {}) {
    const a = o.seg ?? 20, b = o.tube ?? 8, arc = o.arc ?? Math.PI * 2;
    return this.add(prim(`tr${R},${r},${a},${b},${arc}`, () => new THREE.TorusGeometry(R, r, b, a, arc)), o);
  }
  // 回転体。pts: [[半径, 高さ], ...]
  lathe(pts, o = {}) {
    const a = o.seg ?? 16;
    const g = prim("la" + a + JSON.stringify(pts), () => {
      const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(Math.max(0, p[0]), p[1])), a);
      return g;
    });
    return this.add(g, o);
  }
  tube(pts, r, o = {}) {
    const a = o.seg ?? pts.length * 4, b = o.radial ?? 6;
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.closed);
    const g = new THREE.TubeGeometry(curve, a, r, b, !!o.closed);
    if (o.taper) {
      // 先を細くする
      const p = g.attributes.position;
      for (let i = 0; i <= a; i++) {
        const t = i / a;
        const c = curve.getPointAt(t);
        const k = typeof o.taper === "function" ? o.taper(t) : 1 - o.taper * t;
        for (let j = 0; j <= b; j++) {
          const q = i * (b + 1) + j;
          p.setXYZ(q, c.x + (p.getX(q) - c.x) * k, c.y + (p.getY(q) - c.y) * k, c.z + (p.getZ(q) - c.z) * k);
        }
      }
    }
    return this.add(g, o);
  }
  // 平面の形を押し出す。shape: THREE.Shape
  extrude(shape, depth, o = {}) {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: !!o.bevel,
      bevelSize: o.bevel ?? 0,
      bevelThickness: o.bevel ?? 0,
      bevelSegments: o.bevelSeg ?? 2,
      curveSegments: o.curve ?? 8,
    });
    g.translate(0, 0, -depth / 2);
    return this.add(g, o);
  }
  plane(w, h, o = {}) {
    return this.add(prim("pl", () => new THREE.PlaneGeometry(1, 1)), { ...o, s: mulS(o.s, w, h, 1) });
  }
  disc(r, o = {}) {
    const a = o.seg ?? 16;
    return this.add(prim(`ds${a}`, () => new THREE.CircleGeometry(1, a)), { ...o, s: mulS(o.s, r, r, 1) });
  }
  // でこぼこした岩や葉のかたまり
  blob(r, o = {}) {
    const d = o.detail ?? 1;
    const k = o.bump ?? 0.25;
    const f = o.freq ?? 1.6;
    const seed = o.seed ?? 0;
    const g0 = prim(`ico${d}`, () => {
      const g = new THREE.IcosahedronGeometry(1, d);
      return weld(g);
    });
    const g = g0.clone();
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = fbm(x * f + seed * 3.17 + z * 0.7, y * f + seed * 1.31 - z * f, 2) - 0.5;
      const m = 1 + n * 2 * k;
      p.setXYZ(i, x * m, y * m, z * m);
    }
    g.computeVertexNormals();
    if (o.flat) {
      const g2 = g.toNonIndexed();
      g2.computeVertexNormals();
      return this.add(g2, { ...o, s: mulS(o.s, r, r, r) });
    }
    return this.add(g, { ...o, s: mulS(o.s, r, r, r) });
  }
}

function mulS(s, x, y, z) {
  if (s === undefined) return [x, y, z];
  if (typeof s === "number") return [x * s, y * s, z * s];
  return [x * s[0], y * s[1], z * s[2]];
}

const _mOut = new THREE.Matrix4();
export function mat(o) {
  const p = o.p, r = o.r, s = o.s;
  _v.set(p ? p[0] : 0, p ? p[1] : 0, p ? p[2] : 0);
  if (o.q) _q.copy(o.q);
  else if (r) _q.setFromEuler(_e.set(r[0], r[1], r[2], o.order ?? "XYZ"));
  else _q.identity();
  if (s === undefined) _s.set(1, 1, 1);
  else if (typeof s === "number") _s.set(s, s, s);
  else _s.set(s[0], s[1], s[2]);
  return _mOut.compose(_v, _q, _s);
}

export function weld(g) {
  const p = g.attributes.position;
  const map = new Map();
  const pos = [], idx = [];
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    let j = map.get(k);
    if (j === undefined) {
      j = pos.length / 3;
      map.set(k, j);
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
    }
    idx.push(j);
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  o.setIndex(idx);
  o.computeVertexNormals();
  return o;
}

function roundedBox(w, h, d, r, seg) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const n = seg * 2 + 1;
  const g = new THREE.BoxGeometry(1, 1, 1, n, n, n);
  const p = g.attributes.position, nn = g.attributes.normal;
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  const bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
  // 分割の位置を角に寄せる
  const map = (t, half, inner) => {
    // t は -0.5〜0.5 を n 分割した位置
    const k = Math.round((t + 0.5) * n);
    if (k <= seg) return -inner - r * Math.cos((k / seg) * Math.PI / 2) * 1;
    return inner + r * Math.sin(((k - seg - 1) / seg) * Math.PI / 2);
  };
  for (let i = 0; i < p.count; i++) {
    v.set(map(p.getX(i), w / 2, bx), map(p.getY(i), h / 2, by), map(p.getZ(i), d / 2, bz));
    c.set(
      Math.max(-bx, Math.min(bx, v.x)),
      Math.max(-by, Math.min(by, v.y)),
      Math.max(-bz, Math.min(bz, v.z))
    );
    v.sub(c);
    if (v.lengthSq() < 1e-10) v.set(nn.getX(i), nn.getY(i), nn.getZ(i));
    // 面の上の点は面の向きを使う
    const fx = nn.getX(i), fy = nn.getY(i), fz = nn.getZ(i);
    const face = Math.abs(fx) > 0.5 ? 0 : Math.abs(fy) > 0.5 ? 1 : 2;
    if (face === 0) v.x = Math.sign(fx) * Math.max(Math.abs(v.x), 1e-4);
    if (face === 1) v.y = Math.sign(fy) * Math.max(Math.abs(v.y), 1e-4);
    if (face === 2) v.z = Math.sign(fz) * Math.max(Math.abs(v.z), 1e-4);
    v.normalize();
    nn.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
  }
  return g;
}

export const shape = (pts) => {
  const s = new THREE.Shape();
  pts.forEach((p, i) => {
    if (i === 0) s.moveTo(p[0], p[1]);
    else if (p.length === 2) s.lineTo(p[0], p[1]);
    else if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else s.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
  });
  s.closePath();
  return s;
};

export const shade = (hex, k) => {
  const c = new THREE.Color(hex);
  if (k >= 0) c.lerp(new THREE.Color(0xffffff), k);
  else c.multiplyScalar(1 + k);
  return c.getHex();
};
export const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp01(t)).getHex();
