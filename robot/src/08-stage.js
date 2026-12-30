// ───────── 戦場：地形・壊せる建物・空・艦隊 ─────────
const ENV = {
  city: { name: '首都星ルミナ', kind: 'city', seed: 21, grav: 1, env: 0.85, sky: { top: '#24435f', mid: '#8a9cab', low: '#f3c596', cloud: 0.6, cl: '#ffe6c8', cs: '#6c7888', stars: 0, sunC: '#ffd9a0' }, sun: [0.72, 0.4, -0.42], sunC: '#ffcf96', sunI: 4.2, hemi: ['#9db4c8', '#6a6058', 0.55], fog: ['#dcb590', 180, 1500], rim: '#ffd8a8', dust: '#b5a898', planet: { c1: '#f0dcc0', c2: '#9aa4b0', dir: [-0.55, 0.42, -0.72], r: 0.24, ring: 1, haze: 0.6 } },
  night: { name: '首都星ルミナ 夜戦', kind: 'city', night: true, seed: 21, grav: 1, env: 0.9, sky: { top: '#04070d', mid: '#132330', low: '#4a5a62', cloud: 0.74, cl: '#4e626e', cs: '#101a22', stars: 0, sunC: '#8fb4d0' }, sun: [-0.5, 0.6, 0.55], sunC: '#9fc4e4', sunI: 1.5, hemi: ['#4a6a84', '#2a2620', 0.7], fog: ['#24343e', 60, 900], rim: '#a8d8ff', dust: '#5a666e', rain: 1, planet: { c1: '#ffd9e6', c2: '#a45a94', dir: [0.35, 0.36, -0.86], r: 0, haze: 0.2 } },
  desert: { name: '砂漠の惑星ケルダ', kind: 'desert', seed: 5, grav: 0.85, env: 0.8, sky: { top: '#5a6a78', mid: '#c0a684', low: '#f0d3a6', cloud: 0.3, cl: '#f6e2c4', cs: '#b89878', stars: 0, sunC: '#fff0c8' }, sun: [-0.62, 0.42, -0.36], sunC: '#ffdcaa', sunI: 4.6, hemi: ['#cbb8a0', '#7a5a40', 0.55], fog: ['#dcb98e', 160, 1300], rim: '#ffd8a8', dust: '#c7a078', planet: { c1: '#ffe9d0', c2: '#b88a6a', dir: [0.55, 0.34, -0.76], r: 0.2, haze: 0.5 } },
  ice: { name: '氷の衛星エウリス', kind: 'ice', seed: 9, grav: 0.7, env: 0.8, sky: { top: '#060d18', mid: '#1c3446', low: '#87a8b4', cloud: 0, cl: '#ffffff', cs: '#444466', stars: 1, aurora: 0.55, sunC: '#e6f6ff' }, sun: [0.5, 0.36, -0.5], sunC: '#d4e6f4', sunI: 3.0, hemi: ['#7a9cb4', '#4a5a66', 0.6], fog: ['#7f9ca8', 120, 1200], rim: '#c0ecff', dust: '#d8e4ea', planet: { c1: '#e8c8a0', c2: '#94603f', dir: [-0.42, 0.34, -0.84], r: 0.42, bands: 1, haze: 0.1 } },
  moon: { name: '月面要塞バスタ', kind: 'moon', seed: 14, grav: 0.55, env: 0.7, sky: { top: '#010205', mid: '#04070e', low: '#0b1018', cloud: 0, cl: '#ffffff', cs: '#000000', stars: 1, sunC: '#ffffff' }, sun: [0.7, 0.4, -0.3], sunC: '#fff6ea', sunI: 4.8, hemi: ['#5a6884', '#3a3a40', 0.75], fog: ['#0a0d14', 500, 2600], rim: '#a8c4ff', dust: '#98979a', planet: { c1: '#ffffff', c2: '#2f6fd0', dir: [-0.34, 0.4, -0.85], r: 0.3, earth: 1, haze: 0 } },
};
// 作戦6から先の戦場。同じ地形の作り方で、形、空、天気、置く物を変える
Object.assign(ENV, {
  canyon: { ...ENV.desert, name: '赤い峡谷オルガス', seed: 47, tone: ['#6e3524', '#b8663e'], rock: ['#7a3626', '#a4543a', '#5e2a20', '#b9694a'], mesa: 58, near: 74, sky: { top: '#3d3a52', mid: '#a06a5a', low: '#f0a878', cloud: 0.42, cl: '#ffc8a0', cs: '#7a4a4a', stars: 0, sunC: '#ffd0a0' }, sun: [0.66, 0.3, -0.5], sunC: '#ffb888', sunI: 4.4, hemi: ['#b08a90', '#6a3a2c', 0.6], fog: ['#c98a6a', 170, 1250], rim: '#ffc8a0', dust: '#b87050', planet: { c1: '#ffe0c8', c2: '#a06a6a', dir: [-0.5, 0.36, -0.78], r: 0.3, ring: 1, haze: 0.45 } },
  dusk: { ...ENV.desert, name: '砂嵐のケルダ', seed: 63, storm: 1, tone: ['#7a5638', '#b48354'], mesa: 26, sky: { top: '#5a4334', mid: '#a4764c', low: '#d79a58', cloud: 0.9, cl: '#e0a868', cs: '#7a5438', stars: 0, sunC: '#ffd8a0' }, sun: [-0.6, 0.3, 0.42], sunC: '#ffc07a', sunI: 2.6, hemi: ['#c09468', '#6a4a30', 0.9], fog: ['#b98350', 24, 330], rim: '#ffcf98', dust: '#c08a58', planet: { ...ENV.desert.planet, r: 0 } },
  aurora: { ...ENV.ice, name: '極光の氷原ノルン', seed: 71, sky: { top: '#02050c', mid: '#0a2030', low: '#2c5660', cloud: 0, cl: '#ffffff', cs: '#444466', stars: 1, aurora: 1.25, sunC: '#bfe8ff' }, sun: [-0.45, 0.5, 0.5], sunC: '#a8d8f0', sunI: 1.9, hemi: ['#4a9a92', '#2a3a48', 0.85], fog: ['#24444e', 90, 1000], rim: '#9ffce0', glow: 0.85, planet: { c1: '#cfe8f0', c2: '#4a7a94', dir: [0.5, 0.3, -0.8], r: 0.16, haze: 0.1 } },
  port: { ...ENV.city, name: '朝もやの軍港', seed: 88, port: 1, sky: { top: '#5f7884', mid: '#a9b8ba', low: '#e6dcc6', cloud: 0.7, cl: '#fff4e0', cs: '#8a989c', stars: 0, sunC: '#fff0d0' }, sun: [-0.66, 0.34, -0.4], sunC: '#ffe8c4', sunI: 3.4, hemi: ['#b4c4c8', '#6e6a62', 0.75], fog: ['#ccd0c8', 60, 760], rim: '#fff0d8', dust: '#b8b4a8', planet: { ...ENV.city.planet, r: 0 } },
  fire: { ...ENV.night, name: '燃える首都', seed: 35, rain: 0, blaze: 1, sky: { top: '#0c0706', mid: '#38160e', low: '#a8481c', cloud: 0.85, cl: '#a84a24', cs: '#1c0e0c', stars: 0, sunC: '#ff9a50' }, sun: [0.6, 0.5, 0.42], sunC: '#ff9a5a', sunI: 1.9, hemi: ['#8a4a34', '#3a2018', 0.9], fog: ['#5a2614', 60, 820], rim: '#ffb070', dust: '#6a4a3c', sea: ['#1a0c08', '#8a4420'] },
  throne: { ...ENV.moon, name: '王の城オルド', seed: 97, throne: 1, tone: ['#34302c', '#6a5e4c'], sky: { top: '#020102', mid: '#0c0806', low: '#2a1a0c', cloud: 0, cl: '#ffffff', cs: '#000000', stars: 1, sunC: '#ffdca0' }, sun: [-0.6, 0.42, -0.44], sunC: '#ffdfae', sunI: 4.4, hemi: ['#7a6a54', '#3a3026', 0.8], fog: ['#1a120a', 380, 2200], rim: '#ffd890', dust: '#8a7a62', planet: { c1: '#f0c070', c2: '#7a4a1c', dir: [0.36, 0.42, -0.83], r: 0.36, ring: 1, haze: 0.05 } },
});

