// 画面全体の仕上げ。きれい＝にじむ光と速さのぶれ、かるい＝直接描く
import * as THREE from "three";
import { clamp } from "./util.js";

const VS = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const quad = () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  return g;
};
// 写真のような階調。明るい所はゆるやかに白へ、色はこくなりすぎないようにする
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", /* glsl */ `vec3 CustomToneMapping( vec3 color ) {
  vec3 c = color * toneMappingExposure; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 0.92 - 0.22 * smoothstep(0.7, 5.0, l)); c *= 0.80;
  return clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); }`);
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
    this.mFinal = M({ t: { value: null }, b: { value: null }, k: { value: 0.34 }, blur: { value: 0 }, vig: { value: 0.26 }, time: { value: 0 }, sat: { value: 1.0 } }, /* glsl */ `
      uniform sampler2D t, b; uniform float k, blur, vig, time, sat; varying vec2 v;
      float gr(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453) - 0.5; }
      void main(){
        vec2 d = v - vec2(0.5, 0.46);
        vec3 c;
        if (blur > 0.003) {
          float m = smoothstep(0.08, 0.7, length(d)) * blur; c = vec3(0.0);
          for (int i = 0; i < 7; i++) c += min(texture2D(t, v - d * m * float(i) / 7.0).rgb, vec3(8.0));
          c /= 7.0;
        } else c = texture2D(t, v).rgb;
        c += texture2D(b, v).rgb * k;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, sat);
        c *= 1.0 - vig * smoothstep(0.55, 1.35, length(d * vec2(1.0, 1.0)) * 1.55);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += gr(v * 731.0) * 0.012;
      }`, { toneMapped: true });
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
  // views: [{camera, rect:[x,y,w,h](0〜1), blur}]
  render(scene, views, dt, before, bloom = 0.34) {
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
      u.time.value = this.t % 7;
      u.k.value = bloom;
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
    }
    if (!one) {
      r.setScissorTest(false);
      r.setViewport(0, 0, W / pr, H / pr);
    }
  }
}
