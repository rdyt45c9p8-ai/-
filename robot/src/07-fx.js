// ───────── 光・煙・火花（1回の描画でまとめて出す） ─────────
const CELL = { glow: 0, disc: 1, smoke: 2, ring: 3, star: 4, streak: 5, spark: 6, chunk: 7, bolt: 8, dust: 9, fire: 10, muzzle: 11, hex: 12, slash: 13 };
const fxAtlas = () => canvasTex(1024, 1024, (g) => {
  const S = 256, H = S / 2;
  const cell = (i, f) => { g.save(); g.beginPath(); g.rect((i % 4) * S + 1, (i >> 2) * S + 1, S - 2, S - 2); g.clip(); g.translate((i % 4) * S + H, (i >> 2) * S + H); f(); g.restore(); };
  const rad = (r, ...st) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); st.forEach(([p, a]) => q.addColorStop(p, `rgba(255,255,255,${a})`)); return q; };
  cell(0, () => { g.fillStyle = rad(H - 4, [0, 1], [0.18, 0.62], [0.45, 0.2], [1, 0]); g.fillRect(-H, -H, S, S); });
  cell(1, () => { g.fillStyle = rad(H - 6, [0, 1], [0.82, 1], [1, 0]); g.fillRect(-H, -H, S, S); });
  // ノイズでちぎれた雲を1画素ずつ描く。fire=1 で中心が明るい炎
  const cloud = (i, seed, fire) => { const im = g.createImageData(S, S), D = im.data, hh = new Float32Array(S * S), al = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S - 0.5, v = y / S - 0.5, r = hyp(u, v) * 2.12, n = fbm(u * 5.5 + seed, v * 5.5 + seed, 5) * 1.06, k = 1.18 - r * 0.92 - n * 1.02 + 0.16; al[y * S + x] = smooth(k / 0.42) * smooth((1 - r) * 7); hh[y * S + x] = fbm(u * 5.5 + seed, v * 5.5 + seed, 3) * 1.1 + Math.sqrt(Math.max(0, 1 - r * r)) * 0.5; }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const q = y * S + x, a = al[q], dx = hh[q] - hh[Math.max(0, q - 3)], dy = hh[q] - hh[Math.max(0, q - 3 * S)], L = clamp(0.62 + (dy * 1.7 + dx * 1.1) * 3, 0.2, 1), f = fire ? clamp(0.35 + a * 0.45 + (0.6 - hh[q]) * 0.55 + (L - 0.6) * 0.5, 0.15, 1) : L; D[q * 4] = D[q * 4 + 1] = D[q * 4 + 2] = f * 255; D[q * 4 + 3] = a * 255; } g.putImageData(im, (i % 4) * S, (i >> 2) * S); };
  cloud(2, 13, 0); cloud(10, 31, 1); cell(9, () => { for (let i = 0; i < 3; i++) { g.fillStyle = rad(H - 8, [0, 0.4], [0.5, 0.22], [1, 0]); g.fillRect(-H, -H, S, S); } });
  cell(3, () => { g.lineWidth = 13; g.strokeStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 14; g.beginPath(); g.arc(0, 0, 96, 0, TAU); g.stroke(); });
  cell(4, () => { g.fillStyle = rad(50, [0, 1], [0.4, 0.5], [1, 0]); g.fillRect(-H, -H, S, S); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(0, -122); g.quadraticCurveTo(4, -8, 14, 0); g.lineTo(-14, 0); g.quadraticCurveTo(-4, -8, 0, -122); g.fill(); } });
  cell(5, () => { for (let y = -H; y < H; y++) { const v = Math.abs(y) / H, a = Math.pow(clamp01(1 - v), 2.2), q = g.createLinearGradient(-H, 0, H, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.16, `rgba(255,255,255,${a})`); q.addColorStop(0.84, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-H, y, S, 1.2); } });
  cell(6, () => { const q = g.createLinearGradient(-H, 0, H, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.85, '#fff'); q.addColorStop(1, 'rgba(255,255,255,.2)'); g.fillStyle = q; g.beginPath(); g.moveTo(-120, 0); g.lineTo(70, -44); g.lineTo(122, 0); g.lineTo(70, 44); g.fill(); });
  cell(7, () => { g.fillStyle = '#bbb'; g.beginPath(); g.moveTo(-70, -30); g.lineTo(-10, -80); g.lineTo(76, -20); g.lineTo(46, 66); g.lineTo(-40, 58); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-70, -30); g.lineTo(-10, -80); g.lineTo(76, -20); g.lineTo(0, 0); g.fill(); });
  cell(8, () => { const r = seeded(11); g.strokeStyle = '#fff'; g.lineCap = 'round'; g.shadowColor = '#fff'; g.shadowBlur = 16; for (const w of [9, 5]) { g.lineWidth = w; g.beginPath(); let y = w === 9 ? 0 : 20; g.moveTo(-124, 0); for (let x = -100; x <= 100; x += 26) { y = r(-52, 52); g.lineTo(x, y); } g.lineTo(124, 0); g.stroke(); } });
  cell(11, () => { g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { g.rotate(TAU / 9); const L = i % 2 ? 118 : 70; g.beginPath(); g.moveTo(-17, 0); g.lineTo(0, -L); g.lineTo(17, 0); g.fill(); } g.beginPath(); g.arc(0, 0, 38, 0, TAU); g.fill(); });
  cell(12, () => { g.strokeStyle = '#fff'; g.lineWidth = 5; const s = 22; for (let y = -6; y < 7; y++) for (let x = -4; x < 5; x++) { const cx = x * s * 1.74 + (y & 1) * s * 0.87, cy = y * s * 1.5, d = hyp(cx, cy); if (d > 104) continue; g.globalAlpha = 0.25 + 0.75 * (d / 104); g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * s, cy + Math.sin(a) * s); } g.closePath(); g.stroke(); } });
  cell(13, () => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 30, 116, PI * 1.08, PI * 1.92); g.arc(0, 62, 122, PI * 1.86, PI * 1.14, true); g.fill(); });
}, { linear: true });