const SKY_FS = `
uniform vec3 top, mid, low, cl, cs, sunDir, sunC, pc1, pc2, pdir; uniform float cloud, stars, aurora, pr, ring, bands, earth, haze; varying vec3 vD;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n2(p); p=p*2.03+vec2(17.,9.); a*=.5; } return s; }
float cum0(vec2 q){ return fb(q*vec2(1.,1.5)) + .32*(1.-abs(2.*fb(q*2.6+7.)-1.)) ; }
float seam(float a){ return .5*smoothstep(2.5,3.1415926,abs(a)); }
float cum(vec2 q){ float a=q.x/2.4, w=seam(a); float v=cum0(q); return w>0. ? mix(v, cum0(q-vec2(sign(a)*15.0796447,0.)), w) : v; }
float fz(float a, float k, float y){ float w=seam(a); float v=fb(vec2(a*k,y)); return w>0. ? mix(v, fb(vec2((a-sign(a)*6.2831853)*k,y)), w) : v; }
float nz(float a, float k, float y){ float w=seam(a); float v=n2(vec2(a*k,y)); return w>0. ? mix(v, n2(vec2((a-sign(a)*6.2831853)*k,y)), w) : v; }
void main(){ vec3 d = normalize(vD); float y = d.y; vec3 c = mix(low, mid, smoothstep(-.02,.26,y)); c = mix(c, top, smoothstep(.2,.85,y));
  float az = atan(d.x, d.z);
  if (stars > .5) { vec3 a = abs(d); vec2 uv = a.y > max(a.x,a.z) ? d.xz/a.y : a.x > a.z ? d.yz/a.x+3. : d.xy/a.z+7.; for (int k=0;k<2;k++){ float sc = k==0?90.:180.; vec2 g=floor(uv*sc), f=fract(uv*sc)-.5; float h=h21(g+float(k)*31.); if(h>.965){ vec2 o=(vec2(h21(g+3.),h21(g+5.))-.5)*.6; float b=smoothstep(.16,.0,length(f-o)); c += b*(.5+1.3*fract(h*91.))*mix(vec3(.7,.8,1.),vec3(1.,.85,.7),fract(h*57.))*smoothstep(-.02,.25,y); } } float mw = fb(vec2(dot(d,vec3(.6,.5,.62))*5., dot(d,vec3(-.7,.7,.1))*3.)); c += vec3(.16,.13,.3)*smoothstep(.42,.8,mw)*exp(-pow(dot(d,vec3(.6,.5,.62))*3.4,2.))*smoothstep(0.,.3,y); }
  if (aurora > .1) { for(int i=0;i<3;i++){ float fi=float(i); float w = .3+.1*fi + .08*sin(az*3.+fi*2.) + .1*fz(az,2.,fi*5.); float b = smoothstep(w,w+.012,y)*exp(-(y-w)*9.); float ray = .55+.45*nz(az,60.,fi); c += b*ray*mix(vec3(.1,1.,.6),vec3(.5,.35,1.),clamp((y-w)*4.,0.,1.))*.55*aurora; } }
  // 惑星
  vec3 pd = normalize(pdir), px = normalize(cross(vec3(0,1,0),pd)), py = cross(pd,px); if (dot(d,pd) > 0. && pr > 0.) { vec2 q = vec2(dot(d,px),dot(d,py))/pr; float r = length(q);
    if (ring > .5) { vec2 rq = mat2(.94,-.34,.34,.94)*q; float rr = length(vec2(rq.x, rq.y*5.2)); float ra = smoothstep(1.35,1.4,rr)*smoothstep(2.25,2.2,rr)*(.35+.65*n2(vec2(rr*22.,1.))); if (r>1. || rq.y<0.) c = mix(c, mix(pc1,low,haze*.7), ra*.75); }
    if (r < 1.) { vec3 n = vec3(q, sqrt(1.-r*r)); vec3 l = normalize(vec3(dot(sunDir,px),dot(sunDir,py),.35)); float li = smoothstep(-.12,.2,dot(n,l)); float pat = bands>.5 ? fb(vec2(q.y*7.+.5*fb(q*4.), q.x*.7)) : fb(q*2.6+3.); vec3 pc = mix(pc2,pc1,smoothstep(.3,.62,pat)); if (earth>.5) { pc = mix(vec3(.06,.2,.5), vec3(.26,.36,.22), smoothstep(.56,.6,fb(q*2.2+9.))); pc = mix(pc, vec3(1.), smoothstep(.5,.66,fb(q*3.4+vec2(2.,20.)))); }
      vec3 pl = pc*mix(.12,1.05,li); pl += vec3(.3,.55,1.)*pow(r,6.)*.5*earth*li; float ed = smoothstep(1.,.985,r); c = mix(c, mix(pl, c, haze), ed); if (ring > .5) { vec2 rq = mat2(.94,-.34,.34,.94)*q; float rr = length(vec2(rq.x, rq.y*5.2)); float ra = smoothstep(1.35,1.4,rr)*smoothstep(2.25,2.2,rr); if (rq.y<0.) c = mix(c, mix(pc1,low,haze*.7), ra*.6); } } }
  // 積雲
  if (cloud > 0. && y > -.05) { vec2 q = vec2(az*2.4, y*5.2); float b = cum(q), edge = .98 - cloud*.62 + y*1.15 - .25*fz(az,1.2,3.); float m = smoothstep(edge,edge+.035,b); vec2 sd = vec2(sin(atan(sunDir.x,sunDir.z)-az),1.)*vec2(.07,.13); float b2 = cum(q+sd); float lit = smoothstep(-.03,.05,b-b2+.02); vec3 cc = mix(cs,cl,lit*.75+.25*smoothstep(.0,.25,y)); cc = mix(low, cc, smoothstep(-.02,.2,y)); c = mix(c,cc,m*smoothstep(.75,.35,y)*.96); }
  float s = max(dot(d,normalize(sunDir)),0.); c += sunC*(pow(s,1400.)*6. + pow(s,90.)*.35 + pow(s,8.)*.1);
  gl_FragColor = vec4(c,1.); }`;

