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
    if (composer) { for (const p of composer.passes) p.dispose(); composer.renderTarget1.dispose(); composer.renderTarget2.dispose(); composer = null; }
    if (L > 0) {
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: L === 3 ? 4 : 2 });
      composer = new THREE.EffectComposer(renderer, rt); renderPass = new THREE.RenderPass(scene, camera);
      bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.6, 1.1); // 計算が壊れた画素（数ではない値）が1つでもあると、にじみが画面全体を黒くする。ビットを見て取りのぞく
      { const m = bloomPass.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); if (any(equal(floatBitsToUint(texel) & uvec4(0x7f800000u), uvec4(0x7f800000u)))) texel = vec4(0.); texel = clamp(texel, 0., 400.);'); m.needsUpdate = true; }
      composer.addPass(renderPass); composer.addPass(bloomPass); composer.addPass(new THREE.OutputPass());
    }
    scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    this.resize();
  },
  resize() {
    const w = innerWidth || 800, h = innerHeight || 450; this.w = w; this.h = h;
    renderer.setPixelRatio(this.dpr); renderer.setSize(w, h, false);
    // 2人対戦では、1人ぶんの広さで描く
    const duo = game.duo, vw = duo && w >= h ? Math.floor(w / 2) : w, vh = duo && w < h ? Math.floor(h / 2) : h; this.vw = vw; this.vh = vh;
    if (composer) { composer.setPixelRatio(this.dpr); composer.setSize(vw, vh); bloomPass.setSize(vw * this.dpr * 0.5, vh * this.dpr * 0.5); }
    camera.aspect = vw / vh; this.portrait = vh > vw * (duo ? 1.3 : 1.05); camera.updateProjectionMatrix(); game.arrange(); for (const q of game.seats) q.hud.resize();
  },
  // 重いときは自動で画質を下げる
  watch(ms, playing) {
    if (save.opt.quality !== 'auto' || !playing || document.hidden || ms > 250) return;
    this.ema = lerp(this.ema, ms, 0.03); this.hold += ms;
    if (this.hold > 5000 && this.ema > 27 && this.level > 0) { this.level--; this.apply(); this.hold = 0; this.ema = 17; }
  },
  // 2画面は描く量が倍になるので、「自動」のときは先に少し軽くしておく
  split(on) { if (on && save.opt.quality === 'auto' && this.level > 1) { this.keep = this.level; this.level = isTouch ? 1 : 2; this.apply(); } else if (!on && this.keep) { this.level = this.keep; this.keep = 0; this.apply(); } else this.resize(); },
  pass: () => bloomPass,
  // 描いた直後の画面が真っ暗かどうか。端末によって描けない処理があったときの備え
  dark() { const g = renderer.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight, q = new Uint8Array(4), F = g.getParameter(g.READ_FRAMEBUFFER_BINDING); let m = 0; g.bindFramebuffer(g.READ_FRAMEBUFFER, null); for (const x of [0.15, 0.35, 0.5, 0.65, 0.85]) for (const y of [0.3, 0.5, 0.62, 0.75]) { g.readPixels(Math.floor(W * x), Math.floor(H * y), 1, 1, g.RGBA, g.UNSIGNED_BYTE, q); m = Math.max(m, q[0], q[1], q[2]); } g.bindFramebuffer(g.READ_FRAMEBUFFER, F); return m < 8; },
  // 真っ暗なら、描き方を1段ずつ単純にする
  plain(n) { if (n === 1) { this.level = 0; this.apply(); } else { const S = game.stage; for (const m of S.rays || []) m.visible = false; scene.environment = null; hemi.intensity = 1.6; } },
  draw() { if (composer) composer.render(); else renderer.render(scene, camera); },
  render() {
    if (!game.duo) return this.draw(); const { w, h, vw, vh } = this; renderer.setScissorTest(true);
    game.each((s) => { const x = s.at === 'R' ? w - vw : 0, y = s.at === 'T' ? h - vh : 0; renderer.setViewport(x, y, vw, vh); renderer.setScissor(x, y, vw, vh); game.sunAt(game.sunX || 0, game.sunZ || 0); if (game.stage) game.stage.sky.position.copy(camera.position); if (s.flip) camera.rotateZ(PI); this.draw(); if (s.flip) camera.rotateZ(-PI); });
    renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
  },
};
