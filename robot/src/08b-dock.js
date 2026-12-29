// ───────── 艦内デッキ：ロビー、格納庫、対戦の準備で見せる場所 ─────────
// x は左右、−z が宇宙へ出る口。機体は、まん中の丸い昇降台に立つ
ENV.dock = { name: '艦内デッキ', kind: 'dock', seed: 52, grav: 1, env: 1, sky: { top: '#020308', mid: '#070a12', low: '#141821', cloud: 0, cl: '#ffffff', cs: '#000000', stars: 1, sunC: '#ffe6c4' }, sun: [-0.44, 0.78, 0.5], sunC: '#ffe8cf', sunI: 3.3, hemi: ['#8796a8', '#39332c', 0.42], fog: ['#171a1e', 80, 460], rim: '#cfe0ff', dust: '#8d8a84', planet: { c1: '#ecd6ae', c2: '#8a5638', dir: [0.17, 0.075, -0.98], r: 0.2, bands: 1, ring: 1, haze: 0 } };
const C_WELD = col('#ffd9a0'), Z_FLAG = -61, LIFT = 12.4, DECK = { x: 66, z0: -66, z1: 106, top: 60 };
// 軍のしるし。共和国は上を向いた三つの翼、帝国は割れた刃
function crest(g, side, s, c) {
  g.save(); g.scale(s / 100, s / 100); g.fillStyle = g.strokeStyle = c; g.lineJoin = 'miter';
  if (side === 'empire') { for (const m of [1, -1]) { g.save(); g.scale(m, 1); g.beginPath(); g.moveTo(3, -50); g.lineTo(17, -18); g.lineTo(44, -6); g.lineTo(17, 8); g.lineTo(3, 50); g.fill(); g.restore(); } }
  else { for (let i = 0; i < 3; i++) { const y = -34 + i * 27, w = 44 - i * 11; g.beginPath(); g.moveTo(0, y - 12); g.lineTo(w, y + 14); g.lineTo(w - 9, y + 24); g.lineTo(0, y + 6); g.lineTo(9 - w, y + 24); g.lineTo(-w, y + 14); g.fill(); } }
  g.restore();
}
// 明かりから遠い所ほど暗くする。光る面はそのまま
const shadeGeo = (g, f) => { const P = g.attributes.position, C = g.attributes.color; for (let i = 0; i < P.count; i++) { if (Math.max(C.getX(i), C.getY(i), C.getZ(i)) > 1.3) continue; const k = f(P.getX(i), P.getY(i), P.getZ(i)); C.setXYZ(i, C.getX(i) * k, C.getY(i) * k, C.getZ(i) * k); } return g; };
Object.assign(Stage.prototype, {
  dock() {
    const r = this.r, { x: X, z0: Z0, z1: Z1, top: H } = DECK, B = [], T = [[], []], glow = (s, ...b) => T[s].push([...b, '#ffffff']);
    this.h = () => 0; this.tint = []; this.crew = new THREE.Group(); this.group.add(this.crew);
    const wall = '#5c5f62', dark = '#2f3235', mid = '#45484b', rib = '#6d6c68', warn = '#c98a2c', lamp = '*#ffd9a4';
    // 左右の壁：柱、奥まった区画、通路、窓
    for (const s of [-1, 1]) {
      const c = s < 0 ? 0 : 1; B.push([3, H, Z1 - Z0, s * (X + 5), 0, (Z0 + Z1) / 2, dark]);
      for (let i = 0; i < 8; i++) {
        const z = Z0 + 6 + i * 22.5; B.push([9, H, 5, s * (X + 1), 0, z, rib, 0.94], [6, 5, 8, s * (X - 1), 0, z, mid], [5, 3, 7, s * (X - 1), H - 14, z, mid]); glow(c, 0.5, 26, 1.1, s * (X - 3.7), 7, z);
        if (i > 6) continue; const m = z + 11.25; B.push([4, 13, 15, s * (X + 3), 0, m, mid], [1.2, 9.5, 11, s * (X + 1), 0, m, i % 3 ? '#26282b' : '#54483a'], [6.4, 0.9, 17.5, s * (X + 1), 14.5, m, '#3a3c3f']);
        for (let k = 0; k < 6; k++) B.push([0.16, 2.2, 0.16, s * (X - 2), 15.4, m - 7.5 + k * 3, warn]); B.push([0.2, 0.2, 17.5, s * (X - 2), 17.5, m, warn], [0.2, 0.2, 17.5, s * (X - 2), 16.5, m, warn]);
        B.push([3, 11, 14, s * (X + 3.4), 21, m, wall]); for (let k = 0; k < 5; k++) if (r() < 0.75) B.push([0.4, 1.3, 1.9, s * (X + 1.8), 25 + (k % 2) * 3, m - 5.2 + k * 2.6, r() < 0.7 ? lamp : '*#b9d4e4']);
        for (let k = 0; k < 3; k++) B.push([1.1, 1.1, 22, s * (X + 0.6 - k * 0.1), 35 + k * 2.4, m, r.pick([dark, mid, '#5d4a38'])]);
      }
    }
    // 天井：はり、レール、明かりの列
    for (let i = 0; i < 8; i++) { const z = Z0 + 6 + i * 22.5; B.push([X * 2 + 8, 4.5, 4, 0, H - 4, z, rib], [X * 2 + 8, 1, 6.5, 0, H - 5, z, mid]); }
    B.push([X * 2 + 10, 1, Z1 - Z0, 0, H + 0.5, (Z0 + Z1) / 2, '#1d1f21']); for (const x of [-44, -16, 16, 44]) B.push([2.2, 1.6, Z1 - Z0 - 4, x, H - 7, (Z0 + Z1) / 2, dark]);
    for (const x of [-30, 30]) for (let i = 0; i < 7; i++) B.push([5, 0.7, 13, x, H - 6.4, Z0 + 17 + i * 22.5, '*#fff0d8'], [6.4, 1.4, 14.4, x, H - 5.9, Z0 + 17 + i * 22.5, dark]);
    // 出口：上が広い六角の口。まわりに注意の帯
    B.push([X * 2 + 10, 15, 7, 0, H - 15, Z0, wall], [X * 2 + 10, 2.4, 9, 0, H - 17, Z0, dark]); for (const s of [-1, 1]) { B.push([17, H, 7, s * (X - 5), 0, Z0, wall], [5, 21, 9, s * (X - 15), 0, Z0, rib, 0.6], [7, 6, 8.4, s * (X - 15), H - 22, Z0, rib]); for (let i = 0; i < 9; i++) B.push([2.1, 2.4, 0.5, s * (X - 12.8), 1 + i * 4.4, Z0 + 4.4, i % 2 ? '#232426' : warn]); glow(s < 0 ? 0 : 1, 1, 34, 0.6, s * (X - 9), 4, Z0 + 3.8); }
    B.push([X * 2 - 26, 0.9, 1.4, 0, 0, Z0 - 21, warn], [X * 2 - 26, 6, 26, 0, -6.4, Z0 - 8, mid]);
    // 手前の壁と大きな扉
    B.push([X * 2 + 10, H, 4, 0, 0, Z1, dark], [64, 40, 3, 0, 0, Z1 - 2, wall], [2, 40, 4, 0, 0, Z1 - 3, dark]); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) B.push([27, 5, 3, s * 16, 3 + i * 7.4, Z1 - 3, mid, 0.96]); for (const s of [-1, 1]) B.push([3, 0.8, 1, s * 24, 42, Z1 - 3, lamp]);
    // 床の荷物、燃料の車、止めてある小型機
    const crate = (x, z, n) => { for (let i = 0; i < n; i++) { const c = r.pick(['#5a5d50', '#6a4a34', '#4a525a', '#77716a']), w = r(3, 4.4), q = [x + (i % 2) * 5 + r(-0.4, 0.4), z + (i >> 2) * 5.4]; const y = i % 4 > 1 ? 3 : 0; B.push([w, 3, w, q[0], y, q[1], c], [w + 0.2, 0.4, w * 0.4, q[0], y + 1.2, q[1], '#2a2b2d']); } };
    crate(-54, -34, 6); crate(48, -38, 7); crate(-55, 26, 5); crate(50, 44, 6); crate(38, -50, 4);
    const craft = (x, z, d) => B.push([3.4, 2.2, 17, x, 2.2, z, '#77746c', 0.6], [2, 1.6, 6, x, 4, z + d * 2, '#1c2226', 0.5], [17, 0.6, 6, x, 3, z - d * 4, '#5f6062'], [0.8, 5, 5, x - 8, 2.4, z - d * 5, '#7c5a3a', 0.6], [0.8, 5, 5, x + 8, 2.4, z - d * 5, '#7c5a3a', 0.6], [0.5, 2.4, 0.5, x - 3, 0, z - d * 4, dark], [0.5, 2.4, 0.5, x + 3, 0, z - d * 4, dark], [0.5, 2.4, 0.5, x, 0, z + d * 6, dark], [2, 1.2, 0.6, x, 2.7, z - d * 8.6, '*#8fc0d8']);
    craft(-50, -4, 1); craft(-50, 52, 1); craft(50, 6, 1);
    // 働く人。機体の大きさがわかる
    const man = (x, z, c = '#b5722c', y = 0) => { const a = r(-0.1, 0.1); B.push([0.24, 0.86, 0.3, x - 0.17, y, z, '#33363a'], [0.24, 0.86, 0.3, x + 0.17, y, z + a, '#33363a'], [0.66, 0.72, 0.38, x, y + 0.86, z, c, 0.86], [0.16, 0.66, 0.2, x - 0.42, y + 0.88, z + a, c], [0.16, 0.66, 0.2, x + 0.42, y + 0.88, z - a, c], [0.32, 0.34, 0.34, x, y + 1.64, z, '#d9d4c6', 0.8]); };
    for (const [x, z, c] of [[-15.6, 6], [-17, 7.2, '#52606a'], [17, 1.4], [15.4, -9, '#52606a'], [31, -20], [33, -21, '#52606a'], [-34, -28], [-30, 14, '#52606a'], [24, 26], [-6, -40], [9, -46, '#52606a'], [40, 20]]) man(x, z, c); for (const s of [-1, 1]) for (const z of [-40, 5, 28]) man(s * (X - 1), z, '#52606a', 15.4);
    const near = (x, y, z) => clamp(0.3 + 1.0 * Math.exp(-(hyp(x * 0.8, z) / 52)) + 0.22 * clamp01(1 - Math.abs(y - 22) / 26), 0.28, 1.15);
    const body = (L, cast) => { const m = new THREE.Mesh(shadeGeo(blockGeo(L), near), plainMat({ roughness: 0.62, metalness: 0.55 }, { scale: 0.05, amt: 0.6, bump: 0.35 })); m.castShadow = cast; m.receiveShadow = true; return m; };
    this.group.add(body(B, false));
    T.forEach((L, i) => { const m = new THREE.Mesh(blockGeo(L), (this.tint[i] = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }))); this.group.add(m); });
    // ロビーだけで見せる整備塔と、名前を載せたはり
    const G = []; for (const s of [-1, 1]) {
      for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) G.push([0.7, 22.4, 0.7, s * 21 + dx, 0, -17 + dz, rib]); for (let i = 0; i < 3; i++) { const y = 6 + i * 7.6; G.push([7.4, 0.5, 7.4, s * 21, y, -17, '#3a3c3f'], [0.16, 0.16, 7.4, s * 17.5, y + 1.9, -17, warn], [7.4, 0.16, 0.16, s * 21, y + 1.9, -13.4, warn], [7.4, 0.16, 0.16, s * 21, y + 1.1, -13.4, warn], [0.5, 0.5, 0.2, s * 23.6, y - 0.7, -13.4, lamp]); }
      G.push([9, 1.3, 2.2, s * 14, 13.6, -17, '#8a6a34', 0.9], [2.6, 2.6, 3, s * 10.4, 13, -17, mid, 0.8], [0.4, 28, 0.4, s * 27, 32, -34, dark]); 
    }
    G.push([64, 1.5, 2, 0, 30.6, -34, rib], [64, 0.5, 3, 0, 32, -34, dark]); for (let i = 0; i < 9; i++) G.push([0.5, 0.35, 0.5, -28 + i * 7, 30.2, -33, lamp]); this.tower = body(G, true); this.group.add(this.tower);
    this.deck(); this.signs(); this.shafts(); this.studio();
  },
  // 床。昇降台の所には穴をあける
  deck() {
    const { x: X, z0: Z0, z1: Z1 } = DECK, W = X * 2, L = Z1 - Z0 + 22, cz = (Z1 + Z0 - 22) / 2, k = gfx.level > 0 ? 9 : 6, r = seeded(8), px = (x) => (x + X) * k, pz = (z) => (z - cz + L / 2) * k;
    const map = canvasTex(W * k, L * k, (g, w, h) => {
      g.fillStyle = '#6b6a67'; g.fillRect(0, 0, w, h); const cell = 8 * k; for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) { g.fillStyle = `rgba(${r() < 0.5 ? '20,21,23' : '150,146,138'},${r(0.02, 0.14)})`; g.fillRect(x, y, cell, cell); } g.strokeStyle = 'rgba(16,17,18,.7)'; g.lineWidth = 1.6; g.beginPath(); for (let y = 0; y < h; y += cell) { g.moveTo(0, y); g.lineTo(w, y); } for (let x = 0; x < w; x += cell) { g.moveTo(x, 0); g.lineTo(x, h); } g.stroke();
      // 滑走の線と、こすれた跡
      const line = (x, z, a, b, c) => { g.fillStyle = c; g.fillRect(px(x) - a * k / 2, pz(z), a * k, b * k); }; for (const s of [-1, 1]) { line(s * 17, Z0 - 18, 0.7, Z1 - Z0 + 10, 'rgba(214,206,188,.72)'); line(s * 36, Z0 - 18, 0.35, Z1 - Z0 + 10, 'rgba(201,138,44,.7)'); } for (let z = Z0 - 14; z < -20; z += 9) line(0, z, 1.1, 5, 'rgba(214,206,188,.75)'); for (let z = 22; z < Z1; z += 9) line(0, z, 1.1, 5, 'rgba(214,206,188,.6)');
      for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(14,14,15,${r(0.04, 0.16)})`; g.fillRect(px(r(-15, 15)), pz(r(Z0, Z1 - 20)), r(1, 5) * 1.3, r(8, 50) * k * 0.6); }
      g.save(); g.translate(px(0), pz(0)); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? '#1d1e20' : '#c08630'; const a = (i / 40) * TAU, b = ((i + 1) / 40) * TAU; g.beginPath(); g.arc(0, 0, (LIFT + 3) * k, a, b); g.arc(0, 0, (LIFT + 1) * k, b - 0.05, a - 0.05, true); g.fill(); } g.restore();
      const q = g.createRadialGradient(px(0), pz(0), 12 * k, px(0), pz(0), 88 * k); q.addColorStop(0, 'rgba(10,11,13,0)'); q.addColorStop(0.5, 'rgba(10,11,13,.42)'); q.addColorStop(1, 'rgba(10,11,13,.8)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(px(0), pz(0), LIFT * k, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
    }, { aniso: 8 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, L), worldMat({ map, color: '#c4c4c6', vertexColors: false, alphaTest: 0.5, roughness: 0.66, metalness: 0.3 }, { scale: 0.035, amt: 0.6, bump: 0.16, wet: 0.24 })); m.rotation.x = -PI / 2; m.position.set(0, 0, cz); m.receiveShadow = true; this.group.add(m);
    // 昇降台と、その下のたて穴
    const top = canvasTex(512, 512, (g) => { g.fillStyle = '#75736e'; g.fillRect(0, 0, 512, 512); g.translate(256, 256); g.strokeStyle = 'rgba(18,19,20,.85)'; g.lineWidth = 3; for (const q of [70, 150, 214]) { g.beginPath(); g.arc(0, 0, q, 0, TAU); g.stroke(); } for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(70, 0); g.lineTo(256, 0); g.stroke(); g.fillStyle = 'rgba(18,19,20,.55)'; for (let k = 0; k < 4; k++) g.fillRect(222, 14 + k * 9, 24, 4); } g.strokeStyle = 'rgba(226,218,200,.8)'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 182, 0, TAU); g.stroke(); });
    const L0 = (this.lift = new THREE.Group()), pl = new THREE.Mesh(new THREE.CylinderGeometry(LIFT - 0.15, LIFT - 0.15, 1.6, 48).translate(0, -0.8, 0), [plainMat({ vertexColors: false, color: '#3c3e41', metalness: 0.6 }), worldMat({ map: top, vertexColors: false, roughness: 0.5, metalness: 0.45 }, { scale: 0.05, amt: 0.55, bump: 0.2 }), plainMat({ vertexColors: false, color: '#222426' })]); pl.receiveShadow = true; L0.add(pl); this.group.add(L0);
    const pit = new THREE.Mesh(new THREE.CylinderGeometry(LIFT, LIFT, 40, 48, 1, true).translate(0, -20.05, 0), new THREE.MeshStandardMaterial({ color: '#26282b', side: THREE.BackSide, roughness: 0.8 })); this.group.add(pit);
    this.halo = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }); const ring = new THREE.Mesh(new THREE.TorusGeometry(LIFT + 0.35, 0.22, 6, 72).rotateX(PI / 2).translate(0, 0.06, 0), this.halo); this.group.add(ring); for (let i = 1; i < 4; i++) { const q = new THREE.Mesh(new THREE.TorusGeometry(LIFT - 0.1, 0.16, 6, 48).rotateX(PI / 2).translate(0, -i * 9, 0), this.halo); this.group.add(q); }
  },
  // 機体の名前と、壁の旗
  signs() {
    const mat = () => new THREE.MeshBasicMaterial({ color: col('#ffffff').multiplyScalar(1.04), transparent: true, fog: false, depthWrite: false }); this.name = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat()); this.name.position.set(0, 32, -33.4); this.name.visible = false; this.group.add(this.name);
    this.flags = [-1, 1].map((s) => { const g = new THREE.PlaneGeometry(13, 30, 6, 10), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 0.7 + s) * 0.35); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#c9c4b8', roughness: 0.95, side: THREE.DoubleSide })); m.position.set(s * 47.5, 30, Z_FLAG); this.group.add(m); return m; });
  },
  label(text) {
    if (this.nameT === text) return; this.nameT = text; const m = this.name.material, f = '900 200px "Big Shoulders Stencil","Arial Narrow",Impact,sans-serif'; let w = 0; makeCanvas(8, 8, (g) => { g.font = f; w = g.measureText(text).width; }); w = Math.ceil(w + 24); if (m.map) m.map.dispose();
    m.map = canvasTex(w, 190, (g) => { g.font = f; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f0e9d8'; g.fillText(text, w / 2, 172); }); m.needsUpdate = true; this.nameW = w / 172;
  },
  // 軍の色と旗を替える。左右で違う軍にもできる
  dress(a, b = a) {
    if (this.who === a + b) return; this.who = a + b; [a, b].forEach((sd, i) => {
      this.tint[i].color.set(SIDE[sd].beam).lerp(_c1.set('#ffffff'), sd === 'empire' ? 0.02 : 0.14).multiplyScalar(sd === 'empire' ? 1.1 : 1.6); const M = this.flags[i].material; if (M.map) M.map.dispose();
      M.map = canvasTex(260, 600, (g, w, h) => { g.fillStyle = sd === 'empire' ? '#5e1512' : '#1f3d58'; g.fillRect(0, 0, w, h); g.fillStyle = sd === 'empire' ? '#17181a' : '#d8d2c2'; g.fillRect(0, 0, w, 34); g.fillRect(0, h - 90, w, 14); g.fillRect(0, h - 64, w, 6); g.translate(w / 2, h * 0.42); crest(g, sd, 172, sd === 'empire' ? '#d9d2c2' : '#e6e0d0'); }); M.needsUpdate = true;
    }); this.halo.color.copy(this.tint[0].color).lerp(this.tint[1].color, 0.5);
  },
  // 上から落ちる光の筒
  shafts() {
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: col('#ffe2bc') } }, vertexShader: 'varying vec2 u; varying vec3 n, v; void main(){ u = uv; vec4 p = modelViewMatrix*vec4(position,1.); n = normalMatrix*normal; v = -p.xyz; gl_Position = projectionMatrix*p; }', fragmentShader: 'uniform vec3 c; varying vec2 u; varying vec3 n, v; void main(){ float f = clamp(abs(dot(n, v))/max(length(n)*length(v), 1e-4), 0., 1.), y = clamp(u.y, 0., 1.); gl_FragColor = vec4(c, f*f*y*y*.17); }' });
    for (const [x, z, R, k] of [[0, 0, 13, 1], [-34, -30, 9, 0], [34, -30, 9, 0], [-34, 40, 9, 0], [34, 40, 9, 0]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(2.2, R, 52, 28, 1, true).translate(0, 26, 0), mat); m.position.set(x, 0.1, z); m.renderOrder = 3; void k; this.group.add(m); (this.rays = this.rays || []).push(m); }
  },
  // 金属に映りこむ、明かりのある部屋
  studio() {
    const sc = new THREE.Scene(), box = (w, h, d, x, y, z, c, k = 1, side = THREE.FrontSide) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(k), side })); m.position.set(x, y, z); sc.add(m); };
    box(130, 62, 170, 0, 26, 0, '#24272b', 1, THREE.BackSide); box(128, 1, 168, 0, -4, 0, '#3a3835'); for (const x of [-30, 30]) box(9, 1, 150, x, 54, 0, '#fff0d8', 9); box(90, 34, 1, 0, 20, -83, '#3c4c60', 1.4); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) box(1, 26, 3, s * 63, 20, -60 + i * 30, '#dfe6ee', 2.6); box(40, 12, 1, -20, 34, 82, '#ffe0b8', 5);
    const pm = new THREE.PMREMGenerator(renderer), en = this.keep(pm.fromScene(sc, 0.025)); pm.dispose(); scene.environment = en.texture; scene.environmentIntensity = 0.85; sc.traverse((o) => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
  },
});
