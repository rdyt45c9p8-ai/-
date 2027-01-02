'use strict';
/* 戦場。1スタッド = 6m として機体を拡大して飛ばす */
{
  const C = h => new THREE.Color(h), U = AK.U, clamp = AK.clamp;
  AK.MAPR = 2300;                    // 行動できる半径
  AK.MAPS = {
    isles: { name: '群島', sky: ['#2b78bd', '#8cc8e4', '#dff1f1'], fog: '#cfe9ee', fogR: [900, 3900], sun: [-.5, .62, -.6], sunC: '#fff4dc', amb: ['#a8bfcc', '#7e9391'], sea: ['#12688f', '#3fb3b7', '#e9fbf7'], land: ['#ecdca8', '#86ad5c', '#5f8b50', '#8f877a', '#b7b0a2'], cloud: '#ffffff', shade: '#b9d3e2', ink: '#16323f' },
    canyon: { name: '赤土の峡谷', sky: ['#3f7ea6', '#e9c493', '#fbe3b8'], fog: '#f3cf9f', fogR: [800, 3700], sun: [-.62, .42, -.55], sunC: '#ffdfae', amb: ['#c0a79a', '#8c5d4b'], land: ['#d9884e', '#c96a3c', '#a84e31', '#e0a465', '#f0c489'], cloud: '#fff1da', shade: '#e3a985', ink: '#3a1a14' },
    snow: { name: '雪山', sky: ['#5d93bd', '#b6d3e2', '#f2f7f8'], fog: '#e2edf2', fogR: [800, 3500], sun: [.5, .6, -.5], sunC: '#fffaf0', amb: ['#b6c6d4', '#8d9dad'], land: ['#cfdde6', '#e9f1f5', '#f8fbfc', '#77879a', '#5d6c7e'], cloud: '#ffffff', shade: '#c3d4e2', ink: '#1e2c3a' },
    city: { name: '夜の都市', sky: ['#10142f', '#3b2f63', '#b0567a'], fog: '#3a2d57', fogR: [700, 3300], sun: [.4, .55, -.6], sunC: '#a9b8f0', amb: ['#69709f', '#43406a'], land: ['#20243f', '#272c4b', '#191d34', '#343a60', '#434a78'], cloud: '#6a5a92', shade: '#3d3468', ink: '#080a18' },
    cloud: { name: '雲海', sky: ['#2f4f95', '#e59a86', '#ffdca6'], fog: '#f6c7a0', fogR: [900, 4200], sun: [-.3, .32, -.85], sunC: '#ffe0b0', amb: ['#b7a7bf', '#a98a98'], land: ['#f7d7c4', '#fff0e0', '#ffffff', '#e0a7a4', '#c98a97'], cloud: '#fff4e4', shade: '#eab0a0', ink: '#33203a' },
    storm: { name: '嵐の海', sky: ['#1b2a34', '#4f6871', '#a9bab8'], fog: '#7f979b', fogR: [500, 2700], sun: [.3, .8, .3], sunC: '#c9d8dc', amb: ['#7f939b', '#4c5d64'], sea: ['#153742', '#2c606b', '#b9d2d2'], land: ['#6c736c', '#4f5f52', '#48524c', '#5c6468', '#7d868a'], cloud: '#8fa3a8', shade: '#556970', ink: '#0c1519' },
  };

  /* 値ノイズ */
  function noise(seed) {
    const r = AK.rng(seed), t = new Float32Array(65536); for (let i = 0; i < t.length; i++) t[i] = r();
    const g = (x, y) => t[((x & 255) << 8) | (y & 255)];
    const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); return (g(xi, yi) * (1 - fx) + g(xi + 1, yi) * fx) * (1 - fy) + (g(xi, yi + 1) * (1 - fx) + g(xi + 1, yi + 1) * fx) * fy; };
    return (x, y, o = 4) => { let a = .5, s = 0, k = 0; for (let i = 0; i < o; i++) { s += n(x, y) * a; k += a; a *= .5; x = x * 2.03 + 11.7; y = y * 2.03 + 5.3; } return s / k; };
  }

  const WVS = `attribute vec3 color; varying vec3 vC; varying vec3 vN; varying float vD; varying vec3 vW;
    void main(){ vC=color; vec4 p=vec4(position,1.); vec3 n=normal;
    #ifdef USE_INSTANCING
      p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
      #ifdef USE_INSTANCING_COLOR
        vC*=instanceColor;
      #endif
    #endif
    vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); vec4 m=viewMatrix*w; vD=-m.z; gl_Position=projectionMatrix*m; }`;
  const WFS = `precision highp float; uniform vec3 uSun,uSunC,uSky,uGnd,uFogC; uniform vec2 uFog; uniform float uWin; varying vec3 vC,vN,vW; varying float vD;
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    void main(){ vec3 n=normalize(vN); float d=dot(n,uSun); float lit=smoothstep(-.03,.05,d)*.34+smoothstep(.45,.53,d)*.24; vec3 c=vC*(mix(uGnd,uSky,n.y*.5+.5)+uSunC*lit);
      if(uWin>0. && abs(n.y)<.5){ vec2 q=vec2(abs(n.x)>.5?vW.z:vW.x,vW.y)/vec2(13.,11.); vec2 f=fract(q),i=floor(q); float on=step(.56,h(i+floor(vW.xz/90.))); float w=step(.24,f.x)*step(f.x,.78)*step(.3,f.y)*step(f.y,.72)*on; vec3 wc=mix(vec3(1.,.78,.42),vec3(.55,.86,1.),step(.72,h(i.yx+3.))); c=mix(c,wc,w*uWin*(1.-smoothstep(500.,1700.,vD)*.75)); }
      gl_FragColor=vec4(mix(c,uFogC,smoothstep(uFog.x,uFog.y,vD)),1.); }`;
  const worldMat = (win = 0) => new THREE.ShaderMaterial({ vertexShader: WVS, fragmentShader: WFS, uniforms: AK.shareU({ uWin: { value: win } }, ['uSun', 'uSunC', 'uSky', 'uGnd', 'uFogC', 'uFog']) });
  AK.worldMat = worldMat;
  function paint(geo, hex) { const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); const c = C(hex), n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
  AK.paintGeo = paint;
  AK.mergeGeo = function (gs) { let n = 0; gs.forEach(g => n += g.getAttribute('position').count); const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let p = 0; gs.forEach(g => { a.set(g.getAttribute(k).array, p); p += g.getAttribute(k).array.length; }); o.setAttribute(k, new THREE.BufferAttribute(a, 3)); } return o; };

  function cloudTex(main, shade) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), r = AK.rng(9);
    const blobs = []; for (let i = 0; i < 15; i++) { const t = i / 14; blobs.push([70 + t * 372, 158 - Math.sin(t * Math.PI) * 62 * (.6 + r() * .6), 30 + Math.sin(t * Math.PI) * 40 * (.6 + r() * .5)]); }
    const draw = (col, dx, dy, k) => { g.fillStyle = col; g.beginPath(); for (const [x, y, q] of blobs) { g.moveTo(x + dx + q * k, y + dy); g.arc(x + dx, y + dy, q * k, 0, 7); } g.fill(); };
    draw(shade, 0, 6, 1); g.globalCompositeOperation = 'source-atop'; draw(main, -7, -14, .97); g.globalCompositeOperation = 'destination-out';
    const gr = g.createLinearGradient(0, 168, 0, 214); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 160, 512, 96);
    const t = new THREE.CanvasTexture(c); return t;
  }

  AK.makeWorld = function (id, hi = true) {
    const m = AK.MAPS[id], g = new THREE.Group(), R2 = AK.MAPR, ns = noise(id.length * 131 + id.charCodeAt(0)), disposers = [];
    const sun = new THREE.Vector3(...m.sun).normalize();
    U.uSun.value.copy(sun); U.uSunC.value.set(m.sunC); U.uSky.value.set(m.amb[0]); U.uGnd.value.set(m.amb[1]); U.uFogC.value.set(m.fog); U.uFog.value.set(...m.fogR); U.uInk.value.set(m.ink);
    const W = C('#ffffff'); U.uKeyC.value.set(m.sunC).lerp(W, .45); U.uFilU.value.set(m.amb[0]).lerp(W, .28); U.uFilD.value.set(m.amb[1]).lerp(W, .2);

    /* 地形の高さ */
    const edge = (x, z) => { const d = Math.hypot(x, z); return AK.clamp((d - R2 * .96) / 900, 0, 1); };
    let base;
    if (id === 'isles') base = (x, z) => { const v = ns(x / 900 + 3, z / 900 + 8, 5); return (v - .53) * 820 * (v > .53 ? 1 : .5) - 4; };
    else if (id === 'storm') base = (x, z) => { const v = ns(x / 620 + 40, z / 620 + 2, 5); return v > .66 ? (v - .66) * 1500 : (v - .66) * 260; };
    else if (id === 'canyon') base = (x, z) => { const v = ns(x / 1050 + 7, z / 1050 + 1, 4), s = v * 7, f = Math.floor(s), t = AK.clamp((s - f - .62) / .26, 0, 1); return (f + t - 2.2) * 82 + ns(x / 130, z / 130, 2) * 18; };
    else if (id === 'snow') base = (x, z) => { const v = 1 - Math.abs(ns(x / 1000 + 21, z / 1000 + 4, 5) * 2 - 1); return Math.pow(v, 2.6) * 470 - 90 + edge(x, z) * 260; };
    else if (id === 'cloud') base = (x, z) => (ns(x / 420 + 2, z / 420 + 9, 4) - .5) * 240 - 60;
    else base = () => 0;

    /* 建物(夜の都市) */
    let blocks = null;
    if (id === 'city') {
      blocks = new Map(); const r = AK.rng(5), mats = [], cs = [];
      for (let gx = -19; gx <= 19; gx++) for (let gz = -19; gz <= 19; gz++) {
        const x = gx * 120, z = gz * 120, d = Math.hypot(x, z); if (d > 2350 || r() < .2 || d < 110) continue;
        const core = Math.exp(-(d * d) / 9e5), h = 34 + r() * 70 + core * (90 + r() * 210), w = 58 + r() * 34, l = 58 + r() * 34;
        mats.push([x, h / 2, z, w, h, l]); cs.push(.8 + r() * .5); blocks.set(gx + ',' + gz, [x, z, w / 2, l / 2, h]);
        if (h > 150 && r() < .7) { mats.push([x, h + 16, z, w * .55, 32, l * .55]); cs.push(1.1); }
      }
      const im = new THREE.InstancedMesh(paint(new THREE.BoxGeometry(1, 1, 1), '#3a4170'), worldMat(1), mats.length), M4 = new THREE.Matrix4(), col = new THREE.Color();
      mats.forEach((a, i) => { M4.makeScale(a[3], a[4], a[5]).setPosition(a[0], a[1], a[2]); im.setMatrixAt(i, M4); im.setColorAt(i, col.setRGB(cs[i], cs[i], cs[i] * 1.05)); });
      im.frustumCulled = false; g.add(im);
    }
    const height = (x, z) => {
      if (blocks) { const gx = Math.round(x / 120), gz = Math.round(z / 120), b = blocks.get(gx + ',' + gz); return b && Math.abs(x - b[0]) < b[2] + 3 && Math.abs(z - b[1]) < b[3] + 3 ? b[4] : 0; }
      const h = base(x, z); return m.sea ? Math.max(h, 0) : h;
    };
    const groundH = (x, z) => (blocks ? 0 : base(x, z));

    /* 地面のメッシュ */
    {
      const S = 8400, N = hi ? 130 : 84, q = S / N, P = new Float32Array(N * N * 18), K = new Float32Array(N * N * 18), L = m.land.map(C), H = new Float32Array((N + 1) * (N + 1)), jx = new Float32Array(H.length), jz = new Float32Array(H.length), r = AK.rng(3);
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const k = i * (N + 1) + j, x = -S / 2 + i * q + (r() - .5) * q * .5, z = -S / 2 + j * q + (r() - .5) * q * .5; jx[k] = x; jz[k] = z; H[k] = groundH(x, z); }
      let p = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), col = new THREE.Color();
      const face = (k1, k2, k3) => {
        a.set(jx[k1], H[k1], jz[k1]); b.set(jx[k2], H[k2], jz[k2]); c.set(jx[k3], H[k3], jz[k3]); n.crossVectors(t1.subVectors(b, a), t2.subVectors(c, a)).normalize(); if (n.y < 0) { const s = b.clone(); b.copy(c); c.copy(s); n.negate(); }
        const h = (a.y + b.y + c.y) / 3, sl = n.y, j = r() * .06 - .03;
        if (id === 'isles' || id === 'storm') col.copy(h < 9 ? L[0] : sl < .74 ? L[3] : h < 90 ? L[1] : h < 170 ? L[2] : L[4]);
        else if (id === 'canyon') { const s = ((h / 41) % 2 + 2) % 2; col.copy(sl > .86 ? (h > 120 ? L[4] : L[3]) : s < 1 ? L[1] : L[2]); if (sl > .86 && h < -60) col.copy(L[0]); }
        else if (id === 'snow') col.copy(sl < .62 ? L[4] : sl < .74 ? L[3] : h > 170 ? L[2] : h > 20 ? L[1] : L[0]);
        else if (id === 'city') { col.copy(L[0]); }
        else col.copy(h > 20 ? L[2] : h > -40 ? L[1] : h > -90 ? L[0] : L[3]);
        col.r += j; col.g += j; col.b += j;
        for (const v of [a, b, c]) { P[p] = v.x; P[p + 1] = v.y; P[p + 2] = v.z; K[p] = col.r; K[p + 1] = col.g; K[p + 2] = col.b; p += 3; }
      };
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const k = i * (N + 1) + j; if ((i + j) % 2) { face(k, k + 1, k + N + 1); face(k + 1, k + N + 2, k + N + 1); } else { face(k, k + 1, k + N + 2); face(k, k + N + 2, k + N + 1); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(K, 3)); geo.computeVertexNormals();
      const me = new THREE.Mesh(geo, worldMat()); me.frustumCulled = false; g.add(me);
    }
    /* 街の道路の光 */
    if (id === 'city') {
      const pts = []; for (let i = -20; i <= 20; i++) { const a = i * 120 + 60; pts.push(a, 1.5, -2500, a, 1.5, 2500, -2500, 1.5, a, 2500, 1.5, a); }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#ff9a5c', fog: false, transparent: true, opacity: .55 })));
    }
    /* 海 */
    let sea = null;
    if (m.sea) {
      sea = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000), new THREE.ShaderMaterial({
        uniforms: AK.shareU({ uA: { value: C(m.sea[0]) }, uB: { value: C(m.sea[1]) }, uF: { value: C(m.sea[2]) } }, ['uTime', 'uFogC', 'uFog', 'uSun', 'uSunC']),
        vertexShader: 'varying vec3 vW; varying float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vD=-m.z; gl_Position=projectionMatrix*m; }',
        fragmentShader: `precision highp float; uniform vec3 uA,uB,uF,uFogC,uSun,uSunC; uniform vec2 uFog; uniform float uTime; varying vec3 vW; varying float vD;
          float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
          float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
          void main(){ vec2 p=vW.xz; float a=n(p/420.+uTime*.01); float w=n(p/46.+vec2(uTime*.5,uTime*.22))*.6+n(p/19.-vec2(uTime*.4,uTime*.7))*.4;
            vec3 c=mix(uA,uB,smoothstep(.35,.75,a)*.55+smoothstep(.55,.57,w)*.16); float near=1.-smoothstep(500.,1900.,vD); c=mix(c,uF,(smoothstep(.735,.75,w))*near*.75);
            vec3 v=normalize(cameraPosition-vW); vec3 r=reflect(-v,normalize(vec3((w-.5)*.22,1.,(a-.5)*.22))); c+=uSunC*smoothstep(.965,.975,dot(r,uSun))*.55; c=mix(c,uFogC,pow(1.-max(v.y,0.),6.)*.55);
            gl_FragColor=vec4(mix(c,uFogC,smoothstep(uFog.x,uFog.y,vD)),1.); }` }));
      sea.rotation.x = -Math.PI / 2; sea.frustumCulled = false; g.add(sea);
    }
    /* 木や岩 */
    {
      const r = AK.rng(21), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), put = [], rocks = [];
      const want = hi ? 420 : 200;
      if (['isles', 'snow', 'storm'].includes(id)) for (let i = 0; i < want * 6 && put.length < want; i++) { const x = (r() - .5) * 4600, z = (r() - .5) * 4600, h = base(x, z); if (h < 12 || h > (id === 'snow' ? 150 : 150) || Math.abs(base(x + 12, z) - h) > 9) continue; put.push([x, h, z, 9 + r() * 11]); }
      if (put.length) {
        const tree = AK.mergeGeo([paint(new THREE.ConeGeometry(.52, 1.1, 6).translate(0, .95, 0), id === 'snow' ? '#4d6f70' : '#4f7d47'), paint(new THREE.ConeGeometry(.4, .8, 6).translate(0, 1.5, 0), id === 'snow' ? '#e8f0f3' : '#6b9a55'), paint(new THREE.CylinderGeometry(.1, .13, .5, 5).translate(0, .22, 0), '#6a4f3d')]);
        const im = new THREE.InstancedMesh(tree, worldMat(), put.length); put.forEach((a, i) => { M4.compose(new THREE.Vector3(a[0], a[1] - 1, a[2]), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a[0]), new THREE.Vector3(a[3], a[3], a[3])); im.setMatrixAt(i, M4); }); im.frustumCulled = false; g.add(im);
      }
      if (id === 'canyon' || id === 'snow' || id === 'isles') for (let i = 0; i < 90; i++) { const x = (r() - .5) * 4600, z = (r() - .5) * 4600, h = base(x, z); if (m.sea && h < -14) continue; rocks.push([x, h, z, 6 + r() * 20]); }
      if (rocks.length) { const im = new THREE.InstancedMesh(paint(new THREE.IcosahedronGeometry(1, 0), m.land[id === 'canyon' ? 2 : 3]), worldMat(), rocks.length); rocks.forEach((a, i) => { M4.compose(new THREE.Vector3(a[0], a[1], a[2]), q.setFromEuler(new THREE.Euler(a[0], a[2], 0)), new THREE.Vector3(a[3], a[3] * .8, a[3] * 1.2)); im.setMatrixAt(i, M4); }); im.frustumCulled = false; g.add(im); }
    }
    /* 空 */
    const sky = new THREE.Mesh(new THREE.SphereGeometry(5200, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: AK.shareU({ uT: { value: C(m.sky[0]) }, uM: { value: C(m.sky[1]) }, uB: { value: C(m.sky[2]) }, uN: { value: id === 'city' ? 1 : 0 }, uFl: { value: 0 } }, ['uSun', 'uSunC', 'uFogC']),
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `precision highp float; varying vec3 vP; uniform vec3 uT,uM,uB,uSun,uSunC,uFogC; uniform float uN,uFl; float h(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,45.16)))*43758.55); }
        void main(){ vec3 d=normalize(vP); float y=max(d.y,0.); vec3 c=mix(uB,uM,smoothstep(0.,.2,y)); c=mix(c,uT,smoothstep(.12,.72,y)); c=mix(uFogC,c,smoothstep(-.02,.07,d.y));
          float s=dot(d,uSun); c=mix(c,uSunC,smoothstep(.9975,.9979,s)); c+=uSunC*(smoothstep(.985,.9855,s)*.10+smoothstep(.955,.9555,s)*.06+pow(max(s,0.),10.)*.10);
          if(uN>.5){ vec3 q=floor(d*150.); float st=step(.9972,h(q)); c+=vec3(.9,.92,1.)*st*smoothstep(.15,.5,d.y)*.8; } c=mix(c,vec3(.86,.93,1.),uFl); gl_FragColor=vec4(c,1.); }` }));
    sky.renderOrder = -100; sky.frustumCulled = false; g.add(sky);
    /* 雲 */
    let cl = null;
    {
      const n = (id === 'storm' ? 64 : id === 'cloud' ? 60 : id === 'city' ? 22 : 40) * (hi ? 1 : .6) | 0, r = AK.rng(33), geo = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, .5);
      geo.index = pl.index; geo.setAttribute('position', pl.getAttribute('position')); geo.setAttribute('uv', pl.getAttribute('uv')); const o = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { const a = r() * 6.283, d = 500 + Math.sqrt(r()) * 3000, low = id === 'cloud' && i % 3; o[i * 4] = Math.cos(a) * d; o[i * 4 + 1] = low ? 20 + r() * 70 : (id === 'storm' ? 420 : 470) + r() * 420; o[i * 4 + 2] = Math.sin(a) * d; o[i * 4 + 3] = (340 + r() * 520) * (low ? .8 : 1); }
      geo.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); geo.instanceCount = n;
      cl = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: AK.shareU({ uMap: { value: cloudTex(m.cloud, m.shade) }, uA: { value: id === 'city' ? .55 : .94 } }, ['uFogC', 'uTime', 'uFog']),
        vertexShader: 'attribute vec4 aO; varying vec2 vU; varying float vD; uniform float uTime; void main(){ vU=uv; vec3 p=aO.xyz; p.x=mod(p.x+uTime*6.+3600.,7200.)-3600.; vec4 m=viewMatrix*vec4(p,1.); m.xy+=position.xy*aO.w; vD=-m.z; gl_Position=projectionMatrix*m; }',
        fragmentShader: 'precision highp float; uniform sampler2D uMap; uniform vec3 uFogC; uniform vec2 uFog; uniform float uA; varying vec2 vU; varying float vD; void main(){ vec4 t=texture2D(uMap,vU); if(t.a<.02) discard; float f=smoothstep(uFog.x,uFog.y*1.15,vD); gl_FragColor=vec4(mix(t.rgb/max(t.a,.001),uFogC,f*.9), t.a*uA*(1.-f*.6)*smoothstep(40.,190.,vD)); }' }));
      cl.material.uniforms.uMap.value.premultiplyAlpha = false; cl.frustumCulled = false; cl.renderOrder = 2; g.add(cl);
    }
    /* 雨 */
    let rain = null;
    if (id === 'storm') {
      const n = hi ? 420 : 200, a = new Float32Array(n * 6), r = AK.rng(8); for (let i = 0; i < n; i++) { const x = r() * 160, y = r() * 120, z = r() * 160; a.set([x, y, z, x, y + 5.5, z], i * 6); } const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(a, 3));
      rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: AK.shareU({ uC: { value: new THREE.Vector3() } }, ['uTime']), vertexShader: 'uniform float uTime; uniform vec3 uC; void main(){ vec3 p=position; float tail=step(.01,mod(position.y*0.+float(gl_VertexID%2),2.)); p.y-=tail*5.5; vec3 q=vec3(p.x,p.y-uTime*150.,p.z); q=mod(q-uC+vec3(80.,60.,80.),vec3(160.,120.,160.))-vec3(80.,60.,80.)+uC; q.y+=tail*5.5; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }', fragmentShader: 'precision mediump float; void main(){ gl_FragColor=vec4(.82,.9,.94,.34); }' }));
      rain.frustumCulled = false; g.add(rain);
    }
    let fl = 0, next = 4;
    const api = {
      id, map: m, group: g, height, groundH, floor: id === 'cloud' ? 30 : 0, blocks,
      thunder: null,
      update(dt, cam) {
        sky.position.copy(cam); if (sea) { sea.position.x = Math.round(cam.x / 100) * 100; sea.position.z = Math.round(cam.z / 100) * 100; } if (rain) { rain.material.uniforms.uC.value.copy(cam); next -= dt; if (next < 0) { next = 5 + Math.random() * 9; fl = .7; api.thunder && api.thunder(); } fl = Math.max(0, fl - dt * 2.2); sky.material.uniforms.uFl.value = fl; }
      },
      dispose() { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.uniforms && o.material.uniforms.uMap) o.material.uniforms.uMap.value.dispose(); o.material.dispose(); } }); },
    };
    return api;
  };
}
