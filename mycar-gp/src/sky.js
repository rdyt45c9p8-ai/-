// 空。シェーダーで描いて立方体の画像に焼き、背景と映り込みの両方に使う
import * as THREE from "three";

export function bakeSky(renderer, o, size = 1024) {
  const C = (v) => ({ value: new THREE.Color(v) });
  const u = {
    top: C(o.top), hor: C(o.horizon), low: C(o.low ?? o.horizon), haze: C(o.haze ?? o.horizon), sunC: C(o.sunColor ?? 0xfff2df),
    sunD: { value: new THREE.Vector3(...(o.sunDir ?? [0.4, 0.6, 0.3])).normalize() },
    sunSize: { value: o.sunSize ?? 0.02 }, glow: { value: o.glow ?? 1 }, cloudC: C(o.cloudColor ?? 0xffffff), cloudS: C(o.cloudShade ?? 0x8fa2b8),
    cover: { value: o.cover ?? 0.45 }, cirrus: { value: o.cirrus ?? 0.4 }, stars: { value: o.stars ?? 0 }, moon: { value: o.moon ? 1 : 0 }, seed: { value: o.seed ?? 1 }, city: C(o.city ?? 0x000000),
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
    precision highp float; varying vec3 vD;
    uniform vec3 top, hor, low, haze, sunC, sunD, cloudC, cloudS, city; uniform float sunSize, glow, cover, cirrus, stars, moon, seed;
    float h31(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973) + seed*.017); p += dot(p, p.yxz + 33.33); return fract((p.x+p.y)*p.z); }
    float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y), mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fbm(vec3 p){ float s=0.0,a=0.5; for(int i=0;i<7;i++){ s+=a*n3(p); p=p*2.07+vec3(7.1,3.3,5.7); a*=0.5; } return s; }
    float dens(vec2 p){ float b = fbm(vec3(p*0.55, seed)); float e = fbm(vec3(p*2.1+4.0, seed+3.0)); return b*0.78 + e*0.30; }
    void main(){
      vec3 d = normalize(vD); float y = d.y;
      float t = pow(clamp(y, 0.0, 1.0), 0.42);
      vec3 c = mix(hor, top, smoothstep(0.0, 1.0, t));
      c = mix(c, haze, exp(-max(y,0.0)*9.0)*0.7);
      if (y < 0.0) c = mix(haze, low, smoothstep(0.0, -0.18, y));
      float sd = max(dot(d, sunD), 0.0);
      c += sunC * (pow(sd, 5.0)*0.07 + pow(sd, 32.0)*0.16 + pow(sd, 350.0)*0.55) * glow;
      c += city * exp(-max(y,0.0)*7.0);
      if (stars > 0.0 && y > 0.0) {
        for (int k=0;k<2;k++){ float sc = 160.0 + float(k)*90.0; vec3 q = d*sc, id = floor(q), f = fract(q)-0.5; float r = h31(id+float(k)*13.0);
          if (r > 0.982) { vec3 of = vec3(h31(id+1.7),h31(id+3.3),h31(id+5.9))-0.5; c += vec3(0.85,0.92,1.0) * smoothstep(0.22,0.0,length(f-of*0.5)) * stars * (0.3+h31(id+2.2)) * smoothstep(0.02,0.35,y); } }
      }
      float md = distance(d, sunD);
      if (moon > 0.5) { float cr = n3(d*40.0)*0.6+n3(d*95.0)*0.4; c = mix(c, sunC*(0.75+0.4*cr), smoothstep(sunSize, sunSize-0.004, md)); c += sunC*exp(-md*9.0)*0.12; }
      else c += sunC * smoothstep(sunSize*1.5, sunSize*0.6, md) * 6.0;
      if (y > 0.0) {
        // うすい雲（高い空）
        vec2 q = d.xz/(y+0.12); float ci = fbm(vec3(q.x*0.5+q.y*0.2, q.y*2.6-q.x*0.4, seed+9.0)); float ca = smoothstep(0.5,0.85,ci) * cirrus * smoothstep(0.03,0.35,y);
        c = mix(c, cloudC*0.96+sunC*pow(sd,6.0)*0.25, ca*0.55);
        // 積雲。太陽の方へ少しずらした濃さとの差で、明るい面と影を分ける
        vec2 p = d.xz/(y+0.085)*0.8 + seed; float n = dens(p); float th = mix(0.86, 0.40, cover);
        float a = smoothstep(th, th+0.13, n);
        if (a > 0.0) {
          vec2 sdr = normalize(sunD.xz + 1e-4); float n1 = dens(p + sdr*0.10), n2 = dens(p + sdr*0.26);
          float thick = clamp((n-th)*3.2, 0.0, 1.0);
          float lit = clamp(0.62 + (n-n1)*4.2 + (n-n2)*1.6 - thick*0.38, 0.0, 1.0);
          vec3 cc = mix(cloudS, cloudC, lit); cc += sunC*pow(sd, 7.0)*(1.0-thick)*0.65*glow;
          float fade = smoothstep(0.015, 0.16, y);
          c = mix(c, mix(haze, cc, 0.35+0.65*smoothstep(0.02,0.3,y)), a*fade*0.97);
        }
      }
      gl_FragColor = vec4(c, 1.0);
    }`,
  });
  const scene = new THREE.Scene(), mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mat);
  scene.add(mesh);
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cam = new THREE.CubeCamera(0.1, 100, rt), tm = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  cam.update(renderer, scene);
  renderer.toneMapping = tm;
  mesh.geometry.dispose();
  mat.dispose();
  return rt;
}

// 映り込み用の環境
export function bakeEnv(renderer, skyTex, { ground = 0x55574f, boost = 1, lights = null } = {}) {
  const pm = new THREE.PMREMGenerator(renderer), s = new THREE.Scene();
  s.background = skyTex;
  s.backgroundIntensity = boost;
  const add = (g, c, p, r) => {
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(...p);
    if (r) m.rotation.set(...r);
    s.add(m);
    return m;
  };
  add(new THREE.CircleGeometry(70, 24), ground, [0, -2, 0], [-Math.PI / 2, 0, 0]);
  // 夜は、街灯の列が車体に映る
  if (lights) for (const x of [-9, 9]) for (let z = -40; z <= 40; z += 10) add(new THREE.PlaneGeometry(2.4, 1), new THREE.Color(...lights), [x, 9, z], [Math.PI / 2, 0, 0]);
  const env = pm.fromScene(s, 0.012, 0.1, 100);
  pm.dispose();
  s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return env;
}
