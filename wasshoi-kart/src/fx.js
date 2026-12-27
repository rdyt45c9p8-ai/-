// 火花、けむり、花火、紙ふぶき、タイヤのあと
import * as THREE from "three";
import { particleTex, P } from "./textures.js";
import { U } from "./materials.js";
import { TAU, clamp, rnd } from "./util.js";

const C = new THREE.Color();
const rgb = (hex, k = 1) => {
  C.set(hex);
  return [C.r * k, C.g * k, C.b * k];
};
const memo = new Map();
const col = (hex, k = 1) => {
  const key = hex * 100 + Math.round(k * 10);
  if (!memo.has(key)) memo.set(key, rgb(hex, k));
  return memo.get(key);
};
// ためダッシュの火花の色（線香花火の緑、金、紅）
export const SPARK = [0xffffff, 0x54ff9a, 0xffc21f, 0xff3d74];
export const FIREWORK = [0xff4a3a, 0xffc61a, 0x4dffc0, 0x5ab4ff, 0xff7be0, 0xffffff, 0xb58bff];

export class FX {
  constructor(scene, { max = 1300, density = 1 } = {}) {
    this.max = max;
    this.k = density;
    this.n = 0;
    this.p = [];
    for (let i = 0; i < max; i++) this.p.push({ on: false });
    this.free = 0;
    const base = new THREE.PlaneGeometry(1, 1);
    const g = (this.geo = new THREE.InstancedBufferGeometry());
    g.index = base.index;
    g.setAttribute("position", base.attributes.position);
    g.setAttribute("uv", base.attributes.uv);
    const A = (n) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    this.aP = A(4);
    this.aC = A(4);
    this.aM = A(4);
    this.aV = A(3);
    g.setAttribute("ip", this.aP);
    g.setAttribute("ic", this.aC);
    g.setAttribute("im", this.aM);
    g.setAttribute("iv", this.aV);
    const m = new THREE.ShaderMaterial({
      uniforms: { t: { value: particleTex() } },
      vertexShader: /* glsl */ `
        attribute vec4 ip, ic, im; attribute vec3 iv;
        varying vec2 vUv; varying vec4 vC; varying float vAdd;
        void main(){
          vec4 mv = viewMatrix * vec4(ip.xyz, 1.0);
          vec2 q = position.xy;
          float c = cos(im.x), s = sin(im.x);
          vec2 r = vec2(c*q.x - s*q.y, s*q.x + c*q.y) * ip.w;
          if (im.w > 0.0) {
            vec3 vv = (viewMatrix * vec4(iv, 0.0)).xyz;
            vec2 dir = vv.xy; float l = length(dir);
            dir = l > 0.001 ? dir / l : vec2(1.0, 0.0);
            vec2 pr = vec2(-dir.y, dir.x);
            r = dir * q.x * (ip.w + l * im.w) + pr * q.y * ip.w;
          }
          mv.xy += r;
          gl_Position = projectionMatrix * mv;
          float cell = im.y;
          vec2 o = vec2(mod(cell, 4.0), floor(cell / 4.0));
          vUv = vec2((o.x + uv.x) / 4.0, 1.0 - (o.y + 1.0 - uv.y) / 4.0);
          vC = ic; vC.a *= smoothstep(0.35, 1.6, -mv.z);
          vAdd = im.z;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D t; varying vec2 vUv; varying vec4 vC; varying float vAdd;
        void main(){
          vec4 x = texture2D(t, vUv);
          float a = x.a * vC.a;
          if (a < 0.004) discard;
          gl_FragColor = vec4(vC.rgb * x.rgb, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vAdd));
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendEquation: THREE.AddEquation,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    this.mesh.userData.live = true;
    scene.add(this.mesh);
    this.scene = scene;
    this.skid = new Skid(scene);
    // 広がる輪
    this.rings = [];
    const rg = new THREE.RingGeometry(0.72, 1, 40, 1);
    rg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const q = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      q.visible = false;
      q.renderOrder = 19;
      q.userData.live = true;
      scene.add(q);
      this.rings.push({ m: q, t: 1, d: 1 });
    }
    this.later = [];
  }
  add(o) {
    for (let k = 0; k < 24; k++) {
      this.free = (this.free + 1) % this.max;
      if (!this.p[this.free].on) break;
    }
    const q = this.p[this.free];
    q.on = true;
    q.x = o.x;
    q.y = o.y;
    q.z = o.z;
    q.vx = o.vx ?? 0;
    q.vy = o.vy ?? 0;
    q.vz = o.vz ?? 0;
    q.t = 0;
    q.life = o.life ?? 0.6;
    q.s0 = o.s ?? 0.5;
    q.s1 = o.s1 ?? q.s0;
    q.rot = o.rot ?? rnd() * TAU;
    q.vr = o.vr ?? 0;
    q.c = o.c ?? col(0xffffff);
    q.a = o.a ?? 1;
    q.kind = o.kind ?? P.soft;
    q.addk = o.add ?? 1;
    q.g = o.g ?? 0;
    q.drag = o.drag ?? 0;
    q.st = o.st ?? 0;
    q.fin = o.fin ?? 0;
    q.floor = o.floor ?? -1e9;
    q.flick = o.flick ?? 0;
    return q;
  }
  ring(x, y, z, r, c, d = 0.5, r0 = 0.2) {
    const q = this.rings.find((v) => v.t >= v.d) ?? this.rings[0];
    q.t = 0;
    q.d = d;
    q.r = r;
    q.r0 = r0;
    q.m.position.set(x, y, z);
    q.m.material.color.set(c);
    q.m.visible = true;
  }
  after(t, f) {
    this.later.push([t, f]);
  }
  update(dt) {
    if (this.later.length) {
      this.later = this.later.filter((q) => {
        q[0] -= dt;
        if (q[0] <= 0) {
          q[1]();
          return false;
        }
        return true;
      });
    }
    const a = this.aP.array, c = this.aC.array, m = this.aM.array, v = this.aV.array;
    let n = 0;
    for (const q of this.p) {
      if (!q.on) continue;
      q.t += dt;
      if (q.t >= q.life) {
        q.on = false;
        continue;
      }
      const k = q.t / q.life;
      if (q.drag) {
        const e = Math.exp(-q.drag * dt);
        q.vx *= e;
        q.vy *= e;
        q.vz *= e;
      }
      q.vy -= q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      if (q.y < q.floor) {
        q.y = q.floor;
        q.vy *= -0.4;
        q.vx *= 0.7;
        q.vz *= 0.7;
      }
      q.rot += q.vr * dt;
      let al = q.a * (q.fin > 0 && q.t < q.fin ? q.t / q.fin : 1 - Math.pow(k, 1.8));
      if (q.flick) al *= 0.55 + 0.45 * Math.sin(q.t * q.flick + q.rot * 9);
      const i4 = n * 4, i3 = n * 3;
      a[i4] = q.x;
      a[i4 + 1] = q.y;
      a[i4 + 2] = q.z;
      a[i4 + 3] = q.s0 + (q.s1 - q.s0) * (1 - (1 - k) * (1 - k));
      c[i4] = q.c[0];
      c[i4 + 1] = q.c[1];
      c[i4 + 2] = q.c[2];
      c[i4 + 3] = al;
      m[i4] = q.rot;
      m[i4 + 1] = q.kind;
      m[i4 + 2] = q.addk;
      m[i4 + 3] = q.st;
      v[i3] = q.vx;
      v[i3 + 1] = q.vy;
      v[i3 + 2] = q.vz;
      n++;
    }
    this.n = n;
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
    if (n) {
      for (const [q, s] of [[this.aP, 4], [this.aC, 4], [this.aM, 4], [this.aV, 3]]) {
        q.clearUpdateRanges();
        q.addUpdateRange(0, n * s);
        q.needsUpdate = true;
      }
    }
    for (const r of this.rings) {
      if (r.t >= r.d) {
        r.m.visible = false;
        continue;
      }
      r.t += dt;
      const k = clamp(r.t / r.d, 0, 1), s = r.r0 + (r.r - r.r0) * (1 - (1 - k) * (1 - k));
      r.m.scale.set(s, 1, s);
      r.m.material.opacity = (1 - k) * 0.85;
    }
    this.skid.update(dt);
  }
  cnt(n) {
    const v = n * this.k;
    return Math.floor(v) + (rnd() < v % 1 ? 1 : 0);
  }
  // ---- 場面ごとの粒 ----
  driftSpark(x, y, z, vx, vz, lv, side) {
    const c = col(SPARK[lv], 2.3), n = this.cnt(lv ? 1.7 + lv * 0.5 : 0.5);
    for (let i = 0; i < n; i++) {
      const s = 3 + rnd() * 5;
      this.add({ x, y: y + 0.1, z, vx: vx * 0.45 + (rnd() - 0.5) * s + side[0] * s * 0.8, vy: 1.6 + rnd() * (3 + lv), vz: vz * 0.45 + (rnd() - 0.5) * s + side[1] * s * 0.8, life: 0.2 + rnd() * 0.25, s: lv ? 0.1 + lv * 0.025 : 0.07, c, kind: P.line, g: 16, st: 0.05 });
    }
    if (lv && rnd() < 0.5 * this.k) this.add({ x: x + (rnd() - 0.5) * 0.4, y: y + 0.25 + rnd() * 0.3, z: z + (rnd() - 0.5) * 0.4, vx: vx * 0.8, vy: 0.5, vz: vz * 0.8, life: 0.16, s: 0.35 + lv * 0.16, s1: 0.7 + lv * 0.22, c, kind: P.spark, vr: 6 });
  }
  glowAt(x, y, z, hex, s, a = 0.5) {
    this.add({ x, y, z, life: 0.05, s, c: col(hex, 1.4), a, kind: P.soft });
  }
  levelUp(x, y, z, lv) {
    const c = col(SPARK[lv], 2.4);
    for (let i = 0; i < this.cnt(12); i++) {
      const a = (i / 12) * TAU;
      this.add({ x, y: y + 0.4, z, vx: Math.cos(a) * 6, vy: 2 + rnd() * 3, vz: Math.sin(a) * 6, life: 0.35, s: 0.12, c, kind: P.line, g: 8, st: 0.06 });
    }
    this.ring(x, y + 0.12, z, 1.7 + lv * 0.5, SPARK[lv], 0.3);
  }
  // 排気の炎。根もとから先へ、大きさを変えて重ねる
  flame(x, y, z, vx, vy, vz, big, hex = 0xff8a1f) {
    const s = big * (0.42 + rnd() * 0.25);
    this.add({ x, y, z, vx, vy, vz, life: 0.14 + rnd() * 0.08, s, s1: s * 0.25, c: col(hex, 1.9), kind: P.soft, a: 0.75 });
  }
  jet(x, y, z, dx, dz, vx, vz, big, hex) {
    const f = 0.8 + rnd() * 0.4;
    for (let j = 0; j < 4; j++) {
      const d = j * 0.3 * big * f;
      this.add({ x: x + dx * d, y: y + 0.02 * j, z: z + dz * d, vx, vz, life: 0.036, s: big * (0.78 - j * 0.15), c: col(hex, 2.2), kind: P.soft, a: 0.85 });
      if (j < 2) this.add({ x: x + dx * d * 0.8, y, z: z + dz * d * 0.8, vx, vz, life: 0.036, s: big * (0.42 - j * 0.12), c: col(0xfff4c0, 2.6), kind: P.soft });
    }
    if (rnd() < 0.5) this.add({ x, y, z, vx: vx * 0.75 + dx * 5, vy: rnd() * 1.5, vz: vz * 0.75 + dz * 5, life: 0.25, s: 0.13, c: col(hex, 2.4), kind: P.line, st: 0.03 });
  }
  dust(x, y, z, hex, n = 1, k = 1) {
    for (let i = 0; i < this.cnt(n); i++) this.add({ x: x + (rnd() - 0.5) * 0.7, y: y + 0.15, z: z + (rnd() - 0.5) * 0.7, vx: (rnd() - 0.5) * 2.4, vy: 0.7 + rnd() * 1.4, vz: (rnd() - 0.5) * 2.4, life: 0.4 + rnd() * 0.4, s: 0.35 * k, s1: 1.25 * k, c: col(hex), a: 0.5, kind: P.puff, add: 0, vr: (rnd() - 0.5) * 2, drag: 1.5 });
  }
  clods(x, y, z, hex, n = 1) {
    for (let i = 0; i < this.cnt(n); i++) this.add({ x, y: y + 0.1, z, vx: (rnd() - 0.5) * 6, vy: 2.5 + rnd() * 3.5, vz: (rnd() - 0.5) * 6, life: 0.5, s: 0.09 + rnd() * 0.1, c: col(hex), kind: P.square, add: 0, g: 18, vr: 9 });
  }
  land(x, y, z, hex = 0xffffff) {
    for (let i = 0; i < this.cnt(12); i++) {
      const a = (i / 12) * TAU;
      this.add({ x: x + Math.cos(a) * 0.7, y: y + 0.12, z: z + Math.sin(a) * 0.7, vx: Math.cos(a) * 4.5, vy: 0.6, vz: Math.sin(a) * 4.5, life: 0.4, s: 0.4, s1: 1, c: col(hex), a: 0.55, kind: P.puff, add: 0, drag: 5 });
    }
  }
  hitStars(x, y, z, n = 9) {
    for (let i = 0; i < this.cnt(n); i++) {
      const a = rnd() * TAU, s = 4 + rnd() * 5;
      this.add({ x, y: y + 0.8, z, vx: Math.cos(a) * s, vy: 3 + rnd() * 5, vz: Math.sin(a) * s, life: 0.6 + rnd() * 0.3, s: 0.5 + rnd() * 0.3, c: col(i % 2 ? 0xffd93a : 0xffffff, 1.3), kind: P.star, add: 0.3, g: 13, vr: (rnd() - 0.5) * 12 });
    }
    this.add({ x, y: y + 0.8, z, life: 0.16, s: 1.2, s1: 3.8, c: col(0xfff2c0, 2), kind: P.flash });
    for (let i = 0; i < this.cnt(5); i++) this.add({ x, y: y + 0.6, z, vx: (rnd() - 0.5) * 5, vy: 1 + rnd() * 2, vz: (rnd() - 0.5) * 5, life: 0.6, s: 0.7, s1: 1.8, c: col(0xffffff), a: 0.6, kind: P.puff, add: 0, drag: 2 });
  }
  wallSpark(x, y, z, nx, nz, k = 1) {
    for (let i = 0; i < this.cnt(5 * k + 2); i++) this.add({ x: x + nx * 0.9, y: y + 0.4 + rnd() * 0.3, z: z + nz * 0.9, vx: -nx * (2 + rnd() * 5) + (rnd() - 0.5) * 7, vy: 2 + rnd() * 4, vz: -nz * (2 + rnd() * 5) + (rnd() - 0.5) * 7, life: 0.25 + rnd() * 0.2, s: 0.09, c: col(0xffe08a, 2.4), kind: P.line, g: 14, st: 0.05 });
  }
  pop(x, y, z, hexes, n = 14, s = 0.22) {
    for (let i = 0; i < this.cnt(n); i++) {
      const a = rnd() * TAU, e = rnd() * 1.4 - 0.2, v = 4 + rnd() * 6;
      this.add({ x, y, z, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v + 2.5, vz: Math.sin(a) * Math.cos(e) * v, life: 0.45 + rnd() * 0.3, s: s * (0.7 + rnd() * 0.6), c: col(hexes[i % hexes.length], 1.2), kind: i % 3 ? P.square : P.star, add: 0.15, g: 14, vr: (rnd() - 0.5) * 18 });
    }
    this.add({ x, y, z, life: 0.18, s: 1, s1: 3.2, c: col(0xffffff, 1.6), kind: P.flash, a: 0.8 });
  }
  candyPick(x, y, z, hex) {
    for (let i = 0; i < this.cnt(7); i++) {
      const a = rnd() * TAU;
      this.add({ x, y, z, vx: Math.cos(a) * 3, vy: 2 + rnd() * 3, vz: Math.sin(a) * 3, life: 0.4, s: 0.3, s1: 0.05, c: col(hex, 1.8), kind: P.spark, vr: 6 });
    }
  }
  candyDrop(x, y, z, n) {
    const cs = [0xff9ab8, 0xffe27a, 0x9fe8ff, 0xb9f29a, 0xffffff];
    for (let i = 0; i < n * 2; i++) {
      const a = rnd() * TAU;
      this.add({ x, y: y + 1, z, vx: Math.cos(a) * 4, vy: 6 + rnd() * 3, vz: Math.sin(a) * 4, life: 0.9, s: 0.42, c: col(cs[i % 5]), kind: P.candy, add: 0, g: 18, vr: 6, floor: y + 0.2 });
    }
  }
  confetti(x, y, z, n = 40, spread = 6) {
    const cs = [0xe5352b, 0xffc61a, 0x19b5b0, 0xff7ba5, 0xffffff, 0x5a7bff];
    for (let i = 0; i < this.cnt(n); i++) this.add({ x: x + (rnd() - 0.5) * spread, y: y + rnd() * 2, z: z + (rnd() - 0.5) * spread, vx: (rnd() - 0.5) * 5, vy: 3 + rnd() * 6, vz: (rnd() - 0.5) * 5, life: 2.2 + rnd() * 1.4, s: 0.16 + rnd() * 0.12, c: col(cs[i % 6]), kind: rnd() < 0.3 ? P.petal : P.square, add: 0, g: 5, drag: 1.5, vr: (rnd() - 0.5) * 14 });
  }
  // 打ち上げ花火
  firework(x, y, z, hex, size = 1, n = 54) {
    const c = col(hex, 2.6), c2 = col(FIREWORK[Math.floor(rnd() * FIREWORK.length)], 2.4), N = this.cnt(n), two = rnd() < 0.6;
    for (let i = 0; i < N; i++) {
      const u = rnd() * 2 - 1, a = rnd() * TAU, h = Math.sqrt(1 - u * u), inner = two && i % 3 === 0, v = (inner ? 8 : 15 + rnd() * 2) * size;
      this.add({ x, y, z, vx: Math.cos(a) * h * v, vy: u * v, vz: Math.sin(a) * h * v, life: 1.0 + rnd() * 0.7, s: 0.55 * size, s1: 0.2 * size, c: inner ? c2 : c, kind: P.spark, g: 5, drag: 1.7, st: 0.04, flick: 26 });
    }
    this.add({ x, y, z, life: 0.25, s: 4 * size, s1: 16 * size, c, kind: P.soft, a: 0.6 });
  }
  smokeBall(x, y, z, n = 10, hex = 0x4a4468) {
    for (let i = 0; i < this.cnt(n); i++) this.add({ x: x + (rnd() - 0.5) * 2, y: y + rnd() * 1.6, z: z + (rnd() - 0.5) * 2, vx: (rnd() - 0.5) * 3, vy: 0.8 + rnd(), vz: (rnd() - 0.5) * 3, life: 0.8 + rnd() * 0.7, s: 0.9, s1: 2.8, c: col(hex), a: 0.75, kind: P.puff, add: 0, drag: 1.2, vr: rnd() - 0.5 });
  }
  bubbles(x, y, z, n = 3, sp = 1) {
    for (let i = 0; i < this.cnt(n); i++) this.add({ x: x + (rnd() - 0.5) * sp, y, z: z + (rnd() - 0.5) * sp, vx: (rnd() - 0.5) * 0.8, vy: 1.6 + rnd() * 1.6, vz: (rnd() - 0.5) * 0.8, life: 1 + rnd(), s: 0.14 + rnd() * 0.2, c: col(0xdff8ff), a: 0.8, kind: P.bubble, add: 0.4 });
  }
  note(x, y, z, hex) {
    this.add({ x, y, z, vx: (rnd() - 0.5) * 2, vy: 2.2, vz: (rnd() - 0.5) * 2, life: 1, s: 0.6, c: col(hex), kind: P.note, add: 0, rot: (rnd() - 0.5) * 0.5 });
  }
  dispose() {
    this.geo.dispose();
    this.mesh.material.dispose();
    this.skid.dispose();
    for (const r of this.rings) r.m.material.dispose();
  }
}

// タイヤのあと
class Skid {
  constructor(scene, n = 900) {
    this.n = n;
    this.i = 0;
    this.t = 0;
    const g = (this.g = new THREE.BufferGeometry());
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage);
    this.b = new THREE.BufferAttribute(new Float32Array(n * 8).fill(-99), 2).setUsage(THREE.DynamicDrawUsage);
    const idx = new Uint16Array(n * 6);
    for (let i = 0; i < n; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
    g.setAttribute("position", this.pos);
    g.setAttribute("b", this.b);
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.u = { t: { value: 0 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: `attribute vec2 b; uniform float t; varying float a; void main(){ a = b.y * clamp(1.0 - (t - b.x) / 7.0, 0.0, 1.0); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `varying float a; void main(){ if (a < 0.01) discard; gl_FragColor = vec4(0.04, 0.03, 0.07, a); }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 3;
    this.m.userData.live = true;
    scene.add(this.m);
    this.last = new Map();
    this.dirty = false;
  }
  // 車輪ごとに呼ぶ。w は横向き（右）の単位ベクトル
  mark(id, x, y, z, wx, wz, alpha, half = 0.13) {
    const L = this.last.get(id);
    const cur = { x, y, z, wx, wz, t: this.t };
    if (L && this.t - L.t < 0.2) {
      const dx = x - L.x, dz = z - L.z, d2 = dx * dx + dz * dz;
      if (d2 < 0.16) return;
      if (d2 < 25) {
        const i = this.i;
        this.i = (this.i + 1) % this.n;
        const p = this.pos.array, o = i * 12, e = 0.045;
        p.set([L.x - L.wx * half, L.y + e, L.z - L.wz * half, L.x + L.wx * half, L.y + e, L.z + L.wz * half, x - wx * half, y + e, z - wz * half, x + wx * half, y + e, z + wz * half], o);
        for (let k = 0; k < 4; k++) {
          this.b.array[(i * 4 + k) * 2] = this.t;
          this.b.array[(i * 4 + k) * 2 + 1] = alpha;
        }
        this.dirty = true;
      }
    }
    this.last.set(id, cur);
  }
  update(dt) {
    this.t += dt;
    this.u.t.value = this.t;
    if (this.dirty) {
      this.pos.needsUpdate = true;
      this.b.needsUpdate = true;
      this.dirty = false;
    }
  }
  dispose() {
    this.g.dispose();
    this.m.material.dispose();
  }
}
export { P, col, U };
