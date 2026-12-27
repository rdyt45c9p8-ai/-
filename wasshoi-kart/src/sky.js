// 空。シェーダーで描いて立方体の画像に焼き、背景と映り込みの両方に使う
import * as THREE from "three";

export function bakeSky(renderer, o, size = 1024) {
  const u = {
    top: { value: new THREE.Color(o.top) },
    mid: { value: new THREE.Color(o.mid) },
    hor: { value: new THREE.Color(o.horizon) },
    low: { value: new THREE.Color(o.low ?? o.horizon) },
    sunC: { value: new THREE.Color(o.sunColor ?? 0xfff2cf) },
    sunD: { value: new THREE.Vector3(...(o.sunDir ?? [0.4, 0.6, 0.3])).normalize() },
    sunSize: { value: Math.max(0.0005, o.sunSize ?? 0.045) },
    sunGlow: { value: o.sunGlow ?? 1 },
    cloudC: { value: new THREE.Color(o.cloudColor ?? 0xffffff) },
    cloudS: { value: new THREE.Color(o.cloudShade ?? 0xb9d3ee) },
    cloudAmt: { value: o.clouds ?? 0.5 },
    puff: { value: o.puffs ?? 1 },
    stars: { value: o.stars ?? 0 },
    aurora: { value: o.aurora ?? 0 },
    moon: { value: o.moon ?? 0 },
    rays: { value: o.rays ?? 0 },
    milky: { value: o.milky ?? 0 },
    seed: { value: o.seed ?? 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    vertexShader: /* glsl */ `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
    precision highp float;
    varying vec3 vD;
    uniform vec3 top, mid, hor, low, sunC, sunD, cloudC, cloudS;
    uniform float sunSize, sunGlow, cloudAmt, puff, stars, aurora, moon, rays, milky, seed;
    float h1(float n){ return fract(sin(n*127.1+seed)*43758.5453); }
    float h21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7))+seed*3.1)*43758.5453); }
    float h31(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7))+seed)*43758.5453); }
    float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fbm(vec3 p){ float s=0.0,a=0.5; for(int i=0;i<6;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=0.5; } return s; }
    void main(){
      vec3 d = normalize(vD);
      float y = d.y;
      vec3 c = y > 0.0 ? mix(mix(hor, mid, smoothstep(0.0, 0.28, y)), top, smoothstep(0.2, 0.85, y)) : mix(hor, low, smoothstep(0.0, -0.25, y));
      float sd = max(dot(d, sunD), 0.0);
      // 太陽のまわりの光
      c += sunC * (pow(sd, 8.0)*0.16 + pow(sd, 64.0)*0.32) * sunGlow;
      if(rays > 0.0){
        vec3 sx = normalize(cross(sunD, vec3(0.0,1.0,0.0))); vec3 sy = cross(sx, sunD);
        float a = atan(dot(d,sy), dot(d,sx));
        float r = 0.5+0.5*sin(a*9.0+seed); r *= 0.5+0.5*sin(a*17.0-seed*2.0);
        c += sunC * r * pow(sd, 5.0) * 0.35 * rays;
      }
      // 星
      if(stars > 0.0 && y > -0.05){
        for(int k=0;k<3;k++){
          float sc = 90.0 + float(k)*70.0;
          vec3 q = d*sc; vec3 id = floor(q); vec3 f = fract(q)-0.5;
          float r = h31(id+float(k)*13.0);
          if(r > 0.965){
            vec3 o = vec3(h31(id+1.7),h31(id+3.3),h31(id+5.9))-0.5;
            float m = smoothstep(0.20, 0.0, length(f - o*0.5));
            vec3 tint = mix(vec3(0.7,0.85,1.0), vec3(1.0,0.86,0.7), h31(id+9.1));
            c += tint * m * stars * (0.5 + 1.5*h31(id+2.2)) * smoothstep(-0.02,0.2,y);
          }
        }
      }
      if(milky > 0.0){
        vec3 ax = normalize(vec3(0.55, 0.62, -0.56));
        float b = abs(dot(d, ax));
        float n = fbm(d*4.0 + 3.0);
        float band = smoothstep(0.42, 0.0, b + (n-0.5)*0.35);
        vec3 mc = mix(vec3(0.25,0.35,0.95), vec3(1.0,0.55,0.85), fbm(d*2.4+11.0));
        c += mc * band * (0.25 + 0.9*n*n) * milky * smoothstep(-0.1,0.25,y);
        float dust = smoothstep(0.5,0.75, fbm(d*7.0+20.0));
        c *= 1.0 - dust*band*0.35*milky;
      }
      // オーロラ
      if(aurora > 0.0 && y > 0.0){
        float az = atan(d.x, d.z);
        for(int k=0;k<4;k++){
          float fk = float(k);
          float wave = sin(az*(2.0+fk)+fk*2.1+seed)*0.10 + sin(az*5.0+fk*4.0)*0.045 + 0.20 + fk*0.11;
          float cur = smoothstep(0.0,0.02,y-wave) * exp(-(y-wave)*(5.5-fk*0.5));
          float str = 0.55+0.45*sin(az*(46.0+fk*13.0)+sin(az*9.0)*3.0);
          vec3 ac = mix(vec3(0.12,1.0,0.62), vec3(0.55,0.30,1.0), smoothstep(0.0,0.42,y-wave+fk*0.05));
          float fade = 0.5+0.5*sin(az*1.0+fk*1.9);
          c += ac * cur * (0.35+0.65*str) * aurora * 0.42 * fade;
        }
      }
      // 月
      if(moon > 0.0){
        float md = distance(d, sunD);
        float disc = smoothstep(sunSize*2.0, sunSize*2.0-0.006, md);
        float cr = n3(d*38.0+4.0)*0.6 + n3(d*90.0)*0.4;
        vec3 mcol = sunC * (0.86 + 0.22*cr) * 1.25;
        c = mix(c, mcol, disc);
        c += sunC * exp(-md*7.0) * 0.38 * moon;
      } else {
        float md = distance(d, sunD);
        c = mix(c, sunC*2.4, smoothstep(sunSize, sunSize*0.72, md));
      }
      // うす雲
      if(cloudAmt > 0.0 && y > 0.0){
        vec2 p = d.xz/(y+0.18);
        float n = fbm(vec3(p*1.15, seed)) ;
        float n2 = fbm(vec3(p*1.15 + sunD.xz*0.16, seed));
        float dens = smoothstep(0.62-cloudAmt*0.3, 0.86-cloudAmt*0.16, n);
        float lit = clamp(0.62 + (n-n2)*4.5, 0.0, 1.0);
        vec3 cc = mix(cloudS, cloudC, lit);
        c = mix(c, cc, dens * smoothstep(0.02, 0.3, y) * 0.85);
      }
      // もこもこした入道雲
      if(puff > 0.0){
        float az = atan(d.x, d.z);
        for(int layer=0; layer<2; layer++){
          float fl = float(layer);
          float cells = 9.0 + fl*4.0;
          float best = 0.0; float litB = 0.0;
          float ua = (az/6.28318+0.5)*cells;
          for(int i=-1;i<=1;i++){
            float id = mod(floor(ua)+float(i), cells);
            float r0 = h1(id*7.3+fl*31.0);
            if(r0 < 0.24) continue;
            float cx = (floor(ua)+float(i)+0.5 + (h1(id+3.1+fl*9.0)-0.5)*0.5);
            float w = (0.30+0.30*h1(id+5.7+fl));
            float hgt = (0.10+0.17*h1(id+8.9+fl*2.0))*(1.0-fl*0.35)*puff;
            float baseY = 0.015 + fl*0.03 + 0.05*h1(id+4.4);
            for(int k=0;k<9;k++){
              float fk = float(k);
              float rr = h1(id*3.0+fk*1.7+fl*5.0);
              float px = cx + (fk/8.0-0.5)*1.5*w + (rr-0.5)*0.1;
              float env = 1.0-pow(abs(fk/8.0-0.5)*2.0, 2.0);
              float rad = hgt*(0.32+0.34*rr)*(0.55+0.65*env);
              float py = baseY + hgt*env*(0.25+0.55*h1(id*5.0+fk*2.3+fl));
              vec2 q = vec2((ua-px)*6.28318/cells*max(0.2,sqrt(1.0-y*y)), y-py);
              float dd = length(q)/rad;
              if(y < baseY) dd += (baseY-y)*40.0;
              float m = smoothstep(1.0, 0.93, dd);
              if(m > 0.0){
                float z = sqrt(max(0.0,1.0-dd*dd));
                vec3 nn = normalize(vec3(q.x/rad, q.y/rad, z*0.8+0.1));
                float l = clamp(0.5+0.5*nn.y*1.1 + 0.12*z, 0.0, 1.0);
                float order = z*rad + rr*0.01;
                if(m > best || l > litB){ litB = mix(litB, max(litB, l), m); }
                best = max(best, m);
              }
            }
          }
          float hz = smoothstep(0.0, 0.05, y);
          vec3 cc = mix(cloudS, cloudC, smoothstep(0.25, 0.95, litB));
          cc = mix(cc, hor, 0.22+0.25*fl);
          c = mix(c, cc, best*hz*0.96);
        }
      }
      gl_FragColor = vec4(c, 1.0);
    }`,
  });
  const scene = new THREE.Scene();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), mat);
  scene.add(mesh);
  const rt = new THREE.WebGLCubeRenderTarget(size, {
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  const cam = new THREE.CubeCamera(0.1, 100, rt);
  const tm = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  cam.update(renderer, scene);
  renderer.toneMapping = tm;
  mesh.geometry.dispose();
  mat.dispose();
  return rt;
}

// 映り込み用の環境。空に明るい板を足して、つやを出す
export function bakeEnv(renderer, skyTex, { ground = 0x6b7a4a, boost = 1 } = {}) {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  s.background = skyTex;
  s.backgroundIntensity = boost;
  const g = new THREE.Mesh(new THREE.CircleGeometry(60, 24), new THREE.MeshBasicMaterial({ color: ground }));
  g.rotation.x = -Math.PI / 2;
  g.position.y = -3;
  s.add(g);
  const pan = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.1, 2.9), side: THREE.DoubleSide }));
  pan.position.set(2, 9, 3);
  pan.lookAt(0, 0, 0);
  s.add(pan);
  const env = pm.fromScene(s, 0.02, 0.1, 100);
  pm.dispose();
  g.geometry.dispose();
  g.material.dispose();
  pan.geometry.dispose();
  pan.material.dispose();
  return env;
}
