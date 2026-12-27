// タイヤのけむり、砂ぼこり、火花、タイヤのあと、雪と落ち葉
import * as THREE from "three";
import { canvas, tex, memo, smokeTex } from "./textures.js";
import { U } from "./materials.js";
import { TAU, clamp, rnd } from "./util.js";
import { SURF, SURF_PROPS } from "./path.js";

const _c = new THREE.Color();
const cm = new Map();
const col = (hex, k = 1) => {
  const key = hex * 100 + Math.round(k * 10);
  if (!cm.has(key)) (_c.set(hex), cm.set(key, [_c.r * k, _c.g * k, _c.b * k]));
  return cm.get(key);
};
const K = { soft: 0, smoke: 1, line: 2, chip: 3 };
const atlas = () => memo("t:fx", () => {
  const S = 128, [c, g] = canvas(S * 4, S);
  const r0 = g.createRadialGradient(64, 64, 0, 64, 64, 62);
  r0.addColorStop(0, "rgba(255,255,255,1)"); r0.addColorStop(0.4, "rgba(255,255,255,.4)"); r0.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r0; g.fillRect(0, 0, S, S);
  g.drawImage(smokeTex().image, S, 0, S, S);
  const l = g.createLinearGradient(0, 40, 0, 88);
  l.addColorStop(0, "rgba(255,255,255,0)"); l.addColorStop(0.5, "rgba(255,255,255,1)"); l.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = l; g.beginPath(); g.ellipse(S * 2 + 64, 64, 60, 22, 0, 0, TAU); g.fill();
  g.fillStyle = "#fff"; g.beginPath(); g.moveTo(S * 3 + 30, 40); g.lineTo(S * 3 + 92, 30); g.lineTo(S * 3 + 100, 84); g.lineTo(S * 3 + 44, 98); g.fill();
  return tex(c, { repeat: false });
});

