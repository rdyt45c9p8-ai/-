// ───────── 描画まわり ─────────
const canvas = $('gl');
let renderer, composer, bloomPass, renderPass;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, 1, 0.5, 4200);
const sun = new THREE.DirectionalLight('#ffffff', 3);
const hemi = new THREE.HemisphereLight('#bcd8ff', '#8a7d6a', 1.2);
const fill = new THREE.DirectionalLight('#ffffff', 0.5); // 画面側からの弱い補助光
sun.castShadow = true;
scene.add(sun, sun.target, hemi, fill, fill.target);
scene.fog = new THREE.Fog('#cfe3f2', 200, 1600);

const gfx = {
  level: 2, dpr: 1, w: 1, h: 1, ema: 16, hold: 0,
  init() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.info.autoReset = true;
    const q = save.opt.quality; this.level = q === 'high' ? 3 : q === 'mid' ? 2 : q === 'low' ? 0 : isTouch ? 2 : 3;
    this.apply(); addEventListener('resize', () => this.resize());
  },
  // 0=軽い 1=ふつう- 2=ふつう 3=きれい
  apply() {
    const L = this.level, cap = [1, 1.25, 1.6, 2][L]; this.dpr = Math.min(window.devicePixelRatio || 1, cap);
    const sm = [0, 1024, 1536, 2048][L]; renderer.shadowMap.enabled = sm > 0; sun.castShadow = sm > 0;
    if (sm) { sun.shadow.mapSize.set(sm, sm); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } const c = sun.shadow.camera, s = L > 2 ? 130 : 105; c.left = c.bottom = -s; c.right = c.top = s; c.near = 10; c.far = 700; c.updateProjectionMatrix(); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.35; }
    if (composer) { composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); composer = null; }
    if (L > 0) {
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: L === 3 ? 4 : 2 });
      composer = new THREE.EffectComposer(renderer, rt); renderPass = new THREE.RenderPass(scene, camera);
      bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.6, 1.1); composer.addPass(renderPass); composer.addPass(bloomPass); composer.addPass(new THREE.OutputPass());
    }
    scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    this.resize();
  },
  resize() {
    const w = innerWidth || 800, h = innerHeight || 450; this.w = w; this.h = h;
    renderer.setPixelRatio(this.dpr); renderer.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(this.dpr); composer.setSize(w, h); bloomPass.setSize(w * this.dpr * 0.5, h * this.dpr * 0.5); }
    camera.aspect = w / h; this.portrait = h > w * 1.05; camera.updateProjectionMatrix();
    if (typeof hud !== 'undefined') hud.resize();
  },
  // 重いときは自動で画質を下げる
  watch(ms, playing) {
    if (save.opt.quality !== 'auto' || !playing || document.hidden || ms > 250) return;
    this.ema = lerp(this.ema, ms, 0.03); this.hold += ms;
    if (this.hold > 5000 && this.ema > 27 && this.level > 0) { this.level--; this.apply(); this.hold = 0; this.ema = 17; }
  },
  render() { if (composer) composer.render(); else renderer.render(scene, camera); },
};