// 色は文字（'#2a2626'）でも渡せる。1度作った色は使い回す
const TONES = new Map(), tone = (c) => { let q = TONES.get(c); if (!q) TONES.set(c, (q = col(c))); return q; };
const fx = {
  N: 1500, list: [], n: 0,
  init() {
    const N = this.N, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.aP = at('iPos', 4); this.aD = at('iDir', 4); this.aS = at('iSize', 4); this.aC = at('iCol', 4); g.instanceCount = 0; this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: fxAtlas() } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 iPos, iDir, iSize, iCol; varying vec2 vUv; varying vec4 vC; varying float vA;
        void main(){ vec3 c = iPos.xyz; vec3 toCam = cameraPosition - c; toCam /= max(length(toCam), 1e-4); vec3 r, u;
          float mode = iSize.w;
          if (mode > 1.5) { r = vec3(1.,0.,0.); u = vec3(0.,0.,1.); float s = sin(iDir.w), k = cos(iDir.w); vec3 r2 = r*k+u*s; u = u*k-r*s; r = r2; }
          else if (mode > .5) { r = iDir.xyz / max(length(iDir.xyz), 1e-4); u = cross(toCam, r); u /= max(length(u), 1e-4); }
          else { vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); float s = sin(iDir.w), k = cos(iDir.w); r = R*k+U*s; u = U*k-R*s; }
          vec3 p = c + r * position.x * iSize.x + u * position.y * iSize.y;
          float cell = floor(iSize.z + .5); vUv = (vec2(mod(cell,4.), 3. - floor(cell/4.)) + .015 + uv*.97) / 4.; vC = iCol; vA = iPos.w;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
          if (mode < .5) { float D = distance(cameraPosition, c); vec4 z = projectionMatrix * viewMatrix * vec4(p + toCam * min(iSize.x * .55, D * .5), 1.); if (z.w > .5) gl_Position.z = z.z / z.w * gl_Position.w; vC.a *= mix(1., smoothstep(3., 20., D), step(4., iSize.x)); } }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vC; varying float vA;
        void main(){ vec4 t = texture2D(map, vUv); float a = t.a * vC.a; if (a < .004) discard; vec3 c = vC.rgb * t.rgb; gl_FragColor = vec4(min(c * a, vec3(200.)), a * (1. - vA));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10; scene.add(this.mesh);
    this.light = new THREE.PointLight('#ffcf9a', 0, 140, 1.6); scene.add(this.light); this.lightV = 0;
    // 破片
    this.chunkN = 110; const cg = flatGeo(new THREE.IcosahedronGeometry(1, 0)); this.chunks = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.4 }), this.chunkN); this.chunks.castShadow = true; this.chunks.frustumCulled = false; this.ch = []; scene.add(this.chunks);
    for (let i = 0; i < this.chunkN; i++) { this.ch.push({ life: 0, p: V3(), v: V3(), r: V3(), w: V3(), s: 1 }); this.chunks.setMatrixAt(i, _m0.makeScale(0, 0, 0)); this.chunks.setColorAt(i, _c0.set('#777')); } this.chi = 0;
    this.parts = []; this.rib = [];
  },
  clear() { this.list.length = 0; for (const c of this.ch) c.life = 0; for (const p of this.parts) p.m.removeFromParent(); this.parts.length = 0; this.lightV = 0; },
  // その場限りの1枚
  quad(x, y, z, w, h, cell, r, g, b, a, add = 1, mode = 0, dx = 0, dy = 0, dz = 0, rot = 0) {
    const i = this.n; if (i >= this.N || !Number.isFinite(x + y + z + w + h + r + g + b + a + dx + dy + dz + rot)) return; this.n++; // 数ではない値が1つでもあると、スマホでは画面が黒くなるので、描かない
    const j = i * 4, P = this.aP.array, D = this.aD.array, S = this.aS.array, C = this.aC.array;
    P[j] = x; P[j + 1] = y; P[j + 2] = z; P[j + 3] = add; D[j] = dx; D[j + 1] = dy; D[j + 2] = dz; D[j + 3] = rot; S[j] = w; S[j + 1] = h; S[j + 2] = cell; S[j + 3] = mode; C[j] = r; C[j + 1] = g; C[j + 2] = b; C[j + 3] = a;
  },
  streak(p, d, len, w, c, k = 1, cell = 5, a = 1) { this.quad(p.x, p.y, p.z, len, w, cell, c.r * k, c.g * k, c.b * k, a, 1, 1, d.x, d.y, d.z); },
  // 粒子。s0→s1 大きさ, 色 c→c2, stretch=速度方向に伸ばす
  add(o) { if (this.list.length > 1150) this.list.splice(0, 60); o.t = 0; o.vx = o.vx || 0; o.vy = o.vy || 0; o.vz = o.vz || 0; o.rot = o.rot ?? rand(TAU); o.a = o.a ?? 1; o.add = o.add ?? 1; o.k = o.k ?? 1; if (typeof o.c === 'string') o.c = tone(o.c); else if (!o.c) o.c = C_WHITE; if (typeof o.c2 === 'string') o.c2 = tone(o.c2); this.list.push(o); return o; },
  update(dt, stage) {
    const L = this.list; let w = 0;
    for (let i = 0; i < L.length; i++) {
      const o = L[i]; o.t += dt; if (o.t >= o.life) continue; if (o.t < 0) { L[w++] = o; continue; }
      const dr = o.drag ? Math.exp(-o.drag * dt) : 1; o.vx *= dr; o.vz *= dr; o.vy = o.vy * dr - (o.g || 0) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.rot += (o.spin || 0) * dt;
      if (o.floor && stage) { const h = stage.h(o.x, o.z) + 0.3; if (o.y < h) { o.y = h; o.vy *= -0.35; o.vx *= 0.7; o.vz *= 0.7; } }
      const u = o.t / o.life, s = lerp(o.s0, o.s1 ?? o.s0, o.ease ? easeOut(u) : u), a = o.a * (o.fin ? Math.min(1, u / o.fin) : 1) * (u > (o.hold || 0) ? 1 - (u - (o.hold || 0)) / (1 - (o.hold || 0)) : 1), c = o.c, c2 = o.c2 || c, v = o.k;
      const R = lerp(c.r, c2.r, u) * v, G2 = lerp(c.g, c2.g, u) * v, B = lerp(c.b, c2.b, u) * v;
      if (o.stretch) { const sp = hyp(o.vx, o.vy, o.vz) || 1; this.quad(o.x, o.y, o.z, Math.max(s, sp * o.stretch), s, o.cell, R, G2, B, a, o.add, 1, o.vx / sp, o.vy / sp, o.vz / sp); }
      else this.quad(o.x, o.y, o.z, s, s, o.cell, R, G2, B, a, o.add, o.flat ? 2 : 0, 0, 0, 0, o.rot);
      L[w++] = o;
    }
    L.length = w;
    this.lightV = damp(this.lightV, 0, 7, dt); this.light.intensity = this.lightV;
    let any = false;
    for (let i = 0; i < this.chunkN; i++) {
      const c = this.ch[i]; if (c.life <= 0) { if (c.vis) { c.vis = false; this.chunks.setMatrixAt(i, _m0.makeScale(0, 0, 0)); any = true; } continue; }
      any = c.vis = true; c.life -= dt; c.v.y -= 42 * dt; c.p.addScaledVector(c.v, dt); const h = stage ? stage.h(c.p.x, c.p.z) + c.s * 0.4 : 0;
      if (c.p.y < h) { c.p.y = h; c.v.y *= -0.32; c.v.x *= 0.6; c.v.z *= 0.6; c.w.multiplyScalar(0.6); }
      c.r.addScaledVector(c.w, dt); const s = c.s * Math.min(1, c.life * 2); this.chunks.setMatrixAt(i, _m0.compose(c.p, _q0.setFromEuler(_e0.set(c.r.x, c.r.y, c.r.z)), _v0.set(s, s * 0.6, s * 0.8)));
    }
    if (any) { this.chunks.instanceMatrix.needsUpdate = true; if (this.chunks.instanceColor) this.chunks.instanceColor.needsUpdate = true; }
    // ちぎれた機体の部位
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.life -= dt; p.v.y -= 38 * dt * (stage ? stage.grav : 1); p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += p.w.x * dt; p.m.rotation.y += p.w.y * dt; p.m.rotation.z += p.w.z * dt;
      const h = stage ? stage.h(p.m.position.x, p.m.position.z) + p.r * 0.5 : 0; if (p.m.position.y < h) { if (p.v.y < -14) { this.dust(p.m.position, 0.7); audio.sfx('step', p.m.position, 0.6); } p.m.position.y = h; p.v.y *= -0.28; p.v.x *= 0.6; p.v.z *= 0.6; p.w.multiplyScalar(0.5); }
      if (p.life > 1.2 && Math.random() < dt * 14) this.add({ x: p.m.position.x, y: p.m.position.y, z: p.m.position.z, vy: rand(3, 9), vx: randS(2), vz: randS(2), life: rand(0.6, 1.3), s0: 2, s1: 5.5, cell: 2, c: C_SMOKE, a: 0.55, add: 0 });
      if (p.life < 0.8) p.m.scale.setScalar(Math.max(0.001, p.life / 0.8) * p.s);
      if (p.life <= 0) { p.m.removeFromParent(); this.parts.splice(i, 1); }
    }
  },
  flush() { const n = this.n; this.geo.instanceCount = n; for (const a of [this.aP, this.aD, this.aS, this.aC]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } this.n = 0; },
  flash(p, v, c) { if (v > this.lightV) { this.lightV = v; this.light.position.copy(p); this.light.color.set(c || '#ffcf9a'); } },
  chunk(p, n, s, power, c) { for (let i = 0; i < n; i++) { const q = this.ch[(this.chi = (this.chi + 1) % this.chunkN)]; q.life = rand(1.6, 3.2); q.s = s * rand(0.4, 1.2); q.p.copy(p); q.v.set(randS(power), rand(power * 0.4, power * 1.3), randS(power)); q.r.set(rand(6), rand(6), rand(6)); q.w.set(randS(9), randS(9), randS(9)); this.chunks.setColorAt(this.chi, _c0.set(Array.isArray(c) ? pick(c) : c || '#6a6a70')); } },
  sparks(p, n, power, c, k = 2.4, s = 0.6) { for (let i = 0; i < n; i++) this.add({ x: p.x, y: p.y, z: p.z, vx: randS(power), vy: randS(power) + power * 0.25, vz: randS(power), g: 40, drag: 1.5, life: rand(0.18, 0.55), s0: s, s1: s * 0.2, cell: 6, c, k, stretch: 0.075 }); },
  dust(p, k = 1, c) { const C = c || (this.dustC || C_DUST); for (let i = 0; i < 5 + 4 * k; i++) { const a = rand(TAU), v = rand(8, 24) * k; this.add({ x: p.x, y: p.y + rand(0.5, 1.5), z: p.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rand(1, 6) * k, drag: 2.2, life: rand(0.5, 1.2), s0: 2 * k, s1: rand(6, 11) * k, cell: 2, c: C, a: 0.5, add: 0, spin: randS(1), ease: 1 }); } },
  hit(p, c, k = 1) { this.add({ x: p.x, y: p.y, z: p.z, life: 0.13, s0: 7 * k, s1: 13 * k, cell: 11, c, k: 2.4 }); this.add({ x: p.x, y: p.y, z: p.z, life: 0.2, s0: 14 * k, s1: 4, cell: 0, c, k: 1.6, a: 0.8 }); this.add({ x: p.x, y: p.y, z: p.z, life: 0.28, s0: 3 * k, s1: 17 * k, cell: 3, c, k: 1.4, a: 0.7, ease: 1 }); this.sparks(p, 7 * k, 34, c); this.flash(p, 900 * k, c); },
  boom(p, k = 1, o = {}) {
    const n = Math.round(9 + 6 * k); this.flash(p, 5200 * k, '#ffc27a');
    this.add({ x: p.x, y: p.y, z: p.z, life: 0.16, s0: 26 * k, s1: 40 * k, cell: 0, c: C_WHITE, k: 2.6 }); this.add({ x: p.x, y: p.y, z: p.z, life: 0.24, s0: 16 * k, s1: 30 * k, cell: 4, c: C_FIRE, k: 3 }); this.add({ x: p.x, y: p.y, z: p.z, life: 0.5, s0: 6 * k, s1: 46 * k, cell: 3, c: C_FIRE, k: 1.5, a: 0.8, ease: 1 });
    for (let i = 0; i < n; i++) { const a = rand(TAU), e = rand(-0.4, 1.2), v = rand(6, 30) * k; this.add({ x: p.x + randS(3 * k), y: p.y + randS(3 * k), z: p.z + randS(3 * k), vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v + 4, vz: Math.sin(a) * Math.cos(e) * v, drag: 3, life: rand(0.35, 0.8), s0: rand(6, 10) * k, s1: rand(10, 16) * k, cell: 10, c: C_FIRE, c2: C_EMBER, k: 1.7, add: 0.35, spin: randS(2), hold: 0.3, ease: 1 }); }
    for (let i = 0; i < n * 0.8; i++) { const a = rand(TAU), v = rand(4, 18) * k; this.add({ x: p.x + randS(4 * k), y: p.y + randS(3 * k), z: p.z + randS(4 * k), vx: Math.cos(a) * v, vy: rand(6, 20) * k, vz: Math.sin(a) * v, drag: 1.8, life: rand(1.1, 2.4), s0: rand(5, 8) * k, s1: rand(14, 24) * k, cell: 2, c: C_SOOT, c2: C_SMOKE, a: 0.75, add: 0, spin: randS(0.8), fin: 0.18, hold: 0.25, ease: 1 }); }
    this.sparks(p, 14 * k, 62 * k, C_FIRE, 3, 0.8); if (!o.nochunk) this.chunk(p, 6 * k, 0.9 * k, 30, o.colors);
  },
  arc(a, b, c, k = 2, w = 5) { _v0.subVectors(b, a); const l = _v0.length() || 1; this.quad((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, l, w * (Math.random() < 0.5 ? -1 : 1), 8, c.r * k, c.g * k, c.b * k, 1, 1, 1, _v0.x / l, _v0.y / l, _v0.z / l); },
};
const _m0 = new THREE.Matrix4(), _q0 = new THREE.Quaternion(), _e0 = new THREE.Euler(), _v0 = V3(), _v1 = V3(), _v2 = V3(), _v3 = V3(), _v4 = V3(), _c0 = new THREE.Color();
const C_WHITE = col('#ffffff'), C_FIRE = col('#ff9a3a'), C_EMBER = col('#7a1f0c'), C_SMOKE = col('#8d8a8c'), C_SOOT = col('#3a3436'), C_DUST = col('#b9b1a2'), C_BOLT = col('#8fe9ff'), C_BEAMP = col('#ff7a4a'), C_BEAME = col('#b06bff'), C_TRACER = col('#ffd27a'), C_CYAN = col('#6af0ff'), C_RED = col('#ff4030');