export class FX {
  constructor(scene, { max = 900, density = 1, night = false } = {}) {
    this.max = max;
    this.k = density;
    this.night = night;
    this.p = Array.from({ length: max }, () => ({ on: false }));
    this.free = 0;
    const base = new THREE.PlaneGeometry(1, 1), g = (this.geo = new THREE.InstancedBufferGeometry());
    g.index = base.index;
    g.setAttribute("position", base.attributes.position);
    g.setAttribute("uv", base.attributes.uv);
    const A = (n, name) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n);
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(name, a);
      return a;
    };
    this.aP = A(4, "ip");
    this.aC = A(4, "ic");
    this.aM = A(4, "im");
    this.aV = A(3, "iv");
    const m = new THREE.ShaderMaterial({
      uniforms: { t: { value: atlas() } },
      vertexShader: /* glsl */ `
        attribute vec4 ip, ic, im; attribute vec3 iv; varying vec2 vUv; varying vec4 vC; varying float vAdd;
        void main(){
          vec4 mv = viewMatrix * vec4(ip.xyz, 1.0); vec2 q = position.xy; float c = cos(im.x), s = sin(im.x);
          vec2 r = vec2(c*q.x - s*q.y, s*q.x + c*q.y) * ip.w;
          if (im.w > 0.0) { vec2 d = (viewMatrix * vec4(iv, 0.0)).xy; float l = length(d); d = l > 0.001 ? d / l : vec2(1.0, 0.0); r = d * q.x * (ip.w + l * im.w) + vec2(-d.y, d.x) * q.y * ip.w; }
          mv.xy += r; gl_Position = projectionMatrix * mv; vUv = vec2((im.y + uv.x) / 4.0, uv.y);
          vC = ic; vC.a *= smoothstep(0.5, 2.2, -mv.z); vAdd = im.z;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D t; varying vec2 vUv; varying vec4 vC; varying float vAdd;
        void main(){ vec4 x = texture2D(t, vUv); float a = x.a * vC.a; if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vAdd)); }`,
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    this.mesh.userData.live = true;
    scene.add(this.mesh);
    this.skid = new Skid(scene);
  }
  add(o) {
    for (let k = 0; k < 20; k++) {
      this.free = (this.free + 1) % this.max;
      if (!this.p[this.free].on) break;
    }
    const q = this.p[this.free];
    Object.assign(q, { on: true, x: o.x, y: o.y, z: o.z, vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0, t: 0, life: o.life ?? 0.6, s0: o.s ?? 0.5, s1: o.s1 ?? o.s ?? 0.5, rot: o.rot ?? rnd() * TAU, vr: o.vr ?? 0, c: o.c, a: o.a ?? 1, kind: o.kind ?? 0, addk: o.add ?? 0, g: o.g ?? 0, drag: o.drag ?? 0, st: o.st ?? 0, fin: o.fin ?? 0, floor: o.floor ?? -1e9 });
  }
  cnt(n) {
    const v = n * this.k;
    return Math.floor(v) + (rnd() < v % 1 ? 1 : 0);
  }
  update(dt) {
    const a = this.aP.array, c = this.aC.array, m = this.aM.array, v = this.aV.array;
    let n = 0;
    for (const q of this.p) {
      if (!q.on) continue;
      q.t += dt;
      if (q.t >= q.life) {
        q.on = false;
        continue;
      }
      const k = q.t / q.life, i4 = n * 4, i3 = n * 3;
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
        q.vy *= -0.35;
      }
      q.rot += q.vr * dt;
      a[i4] = q.x; a[i4 + 1] = q.y; a[i4 + 2] = q.z; a[i4 + 3] = q.s0 + (q.s1 - q.s0) * (1 - (1 - k) * (1 - k));
      c[i4] = q.c[0]; c[i4 + 1] = q.c[1]; c[i4 + 2] = q.c[2]; c[i4 + 3] = q.a * (q.fin > 0 && q.t < q.fin ? q.t / q.fin : 1 - Math.pow(k, 1.4));
      m[i4] = q.rot; m[i4 + 1] = q.kind; m[i4 + 2] = q.addk; m[i4 + 3] = q.st;
      v[i3] = q.vx; v[i3 + 1] = q.vy; v[i3 + 2] = q.vz;
      n++;
    }
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
    if (n) for (const [q, s] of [[this.aP, 4], [this.aC, 4], [this.aM, 4], [this.aV, 3]]) {
      q.clearUpdateRanges();
      q.addUpdateRange(0, n * s);
      q.needsUpdate = true;
    }
    this.skid.flush();
  }
  smoke(x, y, z, vx, vz, k) {
    const l = this.night ? 0.16 : 0.72;
    this.add({ x: x + (rnd() - 0.5) * 0.3, y: y + 0.16, z: z + (rnd() - 0.5) * 0.3, vx: vx * 0.22 + (rnd() - 0.5), vy: 0.5 + rnd() * 0.7, vz: vz * 0.22 + (rnd() - 0.5), life: 0.9 + rnd() * 0.7, s: 0.5, s1: 2.6 + rnd() * 1.4, c: [l, l, l * 1.02], a: 0.34 * k, kind: K.smoke, vr: (rnd() - 0.5) * 0.9, drag: 1.3 });
  }
  dust(x, y, z, vx, vz, hex, k) {
    this.add({ x: x + (rnd() - 0.5) * 0.5, y: y + 0.15, z: z + (rnd() - 0.5) * 0.5, vx: vx * 0.3 + (rnd() - 0.5) * 2, vy: 0.8 + rnd() * 1.3, vz: vz * 0.3 + (rnd() - 0.5) * 2, life: 0.8 + rnd() * 0.8, s: 0.6, s1: 2.8 + rnd() * 1.6, c: col(hex, this.night ? 0.3 : 0.9), a: 0.42 * k, kind: K.smoke, vr: (rnd() - 0.5) * 1.2, drag: 1.5 });
  }
  clod(x, y, z, vx, vz, hex) {
    this.add({ x, y: y + 0.1, z, vx: vx * 0.4 + (rnd() - 0.5) * 4, vy: 1.8 + rnd() * 3.4, vz: vz * 0.4 + (rnd() - 0.5) * 4, life: 0.6, s: 0.05 + rnd() * 0.08, c: col(hex, this.night ? 0.3 : 0.7), kind: K.chip, g: 14, vr: 12, floor: y });
  }
  sparks(x, y, z, vx, vz, n, k = 1) {
    for (let i = 0; i < this.cnt(n); i++) this.add({ x: x + (rnd() - 0.5) * 0.3, y: y + rnd() * 0.3, z: z + (rnd() - 0.5) * 0.3, vx: vx * (0.4 + rnd() * 0.5) + (rnd() - 0.5) * 5 * k, vy: 0.6 + rnd() * 3 * k, vz: vz * (0.4 + rnd() * 0.5) + (rnd() - 0.5) * 5 * k, life: 0.25 + rnd() * 0.4, s: 0.035, c: col(0xffb45a, 5), kind: K.line, add: 1, g: 11, st: 0.03 });
  }
  flame(x, y, z, vx, vz) {
    for (let i = 0; i < 3; i++) this.add({ x, y, z, vx: vx * 0.9 - (rnd() - 0.5), vy: 0.2, vz: vz * 0.9 - (rnd() - 0.5), life: 0.09 + rnd() * 0.05, s: 0.34 - i * 0.08, s1: 0.1, c: col(i ? 0xff9a3a : 0x6f9cff, 3), kind: K.soft, add: 1, a: 0.8 });
  }
  // 1台ぶん。毎回呼ぶ
  car(r, dt, near) {
    const c = r.car, D = c.dims, sp = Math.hypot(c.vx, c.vz), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), P = SURF_PROPS[c.q.surf], soft = P.dust !== undefined && c.q.surf !== SURF.snow, id = r.id;
    if (near > 130) return;
    const sl = Math.max(clamp((c.slipR - 1.15) * 1.6, 0, 1), c.spin * 1.1 - 0.12, c.hand ? clamp(sp / 14, 0, 1) : 0), sf = clamp((c.slipF - 1.35) * 1.4, 0, 1), W = [["R", D.zR, sl], ["F", D.zF, sf]];
    for (const [n, z, s] of W) for (const o of [1, -1]) {
      const wx = c.x + fx * z + fz * o * D.track, wz = c.z + fz * z - fx * o * D.track, y = c.y + 0.02 - o * D.track * Math.sin(c.gr) + Math.sin(c.gp) * z;
      if (soft && sp > 4) {
        if (rnd() < dt * 26 * clamp(sp / 24, 0.2, 1) * (n === "R" ? 1 : 0.4)) this.dust(wx, y, wz, c.vx, c.vz, P.dust ?? 0xb8a98c, clamp(sp / 26, 0.3, 1));
        if (rnd() < dt * 16 * this.k * clamp(sp / 24, 0, 1)) this.clod(wx, y, wz, c.vx, c.vz, P.dust ?? 0x8a7a5a);
        this.skid.mark(id * 4 + (n === "R" ? 0 : 2) + (o > 0 ? 0 : 1), wx, y, wz, fz, -fx, 0.12, c.q.surf === SURF.snow ? 0.2 : 0.3);
      } else if (s > 0.12 && sp > 2.5) {
        if (c.q.surf === SURF.snow) {
          if (rnd() < dt * 22 * s) this.dust(wx, y, wz, c.vx, c.vz, 0xeef3f8, s * 0.7);
        } else if (s > 0.3 && rnd() < dt * 26 * s * this.k) this.smoke(wx, y, wz, c.vx, c.vz, s);
        this.skid.mark(id * 4 + (n === "R" ? 0 : 2) + (o > 0 ? 0 : 1), wx, y, wz, fz, -fx, 0.11, clamp(s, 0, 1) * (c.q.surf === SURF.snow ? 0.25 : 0.62));
      } else {
        this.skid.end(id * 4 + (n === "R" ? 0 : 2) + (o > 0 ? 0 : 1));
        // 雪道では、走るだけで雪けむりが立つ
        if (c.q.surf === SURF.snow && n === "R" && sp > 9 && rnd() < dt * 11 * clamp(sp / 28, 0, 1) * this.k) this.dust(wx, y, wz, c.vx * 1.4, c.vz * 1.4, 0xe8eef6, 0.42);
      }
    }
    // 変速のときの、はき出す炎
    if (c.cut > 0 && r.cut0 <= 0 && c.t.eng !== "ev" && c.rpm > c.t.red * 0.72 && rnd() < 0.55) this.flame(c.x + fx * (D.back - 0.05) + fz * D.half * 0.55, c.y + 0.32, c.z + fz * (D.back - 0.05) - fx * D.half * 0.55, c.vx, c.vz);
    r.cut0 = c.cut;
    if (c.scrape > 0.4 && sp > 6) {
      const s = Math.sign(c.q.d), px = c.x - c.q.hz * s * D.half, pz = c.z + c.q.hx * s * D.half;
      if (rnd() < dt * 40) this.sparks(px, c.y + 0.35, pz, c.vx, c.vz, 2, 0.6);
    }
    for (const h of c.hits) {
      this.sparks(h.x, h.y, h.z, c.vx, c.vz, clamp(h.v * 1.6, 2, 18), clamp(h.v / 7, 0.6, 1.7));
      if (h.v > 4) for (let i = 0; i < this.cnt(5); i++) this.clod(h.x, h.y, h.z, c.vx, c.vz, 0x3a3a3c);
    }
  }
  clear() {
    for (const q of this.p) q.on = false;
    this.skid.clear();
  }
}