// 風化した地面・岩・建物に共通の材質。ノイズを3方向から投影して細かな凹凸をつける
function worldMat(o = {}, d = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.0, ...o }), u = { uGrain: { value: grain() }, uSc: { value: d.scale || 0.03 }, uAmt: { value: d.amt ?? 0.55 }, uBump: { value: d.bump ?? 0.7 }, uWet: { value: d.wet || 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP, vWN;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed,1.); vec3 nn = objectNormal;
      #ifdef USE_INSTANCING
        q = instanceMatrix*q; nn = mat3(instanceMatrix)*nn;
      #endif
      vWP = (modelMatrix*q).xyz; vWN = mat3(modelMatrix)*nn; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP, vWN; uniform sampler2D uGrain; uniform float uSc, uAmt, uBump, uWet; vec3 gN; float gG;')
      .replace('#include <color_fragment>', `
        { vec3 w = abs(normalize(vWN)); w = pow(w, vec3(4.)); w /= w.x+w.y+w.z; vec3 a = texture2D(uGrain, vWP.zy*uSc).xyz, b = texture2D(uGrain, vWP.xz*uSc).xyz, c = texture2D(uGrain, vWP.xy*uSc).xyz, a2 = texture2D(uGrain, vWP.zy*uSc*5.3).xyz, b2 = texture2D(uGrain, vWP.xz*uSc*5.3).xyz, c2 = texture2D(uGrain, vWP.xy*uSc*5.3).xyz;
          a = mix(a,a2,.45); b = mix(b,b2,.45); c = mix(c,c2,.45); gG = a.z*w.x + b.z*w.y + c.z*w.z; gN = vec3(0.,a.y-.5,a.x-.5)*w.x + vec3(b.x-.5,0.,b.y-.5)*w.y + vec3(c.x-.5,c.y-.5,0.)*w.z; }
        #include <color_fragment>
        float gEm = 0.;
#ifdef USE_COLOR
gEm = step(1.3, max(vColor.r, max(vColor.g, vColor.b)));
#endif
        diffuseColor.rgb *= mix(1., mix(.55, 1.3, gG), uAmt);`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(gN, 0.)).xyz * uBump);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (gG-.5)*.25 - uWet*smoothstep(.62,.38,gG)*smoothstep(.7,.95,normalize(vWN).y), .05, 1.);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance += vColor.rgb * gEm * .9;\n#endif');
  };
  m.customProgramCacheKey = () => 'world'; return m;
}
function facade(kind, night) { // 12間×16階ぶんの外壁
  const W = 1024, r = seeded(kind * 97 + 3), P = [
    { wall: '#8d8a84', glass: '#2a3640', band: 1 }, { wall: '#3c454c', glass: '#22323e', full: 1 }, { wall: '#7c7a76', glass: '#262e36' }, { wall: '#6d6a65', glass: '#1f2931', vert: 1 }, { wall: '#2c3036', glass: '#161d24', full: 1 }][kind];
  const cw = W / 12, ch = W / 16, lit = []; for (let i = 0; i < 192; i++) lit.push(r() < (night ? 0.34 : 0.1)); const tone = Array.from({ length: 192 }, () => r());
  const each = (g, S, f) => { const k = S / W; g.save(); g.scale(k, k); for (let y = 0; y < 16; y++) for (let x = 0; x < 12; x++) { const [a, b, w, h] = P.full ? [2, 3, cw - 4, ch - 6] : P.band ? [0, 16, cw, 32] : P.vert ? [22, 0, 40, ch] : [14, 14, cw - 28, ch - 26]; f(x * cw + a, y * ch + b, w, h, y * 12 + x, x, y); } g.restore(); };
  const map = canvasTex(W, W, (g) => { g.fillStyle = P.wall; g.fillRect(0, 0, W, W); for (let i = 0; i < 90; i++) { const x = r(W), L = r(60, 400), y = r(W); const q = g.createLinearGradient(0, y, 0, y + L); q.addColorStop(0, `rgba(20,18,16,${r(0.05, 0.22)})`); q.addColorStop(1, 'rgba(20,18,16,0)'); g.fillStyle = q; g.fillRect(x, y, r(3, 26), L); } g.fillStyle = 'rgba(12,14,16,.4)'; for (let y = 0; y < 16; y++) g.fillRect(0, y * ch, W, 3); for (let x = 0; x < 12; x += 3) g.fillRect(x * cw, 0, 3, W);
    each(g, W, (x, y, w, h, i, cx) => { g.fillStyle = P.glass; g.fillRect(x, y, w, h); g.fillStyle = `rgba(150,175,190,${tone[i] * 0.16})`; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(4,6,8,.55)'; g.fillRect(x, y, w, 4); if (P.band || P.full) g.fillRect(x + w - 3, y, 3, h); if (tone[i] > 0.8) { g.fillStyle = 'rgba(180,180,170,.25)'; g.fillRect(x, y, w, h * 0.4); } if (P.full && cx % 3 === 0) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x, y, 5, h); } }); }, { repeat: 1, aniso: 8 });
  const orm = canvasTex(512, 512, (g) => { g.fillStyle = '#00d810'; g.fillRect(0, 0, 512, 512); each(g, 512, (x, y, w, h, i) => { g.fillStyle = `rgb(0,${28 + tone[i] * 34},150)`; g.fillRect(x, y, w, h); }); }, { repeat: 1, linear: 1 });
  const em = canvasTex(512, 512, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); each(g, 512, (x, y, w, h, i) => { if (!lit[i]) return; g.fillStyle = r.pick(['#ffcf8a', '#ffdfb0', '#bfe0f0', '#ffb464']); g.globalAlpha = r(0.35, 1); g.fillRect(x + 3, y + 3, w - 6, h - 6); g.globalAlpha = 1; }); }, { repeat: 1 });
  return worldMat({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, emissiveMap: em, emissive: col('#ffffff'), emissiveIntensity: night ? 1.5 : 0.8, envMapIntensity: 1.3 }, { amt: 0.3, bump: 0.12 });
}
// 建物の形。blocks=[幅,高さ,奥行,x,y,z,色(省略で外壁)]
function blockGeo(blocks, uvS = 48) {
  const P = [], N = [], U = [], C = [];
  for (const [w, h, d, x = 0, y = 0, z = 0, c = null, top = 1] of blocks) {
    const X = w / 2, Z = d / 2, em = c && c[0] === '*', cc = _c0.set(em ? c.slice(1) : c || '#ffffff').clone(), rf = _c0.set(em ? c.slice(1) : c || '#8b8883').clone(); if (em) { cc.multiplyScalar(4); rf.multiplyScalar(4); }
    const face = (a, b, e, f, n, us, vs, k, plain) => { for (const [q, u, v] of [[a, 0, 0], [b, 1, 0], [e, 1, 1], [a, 0, 0], [e, 1, 1], [f, 0, 1]]) { P.push(q[0] + x, q[1] + y, q[2] + z); N.push(...n); if (plain) U.push(0.004, 0.004); else U.push((u * us) / uvS, (v * vs) / uvS); C.push(k.r, k.g, k.b); } };
    const T = top; // 上面の縮み
    const a = [-X, 0, Z], b = [X, 0, Z], e = [X * T, h, Z * T], f = [-X * T, h, Z * T], a2 = [-X, 0, -Z], b2 = [X, 0, -Z], e2 = [X * T, h, -Z * T], f2 = [-X * T, h, -Z * T];
    face(a, b, e, f, [0, 0, 1], w, h, cc, !!c); face(b2, a2, f2, e2, [0, 0, -1], w, h, cc, !!c); face(b, b2, e2, e, [1, 0, 0], d, h, cc, !!c); face(a2, a, f, f2, [-1, 0, 0], d, h, cc, !!c); face(f, e, e2, f2, [0, 1, 0], w, d, rf, true);
  }
  const g = new THREE.BufferGeometry(), F = (q, s) => new THREE.BufferAttribute(new Float32Array(q), s); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); g.setAttribute('uv', F(U, 2)); g.setAttribute('color', F(C, 3)); return g;
}
const plainMat = (o = {}, d) => worldMat({ metalness: 0.15, ...o }, d);
const smoothGeo = (g) => { g.computeVertexNormals(); return g; };
function tint(g, c) { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = col(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const flatGeo = (g) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };

class Stage {
  constructor(id) {
    const E = (this.env = ENV[id]); this.id = id; this.grav = E.grav; this.R = 330; this.group = new THREE.Group(); scene.add(this.group); this.obs = []; this.grid = new Map(); this.sets = {}; this.fall = []; this.trash = []; this.broken = 0; this.t = 0; this.ships = [];
    this.sunDir = V3(...E.sun).normalize(); sun.color.set(E.sunC); sun.intensity = E.sunI; hemi.color.set(E.hemi[0]); hemi.groundColor.set(E.hemi[1]); hemi.intensity = E.hemi[2]; scene.fog.color.set(E.fog[0]); scene.fog.near = E.fog[1]; scene.fog.far = E.fog[2]; rimColor.value.set(E.rim); fill.color.set(E.hemi[0]).lerp(_c1.set('#ffffff'), 0.5); fill.intensity = E.kind === 'moon' ? 1.5 : E.night ? 1.0 : 0.6; fx.dustC = col(E.dust);
    this.r = seeded(E.seed); this.makeSky(E); this[E.kind](E);
    for (const k in this.sets) { const s = this.sets[k]; s.mesh.count = s.n; s.mesh.instanceMatrix.needsUpdate = true; if (s.mesh.instanceColor) s.mesh.instanceColor.needsUpdate = true; }
    this.makeFleet();
  }
  h() { return 0; }
  keep(o) { this.trash.push(o); return o; }
  makeSky(E) {
    const S = E.sky, p = E.planet, u = { top: S.top, mid: S.mid, low: S.low, cl: S.cl, cs: S.cs, sunC: S.sunC, pc1: p.c1, pc2: p.c2 }, U = {}; for (const k in u) U[k] = { value: col(u[k]) };
    Object.assign(U, { sunDir: { value: this.sunDir }, pdir: { value: V3(...p.dir) }, cloud: { value: S.cloud }, stars: { value: S.stars }, aurora: { value: S.aurora || 0 }, pr: { value: p.r }, ring: { value: p.ring || 0 }, bands: { value: p.bands || 0 }, earth: { value: p.earth || 0 }, haze: { value: p.haze } });
    // 重い空の計算は最初に1回だけ。絵にして球の内側に貼る
    const w = isTouch ? (gfx.level > 0 ? 3072 : 2048) : gfx.level > 1 ? 4096 : 2048, rt = this.keep(new THREE.WebGLRenderTarget(w, w / 2, { type: THREE.HalfFloatType, depthBuffer: false })); rt.texture.wrapS = THREE.RepeatWrapping;
    const m = new THREE.ShaderMaterial({ uniforms: U, depthTest: false, vertexShader: 'varying vec2 q; varying vec3 vD; void main(){ q = uv; gl_Position = vec4(position.xy,0.,1.); }', fragmentShader: SKY_FS.replace('varying vec3 vD;', 'varying vec2 q; vec3 vD;').replace('void main(){ vec3 d = normalize(vD);', 'void main(){ float a = (q.x-.5)*6.2831853, e = (q.y-.5)*3.14159265; vD = vec3(sin(a)*cos(e), sin(e), cos(a)*cos(e)); vec3 d = normalize(vD);') });
    const sc = new THREE.Scene(), qd = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); qd.frustumCulled = false; sc.add(qd); const tm = renderer.toneMapping; renderer.toneMapping = 0; renderer.setRenderTarget(rt); renderer.render(sc, camera); renderer.setRenderTarget(null); renderer.toneMapping = tm; m.dispose(); qd.geometry.dispose();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(3600, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: rt.texture } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'uniform sampler2D t; varying vec3 d; void main(){ vec3 n = normalize(d); vec2 u = vec2(atan(n.x,n.z)/6.2831853+.5, asin(clamp(n.y,-1.,1.))/3.14159265+.5); gl_FragColor = vec4(textureLod(t,u,0.).rgb,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' }));
    const pm = new THREE.PMREMGenerator(renderer); rt.texture.mapping = THREE.EquirectangularReflectionMapping; const en = this.keep(pm.fromEquirectangular(rt.texture)); pm.dispose(); scene.environment = en.texture; scene.environmentIntensity = E.env; this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.group.add(this.sky);
  }
  // 同じ形をまとめて描く
  set(name, geo, mat, max, o = {}) { const mesh = new THREE.InstancedMesh(geo, mat, max); mesh.castShadow = o.shadow !== false; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; this.group.add(mesh); return (this.sets[name] = { mesh, n: 0, max, ...o }); }
  put(name, x, z, o = {}) {
    const s = this.sets[name]; if (!s || s.n >= s.max) return null; const i = s.n++, y = o.y ?? this.h(x, z), sc = o.s ?? 1, sy = o.sy ?? sc, ry = o.ry || 0;
    s.mesh.setMatrixAt(i, _m0.compose(_v0.set(x, y, z), _q0.setFromEuler(_e0.set(o.rx || 0, ry, o.rz || 0)), _v1.set(sc, sy, sc))); s.mesh.setColorAt(i, _c0.set(o.c || '#ffffff'));
    if (s.solid && !o.ghost) { const [hw, hh, hd] = s.solid, q = Math.abs(Math.sin(ry)) > 0.7; return this.addOb({ x, z, y, hw: (q ? hd : hw) * sc, hd: (q ? hw : hd) * sc, h: hh * sy, hp: (s.hp || 1e9) * sc, set: s, i, sc, sy, ry, round: s.round, kind: s.kind }); }
    return null;
  }
  addOb(o) { o.alive = true; o.top = o.y + o.h; this.obs.push(o); const c = 40; for (let i = Math.floor((o.x - o.hw) / c); i <= Math.floor((o.x + o.hw) / c); i++) for (let j = Math.floor((o.z - o.hd) / c); j <= Math.floor((o.z + o.hd) / c); j++) { const k = i * 1000 + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(o); } return o; }
  near(x, z, r, out) { out.length = 0; const c = 40; for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) { const L = this.grid.get(i * 1000 + j); if (L) for (const o of L) if (o.alive && !out.includes(o)) out.push(o); } return out; }
  inside(o, x, y, z, m = 0) { if (y > o.top + m || y < o.y - 4) return false; if (o.round) { const t = 1 - 0.35 * clamp01((y - o.y) / o.h); return hyp(x - o.x, z - o.z) < o.hw * t + m; } return Math.abs(x - o.x) < o.hw + m && Math.abs(z - o.z) < o.hd + m; }
  hitPoint(x, y, z, m = 0) { const L = this.grid.get(Math.floor(x / 40) * 1000 + Math.floor(z / 40)); if (L) for (const o of L) if (o.alive && this.inside(o, x, y, z, m)) return o; return null; }
  // その場所でいちばん高い面（六脚機が足をかける所）。top より高い物は数えない
  surf(x, z, top = 1e9) { let y = this.h(x, z); for (const o of this.near(x, z, 1, _near2)) { if (o.hw < 2 || o.top > top + 60) continue; if (o.round) { const d = hyp(x - o.x, z - o.z); if (d < o.hw) y = Math.max(y, o.y + o.h * smooth((1 - d / o.hw) / 0.36)); } else if (Math.abs(x - o.x) < o.hw + 0.6 && Math.abs(z - o.z) < o.hd + 0.6) y = Math.max(y, o.top); } return y; }
  // 機体と障害物のぶつかり。戻り値は足場の高さ
  collide(p, r, step) {
    let floor = this.h(p.x, p.z), hit = null; for (const o of this.near(p.x, p.z, r + 1, _near)) {
      const ex = o.round ? 0 : clamp(p.x, o.x - o.hw, o.x + o.hw), ez = o.round ? 0 : clamp(p.z, o.z - o.hd, o.z + o.hd);
      if (p.y >= o.top - step) { const over = o.round ? hyp(p.x - o.x, p.z - o.z) < o.hw * 0.7 + 1 : Math.abs(p.x - o.x) < o.hw + 1.5 && Math.abs(p.z - o.z) < o.hd + 1.5; if (over) { floor = Math.max(floor, o.top); hit = hit || o; o.stood = true; } continue; }
      if (o.round) { const dx = p.x - o.x, dz = p.z - o.z, d = hyp(dx, dz) || 1, R = o.hw * (1 - 0.35 * clamp01((p.y - o.y) / o.h)) + r; if (d < R) { p.x = o.x + (dx / d) * R; p.z = o.z + (dz / d) * R; hit = o; } }
      else { let dx = p.x - ex, dz = p.z - ez, d = hyp(dx, dz); if (d < r) { if (d < 0.01) { const a = o.hw - Math.abs(p.x - o.x), b = o.hd - Math.abs(p.z - o.z); if (a < b) p.x = o.x + Math.sign(p.x - o.x || 1) * (o.hw + r); else p.z = o.z + Math.sign(p.z - o.z || 1) * (o.hd + r); } else { p.x = ex + (dx / d) * r; p.z = ez + (dz / d) * r; } hit = o; } }
    }
    this.lastHit = hit; return floor;
  }
  damageOb(o, d, p) { if (!o.alive || o.hp > 1e8) return false; o.hp -= d; if (o.hp <= 0) { this.collapse(o); if (net.playing && !net.deaf) net.emit('B', this.obs.indexOf(o)); return true; } return false; }
  blast(p, r, d) { for (const o of this.near(p.x, p.z, r, []).slice()) { const q = hyp(Math.max(0, Math.abs(p.x - o.x) - o.hw), Math.max(0, Math.abs(p.z - o.z) - o.hd)); if (q < r && p.y < o.top + r) this.damageOb(o, d * (1 - q / r), p); } }
  collapse(o) { o.alive = false; this.broken++; this.fall.push({ o, t: 0, rx: randS(0.35), rz: randS(0.35), L: clamp(o.h / 26, 0.7, 2.1) }); _v2.set(o.x, o.y + Math.min(8, o.h * 0.3), o.z); audio.sfx('crumble', _v2, clamp(o.h / 30, 0.5, 1.2)); if (this.onBreak) this.onBreak(o); }
  update(dt, cp) {
    this.t += dt; this.sky.position.copy(cp);
    for (let i = this.fall.length - 1; i >= 0; i--) {
      const f = this.fall[i], o = f.o; f.t += dt / f.L; const u = clamp01(f.t), y = o.y - easeIn(u) * o.h * 1.05 - u * 0.6;
      o.set.mesh.setMatrixAt(o.i, _m0.compose(_v0.set(o.x + randS(0.35) * (1 - u), y, o.z + randS(0.35) * (1 - u)), _q0.setFromEuler(_e0.set(f.rx * u * u, o.ry, f.rz * u * u)), _v1.set(o.sc, o.sy, o.sc))); o.set.mesh.instanceMatrix.needsUpdate = true;
      if (Math.random() < dt * 34) { const a = rand(TAU), rr = Math.max(o.hw, o.hd) * rand(0.6, 1.1); fx.add({ x: o.x + Math.cos(a) * rr, y: o.y + rand(1, 5), z: o.z + Math.sin(a) * rr, vx: Math.cos(a) * 14, vz: Math.sin(a) * 14, vy: rand(3, 14), drag: 1.7, life: rand(1, 2.2), s0: 6, s1: rand(14, 24), cell: 2, c: fx.dustC, a: 0.7, add: 0, spin: randS(1), ease: 1, hold: 0.2 }); }
      if (Math.random() < dt * 12) fx.chunk(_v2.set(o.x + randS(o.hw), y + o.h * 0.8, o.z + randS(o.hd)), 1, 1.5, 14, '#b9bec8');
      if (u >= 1) { if (this.sets.rubble) { const R = this.sets.rubble; if (R.n < R.max) { const s = Math.max(o.hw, o.hd) / 11; this.put('rubble', o.x, o.z, { s, sy: s * 0.8, ry: rand(TAU), ghost: 1 }); R.mesh.count = R.n; R.mesh.instanceMatrix.needsUpdate = true; if (R.mesh.instanceColor) R.mesh.instanceColor.needsUpdate = true; } } this.fall.splice(i, 1); }
    }
    this.updateFleet(dt); if (this.tick) this.tick(dt, cp);
  }

  // ── 空の艦隊：共和国（白）と帝国（黒）の撃ち合い ──
  makeFleet() {
    const r = seeded(this.env.seed + 77), detail = (hulls, n, cs, win) => { const L = hulls.slice(); for (let i = 0; i < n; i++) { const H = r.pick(hulls), [w, h, d, x, y, z] = H, T = H[7] ?? 1, up = r() < 0.6; const a = r(-0.45, 0.45) * d, b = r(1.2, 6), c = r(0.4, 2.2); if (up) L.push([b, c, r(2, 9), x + r(-0.42, 0.42) * w * T, y + h, z + a * T, r.pick(cs), 0.9]); else { const s = r() < 0.5 ? -1 : 1; L.push([1.0, r(0.5, 2.6), r(2, 10), x + s * (w / 2) * lerp(1, T, 0.4), y + r(0.1, 0.6) * h, z + a, r.pick(cs)]); } } for (let i = 0; i < n * 0.8; i++) { const [w, h, d, x, y, z, , T = 1] = r.pick(hulls), s = r() < 0.5 ? -1 : 1, t = r(0.15, 0.85); L.push([0.5, 0.35, r(0.5, 4), x + s * (w / 2) * lerp(1, T, t) + s * 0.1, y + t * h, z + r(-0.42, 0.42) * d, '*' + win]); } return blockGeo(L); };
    const rw = '#a8a69e', rb = '#35566f', rd = '#4a4e52', rep = detail([[16, 9, 130, 0, 0, 0, rw, 0.8], [11, 7, 60, 0, 1, 84, rw, 0.6], [30, 6, 50, 0, 2, -34, rw, 0.86], [8, 12, 24, 0, 9, -30, rw, 0.6], [7, 9, 60, 22, -1, -40, rw, 0.8], [7, 9, 60, -22, -1, -40, rw, 0.8], [44, 3, 14, 0, 3, -44, rd, 0.9], [16.4, 1, 26, 0, 8.6, 20, rb], [5, 3, 34, 0, 9, 26, rd, 0.7]], 170, [rw, rd, '#7f7d76', rb], '#ffd9a0'); const re2 = blockGeo([[5, 6, 2, 22, 0, -70.5, '*#8fdcff'], [5, 6, 2, -22, 0, -70.5, '*#8fdcff'], [9, 5, 2, 0, 1.5, -65.5, '*#8fdcff']]);
    const ea = '#45484d', eb = '#2a2c30', es = '#5f6267', emp = detail([[38, 7, 84, 0, 0, -24, ea, 0.82], [12, 7, 110, 15, 0, 56, ea, 0.7], [12, 7, 110, -15, 0, 56, ea, 0.7], [68, 4, 38, 0, 1.6, -48, eb, 0.8], [18, 12, 26, 0, 6, -36, es, 0.7], [10, 14, 12, 0, 18, -38, ea, 0.6], [28, 3, 7, 0, 30, -38, eb, 0.9], [5, 16, 46, 36, -5, -42, ea, 0.8], [5, 16, 46, -36, -5, -42, ea, 0.8], [14, 3, 40, 0, 7, 0, es, 0.7]], 200, [ea, eb, es], '#ffc890'), ee = blockGeo([[10, 4, 2, 11, 1.5, -66.6, '*#ff6a3a'], [10, 4, 2, -11, 1.5, -66.6, '*#ff6a3a'], [3, 1, 60, 0, 10.2, 0, '*#c8281c']]);
    const mat = this.keep(plainMat({ roughness: 0.6, metalness: 0.5, fog: false, emissive: scene.fog.color.clone(), emissiveIntensity: this.env.night || ['moon', 'dock'].includes(this.env.kind) ? 0.06 : 0.22 }, { scale: 0.012, amt: 0.6, bump: 0.3 }));
    for (let i = 0; i < 9; i++) { const side = i % 2 ? 'empire' : 'republic', m = new THREE.Mesh(side === 'empire' ? emp : rep, mat); m.add(new THREE.Mesh(side === 'empire' ? ee : re2, mat)); const a = -0.95 + (i / 8) * 1.9 + r(-0.08, 0.08), d = r(820, 1250), s = r(1.5, 2.7); m.position.set(Math.sin(a) * d * (side === 'empire' ? 1 : -1), r(210, 430) * (this.env.kind === 'dock' ? 0.36 : 1), -Math.cos(a) * d); m.scale.setScalar(s); m.rotation.y = (side === 'empire' ? -1 : 1) * r(0.9, 1.7); m.rotation.z = r(-0.06, 0.06); this.group.add(m); this.ships.push({ m, side, v: r(2, 5), cd: r(0, 1), s }); }
    this.fcd = 2; this.fighters = []; this.bolts = [];
  }
  updateFleet(dt) {
    for (const s of this.ships) { s.m.position.addScaledVector(_v0.set(Math.sin(s.m.rotation.y), 0, Math.cos(s.m.rotation.y)), s.v * dt); s.cd -= dt; if (s.cd < 0 && this.bolts.length < 26) { s.cd = rand(0.25, 1.5); const T = pick(this.ships.filter((q) => q.side !== s.side)); if (T) { const p = s.m.position.clone(); p.x += randS(40); p.y += rand(0, 14); const q = T.m.position.clone().add(_v0.set(randS(90), randS(24), randS(60))), d = q.clone().sub(p), l = d.length(); d.divideScalar(l); this.bolts.push({ p, d, t: l / 620, c: s.side === 'empire' ? C_RED : C_BLUE, hit: Math.random() < 0.55 }); } } }
    for (let i = this.bolts.length - 1; i >= 0; i--) { const b = this.bolts[i]; b.t -= dt; b.p.addScaledVector(b.d, 620 * dt); fx.streak(b.p, b.d, 52, 6.5, b.c, 2.6); if (b.t <= 0) { if (b.hit) { fx.add({ x: b.p.x, y: b.p.y, z: b.p.z, life: 0.5, s0: 16, s1: 64, cell: 0, c: C_FIRE, k: 2.4 }); fx.add({ x: b.p.x, y: b.p.y, z: b.p.z, life: 1.1, s0: 18, s1: 40, cell: 10, c: C_FIRE, c2: C_EMBER, k: 1.6, add: 0.5 }); } this.bolts.splice(i, 1); } }
    // 上空を横切る戦闘機
    this.fcd -= dt; if (this.fcd < 0) { this.fcd = rand(3, 7); const a = rand(TAU), n = 3, c = Math.random() < 0.5 ? C_CYAN : C_RED; for (let i = 0; i < n; i++) this.fighters.push({ x: Math.sin(a) * 700 + (i - 1) * 16, y: rand(70, 80) + i * 5, z: Math.cos(a) * 700 + i * 20, dx: -Math.sin(a + 0.2), dz: -Math.cos(a + 0.2), t: 6, c }); }
    for (let i = this.fighters.length - 1; i >= 0; i--) { const f = this.fighters[i]; f.t -= dt; f.x += f.dx * 250 * dt; f.z += f.dz * 250 * dt; fx.quad(f.x, f.y, f.z, 9, 3, 6, 0.85, 0.88, 0.95, 1, 0, 1, f.dx, 0, f.dz); fx.quad(f.x - f.dx * 22, f.y, f.z - f.dz * 22, 38, 2.4, 5, f.c.r * 1.6, f.c.g * 1.6, f.c.b * 1.6, 0.8, 1, 1, f.dx, 0, f.dz); if (f.t < 0) this.fighters.splice(i, 1); }
  }
  dispose() { this.group.removeFromParent(); this.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); if (o.material) for (const m of [].concat(o.material)) { for (const k of ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap']) if (m[k]) m[k].dispose(); m.dispose(); } }); for (const t of this.trash) t.dispose(); }

  terrain(fn, colorFn, size = 1500, seg = 150) {
    this.h = fn; const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, fn(P.getX(i), P.getZ(i))); g.computeVertexNormals(); const q = g, Q = q.attributes.position, C = new Float32Array(Q.count * 3), n = q.attributes.normal;
    for (let i = 0; i < Q.count; i++) { colorFn(Q.getX(i), Q.getY(i), Q.getZ(i), n.getY(i), _c0); C.set([_c0.r, _c0.g, _c0.b], i * 3); }
    q.setAttribute('color', new THREE.BufferAttribute(C, 3)); const m = new THREE.Mesh(q, worldMat({ roughness: 0.95 }, { scale: 0.022, amt: 0.75, bump: 0.95 })); m.receiveShadow = true; this.group.add(m); return m;
  }
  rock(seed, h, r0, r1, layers, colors, wob = 0.22) { // 侵食された岩山
    const seg = h > 12 ? 30 : 14, ny = h > 12 ? 20 : 7, P = [], C = [], I = [], sd = seed * 7.7, big = h > 12; for (let y = 0; y <= ny; y++) { const t = y / ny, step = big ? Math.floor(t * layers) / layers : t, tt = lerp(t, step, 0.55), R = lerp(r0, r1, Math.pow(tt, 0.85)); for (let i = 0; i <= seg; i++) { const a = ((i % seg) / seg) * TAU, cx = Math.cos(a), cz = Math.sin(a), n = fbm(cx * 1.7 + sd, cz * 1.7 + t * 1.3 + sd, 4) - 0.47, f = fbm(cx * 6 + sd, t * h * 0.16 + cz * 6, 3) - 0.45, k = R * (1 + n * wob * 4.2 + f * wob * 1.3) * (y === ny ? 0.82 : 1); P.push(cx * k, t * h + (y === ny ? n * h * 0.12 : 0), cz * k); const c = _c0.set(colors[Math.floor((t * h * 0.24 + n * 2.2 + 40)) % colors.length]).multiplyScalar(0.82 + f * 0.9); C.push(c.r, c.g, c.b); } }
    const w = seg + 1; for (let y = 0; y < ny; y++) for (let i = 0; i < seg; i++) { const a = y * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } const top = P.length / 3; P.push(0, h * 1.02, 0); _c0.set(colors[0]); C.push(_c0.r, _c0.g, _c0.b); for (let i = 0; i < seg; i++) I.push(ny * w + i, top, ny * w + i + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  rubbleSet(c = '#a9afba') { const r = seeded(4), L = []; for (let i = 0; i < 9; i++) { const g = new THREE.BoxGeometry(r(3, 9), r(2, 5), r(3, 9)); g.rotateX(r(-0.7, 0.7)); g.rotateY(r(TAU)); g.translate(r(-9, 9), r(0.3, 2), r(-9, 9)); L.push(tint(g, _c0.set(c).multiplyScalar(r(0.6, 1.05)).getStyle())); } this.set('rubble', flatGeo(THREE.mergeGeometries(L)), plainMat(), 200, {}); }

  // ── 海上都市 ──
  city(E) {
    const r = this.r, night = E.night, PITCH = 72;
    const tex = canvasTex(1024, 1024, (g, W) => { const m = W / PITCH, road = 9 * m, C = { a: '#3a3b3d', l: '#b8b4a8', s: '#77746e', b: '#625f5a', n: '#8a5a2a' }; g.fillStyle = C.a; g.fillRect(0, 0, W, W); g.fillStyle = C.s; g.fillRect(road, road, W - 2 * road, W - 2 * road); const q = road + 4 * m; g.fillStyle = C.b; g.fillRect(q, q, W - 2 * q, W - 2 * q); g.strokeStyle = 'rgba(14,14,14,.35)'; g.lineWidth = 2; for (let i = q; i < W - q; i += 4 * m) { g.beginPath(); g.moveTo(i, q); g.lineTo(i, W - q); g.moveTo(q, i); g.lineTo(W - q, i); g.stroke(); }
      g.strokeStyle = C.n; g.lineWidth = 5; g.strokeRect(road + 1 * m, road + 1 * m, W - 2 * road - 2 * m, W - 2 * road - 2 * m); g.fillStyle = C.l; for (let i = road + 40; i < W - road - 20; i += 70) { for (const e of [0, W - 6]) { g.fillRect(i, e, 36, 6); g.fillRect(e, i, 6, 36); } } for (let i = 0; i < 6; i++) { const o = 14 + i * 20; for (const e of [road + 4, W - road - 34]) { g.fillRect(o, e, 11, 30); g.fillRect(W - o - 11, e, 11, 30); g.fillRect(e, o, 30, 11); g.fillRect(e, W - o - 11, 30, 11); } } }, { repeat: 1, aniso: 16 });
    const S = PITCH * 11; tex.repeat.set(11, 11); const gm = new THREE.Mesh(new THREE.PlaneGeometry(S, S), worldMat({ map: tex, vertexColors: false, roughness: night ? 0.55 : 0.88 }, { scale: 0.02, amt: 0.8, bump: 0.35, wet: night ? 0.5 : 0.08 })); gm.rotation.x = -PI / 2; gm.receiveShadow = true; this.group.add(gm);
    // 海
    const seaC = E.sea ? E.sea : night ? ['#0a1218', '#3a4e58'] : ['#3a5260', '#f0d0a4']; this.sea = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, a: { value: col(seaC[0]) }, b: { value: col(seaC[1]) }, f: { value: scene.fog.color }, cp: { value: V3() } }, vertexShader: 'varying vec3 w; void main(){ vec4 q = modelMatrix*vec4(position,1.); w = q.xyz; gl_Position = projectionMatrix*viewMatrix*q; }', fragmentShader: `uniform float t; uniform vec3 a,b,f; varying vec3 w; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y);} float n(vec2 p){ vec2 i=floor(p),u=fract(p); u=u*u*(3.-2.*u); return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);} void main(){ vec2 p=w.xz*.045; float v=n(p+vec2(t*.25,0.))+n(p*2.1-vec2(0.,t*.35))*.6; float d=distance(w.xz,cameraPosition.xz); float s=smoothstep(1.12,1.18,v+.12*smoothstep(200.,1500.,d)); vec3 c=mix(a,mix(a,b,.35),smoothstep(.55,1.1,v)); c=mix(c,b,s*.8); c=mix(c,f,smoothstep(300.,2300.,d)); gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(7000, 7000), this.sea); sm.rotation.x = -PI / 2; sm.position.y = -7; this.group.add(sm); this.rT = 0; this.tick = (dt, cp) => { this.sea.uniforms.t.value += dt; if (E.blaze) this.burn(dt, cp); if (E.rain) { this.rT -= dt; while (this.rT < 0) { this.rT += 0.005; const x = cp.x + randS(46), z = cp.z + randS(46); fx.add({ x, y: cp.y + rand(4, 26), z, vx: 5, vy: -95, vz: 2, life: 0.42, s0: 0.1, stretch: 0.045, cell: 5, c: C_RAIN, k: 0.9, a: 0.5 }); } } };
    const rim = new THREE.Mesh(blockGeo([[S + 14, 10, 14, 0, -10, S / 2, '#6e6c68'], [S + 14, 10, 14, 0, -10, -S / 2, '#6e6c68'], [14, 10, S + 14, S / 2, -10, 0, '#6e6c68'], [14, 10, S + 14, -S / 2, -10, 0, '#6e6c68']]), plainMat()); this.group.add(rim);
    const F = [0, 1, 2, 3, 4].map((k) => facade(k, night)), cap = '#5b5955', gl = night ? '*#ff8a3a' : '#6e665a', g2 = night ? '*#5ac8ff' : '#54585c', dk = '#3a3b3d', T = [
      ['office', 0, [[22, 30, 22], [18, 5, 18, 0, 30, 0], [23, 0.9, 23, 0, 30, 0, cap], [6, 3, 5, 4, 35, 3, dk], [3, 2, 7, -5, 35, -2, dk], [0.3, 9, 0.3, -6, 35, 6, dk], [1.2, 34, 3, 11, 0, 0, dk], [1.2, 34, 3, -11, 0, 0, dk]], [11, 35, 11], 260],
      ['tower', 1, [[24, 34, 24], [21, 20, 21, 0, 34, 0], [15, 14, 15, 0, 54, 0], [25, 1, 25, 0, 34, 0, cap], [22, 1, 22, 0, 54, 0, cap], [2, 60, 5, 11.6, 0, 0, dk], [2, 60, 5, -11.6, 0, 0, dk], [5, 60, 2, 0, 0, 11.6, dk], [8, 4, 8, 0, 68, 0, dk, 0.7], [0.5, 18, 0.5, 2, 70, 0, dk], [0.5, 12, 0.5, -2, 70, 1, dk], [25.4, 0.5, 25.4, 0, 20, 0, g2]], [12, 68, 12], 460],
      ['slab', 2, [[42, 24, 14], [43, 0.8, 15, 0, 24, 0, cap], [8, 4, 6, -12, 24, 0, dk], [5, 3, 5, 10, 24, 0, dk], [3, 27, 15.4, -21, 0, 0, dk], [3, 27, 15.4, 21, 0, 0, dk], [14, 1.4, 3, 2, 24, 3, cap]], [22, 26, 7.5], 240],
      ['spire', 3, [[20, 44, 20, 0, 0, 0, null, 0.86], [15, 20, 15, 0, 44, 0, null, 0.6], [21, 1, 21, 0, 12, 0, gl], [18, 1, 18, 0, 44, 0, cap], [1.4, 56, 21, 0, 0, 0, dk, 0.7], [21, 56, 1.4, 0, 0, 0, dk, 0.7], [0.6, 16, 0.6, 0, 64, 0, dk]], [10, 62, 10], 380],
      ['shop', 0, [[18, 9, 14], [19, 0.8, 15, 0, 9, 0, cap], [5, 2, 4, 4, 9, 0, dk], [12, 2.2, 0.4, 0, 5, 7.2, gl]], [9, 10, 7], 70],
      ['block', 4, [[26, 18, 26], [20, 8, 20, 0, 18, 0], [27, 0.8, 27, 0, 18, 0, cap], [8, 3, 6, 3, 26, 2, dk], [3, 22, 27.4, 0, 0, 0, dk], [27.4, 0.5, 27.4, 0, 9, 0, g2]], [13, 25, 13], 230]];
    for (const [n, f, b, sol, hp] of T) this.set(n, blockGeo(b), F[f], n === 'tower' || n === 'spire' ? 170 : 90, { solid: sol, hp, kind: 'building' });
    const lampG = blockGeo([[0.5, 9, 0.5, 0, 0, 0, '#4c4d4f'], [4, 0.4, 0.6, 1.6, 9, 0, '#4c4d4f'], [2, 0.2, 0.5, 2.4, 8.8, 0, '*#ffd9a0']]); this.set('lamp', lampG, plainMat(), 260, { shadow: false });
const leaf = (q, x, y, z, c) => { const g = new THREE.IcosahedronGeometry(q, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const n = 0.72 + 0.62 * noise2(P.getX(i) * 1.3 + x * 9 + 40, P.getY(i) * 1.3 + P.getZ(i) * 1.7 + 40); P.setXYZ(i, P.getX(i) * n, P.getY(i) * n * 0.85, P.getZ(i) * n); } g.translate(x, y, z); g.computeVertexNormals(); return tint(g, c); };
    const tg = THREE.mergeGeometries([tint(new THREE.CylinderGeometry(0.2, 0.34, 3.4, 5).toNonIndexed().translate(0, 1.7, 0), '#2e2822'), leaf(1.8, 0, 4.3, 0, '#2a3324'), leaf(1.4, 1.2, 4.9, 0.5, '#323c2a'), leaf(1.3, -0.9, 5.3, -0.6, '#374230')]); this.set('tree', tg, plainMat({ metalness: 0, roughness: 1 }), 260, {});
    this.set('car', blockGeo([[2, 0.9, 4.6, 0, 0.6, 0, '#ffffff', 0.94], [1.7, 0.7, 2.4, 0, 1.5, -0.2, '#1a1f24', 0.8], [1.6, 0.2, 0.1, 0, 0.9, 2.3, '*#ffe0b0'], [1.6, 0.2, 0.1, 0, 0.9, -2.3, '*#ff3a20']]), plainMat(), 220, { shadow: false });
    this.set('holo', THREE.mergeGeometries([new THREE.PlaneGeometry(1, 1), new THREE.PlaneGeometry(1, 1).rotateY(PI)]), new THREE.MeshBasicMaterial({ map: canvasTex(256, 512, (g) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, 256, 512); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, 236, 492); g.fillStyle = 'rgba(255,255,255,.35)'; for (let y = 20; y < 490; y += 10) g.fillRect(16, y, 224, 4); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 150, 62, 0, TAU); g.fill(); g.clearRect(98, 120, 60, 60); g.font = '900 60px Arial'; g.textAlign = 'center'; g.fillText('LUMINA', 128, 330, 210); g.fillRect(40, 370, 176, 18); g.fillRect(40, 404, 120, 18); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: col(night ? '#ff9a4a' : '#ffb870').multiplyScalar(night ? 1.3 : 0.7) }), 40, { shadow: false }); this.rubbleSet('#75726c');
    if (E.port) { this.set('crate', blockGeo([[13, 5.2, 5.2, 0, 0, 0, '#ffffff'], [0.4, 5.3, 5.3, -5, 0, 0, '#8a8a86'], [0.4, 5.3, 5.3, 0, 0, 0, '#8a8a86'], [0.4, 5.3, 5.3, 5, 0, 0, '#8a8a86']]), plainMat(), 260, { solid: [6.5, 5.2, 2.6], hp: 60, kind: 'building' }); this.set('crane', blockGeo([[3, 46, 3, -14, 0, 8, '#a8702a'], [3, 46, 3, 14, 0, 8, '#a8702a'], [3, 46, 3, -14, 0, -8, '#a8702a'], [3, 46, 3, 14, 0, -8, '#a8702a'], [34, 4, 22, 0, 44, 0, '#8a5a22'], [5, 4, 96, 0, 48, -18, '#a8702a'], [8, 7, 9, 0, 40, 12, '#4a4e52'], [0.5, 20, 0.5, 0, 28, -40, '#2b2d31'], [7, 2, 7, 0, 27, -40, '#4a4e52']]), plainMat(), 12, {}); }
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
      const cx = i * PITCH, cz = j * PITCH, d = Math.max(Math.abs(i), Math.abs(j)), avenue = i === 0 || (j === 0 && Math.abs(i) < 3), Q = 13.5;
      for (const [a, b, ry] of [[-26, -27.5, 0], [26, 27.5, PI]]) this.put('lamp', cx + a, cz + b, { ry });
      if (avenue) { if (!(i === 0 && Math.abs(j) < 2)) for (const [a, b] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) if (r() < 0.75) this.put('tree', cx + a, cz + b, { s: r(0.7, 1.0), ry: r(TAU) }); if (d > 1 && r() < 0.5) this.put('shop', cx, cz, { ry: r.pick([0, PI / 2, PI]) }); continue; }
      if (E.port && j < -1) { this.yard(r, cx, cz); continue; } const k = r(); // 街区の種類
      if (k < 0.12) { for (let q = 0; q < 6; q++) this.put('tree', cx + r(-22, 22), cz + r(-22, 22), { s: r(0.8, 1.2), ry: r(TAU) }); continue; }
      if (d >= 4 || k < 0.3) { const n = r.pick(['tower', 'spire', 'tower']); this.put(n, cx + r(-8, 8), cz + r(-8, 8), { s: r(0.95, 1.15), sy: r(0.8, 1.3) }); if (r() < 0.6) this.put('shop', cx + r.pick([-19, 19]), cz + r.pick([-20, 20])); }
      else if (k < 0.55) { this.put('slab', cx, cz - 17, { ry: 0, sy: r(0.8, 1.2) }); this.put(r.pick(['slab', 'slab', 'shop']), cx, cz + 17, { sy: r(0.7, 1.1) }); }
      else if (k < 0.8) { for (const [a, b] of [[-Q, -Q], [Q, -Q], [-Q, Q], [Q, Q]]) { const t = r(); if (t < 0.35) this.put('shop', cx + a, cz + b, { ry: r.pick([0, PI / 2]) }); else if (t < 0.75) this.put('office', cx + a, cz + b, { s: 0.95, sy: r(0.6, 1.15) }); } }
      else { this.put('block', cx - 9, cz - 9, { sy: r(0.8, 1.3) }); this.put('office', cx + 16, cz + 16, { s: 0.85, sy: r(0.6, 1) }); }
      if (r() < 0.2) this.put('holo', cx + r(-20, 20), cz + 31, { y: r(20, 34), s: 11, sy: 22 });
    }
    for (let i = 0; i < 200; i++) { const v = r() < 0.5, l = r.pick([-5, 5]), a = (Math.floor(r(-5, 6)) + 0.5) * PITCH + l, b = r(-380, 380); this.put('car', v ? a : b, v ? b : a, { ry: (v ? 0 : PI / 2) + (l > 0 ? 0 : PI), c: r.pick(['#8a8a86', '#5a5c5e', '#7a3a22', '#3a4a58', '#26282b', '#9a7a40']) }); }
    // 遠くの超高層と軌道エレベーター
    for (let i = 0; i < 74; i++) { const a = r(TAU), d = r(560, 1350); this.put(r.pick(['tower', 'spire']), Math.sin(a) * d, Math.cos(a) * d, { y: -7, s: r(1.6, 3.4), sy: r(2, 5), ghost: 1 }); }
    const el = new THREE.Mesh(blockGeo([[70, 40, 70, 0, -8, 0, '#6e6c68', 0.6], [22, 2600, 22, 0, 30, 0, '#8a8780', 0.5], [60, 14, 60, 0, 240, 0, '#5b5955', 0.8], [44, 10, 44, 0, 520, 0, '#5b5955', 0.8], [2, 2600, 23, 0, 30, 0, '*#ffb060', 0.5]]), plainMat()); el.position.set(-620, 0, -1050); this.group.add(el);
  }
  yard(r, cx, cz) {
    if (r() < 0.34) { this.put('crane', cx, cz, { ry: r.pick([0, PI]) }); for (const [x, z] of [[-14, 8], [14, 8], [-14, -8], [14, -8]]) this.addOb({ x: cx + x, z: cz + z, y: 0, hw: 1.8, hd: 1.8, h: 46, hp: 1e9 }); return; }
    const C = ['#8a3a24', '#2f5272', '#59664a', '#a8702a', '#7a7a76', '#34444c']; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (r() < 0.3) continue; const n = r() < 0.5 ? 1 : r() < 0.6 ? 2 : 3, x = cx + (i - 1) * 17, z = cz + (j - 1) * 15; for (let q = 0; q < n; q++) this.put('crate', x + r(-0.4, 0.4), z, { y: q * 5.2, c: r.pick(C) }); }
  }
  burn(dt, cp) {
    this.fiT = (this.fiT || 0) - dt; while (this.fiT < 0) { this.fiT += 0.03; const x = cp.x + randS(90), z = cp.z + randS(90); fx.add({ x, y: cp.y + rand(-14, 26), z, vx: 9 + randS(6), vy: rand(4, 14), vz: randS(7), life: rand(1.2, 2.4), s0: rand(0.3, 0.7), s1: 0.1, cell: 0, c: C_FIRE, k: 2.4, a: 0.9 }); }
    if (!this.fires) { const L = this.obs.filter((o) => o.kind === 'building' && hyp(o.x, o.z) < 300), r = seeded(8); this.fires = L.filter(() => r() < 0.16); } this.fjT = (this.fjT || 0) - dt; if (this.fjT > 0) return; this.fjT = 0.05; const o = pick(this.fires); if (!o || !o.alive || hyp(o.x - cp.x, o.z - cp.z) > 260) return;
    const x = o.x + randS(o.hw), z = o.z + randS(o.hd), y = Math.random() < 0.6 ? o.top : o.y + rand(4, o.h); fx.add({ x, y, z, vy: rand(12, 24), vx: 5, life: rand(0.5, 0.9), s0: 10, s1: 3, cell: 0, c: C_FIRE, k: 1.8, spin: randS(2) }); if (Math.random() < 0.5) fx.add({ x, y: y + 6, z, vy: rand(10, 18), vx: 10, life: rand(2, 3.4), s0: 8, s1: rand(24, 38), cell: 2, c: C_SOOT, a: 0.5, add: 0, spin: randS(0.6), ease: 1 });
  }
  // ── 砂漠の惑星 ──
  desert(E) {
    const r = this.r, tone = E.tone || ['#8a6444', '#c79a6a'], sp = 1, D = (x, z) => { const d = hyp(x, z), far = smooth((d - 330) / 330); return (fbm(x * 0.006 + 40, z * 0.006 + 9, 3) - 0.45) * 16 * sp + Math.sin(x * 0.03 + fbm(x * 0.01, z * 0.01, 2) * 6) * 1.3 + far * (18 + 60 * fbm(x * 0.004 + 3, z * 0.004, 3)); };
    this.terrain(D, (x, y, z, n, c) => c.set(tone[0]).lerp(_c1.set(tone[1]), clamp01((n - 0.93) * 12)).multiplyScalar(0.9 + 0.2 * noise2(x * 0.03, z * 0.03)));
    const L = E.rock || ['#8a5a3e', '#a87650', '#74482f', '#b88a60']; [[60, 26, 17], [38, 30, 22], [84, 20, 12]].forEach(([h, a, b], i) => this.set('mesa' + i, this.rock(20 + i, h, a, b, 7, L), plainMat(), 48, { solid: [a * 0.95, h * 0.98, a * 0.95], round: true })); this.set('stone', this.rock(31, 5, 4, 2, 2, L, 0.35), plainMat(), 220, { shadow: false });
    this.set('dome', this.domeGeo('#a89c88', '#6a5a48', '#4a4c4e'), plainMat(), 20, { solid: [13, 13, 13], hp: 220, kind: 'building', round: true }); this.set('tank', blockGeo([[9, 16, 9, 0, 0, 0, '#8a8070', 0.9], [10, 1.0, 10, 0, 6, 0, '#7a3a20'], [5, 3, 5, 0, 16, 0, '#4a4640'], [0.4, 8, 0.4, 2, 16, 0, '#4a4640']]), plainMat(), 40, { solid: [4.5, 18, 4.5], hp: 90, kind: 'building' }); this.rubbleSet('#8a7258');
    for (let i = 0; i < (E.mesa || 30); i++) { const a = r(TAU), d = r(E.near || 120, 330); this.put('mesa' + (i % 3), Math.sin(a) * d, Math.cos(a) * d, { s: r(0.6, 1.15), ry: r(TAU) }); } for (let i = 0; i < 48; i++) { const a = r(TAU), d = r(430, 1000); this.put('mesa' + (i % 3), Math.sin(a) * d, Math.cos(a) * d, { s: r(1.4, 3), ry: r(TAU), ghost: 1 }); }
    for (let i = 0; i < 180; i++) { const a = r(TAU), d = Math.sqrt(r()) * 420; this.put('stone', Math.sin(a) * d, Math.cos(a) * d, { s: r(0.3, 1.5), ry: r(TAU) }); } for (const [cx, cz] of [[-150, -110], [170, -60], [30, -210], [-60, 170]]) { this.put('dome', cx, cz, { s: r(0.9, 1.2) }); this.put('dome', cx + 34, cz + 14, { s: 0.75 }); for (let i = 0; i < 4; i++) this.put('tank', cx + r(-30, 30), cz + 32 + r(-8, 8)); }
    this.wrecks([[60, 40, 1.9], [-90, 40, 0.4], [110, 150, 2.6]]); this.sandT = 0; this.tick = (dt, cp) => { this.sandT -= dt; while (this.sandT < 0) { this.sandT += E.storm ? 0.022 : 0.09; const a = rand(TAU), d = rand(20, 130), x = cp.x + Math.sin(a) * d, z = cp.z + Math.cos(a) * d; fx.add({ x, y: this.h(x, z) + rand(1, 8), z, vx: E.storm ? 62 : 26, vz: E.storm ? 24 : 9, vy: 1, life: 1.8, s0: E.storm ? 14 : 8, s1: E.storm ? 34 : 22, cell: 9, c: fx.dustC, a: E.storm ? 0.3 : 0.22, add: 0, fin: 0.3 }); } };
  }
  domeGeo(a, b, c) { const L = [tint(new THREE.SphereGeometry(13, 12, 6, 0, TAU, 0, PI / 2), a), tint(new THREE.CylinderGeometry(14, 14.6, 3, 14), b), tint(new THREE.CylinderGeometry(3, 4, 3, 8).translate(0, 13, 0), c)].map((g) => { const q = g.index ? g.toNonIndexed() : g; return q; }); return flatGeo(THREE.mergeGeometries(L)); }
  // 埋もれた機体の残骸
  wrecks(list) { for (const [x, z, a] of list) { const side = pick(['empire', 'republic']), m = foeModel(this.r() < 0.5 ? 'grunt' : 'heavy', side), R = new Rig(m, 1); for (let i = 0; i < 30; i++) R.animate(0.1, { speed: 0, dirX: 0, dirZ: 1, ground: true, vy: 0, pose: POSES.stagger }); R.group.position.set(x, this.h(x, z) - 9.5, z); R.group.rotation.set(-0.5, a, 0.3); R.mat.userData.u.uGlow.value = 0.05; R.mat.userData.u.uBurn.value = 0.75; this.group.add(R.group); this.addOb({ x, z, y: this.h(x, z), hw: 4, hd: 4, h: 6, hp: 1e9, round: true }); } }
  // ── 氷の衛星 ──
  ice(E) {
    const r = this.r, D = (x, z) => { const d = hyp(x, z), far = smooth((d - 330) / 320), k = fbm(x * 0.007 + 11, z * 0.007 + 31, 3); return (k - 0.45) * 15 + (Math.abs(fbm(x * 0.012, z * 0.012 + 5, 3) - 0.46) < 0.018 && d > 40 ? -2.5 : 0) + far * (20 + 110 * fbm(x * 0.005 + 8, z * 0.005 + 2, 3)); };
    this.terrain(D, (x, y, z, n, c) => { c.set('#8fa6b2').lerp(_c1.set('#d8e4ea'), clamp01((n - 0.93) * 12)); if (fbm(x * 0.012, z * 0.012 + 5, 3) < 0.48 && fbm(x * 0.012, z * 0.012 + 5, 3) > 0.44) c.set('#4a7a90'); });
    const crystal = (s) => { const q = seeded(s), L = []; for (let i = 0; i < 6; i++) { const h = q(14, 46) * (i ? 0.6 : 1), w = q(3, 6.5), g = new THREE.CylinderGeometry(w * 0.72, w, h, 6).toNonIndexed(), t = new THREE.ConeGeometry(w * 0.72, w * 1.6, 6).toNonIndexed(); t.translate(0, h / 2 + w * 0.8, 0); const m = THREE.mergeGeometries([tint(g, q.pick(['#5a8ea4', '#4a7c96', '#7ab0c4'])), tint(t, '#a8d0de')]); m.translate(0, h / 2 - 2, 0); if (i) { m.rotateX(q(-0.55, 0.55)); m.rotateZ(q(-0.55, 0.55)); m.translate(q(-6, 6), 0, q(-6, 6)); } L.push(m); } return flatGeo(THREE.mergeGeometries(L)); };
    for (let i = 0; i < 3; i++) this.set('cry' + i, crystal(50 + i), plainMat({ roughness: 0.18, metalness: 0.1, emissive: col('#1a5a78'), emissiveIntensity: E.glow || 0.22, envMapIntensity: 1.6 }, { amt: 0.4, bump: 0.25 }), 60, { solid: [9, 40, 9], hp: 170, round: true, kind: 'crystal' });
    this.set('berg', this.rock(61, 50, 30, 16, 6, ['#8aa4b2', '#b8ccd6', '#6f8c9c']), plainMat(), 60, { solid: [29, 48, 29], round: true }); this.set('dome', this.domeGeo('#8a9298', '#4a545c', '#3a4046'), plainMat(), 16, { solid: [13, 13, 13], hp: 220, kind: 'building', round: true }); this.rubbleSet('#7a98a6');
    for (let i = 0; i < 70; i++) { const a = r(TAU), d = r(70, 330); this.put('cry' + (i % 3), Math.sin(a) * d, Math.cos(a) * d, { s: r(0.4, 1.15), ry: r(TAU) }); } for (let i = 0; i < 12; i++) { const a = r(TAU), d = r(150, 330); this.put('berg', Math.sin(a) * d, Math.cos(a) * d, { s: r(0.6, 1), ry: r(TAU) }); } for (let i = 0; i < 40; i++) { const a = r(TAU), d = r(440, 1000); this.put('berg', Math.sin(a) * d, Math.cos(a) * d, { s: r(1.4, 3.4), ry: r(TAU), ghost: 1 }); }
    for (const [x, z] of [[-60, -120], [-28, -132], [110, 60]]) this.put('dome', x, z, {}); this.wrecks([[70, -40, 1]]); this.snT = 0; this.tick = (dt, cp) => { this.snT -= dt; while (this.snT < 0) { this.snT += 0.016; fx.add({ x: cp.x + randS(60), y: cp.y + rand(-5, 30), z: cp.z + randS(60), vx: 9, vz: 4, vy: -7, life: 2.2, s0: 0.35, cell: 0, c: C_WHITE, k: 1.2, a: 0.8, fin: 0.2 }); } };
  }
  // ── 月面 ──
  moon(E) {
    const r = this.r, cr = []; for (let i = 0; i < 46; i++) { const a = r(TAU), d = i < 16 ? r(70, 320) : r(330, 700); cr.push([Math.sin(a) * d, Math.cos(a) * d, r(16, i < 16 ? 44 : 110)]); }
    const D = (x, z) => { let h = (fbm(x * 0.008 + 5, z * 0.008 + 77, 3) - 0.45) * 10; for (const [cx, cz, R] of cr) { const d = hyp(x - cx, z - cz) / R; if (d < 1.5) h += d < 1 ? R * 0.16 * (d * d * 1.35 - 1) + 0 : R * 0.056 * (1 - (d - 1) / 0.5); } const far = smooth((hyp(x, z) - 340) / 340); return h + far * (16 + 90 * fbm(x * 0.004 + 1, z * 0.004 + 6, 3)); };
    this.terrain(D, (x, y, z, n, c) => c.set((E.tone || ['#5c5b5e'])[0]).lerp(_c1.set((E.tone || [0, '#8c8a88'])[1]), clamp01((n - 0.86) * 7)).multiplyScalar(0.86 + 0.24 * noise2(x * 0.06, z * 0.06)), 1500, 170);
    this.set('stone', this.rock(31, 5, 4, 2, 2, ['#5e5d60', '#777574'], 0.35), plainMat(), 260, { shadow: false }); this.set('crag', this.rock(44, 44, 20, 8, 5, ['#636265', '#757376', '#504f52'], 0.3), plainMat(), 70, { solid: [18, 42, 18], round: true });
    this.set('dome', this.domeGeo('#7c7f84', '#4a4d52', '#36383c'), plainMat(), 20, { solid: [13, 13, 13], hp: 220, kind: 'building', round: true }); this.set('pylon', blockGeo(E.throne ? [[8, 54, 8, 0, 0, 0, '#25231f', 0.7], [14, 3, 14, 0, 0, 0, '#9a7434'], [10, 2, 10, 0, 18, 0, '#9a7434'], [0.7, 44, 8.4, 0, 5, 0, '*#ffb43a', 0.7], [10, 3, 10, 0, 52, 0, '#c89a4a', 0.7], [3, 12, 3, 0, 55, 0, '#c89a4a', 0.1]] : [[6, 40, 6, 0, 0, 0, '#6a6d72', 0.6], [12, 3, 12, 0, 0, 0, '#3c3f44'], [0.6, 30, 6.4, 0, 4, 0, '*#ff5a2a', 0.7], [9, 3, 9, 0, 38, 0, '#3c3f44']]), plainMat(), 40, { solid: [4, 40, 4], hp: 160, kind: 'building' }); this.rubbleSet('#6e6d70');
    for (let i = 0; i < 220; i++) { const a = r(TAU), d = Math.sqrt(r()) * 420; this.put('stone', Math.sin(a) * d, Math.cos(a) * d, { s: r(0.3, 1.7), ry: r(TAU) }); } for (let i = 0; i < 14; i++) { const a = r(TAU), d = r(170, 330); this.put('crag', Math.sin(a) * d, Math.cos(a) * d, { s: r(0.6, 1.2), ry: r(TAU) }); } for (let i = 0; i < 44; i++) { const a = r(TAU), d = r(440, 1000); this.put('crag', Math.sin(a) * d, Math.cos(a) * d, { s: r(1.6, 4), ry: r(TAU), ghost: 1 }); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; this.put('pylon', Math.sin(a) * 250, Math.cos(a) * 250, {}); } for (const [x, z] of [[-190, -90], [-160, -110], [200, 40], [170, 70]]) this.put('dome', x, z, { s: r(0.9, 1.2) }); this.wrecks([[90, 90, 1], [-100, 60, 2.2]]);
    if (E.throne) return this.castle();
    const base = new THREE.Mesh(blockGeo([[190, 60, 130, 0, -10, 0, '#3c3f44', 0.8], [120, 60, 80, 0, 48, 0, '#4a4d52', 0.7], [40, 90, 40, 0, 100, 0, '#36393e', 0.6], [192, 5, 132, 0, 20, 0, '*#ff5a2a', 0.98], [122, 4, 82, 0, 70, 0, '*#ff5a2a', 0.98], [24, 40, 160, 80, -10, 40, '#36393e'], [24, 40, 160, -80, -10, 40, '#36393e']]), plainMat()); base.position.set(0, 10, -560); this.group.add(base);
  }
  // 王の城：奥にそびえる王冠の形の塔と、戦場へ続く柱の列
  castle() {
    const K = '#1f1d1b', g = '#a87c36', G2 = '#d6ac5a', L = '*#ffb43a', B = [[260, 46, 150, 0, -10, 0, K, 0.86], [264, 6, 154, 0, 22, 0, L, 0.97], [190, 70, 110, 0, 36, 0, '#2b2824', 0.8], [194, 5, 114, 0, 74, 0, g, 0.98], [120, 60, 80, 0, 104, 0, K, 0.8], [30, 60, 30, 0, 160, 0, '#2b2824', 0.7]];
    for (let i = 0; i < 7; i++) { const u = (i - 3) / 3, x = u * 92, h = 150 - Math.abs(u) * 56; B.push([15, h, 15, x, 92 - Math.abs(u) * 26, 30, g, 0.16], [16, 5, 16, x, 92 - Math.abs(u) * 26, 30, G2], [2.4, h * 0.7, 15.6, x, 94 - Math.abs(u) * 26, 30, L, 0.2]); }
    const m = new THREE.Mesh(blockGeo(B), plainMat({ metalness: 0.45, roughness: 0.55 })); m.position.set(0, 6, -590); m.scale.setScalar(1.25); this.group.add(m);
  }
}
const _near2 = [], _near = [], _c1 = new THREE.Color(), C_BLUE = col('#4aa8ff'), C_RAIN = col('#a8c4d4');