// 剣の軌跡
class Ribbon {
  constructor(color, n = 90) {
    this.n = n; this.pts = []; const g = (this.geo = new THREE.BufferGeometry()); this.pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3); this.al = new THREE.BufferAttribute(new Float32Array(n * 2), 1); this.pos.setUsage(THREE.DynamicDrawUsage); this.al.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('al', this.al); const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    this.mat = new THREE.ShaderMaterial({ uniforms: { c: { value: col(color) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute float al; varying float a; void main(){ a = al; gl_Position = projectionMatrix * viewMatrix * vec4(position,1.); }', fragmentShader: 'uniform vec3 c; varying float a; void main(){ float k = a*a*.16 + pow(a, 6.)*.8; gl_FragColor = vec4(mix(c*1.4, vec3(1.8), k*.5), k*.8); }' });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 9; scene.add(this.mesh);
  }
  // 前の位置との間を、刀身の向きを回しながら埋める
  push(a, b, on) {
    if (!on) { if (this.pts[0]) this.pts.unshift(null); this.pre = null; } else { const L = a.distanceTo(b), P = this.pre, N = P ? 6 : 1; _v3.subVectors(b, a).divideScalar(L || 1); for (let i = 1; i <= N; i++) { const u = i / N; if (P) { _v4.lerpVectors(P.d, _v3, u).normalize(); _v2.lerpVectors(P.a, a, u); } else { _v4.copy(_v3); _v2.copy(a); } this.pts.unshift([_v2.x, _v2.y, _v2.z, _v2.x + _v4.x * L, _v2.y + _v4.y * L, _v2.z + _v4.z * L, 1 + (u - 1) * 0.07]); } this.pre = { a: a.clone(), d: _v3.clone() }; }
    while (this.pts.length > this.n) this.pts.pop();
  }
  update(dt) {
    let cnt = 0, last = null; const P = this.pos.array, A = this.al.array;
    for (const q of this.pts) { if (!q) { if (cnt) break; continue; } q[6] -= dt * 4.2; if (q[6] <= 0) break; P.set(q.slice(0, 6), cnt * 6); A[cnt * 2] = 0; A[cnt * 2 + 1] = q[6]; last = q; cnt++; }
    this.mesh.visible = cnt > 1; if (cnt < 2) return; for (let i = cnt; i < this.n; i++) { P.set(last.slice(0, 6), i * 6); A[i * 2] = A[i * 2 + 1] = 0; } this.pos.needsUpdate = this.al.needsUpdate = true;
  }
  dispose() { this.mesh.removeFromParent(); this.geo.dispose(); this.mat.dispose(); }
}
