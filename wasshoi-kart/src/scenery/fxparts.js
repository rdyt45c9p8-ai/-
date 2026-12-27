// 空気の表現（舞う葉、雪、泡、湯気、滝）と、共通の建物
import * as THREE from "three";
import { Geo, shade, mix } from "../geo.js";
import * as P from "../props.js";
import { particleTex, P as K } from "../textures.js";
import { U } from "../materials.js";
import { TAU, lerp } from "../util.js";

const ATLAS = /* glsl */ `vec2 cellUv(vec2 uv, float cell){ vec2 o = vec2(mod(cell, 4.0), floor(cell / 4.0)); return vec2((o.x + uv.x) / 4.0, 1.0 - (o.y + 1.0 - uv.y) / 4.0); }`;
const END = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
function quads(n, fill) {
  const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry();
  g.index = base.index;
  g.setAttribute("position", base.attributes.position);
  g.setAttribute("uv", base.attributes.uv);
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 3), q = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const o = fill(i);
    a.set(o.a, i * 4);
    b.set(o.b, i * 4);
    q.set(o.c ?? 0xffffff);
    c.set([q.r, q.g, q.b], i * 3);
  }
  g.setAttribute("ia", new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute("ib", new THREE.InstancedBufferAttribute(b, 4));
  g.setAttribute("ic", new THREE.InstancedBufferAttribute(c, 3));
  g.instanceCount = n;
  return g;
}
// カメラのまわりをずっと舞うもの。o: {kind, n, cols, size:[a,b], vel:[x,y,z], box:[w,h,d], sway, spin, add, glow}
export function fallField(ctx, o) {
  const r = ctx.r, n = Math.round((o.n ?? 260) * (ctx.Q.fx ?? 1));
  const B = o.box ?? [60, 26, 60];
  const g = quads(n, () => ({ a: [r() * B[0], r() * B[1], r() * B[2], r()], b: [lerp(o.size[0], o.size[1], r()), 0.7 + r() * 0.6, r() * TAU, (r() - 0.5) * 2], c: r.pick(o.cols) }));
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: particleTex() }, time: U.time, box: { value: new THREE.Vector3(...B) }, vel: { value: new THREE.Vector3(...o.vel) }, sw: { value: o.sway ?? 1 }, spin: { value: o.spin ?? 1 }, cell: { value: K[o.kind] ?? o.kind ?? 0 }, gain: { value: o.glow ?? 1 }, al: { value: o.alpha ?? 1 }, flatK: { value: o.flutter ?? 1 } },
    vertexShader: /* glsl */ `attribute vec4 ia, ib; attribute vec3 ic; uniform float time, sw, spin, cell, flatK; uniform vec3 box, vel; varying vec2 vUv; varying vec3 vC; varying float vA; ${ATLAS}
    void main(){
      vec3 p = ia.xyz + vel * time * ib.y; float f = time * (0.8 + ia.w) + ib.z;
      p += vec3(sin(f) , 0.35 * sin(f * 1.7), cos(f * 0.83)) * sw;
      vec3 c = cameraPosition + vec3(0.0, box.y * 0.12, 0.0);
      p = mod(p - c + box * 0.5, box) - box * 0.5 + c;
      vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z;
      float a = ib.z + time * spin * ib.w * 2.0; float cs = cos(a), sn = sin(a);
      vec2 q = position.xy * ib.x; q.x *= mix(1.0, 0.25 + 0.75 * abs(sin(time * 2.6 * ib.y + ib.z * 3.0)), flatK);
      mv.xy += mat2(cs, sn, -sn, cs) * q;
      vA = smoothstep(box.x * 0.5, box.x * 0.34, length(p.xz - c.xz)) * smoothstep(0.8, 3.0, d);
      vC = ic; vUv = cellUv(uv, cell); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform sampler2D t; uniform float gain, al; varying vec2 vUv; varying vec3 vC; varying float vA;
    void main(){ vec4 x = texture2D(t, vUv); float a = x.a * vA * al; if (a < 0.02) discard; gl_FragColor = vec4(x.rgb * vC * gain, a); ${END} }`,
    transparent: true, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  me.renderOrder = 9;
  me.userData.live = true;
  ctx.scene.add(me);
  return me;
}
// 立ちのぼる湯気、もや。spots: [x, y, z, 広さ, 高さ, 大きさ, 数]
export function mist(ctx, spots, o = {}) {
  const r = ctx.r, L = [];
  for (const s of spots) for (let i = 0; i < Math.max(1, Math.round((s[6] ?? 6) * (ctx.Q.fx ?? 1))); i++) L.push(s);
  if (!L.length) return null;
  const g = quads(L.length, (i) => {
    const s = L[i], a = r() * TAU, d = Math.sqrt(r()) * s[3];
    return { a: [s[0] + Math.cos(a) * d, s[1], s[2] + Math.sin(a) * d, r()], b: [s[5], s[4], 0.6 + r() * 0.7, r() * TAU], c: o.c ?? 0xffffff };
  });
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: particleTex() }, time: U.time, al: { value: o.alpha ?? 0.3 }, sp: { value: o.speed ?? 0.16 }, cell: { value: o.soft ? K.soft : K.puff }, far: { value: o.far ?? 220 } },
    vertexShader: /* glsl */ `attribute vec4 ia, ib; attribute vec3 ic; uniform float time, sp, cell, far; varying vec2 vUv; varying vec3 vC; varying float vA; ${ATLAS}
    void main(){ float k = fract(ia.w + time * sp * ib.z); vec3 p = ia.xyz + vec3(sin(time * 0.6 + ib.w) * 0.9 * k, k * ib.y, cos(time * 0.5 + ib.w) * 0.6 * k);
      vec4 mv = viewMatrix * vec4(p, 1.0); float d = -mv.z; float a = ib.w + time * 0.12; float cs = cos(a), sn = sin(a);
      mv.xy += mat2(cs, sn, -sn, cs) * position.xy * ib.x * (0.55 + k * 0.9);
      vA = sin(k * 3.1416) * smoothstep(2.0, 9.0, d) * smoothstep(far, far * 0.6, d); vC = ic; vUv = cellUv(uv, cell); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform sampler2D t; uniform float al; varying vec2 vUv; varying vec3 vC; varying float vA; void main(){ vec4 x = texture2D(t, vUv); gl_FragColor = vec4(vC, x.a * vA * al); ${END} }`,
    transparent: true, depthWrite: false,
  });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  me.renderOrder = 7;
  me.userData.live = true;
  ctx.scene.add(me);
  return me;
}
// 流れ落ちる水
export function waterfall(ctx, x, y, z, ry, w, h, c = [0x8fd8ee, 0xffffff]) {
  const g = new THREE.PlaneGeometry(w, h, 10, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = 0.5 - p.getY(i) / h;
    p.setZ(i, Math.sin(t * 1.5) * h * 0.13 + Math.cos((p.getX(i) / w) * 3) * 0.5);
  }
  g.computeVertexNormals();
  const m = new THREE.ShaderMaterial({
    uniforms: { time: U.time, a: { value: new THREE.Color(c[0]) }, b: { value: new THREE.Color(c[1]) }, asp: { value: h / w } },
    vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float time, asp; uniform vec3 a, b; varying vec2 v; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    void main(){ float s = n(vec2(v.x * 16.0, v.y * 3.2 * asp + time * 3.4)) * 0.6 + n(vec2(v.x * 34.0, v.y * 6.0 * asp + time * 5.2)) * 0.4; float k = smoothstep(0.42, 0.72, s) + smoothstep(0.18, 0.0, v.y) * 0.7;
      float e = smoothstep(0.0, 0.07, v.x + (s - 0.5) * 0.06) * smoothstep(1.0, 0.93, v.x + (s - 0.5) * 0.06); gl_FragColor = vec4(mix(a, b, clamp(k, 0.0, 1.0)), e * 0.93); ${END} }`,
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
  });
  const me = new THREE.Mesh(g, m);
  me.position.set(x, y - h / 2, z);
  me.rotation.y = ry;
  me.userData.live = true;
  me.renderOrder = 3;
  ctx.scene.add(me);
  mist(ctx, [[x, y - h + 0.3, z, w * 0.55, 4, 5, 14]], { alpha: 0.4 });
  return me;
}
// 電柱と電線
export function utilityPoles(ctx, u0, u1, side, o = {}) {
  const { d } = ctx, L = [];
  d.def("pole", (g) => {
    g.cyl(0.15, 0.22, 8.6, { p: [0, 4, 0], c: 0xb9b4aa, c2: 0x8f8a82, seg: 8 });
    g.box(2.2, 0.14, 0.14, { p: [0, 7.7, 0], c: 0x7a6a5a });
    g.box(1.6, 0.12, 0.12, { p: [0, 7.0, 0], c: 0x7a6a5a });
    for (const x of [-1, -0.35, 0.35, 1]) g.cyl(0.07, 0.09, 0.22, { p: [x, 7.9, 0], c: 0xf4f6fb, seg: 6 });
    g.cyl(0.32, 0.32, 0.8, { p: [0.4, 6.1, 0], c: 0x9aa2ae, seg: 10 });
  });
  d.along(u0, u1, o.step ?? 27, side * (o.off ?? 2.4), (f) => {
    const y = o.road ? f.y : f.ty, yaw = Math.atan2(f.hx, f.hz);
    d.put("pole", f.x, y - 0.1, f.z, yaw, 1);
    L.push([f.x, y, f.z, yaw]);
  });
  for (let i = 1; i < L.length; i++) {
    const a = L[i - 1], b = L[i];
    d.one((g) => {
      for (const x of [-1, 1]) {
        const p = (q) => [q[0] + Math.cos(q[3]) * x, q[1] + 8, q[2] - Math.sin(q[3]) * x], s = p(a), e = p(b), pt = [];
        for (let k = 0; k <= 6; k++) {
          const t = k / 6;
          pt.push([lerp(s[0], e[0], t), lerp(s[1], e[1], t) - Math.sin(t * Math.PI) * 1.1, lerp(s[2], e[2], t)]);
        }
        g.tube(pt, 0.03, { c: 0x2a2a38, seg: 6, radial: 3 });
      }
    }, 0, 0, 0);
  }
}
// かやぶき屋根の家
export const kayabuki = (o = {}) => (g) => {
  const W = o.w ?? 8, D = o.d ?? 6.4, lit = o.lit ?? 0;
  g.box(W, 2.7, D, { p: [0, 1.35, 0], c: 0xf0e2c4, c2: 0xcbb78f });
  for (let i = 0; i <= 4; i++) g.box(0.2, 2.8, 0.2, { p: [(i / 4 - 0.5) * W, 1.4, D / 2 + 0.02], c: 0x5d3a28 });
  for (let i = 0; i < 4; i++) g.box(W / 4 - 0.35, 1.7, 0.08, { p: [((i + 0.5) / 4 - 0.5) * W, 1.15, D / 2 + 0.03], c: lit ? 0xffd68a : 0xfaf4e4, glow: lit });
  g.box(W + 0.8, 0.22, 1.3, { p: [0, 0.35, D / 2 + 0.65], c: 0x9a6b42 });
  const c = o.c ?? 0xb98f4e;
  g.roofK = 1;
  P.roof4(g, 2.5, W + 3, 4.3, c, shade(c, -0.35), D + 3);
  g.capsule(0.42, W * 0.36, { p: [0, 6.75, 0], r: [0, 0, Math.PI / 2], c: shade(c, -0.25), seg: 8 });
  for (let i = -1; i <= 1; i++) g.box(0.16, 0.3, 1.3, { p: [i * W * 0.17, 7.05, 0], c: 0x5d3a28 });
};
// 赤いポストと自動販売機
export const postbox = () => (g) => {
  g.cyl(0.42, 0.42, 1.5, { p: [0, 0.75, 0], c: 0xe0402c, seg: 14, rough: 0.35 });
  g.cyl(0.5, 0.5, 0.12, { p: [0, 1.52, 0], c: 0xc23222, seg: 14 });
  g.dome(0.44, { p: [0, 1.55, 0], c: 0xe0402c, seg: 14, rough: 0.35 });
  g.box(0.5, 0.09, 0.1, { p: [0, 1.2, 0.4], c: 0x2a1a22 });
};
export const vending = (c = 0xe5352b) => (g) => {
  g.rbox(1.2, 2.1, 0.85, 0.08, { p: [0, 1.05, 0], c, rough: 0.35 });
  g.box(1.0, 1.0, 0.05, { p: [0, 1.45, 0.43], c: 0xeaf6ff, glow: 0.8 });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) g.cyl(0.07, 0.07, 0.3, { p: [-0.38 + i * 0.19, 1.26 + j * 0.42, 0.47], c: [0xe5352b, 0x2f7fc1, 0xffc61a, 0x3fae5a, 0xffffff][(i + j) % 5], seg: 7, glow: 0.4 });
  g.box(0.8, 0.24, 0.05, { p: [0, 0.42, 0.43], c: 0x2a2a38 });
};
export { shade, mix, Geo };
