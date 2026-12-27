// 画面全体の仕上げ。きれい＝にじむ光と集中線、かるい＝直接描く
import * as THREE from "three";
import { clamp } from "./util.js";

const VS = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const quad = () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  return g;
};
const LINES = /* glsl */ `
  float h1(float n){ return fract(sin(n * 91.345) * 47453.5453); }
  float lines(vec2 q, float t, float k){
    float a = atan(q.y, q.x) * 24.0; float r = length(q);
    float i = floor(a), f = fract(a) - 0.5;
    float s = h1(i + floor(t * 22.0) * 7.0);
    float w = smoothstep(0.5, 0.0, abs(f) * (1.2 + s * 3.0));
    return w * step(0.62, s) * smoothstep(0.42 + s * 0.25, 1.05, r) * k;
  }`;
export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.on = false;
    this.cam = new THREE.Camera();
    this.scene = new THREE.Scene();
    this.mesh = new THREE.Mesh(quad());
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
    const M = (uniforms, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...o });
    this.mBright = M({ t: { value: null }, px: { value: new THREE.Vector2() } }, /* glsl */ `
      uniform sampler2D t; uniform vec2 px; varying vec2 v;
      vec3 s(vec2 o){ vec3 c = min(texture2D(t, v + o * px).rgb, vec3(12.0)); float l = max(c.r, max(c.g, c.b)); return c * smoothstep(0.92, 1.9, l); }
      void main(){ gl_FragColor = vec4((s(vec2(0.0)) * 2.0 + s(vec2(1.0,1.0)) + s(vec2(-1.0,1.0)) + s(vec2(1.0,-1.0)) + s(vec2(-1.0,-1.0))) / 6.0, 1.0); }`);
    this.mDown = M({ t: { value: null }, px: { value: new THREE.Vector2() } }, /* glsl */ `
      uniform sampler2D t; uniform vec2 px; varying vec2 v;
      void main(){ vec4 c = texture2D(t, v) * 4.0; c += texture2D(t, v + px); c += texture2D(t, v - px); c += texture2D(t, v + vec2(px.x, -px.y)); c += texture2D(t, v - vec2(px.x, -px.y)); gl_FragColor = c / 8.0; }`);
    this.mUp = M({ t: { value: null }, px: { value: new THREE.Vector2() } }, /* glsl */ `
      uniform sampler2D t; uniform vec2 px; varying vec2 v;
      void main(){ vec4 c = texture2D(t, v + vec2(-px.x * 2.0, 0.0)) + texture2D(t, v + vec2(px.x * 2.0, 0.0)) + texture2D(t, v + vec2(0.0, px.y * 2.0)) + texture2D(t, v + vec2(0.0, -px.y * 2.0));
        c += (texture2D(t, v + px) + texture2D(t, v - px) + texture2D(t, v + vec2(px.x, -px.y)) + texture2D(t, v - vec2(px.x, -px.y))) * 2.0; gl_FragColor = vec4((c / 12.0).rgb, 1.0); }`, { blending: THREE.AdditiveBlending, transparent: true });
    this.mFinal = M({ t: { value: null }, b: { value: null }, k: { value: 0.34 }, blur: { value: 0 }, line: { value: 0 }, vig: { value: 0.22 }, time: { value: 0 }, asp: { value: 1 }, sat: { value: 1.06 }, hurt: { value: 0 } }, /* glsl */ `
      uniform sampler2D t, b; uniform float k, blur, line, vig, time, asp, sat, hurt; varying vec2 v; ${LINES}
      void main(){
        vec2 d = v - vec2(0.5, 0.46);
        vec3 c;
        if (blur > 0.003) {
          float m = smoothstep(0.08, 0.7, length(d)) * blur; c = vec3(0.0);
          for (int i = 0; i < 7; i++) c += min(texture2D(t, v - d * m * float(i) / 7.0).rgb, vec3(8.0));
          c /= 7.0;
        } else c = texture2D(t, v).rgb;
        c += texture2D(b, v).rgb * k;
        vec2 q = d * 2.0; q.x *= mix(1.0, asp, 0.35);
        if (line > 0.01) c += vec3(1.0) * lines(q, time, line) * 0.3;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, sat);
        c *= 1.0 - vig * smoothstep(0.55, 1.35, length(d * vec2(1.0, 1.0)) * 1.55);
        c = mix(c, vec3(1.0, 0.25, 0.2) * (l + 0.1), hurt * smoothstep(0.2, 0.8, length(d)));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`, { toneMapped: true });
    // 直接描くときの集中線
    this.mLines = M({ line: { value: 0 }, time: { value: 0 }, asp: { value: 1 } }, /* glsl */ `
      uniform float line, time, asp; varying vec2 v; ${LINES}
      void main(){ vec2 q = (v - vec2(0.5, 0.46)) * 2.0; q.x *= mix(1.0, asp, 0.35); float a = lines(q, time, line) * 0.2; gl_FragColor = vec4(vec3(a), 1.0); }`, { blending: THREE.AdditiveBlending, transparent: true });
    this.t = 0;
    this.lv = [];
  }
  setSize(w, h) {
    // w, h は実際の画素数
    if (this.w === w && this.h === h && this.on === this.was) return;
    this.w = w;
    this.h = h;
    this.was = this.on;
    this.free();
    if (!this.on) return;
    const o = { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: 4 });
    let a = w >> 1, b = h >> 1;
    for (let i = 0; i < 5 && a > 4 && b > 4; i++) {
      this.lv.push(new THREE.WebGLRenderTarget(a, b, o));
      a >>= 1;
      b >>= 1;
    }
  }
  free() {
    this.main?.dispose();
    this.main = null;
    for (const q of this.lv) q.dispose();
    this.lv = [];
  }
  pass(mat, target, clear = true) {
    this.mesh.material = mat;
    this.r.setRenderTarget(target);
    const ac = this.r.autoClear;
    this.r.autoClear = false;
    if (clear && target) this.r.clear();
    this.r.render(this.scene, this.cam);
    this.r.autoClear = ac;
  }
  // views: [{camera, rect:[x,y,w,h](0〜1), blur, line, hurt}]
  render(scene, views, dt, before) {
    const r = this.r;
    this.t += dt;
    const W = this.w, H = this.h, pr = r.getPixelRatio();
    const one = views.length === 1;
    if (this.on && this.main && one) {
      const v = views[0];
      before?.(v);
      r.setRenderTarget(this.main);
      r.clear();
      r.render(scene, v.camera);
      // にじむ光
      this.mBright.uniforms.t.value = this.main.texture;
      this.mBright.uniforms.px.value.set(1 / W, 1 / H);
      this.pass(this.mBright, this.lv[0]);
      for (let i = 1; i < this.lv.length; i++) {
        this.mDown.uniforms.t.value = this.lv[i - 1].texture;
        this.mDown.uniforms.px.value.set(1 / this.lv[i - 1].width, 1 / this.lv[i - 1].height);
        this.pass(this.mDown, this.lv[i]);
      }
      for (let i = this.lv.length - 1; i > 0; i--) {
        this.mUp.uniforms.t.value = this.lv[i].texture;
        this.mUp.uniforms.px.value.set(0.5 / this.lv[i].width, 0.5 / this.lv[i].height);
        this.pass(this.mUp, this.lv[i - 1], false);
      }
      const u = this.mFinal.uniforms;
      u.t.value = this.main.texture;
      u.b.value = this.lv[0].texture;
      u.blur.value = clamp(v.blur ?? 0, 0, 0.3);
      u.line.value = v.line ?? 0;
      u.hurt.value = v.hurt ?? 0;
      u.time.value = this.t;
      u.asp.value = W / H;
      this.pass(this.mFinal, null, false);
      r.setRenderTarget(null);
      return;
    }
    r.setRenderTarget(null);
    if (!one) {
      r.setScissorTest(false);
      r.clear();
    }
    for (const v of views) {
      const [x, y, w, h] = v.rect ?? [0, 0, 1, 1];
      const vw = W / pr, vh = H / pr;
      if (!one) {
        r.setViewport(x * vw, y * vh, w * vw, h * vh);
        r.setScissor(x * vw, y * vh, w * vw, h * vh);
        r.setScissorTest(true);
      }
      before?.(v);
      r.render(scene, v.camera);
      if ((v.line ?? 0) > 0.02) {
        this.mLines.uniforms.line.value = v.line;
        this.mLines.uniforms.time.value = this.t;
        this.mLines.uniforms.asp.value = (w * W) / (h * H);
        this.pass(this.mLines, null, false);
      }
    }
    if (!one) {
      r.setScissorTest(false);
      r.setViewport(0, 0, W / pr, H / pr);
    }
  }
}