// タイヤのあと
class Skid {
  constructor(scene, max = 1500) {
    this.max = max;
    this.n = 0;
    this.used = 0;
    this.last = new Map();
    this.pos = new Float32Array(max * 12);
    this.al = new Float32Array(max * 4);
    const ix = new Uint32Array(max * 6);
    for (let i = 0; i < max; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("al", new THREE.BufferAttribute(this.al, 1).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    g.setDrawRange(0, 0);
    const m = new THREE.ShaderMaterial({
      vertexShader: "attribute float al; varying float a; void main(){ a = al; vec4 mv = modelViewMatrix * vec4(position,1.0); a *= smoothstep(170.0, 60.0, -mv.z); gl_Position = projectionMatrix * mv; gl_Position.z -= 0.0006 * gl_Position.w; }",
      fragmentShader: "varying float a; void main(){ gl_FragColor = vec4(0.02,0.02,0.022, a); }",
      transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.userData.live = true;
    scene.add(this.mesh);
    this.d0 = 1e9;
    this.d1 = -1;
  }
  mark(key, x, y, z, nx, nz, w, a) {
    const q = this.last.get(key);
    if (!q) return void this.last.set(key, { x, y, z, nx, nz, a });
    const d = Math.hypot(x - q.x, z - q.z);
    if (d < 0.45) return;
    if (d < 5) {
      const i = this.n;
      this.n = (this.n + 1) % this.max;
      this.used = Math.min(this.max, this.used + 1);
      this.pos.set([q.x - q.nx * w, q.y + 0.025, q.z - q.nz * w, q.x + q.nx * w, q.y + 0.025, q.z + q.nz * w, x - nx * w, y + 0.025, z - nz * w, x + nx * w, y + 0.025, z + nz * w], i * 12);
      this.al.set([q.a, q.a, a, a], i * 4);
      this.d0 = Math.min(this.d0, i);
      this.d1 = Math.max(this.d1, i);
    }
    Object.assign(q, { x, y, z, nx, nz, a });
  }
  end(key) {
    this.last.delete(key);
  }
  flush() {
    if (this.d1 < this.d0) return;
    const { position: p, al } = this.geo.attributes, n = this.d1 - this.d0 + 1;
    p.clearUpdateRanges();
    al.clearUpdateRanges();
    p.addUpdateRange(this.d0 * 12, n * 12);
    al.addUpdateRange(this.d0 * 4, n * 4);
    p.needsUpdate = al.needsUpdate = true;
    this.geo.setDrawRange(0, this.used * 6);
    this.d0 = 1e9;
    this.d1 = -1;
  }
  clear() {
    this.last.clear();
    this.n = this.used = 0;
    this.geo.setDrawRange(0, 0);
  }
}

// ふる雪、舞う落ち葉。カメラのまわりの箱の中を、くり返し落ちる
export class Weather {
  constructor(scene, { n = 400, color = [0xffffff], size = 0.06, fall = 1.5, kind = "snow" }, density = 1) {
    n = Math.round(n * density);
    const base = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), sd = new Float32Array(n * 4), c = new Float32Array(n * 3);
    g.index = base.index;
    g.setAttribute("position", base.attributes.position);
    for (let i = 0; i < n; i++) {
      sd.set([rnd(), rnd(), rnd(), rnd()], i * 4);
      _c.set(color[i % color.length]);
      c.set([_c.r, _c.g, _c.b], i * 3);
    }
    g.setAttribute("sd", new THREE.InstancedBufferAttribute(sd, 4));
    g.setAttribute("ic", new THREE.InstancedBufferAttribute(c, 3));
    g.instanceCount = n;
    const leaf = kind === "leaf";
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { t: U.time, sz: { value: size }, fall: { value: fall }, cam: { value: new THREE.Vector3() }, vel: { value: new THREE.Vector3() } },
      vertexShader: /* glsl */ `attribute vec4 sd; attribute vec3 ic; uniform float t, sz, fall; uniform vec3 cam, vel; varying vec3 vC; varying vec2 q; varying float a;
        void main(){
          vec3 B = vec3(46.0, 18.0, 46.0); vec3 p = sd.xyz * B; p.y -= t * fall * (0.7 + sd.w*0.6); p.x += sin(t*(0.5+sd.w) + sd.y*40.0)*0.9 + t*0.7; p.z += cos(t*(0.4+sd.x) + sd.w*30.0)*0.8;
          p = mod(p - cam + B*0.5, B) - B*0.5 + cam; vec4 mv = viewMatrix * vec4(p, 1.0); q = position.xy * 2.0;
          vec2 o = position.xy * sz; ${leaf ? "float r = t*(1.5+sd.x*3.0)+sd.y*6.0; o = vec2(o.x*cos(r) - o.y*sin(r), (o.x*sin(r) + o.y*cos(r)) * (0.3+0.7*abs(sin(r*1.3))));" : "vec3 vv = (viewMatrix * vec4(vel, 0.0)).xyz; float L = min(length(vv.xy)*0.012, 0.35); vec2 d = length(vv.xy) > 0.1 ? normalize(vv.xy) : vec2(0.0,1.0); o += d * position.y * L;"}
          mv.xy += o; a = smoothstep(0.6, 2.4, -mv.z) * (1.0 - smoothstep(17.0, 23.0, -mv.z)); vC = ic; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vC; varying vec2 q; varying float a; void main(){ float r = ${leaf ? "abs(q.x)*0.8 + q.y*q.y*0.9" : "length(q)"}; float k = a * smoothstep(1.0, ${leaf ? "0.92" : "0.2"}, r); if (k < 0.01) discard; gl_FragColor = vec4(vC * ${leaf ? "0.75" : "0.92"}, k); #include <colorspace_fragment>
 }`.replace("#include", "\n#include"),
      transparent: true, depthWrite: false,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 21;
    this.mesh.userData.live = true;
    this.prev = new THREE.Vector3();
    scene.add(this.mesh);
  }
  // 画面を描く直前に、カメラの場所を伝える
  aim(cam, vx = 0, vz = 0) {
    const u = this.mesh.material.uniforms;
    u.cam.value.copy(cam.position);
    u.vel.value.set(-vx, 0, -vz);
  }
}
