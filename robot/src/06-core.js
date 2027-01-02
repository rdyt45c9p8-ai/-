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

const _veil = [], _veilV = V3();
const gfx = {
  level: 2, dpr: 1, w: 1, h: 1, ema: 16, hold: 0,
  init() {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.info.autoReset = true;
    const q = save.opt.quality; this.level = q === 'high' ? 3 : q === 'mid' ? 2 : q === 'low' ? 0 : isTouch ? 2 : 3;
    this.apply(); addEventListener('resize', () => { if ((innerWidth || 800) !== this.w || (innerHeight || 450) !== this.h) this.resize(); });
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
      composer.addPass(renderPass); composer.addPass(bloomPass); const out = new THREE.OutputPass(); { const m = out.material, a = m.fragmentShader; m.fragmentShader = a.replace('gl_FragColor = texture2D( tDiffuse, vUv );', 'gl_FragColor = texture2D( tDiffuse, vUv ); if (any(equal(floatBitsToUint(gl_FragColor) & uvec4(0x7f800000u), uvec4(0x7f800000u)))) gl_FragColor = vec4(.35, .32, .3, 1.); gl_FragColor = clamp(gl_FragColor, 0., 400.);'); if (m.fragmentShader === a) console.warn('OutputPass: 見張りを入れられない'); m.glslVersion = '300 es'; m.fragmentShader = 'out highp vec4 outC;\n' + m.fragmentShader.replace(/varying /g, 'in ').replace(/texture2D/g, 'texture').replace(/gl_FragColor/g, 'outC'); m.vertexShader = m.vertexShader.replace(/attribute /g, 'in ').replace(/varying /g, 'out '); m.needsUpdate = true; } composer.addPass(out);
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
    if (this.hold > 5000 && this.ema > 27 && this.level > 0) { this.level--; this.due = true; this.hold = 0; this.ema = 17; } // 画面の作り直しは、次に描く直前にする。描いたあとにすると、その1コマが真っ黒になる
  },
  // 2画面は描く量が倍になるので、「自動」のときは先に少し軽くしておく
  split(on) { if (on && save.opt.quality === 'auto' && this.level > 1) { this.keep = this.level; this.level = isTouch ? 1 : 2; this.apply(); } else if (!on && this.keep) { this.level = this.keep; this.keep = 0; this.apply(); } else this.resize(); },
  pass: () => bloomPass,
  // 描いた直後の画面が真っ暗かどうか。端末によって描けない処理があったときの備え
  dark() { const g = renderer.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight, q = new Uint8Array(4), F = g.getParameter(g.READ_FRAMEBUFFER_BINDING); let m = 0; g.bindFramebuffer(g.READ_FRAMEBUFFER, null); for (const x of [0.15, 0.35, 0.5, 0.65, 0.85]) for (const y of [0.3, 0.5, 0.62, 0.75]) { g.readPixels(Math.floor(W * x), Math.floor(H * y), 1, 1, g.RGBA, g.UNSIGNED_BYTE, q); m = Math.max(m, q[0], q[1], q[2]); } g.bindFramebuffer(g.READ_FRAMEBUFFER, F); return m < 8; },
  // 真っ暗なら、描き方を1段ずつ単純にする
  plain(n) { if (n === 1) { this.level = 0; this.apply(); } else { const S = game.stage; for (const m of S.rays || []) m.visible = false; scene.environment = null; hemi.intensity = 1.6; } },
  // 画面をふさぐ物は、そのコマだけ描かない：カメラのすぐそばのドローンと機体、カメラが入った建物、見ている相手との間や目の前にある建物
  draw() {
    const c = camera.position, H = [], B = []; for (const m of game.ents) { for (const d of m.drones || []) if (d.o && d.o.g.visible && d.o.g.position.distanceTo(c) < 3.4 * d.o.s + 2) { d.o.g.visible = false; H.push(d.o.g); } const g = m.rig && m.rig.group; if (g && g.visible && m !== game.player && m.K && c.y > m.pos.y && c.y < m.pos.y + m.K.h && hyp(m.pos.x - c.x, m.pos.z - c.z) < (m.kind === 'boss' ? m.K.r * 0.8 : m.K.h * 0.22 + 1)) { g.visible = false; H.push(g); } }
    if (game.state === 'play') for (const g of game.veilG || []) if (g.visible) { g.visible = false; H.push(g); }
    const S = game.stage, P = game.state === 'play' && (game.watch || game.player); if (S && S.grid && P) { const put = (o) => { if (o && o.set && !B.includes(o)) B.push(o); }; for (const o of S.near(c.x, c.z, 6, _veil)) if (S.inside(o, c.x, c.y, c.z, o.round ? 4.5 : 1.6)) put(o); const run = (x, y, z, L) => { for (let l = 1; l < L; l += 1.5) { const X = c.x + x * l, Y = c.y + y * l, Z = c.z + z * l, o = S.hitPoint(X, Y, Z, 3.5); if (o && (o.round || S.inside(o, X, Y, Z, 0.3))) put(o); else if (o) put(S.hitPoint(X, Y, Z, 0.3)); } }; /* 岩（round）は、見た目が判定より少し大きい */ if (game.gaze) { _veilV.copy(game.gaze).sub(c); const L = _veilV.length(); if (L > 6 && L < 200) { _veilV.divideScalar(L); run(_veilV.x, _veilV.y, _veilV.z, L - 5); } } camera.getWorldDirection(_veilV); run(_veilV.x, _veilV.y, _veilV.z, 14); }
    for (const o of B) { const a = o.set.mesh.instanceMatrix; o.veil = a.array.slice(o.i * 16, o.i * 16 + 16); a.array.fill(0, o.i * 16, o.i * 16 + 16); a.needsUpdate = true; }
    if (composer) composer.render(); else renderer.render(scene, camera);
    for (const g of H) g.visible = true; for (const o of B) { const a = o.set.mesh.instanceMatrix; a.array.set(o.veil, o.i * 16); a.needsUpdate = true; } this.veiled = B.length;
  },
  render() {
    if (this.due) { this.due = false; this.apply(); }
    if (!game.duo) return this.draw(); const { w, h, vw, vh } = this; renderer.setScissorTest(true);
    game.each((s) => { const x = s.at === 'R' ? w - vw : 0, y = s.at === 'T' ? h - vh : 0; renderer.setViewport(x, y, vw, vh); renderer.setScissor(x, y, vw, vh); game.sunAt(game.sunX || 0, game.sunZ || 0); if (game.stage) game.stage.sky.position.copy(camera.position); if (s.flip) camera.rotateZ(PI); this.draw(); if (s.flip) camera.rotateZ(-PI); });
    renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
  },
};
