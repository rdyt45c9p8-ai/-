'use strict';
/* 見た目の土台: 塗装、セル画シェーダー、輪郭線、機体メッシュの組み立て */
{
  THREE.ColorManagement.enabled = false;
  const R = AK.ROLE;

  /* ---- 塗装 ---- 役割ごとの色 */
  const base = { main: '#8c969f', sub: '#5d6771', accent: '#d09a3a', metal: '#3b4249', glass: '#39505f', light: '#b7c0c7', glow: '#7be9f5', war: '#a9b2b9', hull: '#a33a37', dark: '#20252a' };
  const P = (o) => ({ ...base, ...o });
  AK.PAL = {
    std: P({}),
    steel: P({ main: '#98a3ad', sub: '#67727d' }),
    pale: P({ main: '#aab3ba', sub: '#78838c', accent: '#c65b3c' }),
    D13: P({ main: '#656b72', sub: '#474c53', accent: '#8f979f', light: '#8b9299', glass: '#1f6f80', glow: '#62eaf8', war: '#8d9297' }),
    D14: P({ main: '#767c80', sub: '#565b60', accent: '#d7a13b', light: '#9a9f9d', glow: '#ff5a5f', war: '#9a9fa3' }),
    D15: P({ main: '#d8dadb', sub: '#586470', accent: '#d6aa52', light: '#e6e8e8', glass: '#46525d', glow: '#6fd8ee', war: '#c9cccd' }),
    D16: P({ main: '#4e545b', sub: '#393e44', accent: '#b9383b', light: '#d9d4c6', glass: '#24343f', glow: '#63d6f5', war: '#9aa1a7' }),
    D17: P({ main: '#444950', sub: '#33373d', accent: '#5a616a', light: '#6b727a', glass: '#2f9c78', glow: '#52f0b0' }),
    D18: P({ main: '#5f656c', sub: '#464b51', accent: '#a7573a' }),
    D19: P({ main: '#8b95a0', sub: '#646e79', accent: '#aab4be', glass: '#2c5a68' }),
    D20: P({ main: '#858f98', sub: '#5f6972', glass: '#2c5f6b' }),
    D21: P({ main: '#7f8993', sub: '#4d555e', accent: '#9aa4ad', glass: '#2c5f6b', glow: '#ff6a5a' }),
    D22: P({ main: '#8d98a2', sub: '#626d77', glass: '#2c5f6b' }),
    dark: P({ main: '#5d676f', sub: '#454e56', accent: '#7b868f' }),
    navy: P({ main: '#8a949d', sub: '#5f6a74', accent: '#d0813a', hull: '#9c3835' }),
    jet: P({ main: '#7c8389', sub: '#5b6268', accent: '#d8d65a', metal: '#2c3034', light: '#d5d9db', glow: '#62bcff', war: '#e0473a', hull: '#3b4046', dark: '#1d2125', glass: '#555d64' }),
    lead: P({ main: '#575b5f', sub: '#4b4843', accent: '#a9d8b8', metal: '#3b3733', light: '#d6d9d9', glow: '#55eef5', war: '#ff4a3a', hull: '#3f4346', dark: '#17191c', glass: '#1d4a55' }),
    carrier: P({ main: '#6f767d', sub: '#4b5259', accent: '#c4603c', metal: '#2e3338', light: '#cfd4d6', glow: '#6fd0ff', war: '#4b5157', hull: '#363c42', dark: '#1c2024', glass: '#f0bd3c' }),
    // 敵の色: 黒ずんだ赤
    enemy: P({ main: '#6b3d41', sub: '#3d2429', accent: '#ff8a3c', metal: '#2a1d21', glass: '#ff5138', light: '#8f5a58', glow: '#ff6a3a', war: '#7a4a48', hull: '#2b1a1f', dark: '#170e12' }),
    ace: P({ main: '#35303f', sub: '#231f2b', accent: '#f0c14a', metal: '#1c1a22', glass: '#ffb03a', light: '#5b5368', glow: '#ffc24a', war: '#55506a', hull: '#57203a', dark: '#111016' }),
    boss: P({ main: '#54393d', sub: '#33242a', accent: '#ff7436', metal: '#241a1e', glass: '#ff5138', light: '#7c5451', glow: '#ff5a32', war: '#6d4644', hull: '#7d1f26', dark: '#130c10' }),
    range: P({ main: '#f4f1ea', sub: '#8b959d', accent: '#d8452f', metal: '#4a545c', light: '#ffffff', glow: '#ffd24a', dark: '#2b3238', glass: '#ffd24a' }),
    ground: P({ main: '#7a5548', sub: '#4d3833', accent: '#ffb13c', glass: '#ff5138', glow: '#ff6a3a' }),
  };
  // 購入できる塗装。null は図面どおりの色
  AK.PAINTS = [
    { id: 'base', name: '図面どおり', c: null },
    { id: 'red', name: 'レッド', c: { main: '#b43a3c', sub: '#6d2a30', accent: '#f0e6d2', light: '#e6ddcb' } },
    { id: 'blue', name: 'ブルー', c: { main: '#3a68a8', sub: '#27436d', accent: '#f2c14b', light: '#d5dfea' } },
    { id: 'white', name: 'ホワイト', c: { main: '#e4e6e4', sub: '#9aa4ab', accent: '#c6433f', light: '#f6f6f2' } },
    { id: 'black', name: 'ブラック', c: { main: '#33373e', sub: '#1f2227', accent: '#d8a63f', light: '#5a616b' } },
    { id: 'sand', name: 'サンド', c: { main: '#c0a574', sub: '#8a7350', accent: '#7c3f2c', light: '#ddcaa0' } },
    { id: 'forest', name: 'フォレスト', c: { main: '#5d7450', sub: '#3d4d36', accent: '#dcc06a', light: '#9fae8a' } },
    { id: 'violet', name: 'バイオレット', c: { main: '#67508f', sub: '#42345f', accent: '#f29bb4', light: '#b9a8d8' } },
    { id: 'gold', name: 'ゴールド', c: { main: '#c99a35', sub: '#7f5d1f', accent: '#fff2c4', light: '#f1d98a' } },
  ];
  const palOf = (spec, side, paint) => {
    if (side === 'enemy' || side === 'ace' || side === 'boss' || side === 'ground' || side === 'range') return [side, AK.PAL[side]];
    const key = spec.pal || 'std', p = AK.PAINTS.find(q => q.id === paint);
    return p && p.c ? [key + '/' + paint, { ...AK.PAL[key], ...p.c }] : [key, AK.PAL[key]];
  };
  AK.palOf = palOf;

  /* ---- 装甲パネルの模様(1枚を全機で共有) ---- */
  function panelTexture() {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), rnd = AK.rng(77);
    g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
    const cells = [];
    const split = (x, y, w, h, d) => {
      if (d <= 0 || (w < 70 && h < 70) || (d < 3 && rnd() < .2)) { cells.push([x, y, w, h]); return; }
      if (w > h ? true : rnd() < .25) { const k = Math.round(w * (.3 + rnd() * .4) / 8) * 8; split(x, y, k, h, d - 1); split(x + k, y, w - k, h, d - 1); }
      else { const k = Math.round(h * (.3 + rnd() * .4) / 8) * 8; split(x, y, w, k, d - 1); split(x, y + k, w, h - k, d - 1); }
    };
    split(0, 0, S, S, 6);
    for (const [x, y, w, h] of cells) { const v = 236 + Math.floor(rnd() * 20); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, w, h); }
    g.strokeStyle = 'rgba(20,26,32,.62)'; g.lineWidth = 2.6; g.lineJoin = 'round';
    for (const [x, y, w, h] of cells) {
      const k = Math.min(w, h) * .22; g.beginPath();
      if (rnd() < .4 && w > 40 && h > 40) { g.moveTo(x, y); g.lineTo(x + w - k, y); g.lineTo(x + w, y + k); g.lineTo(x + w, y + h); } else { g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h); }
      g.stroke();
      if (rnd() < .34 && w > 54 && h > 40) { const iw = w * .5, ih = h * .46, ix = x + w * .25, iy = y + h * .27; g.lineWidth = 1.8; g.strokeStyle = 'rgba(20,26,32,.42)'; g.strokeRect(ix, iy, iw, ih); g.fillStyle = 'rgba(20,26,32,.07)'; g.fillRect(ix, iy, iw, ih); g.lineWidth = 2.6; g.strokeStyle = 'rgba(20,26,32,.62)'; }
      if (rnd() < .2 && w > 40) { g.fillStyle = 'rgba(20,26,32,.5)'; for (let i = 0; i < 4; i++) g.fillRect(x + w * .3 + i * 8, y + h * .3, 4, Math.min(26, h * .4)); }
      g.fillStyle = 'rgba(20,26,32,.4)'; for (const [dx, dy] of [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7]]) if (w > 44 && h > 44) { g.beginPath(); g.arc(x + dx, y + dy, 1.7, 0, 7); g.fill(); }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  }

  /* ---- 全体で共有する光と霧 ---- */
  const U = AK.U = {
    uSun: { value: new THREE.Vector3(-.45, .8, .35).normalize() },
    uSunC: { value: new THREE.Color('#fff6e8') },
    uSky: { value: new THREE.Color('#aab6c0') },
    uGnd: { value: new THREE.Color('#6d747a') },
    uFogC: { value: new THREE.Color('#dfe6ea') },
    uFog: { value: new THREE.Vector2(1e5, 2e5) },
    uKey: { value: new THREE.Vector3(-.45, .8, .35).normalize() }, uKeyC: { value: new THREE.Color('#fff6e8') }, uFilU: { value: new THREE.Color('#aab6c0') }, uFilD: { value: new THREE.Color('#6d747a') },   // 機体専用の光(逆光でもつぶれないように)
    uInk: { value: new THREE.Color('#15191d') },
    uPx: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uPanel: { value: null },
  };

  const VS = `
    attribute vec3 color; attribute float aPan; varying vec3 vC; varying vec3 vN; varying vec3 vP; varying vec3 vON; varying float vPan; varying vec3 vW; varying float vD;
    void main(){ vC=color; vPan=aPan; vP=position; vON=normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vec4 m=viewMatrix*w; vD=-m.z; gl_Position=projectionMatrix*m; }`;
  const FS = `
    precision highp float;
    uniform vec3 uKey,uKeyC,uFilU,uFilD,uFogC,uPaper,uInk; uniform vec2 uFog; uniform sampler2D uPanel; uniform float uReveal,uFlash,uAlpha,uPanK,uTime; uniform vec3 uTint;
    varying vec3 vC,vN,vP,vON,vW; varying float vPan,vD;
    void main(){
      vec3 n=normalize(vN), v=normalize(cameraPosition-vW);
      float d=dot(n,uKey);
      float lit=smoothstep(-.06,.02,d)*.30+smoothstep(.38,.46,d)*.20+smoothstep(.74,.80,d)*.10;
      vec3 an=abs(vON); vec2 uv= an.y>an.x&&an.y>an.z? vP.xz : (an.x>an.z? vP.zy : vP.xy);
      vec3 p=texture2D(uPanel,uv*uPanK).rgb;
      vec3 c=vC*mix(vec3(1.),p,vPan);
      vec3 amb=mix(uFilD,uFilU,n.y*.5+.5);
      vec3 col=c*(amb+uKeyC*lit);
      vec3 h=normalize(uKey+v); col+=uKeyC*smoothstep(.962,.975,dot(n,h))*.16*(1.-vPan*.4);
      float rim=pow(1.-max(dot(n,v),0.),3.); col+=uFilU*rim*.22;
      // 設計図 → 実機 の塗り変わり(uRevealより前方だけ色がつく)
      float edge=vP.z-uReveal; float paper=step(0.,edge);
      vec3 bp=uPaper*(.90+.10*smoothstep(-.3,.6,d)); bp=mix(bp,uInk,.10*(1.-p.r)*vPan*6.);
      col=mix(col,bp,paper);
      if(uReveal>-50.&&uReveal<50.) col=mix(col,uTint,smoothstep(.12,0.,abs(edge))*.9);
      col=mix(col,vec3(1.),uFlash);
      col=mix(col,uFogC,smoothstep(uFog.x,uFog.y,vD));
      if(uAlpha<1.){ vec2 q=floor(mod(gl_FragCoord.xy,4.)); float t=fract((q.x*4.+q.y*7.+q.x*q.y*3.)/16.); if(t>uAlpha) discard; col=mix(vec3(.55,.9,1.),col,.55);}      
      gl_FragColor=vec4(col,1.);
    }`;
  const OVS = `
    attribute vec3 aSm; uniform float uW; uniform vec2 uPx; varying float vD; varying vec3 vP;
    void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vD=-m.z; vec4 p=projectionMatrix*m; vec3 n=normalize(normalMatrix*aSm); vec2 e=n.xy/max(length(n.xy),.0001);
      p.xy+=e*uW*uPx*p.w*length(n.xy); p.z+=.0004*p.w; gl_Position=p; }`;
  const OFS = `
    precision highp float; uniform vec3 uInk,uFogC; uniform vec2 uFog; uniform float uAlpha; varying float vD;
    void main(){ if(uAlpha<1.){ vec2 q=floor(mod(gl_FragCoord.xy,4.)); float t=fract((q.x*4.+q.y*7.+q.x*q.y*3.)/16.); if(t>uAlpha) discard; } gl_FragColor=vec4(mix(uInk,uFogC,smoothstep(uFog.x,uFog.y,vD)),1.); }`;
  const LVS = `varying float vD; uniform float uLz; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vD=-m.z; gl_Position=projectionMatrix*m; gl_Position.z-=uLz*gl_Position.w; }`;
  const LFS = `precision highp float; uniform vec3 uInk; uniform float uA,uFar; varying float vD; void main(){ float a=uA*(1.-smoothstep(uFar*.5,uFar,vD)); if(a<.02) discard; gl_FragColor=vec4(uInk,a); }`;

  let mats = null;
  function materials() {
    if (mats) return mats;
    U.uPanel.value = panelTexture();
    const share = (own, keys) => { const o = { ...own }; for (const k of keys) o[k] = U[k]; return o; };
    mats = {
      body: () => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: share({ uPaper: { value: new THREE.Color('#f4f6f6') }, uReveal: { value: 99 }, uFlash: { value: 0 }, uAlpha: { value: 1 }, uPanK: { value: .42 }, uTint: { value: new THREE.Color('#c0392f') } }, ['uKey', 'uKeyC', 'uFilU', 'uFilD', 'uFogC', 'uFog', 'uPanel', 'uInk', 'uTime']) }),
      line: () => new THREE.ShaderMaterial({ vertexShader: OVS, fragmentShader: OFS, side: THREE.BackSide, uniforms: share({ uW: { value: 2.2 }, uAlpha: { value: 1 } }, ['uInk', 'uFogC', 'uFog', 'uPx']) }),
      edge: () => new THREE.ShaderMaterial({ vertexShader: LVS, fragmentShader: LFS, transparent: true, depthWrite: false, uniforms: share({ uA: { value: .62 }, uFar: { value: 400 }, uLz: { value: .0003 } }, ['uInk']) }),
    };
    return mats;
  }
  AK.materials = materials;
  AK.shareU = (own, keys) => { const o = { ...own }; for (const k of keys) o[k] = U[k]; return o; };

  /* ---- 形データ → メッシュ ---- */
  const panelRoles = new Set([R.main, R.sub, R.light, R.hull, R.accent]);
  const geoCache = new Map(), colCache = new Map();

  function toGeo(pos, rol, flat) {
    const n = pos.length / 9, P2 = new Float32Array(pos), N = new Float32Array(pos.length), A = new Float32Array(pos.length / 3);
    const sm = new Map(), key = i => `${Math.round(P2[i] * 400)},${Math.round(P2[i + 1] * 400)},${Math.round(P2[i + 2] * 400)}`;
    for (let t = 0; t < n; t++) {
      const i = t * 9, ax = P2[i + 3] - P2[i], ay = P2[i + 4] - P2[i + 1], az = P2[i + 5] - P2[i + 2], bx = P2[i + 6] - P2[i], by = P2[i + 7] - P2[i + 1], bz = P2[i + 8] - P2[i + 2];
      let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      for (let k = 0; k < 3; k++) { N[i + k * 3] = x; N[i + k * 3 + 1] = y; N[i + k * 3 + 2] = z; A[t * 3 + k] = !flat && panelRoles.has(rol[t]) ? 1 : 0; const q = key(i + k * 3); let s = sm.get(q); if (!s) sm.set(q, s = []); if (!s.some(w => w[0] * x + w[1] * y + w[2] * z > .98)) s.push([x, y, z]); }
    }
    const S = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) { const s = sm.get(key(i)); let x = 0, y = 0, z = 0; for (const w of s) { x += w[0]; y += w[1]; z += w[2]; } const l = Math.hypot(x, y, z) || 1; S[i] = x / l; S[i + 1] = y / l; S[i + 2] = z / l; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P2, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aSm', new THREE.BufferAttribute(S, 3)); g.setAttribute('aPan', new THREE.BufferAttribute(A, 1));
    return g;
  }
  function colors(rol, pal) {
    const a = new Float32Array(rol.length * 9), names = Object.keys(R), tab = []; names.forEach(k => { tab[R[k]] = new THREE.Color(pal[k]); });
    for (let t = 0; t < rol.length; t++) { const c = tab[rol[t]]; for (let k = 0; k < 3; k++) { a[t * 9 + k * 3] = c.r; a[t * 9 + k * 3 + 1] = c.g; a[t * 9 + k * 3 + 2] = c.b; } }
    return new THREE.BufferAttribute(a, 3);
  }

  /* 形を作り、大きさ(スタッド)にそろえる */
  function shapeOf(id, fn, size) {
    if (geoCache.has(id)) return geoCache.get(id);
    const b = new AK.Builder(); fn(b);
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    const scan = (pos, off) => { for (let i = 0; i < pos.length; i++) { const v = pos[i] + (off ? off[i % 3] : 0); if (v < lo[i % 3]) lo[i % 3] = v; if (v > hi[i % 3]) hi[i % 3] = v; } };
    scan(b.pos); for (const s of b.spins) { const q = s.quat, v = new THREE.Vector3(); for (let i = 0; i < s.pos.length; i += 3) { v.set(s.pos[i], s.pos[i + 1], s.pos[i + 2]).applyQuaternion(q); scan([v.x + s.pivot[0], v.y + s.pivot[1], v.z + s.pivot[2]]); } }
    const k = size / Math.max(hi[0] - lo[0], hi[2] - lo[2]), cy = (lo[1] + hi[1]) / 2, cz = (lo[2] + hi[2]) / 2;
    const fix = (p, c = true) => { for (let i = 0; i < p.length; i += 3) { p[i] *= k; p[i + 1] = (p[i + 1] - (c ? cy : 0)) * k; p[i + 2] = (p[i + 2] - (c ? cz : 0)) * k; } return p; };
    const out = {
      id, size, k, cy, cz, ink: b.ink.rol.length ? { geo: toGeo(fix(b.ink.pos), b.ink.rol, true), rol: b.ink.rol } : null, tris: b.rol.length, rol: b.rol, body: toGeo(fix(b.pos), b.rol), glow: null, edges: null,
      dim: [(hi[0] - lo[0]) * k, (hi[1] - lo[1]) * k, (hi[2] - lo[2]) * k],
      eng: b.eng.map(e => ({ p: new THREE.Vector3(e[0] * k, (e[1] - cy) * k, (e[2] - cz) * k), r: e[3] * k, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(e[4], e[5], e[6])), main: e[6] > .6 })),
      guns: b.guns.map(e => new THREE.Vector3(e[0] * k, (e[1] - cy) * k, (e[2] - cz) * k)),
      tips: b.tips.map(e => new THREE.Vector3(e[0] * k, (e[1] - cy) * k, (e[2] - cz) * k)),
      spins: b.spins.map(s => ({ geo: toGeo(fix(s.pos, false), s.rol), rol: s.rol, pivot: [s.pivot[0] * k, (s.pivot[1] - cy) * k, (s.pivot[2] - cz) * k], quat: s.quat, axis: s.axis, speed: s.speed })),
    };
    if (b.glow.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fix(b.glow)), 3)); out.glow = g; }
    geoCache.set(id, out); return out;
  }
  AK.shapeOf = shapeOf;

  function bodyGeo(shape, key, pal, part, rol) {
    const ck = shape.id + '|' + part + '|' + key;
    if (colCache.has(ck)) return colCache.get(ck);
    const src = part === 'b' ? shape.body : part === 'i' ? shape.ink.geo : shape.spins[part].geo, g = new THREE.BufferGeometry();
    for (const a of ['position', 'normal', 'aSm', 'aPan']) g.setAttribute(a, src.getAttribute(a));
    g.setAttribute('color', colors(rol, pal)); g.boundingSphere = src.boundingSphere || (src.computeBoundingSphere(), src.boundingSphere);
    colCache.set(ck, g); return g;
  }
  const glowMats = new Map();
  const glowMat = c => { if (!glowMats.has(c)) glowMats.set(c, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: false })); return glowMats.get(c); };

  /* 機体1機ぶんの Group を作る。
     side: 'own' | 'enemy' | 'ace' | 'boss'、edges: 稜線を描くか */
  AK.makeCraft = function (id, o = {}) {
    const spec = AK.byId[id], sh = shapeOf(id, AK.BUILD[id], spec.size), [key, pal] = palOf(spec, o.side, o.paint), m = materials();
    const g = build(sh, key, pal, m, o); if (spec.ship && o.deck) AK.dressDeck(g, o); return g;
  };
  function build(sh, key, pal, m, o) {
    const g = new THREE.Group(), body = m.body(), line = m.line();
    if (o.panK) body.uniforms.uPanK.value = o.panK;
    const mb = new THREE.Mesh(bodyGeo(sh, key, pal, 'b', sh.rol), body); g.add(mb);
    let ml = null; if (o.outline !== false) { ml = new THREE.Mesh(mb.geometry, line); ml.renderOrder = -1; g.add(ml); }
    if (sh.ink) g.add(new THREE.Mesh(bodyGeo(sh, key, pal, 'i', sh.ink.rol), body));
    let gl = null; if (sh.glow) { gl = new THREE.Mesh(sh.glow, glowMat(pal.glow)); g.add(gl); }
    let ed = null;
    if (o.edges) { if (!sh.edges) sh.edges = new THREE.EdgesGeometry(sh.body, 24); ed = new THREE.LineSegments(sh.edges, m.edge()); g.add(ed); }
    const spins = sh.spins.map((s, i) => {
      const piv = new THREE.Group(); piv.position.set(...s.pivot); piv.quaternion.copy(s.quat);
      const r = new THREE.Mesh(bodyGeo(sh, key, pal, i, s.rol), body); piv.add(r); if (o.outline !== false) r.add(new THREE.Mesh(r.geometry, line)); g.add(piv);
      return { r, axis: s.axis, speed: s.speed };
    });
    g.userData = { sh, body, line, edge: ed, glow: gl, spins, pal, spin(dt) { for (const s of spins) s.r.rotation[s.axis] += s.speed * dt; }, set(k, v) { body.uniforms[k].value = v; if (k === 'uAlpha') line.uniforms.uAlpha.value = v; } };
    return g;
  }

  /* 影: 機体を床にぺたんと投影した1色のメッシュ */
  AK.makeShadow = function (group, color, y = 0) {
    const L = U.uSun.value, mtx = new THREE.Matrix4().set(1, -L.x / L.y, 0, y * L.x / L.y, 0, 0, 0, y, 0, -L.z / L.y, 1, y * L.z / L.y, 0, 0, 0, 1);
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false }), ms = [];
    group.updateMatrixWorld(true);
    group.traverse(o => { if (o.isMesh && o.material === group.userData.body) { const s = new THREE.Mesh(o.geometry, mat); s.matrixAutoUpdate = false; s.frustumCulled = false; ms.push([o, s]); } });
    const g = new THREE.Group(); ms.forEach(q => g.add(q[1]));
    g.userData.update = () => { for (const [o, s] of ms) { s.matrix.multiplyMatrices(mtx, o.matrixWorld); s.matrixWorldNeedsUpdate = true; } };
    g.userData.update(); return g;
  };

  /* ---- 格納ポッド ---- 図面では全機にポッドがついている */
  const PODS = {
    std(b) { b.box(2.6, 2.4, 4, 0, 0, 0, 'main', .3); b.box(1.9, .1, 2.4, 0, 1.22, 0, 'sub', .2); b.box(1.5, 1.3, .1, 0, 0, -2.02, 'sub', .25); b.cyl(.4, .4, .1, 0, 0, -2.08, 'glow', 8); b.sym(() => b.box(.08, 1, 2.6, 1.31, 0, 0, 'sub', .2)); b.box(2.66, 2.46, .25, 0, 0, 1.3, 'sub', .3); },
    armor(b) { b.box(3.4, 2.9, 5.4, 0, 0, 0, 'main', .34); for (const z of [-2, 2]) { b.box(3.66, 3.16, .9, 0, 0, z, 'sub', .34); for (const x of [-1, 1]) b.box(.7, .3, 1.1, x, 1.62, z, 'main', .2); } b.box(2.5, 2, .2, 0, 0, -2.75, 'main', .3); b.box(1.7, .2, .1, 0, .2, -2.88, 'sub', 0); b.sym(() => { b.box(.1, .9, .18, 1.72, .1, -1.1, 'glow', 0); b.box(.1, .9, .18, 1.72, .1, 1.1, 'glow', 0); }); b.box(.9, .1, .2, 0, 1.5, 0, 'glow', 0); },
    rack(b) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { b.cyl(.44, .44, 5, (i - 1) * .96, (j - 1) * .96, 0, 'main', 10); b.cyl(.3, .3, .06, (i - 1) * .96, (j - 1) * .96, -2.72, 'dark', 10); } for (const z of [-2.4, 2.4]) b.box(3.3, 3.3, .5, 0, 0, z, 'sub', .22); },
    dome(b) { b.loft([[-3, 1.4, .8], [-2.3, 2.3, 1.2], [1.9, 2.3, 1.2], [3, 1.5, .8]], 'light', { prof: 'oct', c: .4 }); b.rev([[.8, 0], [.8, .25], [.6, .5], [.001, .55]], 0, 1.18, .3, 'light', 12); b.cyl(.55, .55, .1, 0, 0, -3.04, 'dark', 10); b.cyl(.36, .36, .1, 0, 0, -3.1, 'glow', 10); b.sym(() => b.box(.08, .6, .9, 1.17, .1, -.9, 'sub', .2)); },
    quad(b) { b.box(3, 3, 5, 0, 0, 0, 'light', .3); for (const z of [-1.5, 1.5]) b.sym(() => { b.box(1.5, 1.5, 2, .95, .9, z, 'main', .24); b.box(1.5, 1.5, 2, .95, -.9, z, 'main', .24); }); b.sym(() => { for (const y of [.85, -.85]) { b.cyl(.62, .58, .6, .95, y, -2.7, 'sub', 8); b.cyl(.4, .4, .1, .95, y, -3, 'dark', 8); } b.box(.06, .2, 1.4, 1.72, .4, -1.5, 'accent', 0); }); b.box(1, 1, .3, 0, 0, -2.72, 'light', .2); b.box(.5, .2, .1, 0, 1, -2.6, 'accent', 0); },
    gem(b) { b.loft([[-3, .9, .3, .5], [-1.9, 2.2, .9, .7], [1, 2.8, 1.2, .8], [3, 1.2, .4, .4]], 'main', { prof: 'hex', a: .5 }); b.box(.4, .3, .12, 0, -.05, -3.02, 'glow', .2); },
    port4(b) { b.box(3, 2.8, 4.6, 0, 0, 0, 'main', .28); for (const z of [-1.5, 1.5]) b.box(3.2, 3, .5, 0, 0, z, 'sub', .28); b.sym(() => { for (const y of [.62, -.62]) { b.cyl(.56, .56, .3, .68, y, -2.35, 'sub', 12); b.cyl(.38, .38, .06, .68, y, -2.52, 'dark', 12); b.cyl(.14, .14, .08, .68, y, -2.55, 'accent', 8); } }); },
    crate(b) { b.box(3, 2.6, 4.4, 0, 0, 0, 'main', .22); for (const x of [-.95, .95]) b.box(.7, 2.8, 4.5, x, 0, 0, 'sub', .2); b.box(3.1, .8, 1.2, 0, 1, 0, 'main', .2); b.box(.9, .5, .2, 0, .6, -2.3, 'light', .2); b.lamp(0, -.3, -2.26, .8, .14, .1); },
    shelter(b) { b.box(2.8, 2.6, 4.8, 0, 0, 0, 'light', .12); b.rev([[.5, 0], [.5, .15], [.3, .35], [.001, .4]], .4, 1.3, -1.2, 'main', 10); b.ant(-.8, 1.3, 1, 1.8, .2); b.ant(-.8, 1.3, 1.5, 1.4, .2); b.box(.06, 1.4, .8, 1.42, -.2, 1, 'sub', .1); b.sym(() => b.box(.06, .6, .7, 1.42, .4, -1.1, 'dark', .1)); b.box(1.6, 1.2, .08, 0, 0, -2.42, 'sub', .15); b.box(.3, .3, .1, .4, .2, -2.48, 'glow', .2); },
    frame(b) { for (const x of [-1.4, 1.4]) for (const y of [-1.3, 1.3]) b.box(.4, .4, 5, x, y, 0, 'main', .15); for (const z of [-2.5, 0, 2.5]) for (const y of [-1.3, 1.3]) b.box(3, .36, .36, 0, y, z, 'sub', .15); for (const z of [-2.5, 2.5]) for (const x of [-1.4, 1.4]) { b.box(.44, 3, .44, x, 0, z, 'sub', .15); b.box(.7, .7, .7, x, 1.3, z, 'main', .2); b.box(.7, .7, .7, x, -1.3, z, 'main', .2); } b.box(2.4, .1, 4.6, 0, -1.2, 0, 'sub', 0); },
    ribs(b) { b.box(2.4, 2.4, 4.8, 0, 0, 0, 'dark', .3); for (let i = 0; i < 5; i++) { b.box(3, 3, .66, 0, 0, -2.1 + i * 1.05, 'main', .3); b.sym(() => b.box(.1, .3, .3, 1.5, -.7, -2.1 + i * 1.05, 'accent', .2)); } },
    vls(b) { b.box(2.8, 2.7, 5, 0, 0, 0, 'main', .08); for (let i = 0; i < 7; i++) b.box(2.9, .1, .3, 0, 1.36, -2.1 + i * .7, 'sub', 0); b.sym(() => { for (let i = 0; i < 6; i++) { b.box(.1, 1.9, .5, 1.4, 0, -1.9 + i * .76, i % 2 ? 'light' : 'dark', .1); b.box(.12, .3, .3, 1.42, .6, -1.9 + i * .76, 'accent', 0); } }); b.box(2.2, 2.1, .1, 0, 0, -2.52, 'sub', .1); },
    hangar(b) { b.box(3.8, .4, 5, 0, 1.5, 0, 'main', .2); b.box(3.8, .4, 5, 0, -1.5, 0, 'main', .2); b.sym(() => { b.box(.5, 3.2, 5, 1.7, 0, 0, 'main', .2); b.box(.1, 1.2, .8, 1.98, 0, 1.4, 'sub', .1); }); b.box(3, 2.6, .3, 0, 0, 2.3, 'dark', 0); b.box(2.8, .14, 2.4, 0, -1.45, -3.4, 'sub', 0); b.box(2.4, .08, .2, 0, -1.34, -2.8, 'accent', 0); b.lamp(0, 1.2, -2.4, 2, .1, .1); },
  };
  AK.podShape = kind => shapeOf('pod-' + kind, PODS[kind] || PODS.std, 1);
  AK.makePod = function (spec, o = {}) {
    const sh = AK.podShape(spec.pod || 'std'), [key, pal] = palOf(spec, o.side, o.paint), g = build(sh, key, pal, materials(), { edges: true, panK: 1.1, ...o });
    return g;
  };

  /* ---- サムネイル ---- 図面の並びと同じ斜め見下ろし */
  let tr = null;
  AK.thumb = function (id, o = {}) {
    const W = o.w ?? 264, H = o.h ?? 176;
    if (!tr) { const c = document.createElement('canvas'); tr = { r: new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true }), s: new THREE.Scene(), c: new THREE.PerspectiveCamera(20, 1.5, .1, 100) }; tr.r.outputColorSpace = THREE.LinearSRGBColorSpace; tr.r.setPixelRatio(1); }
    const { r, s, c } = tr; r.setSize(W, H, false); c.aspect = W / H; c.updateProjectionMatrix();
    const g = AK.makeCraft(id, { edges: true, deck: true, ...o }), sh = g.userData.sh; g.userData.set('uReveal', o.blueprint ? -99 : 99);
    g.userData.line.uniforms.uW.value = AK.byId[id].ship ? 1.1 : 1.6; if (g.userData.edge) g.userData.edge.material.uniforms.uA.value = .5;
    s.add(g); g.rotation.y = -.96 + Math.PI; AK.fitCamera(c, g, sh, new THREE.Vector3(0, .52, 1), W / H, 1.07);
    const keep = [U.uFog.value.x, U.uFog.value.y, U.uPx.value.x, U.uPx.value.y, U.uSun.value.clone(), U.uKeyC.value.clone(), U.uFilU.value.clone(), U.uFilD.value.clone(), U.uKey.value.clone()];
    AK.studioLight(); U.uPx.value.set(2 / W, 2 / H); r.setClearColor(0, 0); r.render(s, c);
    U.uFog.value.set(keep[0], keep[1]); U.uPx.value.set(keep[2], keep[3]); U.uSun.value.copy(keep[4]); U.uKeyC.value.copy(keep[5]); U.uFilU.value.copy(keep[6]); U.uFilD.value.copy(keep[7]); U.uKey.value.copy(keep[8]);
    s.remove(g); if (tr.keep) { g.userData.body.dispose(); g.userData.line.dispose(); if (g.userData.edge) g.userData.edge.material.dispose(); } else tr.keep = g; return tr.r.domElement;
  };
  AK.studioLight = function () { U.uSun.value.set(-.5, .78, .42).normalize(); U.uKey.value.copy(U.uSun.value); U.uKeyC.value.set('#fffaf0'); U.uFilU.value.set('#b4bec6'); U.uFilD.value.set('#7d868d'); U.uFog.value.set(1e5, 2e5); U.uInk.value.set('#15191d'); };

  /* 画面にぴったり入る位置へカメラを置く */
  AK.fitCamera = function (cam, g, sh, dir, aspect, pad = 1.1) {
    g.updateMatrixWorld(true);
    const a = sh.body.getAttribute('position').array, step = Math.max(1, Math.floor(a.length / 3 / 900)) * 3, pts = [];
    for (let i = 0; i < a.length; i += step) pts.push(new THREE.Vector3(a[i], a[i + 1], a[i + 2]).applyMatrix4(g.matrixWorld));
    for (const s of sh.spins) for (const q of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { s.geo.boundingSphere || s.geo.computeBoundingSphere(); const r = s.geo.boundingSphere.radius; pts.push(new THREE.Vector3(...q).multiplyScalar(r).setComponent(s.axis === 'z' ? 2 : 1, 0).applyQuaternion(s.quat).add(new THREE.Vector3(...s.pivot)).applyMatrix4(g.matrixWorld)); }
    const D = dir.clone().normalize(), c = g.getWorldPosition(new THREE.Vector3()); cam.position.copy(c).addScaledVector(D, 10); cam.lookAt(c); cam.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(cam.matrixWorld).invert(), t = Math.tan(cam.fov * Math.PI / 360);
    for (const p of pts) p.applyMatrix4(inv);
    let cx = 0, cy = 0, need = 0;
    for (let it = 0; it < 4; it++) {       // 画面上の上下左右が同じ余白になるように中心を寄せる
      need = 0; for (const p of pts) need = Math.max(need, Math.abs(p.y - cy) / t + p.z + 10, Math.abs(p.x - cx) / (t * aspect) + p.z + 10);
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { const w = need - p.z - 10, X = (p.x - cx) / w, Y = (p.y - cy) / w; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      cx += (x0 + x1) / 2 * need; cy += (y0 + y1) / 2 * need;
    }
    const e = cam.matrixWorld.elements, at = c.clone().addScaledVector(new THREE.Vector3(e[0], e[1], e[2]), cx).addScaledVector(new THREE.Vector3(e[4], e[5], e[6]), cy);
    cam.position.copy(at).addScaledVector(D, need * pad); cam.lookAt(at); cam.updateMatrixWorld(true); return { dist: need * pad, at };
  };
}
