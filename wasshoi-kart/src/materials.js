// 質感。頂点ごとの「ざらつき・金属・光り」と、風ゆれ、ふちの光を足したもの
import * as THREE from "three";

export const U = {
  time: { value: 0 },
  wind: { value: 1 },
  rim: { value: new THREE.Color(0.35, 0.42, 0.55) },
  sunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() },
  night: { value: 0 },
};

const SWAY_PARS = /* glsl */ `
attribute float sway;
uniform float uTime;
uniform float uWind;
`;
const SWAY_VERT = /* glsl */ `
{
  #ifdef USE_INSTANCING
    vec3 swp = instanceMatrix[3].xyz;
  #else
    vec3 swp = position;
  #endif
  float ph = swp.x * 0.13 + swp.z * 0.17;
  float w = sin(uTime * 1.7 + ph) * 0.6 + sin(uTime * 2.9 + ph * 2.3) * 0.4;
  transformed.x += sway * w * 0.12 * uWind;
  transformed.z += sway * cos(uTime * 1.3 + ph * 1.7) * 0.08 * uWind;
}
`;

function patch(mat, { surfPBR = false, surfGlow = false, sway = false, rim = 0, bob = false, extraVert = "", extraFrag = "", key = "" }) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.time;
    sh.uniforms.uWind = U.wind;
    sh.uniforms.uRim = U.rim;
    let vp = "", vb = "";
    if (surfPBR || surfGlow) {
      vp += "attribute vec3 surf;\nvarying vec3 vSurf;\n";
      vb += "vSurf = surf;\n";
    }
    if (surfGlow) {
      // surf.y が1の所は instanceColor で染めない（顔など）
      sh.vertexShader = sh.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n if (surf.y > 0.5) vColor.xyz = color.xyz;\n#endif\n");
    }
    if (sway) {
      vp += SWAY_PARS;
      vb += SWAY_VERT;
    } else if (bob) vp += "uniform float uTime;\n";
    if (bob) {
      vb += /* glsl */ `
      #ifdef USE_INSTANCING
      {
        float bp = instanceMatrix[3].x * 3.7 + instanceMatrix[3].z * 5.1;
        float bj = abs(sin(uTime * (4.2 + fract(bp) * 1.6) + bp));
        transformed.y += bj * 0.35;
        transformed.x += sin(uTime * 2.1 + bp) * 0.06 * position.y;
      }
      #endif
      `;
    }
    vb += extraVert;
    sh.vertexShader = vp + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + vb);
    let fs = sh.fragmentShader;
    let fp = "uniform vec3 uRim;\n";
    if (surfPBR || surfGlow) fp += "varying vec3 vSurf;\n";
    if (surfPBR) {
      fs = fs
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vSurf.x;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vSurf.y;");
    }
    if (surfPBR || surfGlow) {
      fs = fs.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vSurf.z;");
    }
    if (rim > 0) {
      fs = fs.replace(
        "#include <opaque_fragment>",
        /* glsl */ `
        {
          float rimF = 1.0 - saturate(dot(normalize(vViewPosition), normal));
          rimF = smoothstep(0.55, 1.0, rimF) * (0.55 + 0.45 * normal.y);
          outgoingLight += uRim * rimF * ${rim.toFixed(2)};
        }
        #include <opaque_fragment>`
      );
    }
    fs = fp + fs;
    if (extraFrag) fs = extraFrag(fs);
    sh.fragmentShader = fs;
  };
  mat.customProgramCacheKey = () => `wk|${surfPBR}|${surfGlow}|${sway}|${rim}|${bob}|${key}`;
  return mat;
}

const store = new Map();
const memo = (k, f) => {
  if (!store.has(k)) store.set(k, f());
  return store.get(k);
};

// カートやキャラ用（つやあり）
export const toyMat = () =>
  memo("toy", () => patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 0.9 }), { surfPBR: true, rim: 0.9 }));

// 小物、建物用（軽い）
// タイムアタックの影（半透明）
export const ghostMat = () => memo("ghost", () => {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.38, emissive: 0x3a8fd0, emissiveIntensity: 0.5, depthWrite: true });
  m.userData.shared = true;
  return m;
});
export const propMat = () => memo("prop", () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { surfGlow: true }));
export const propMat2 = () =>
  memo("prop2", () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { surfGlow: true, key: "2" }));
// 木や草（風でゆれる）
export const leafMat = () => memo("leaf", () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { surfGlow: true, sway: true, rim: 0.35 }));
export const leafMat2 = () =>
  memo("leaf2", () => patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { surfGlow: true, sway: true, key: "2" }));
// 観客（ぴょんぴょん跳ねる）
export const crowdMat = () => memo("crowd", () => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { surfGlow: true, bob: true, rim: 0.4 }));

// 地面。細かい模様を掛け合わせて単調さを消す
export function groundMat(detail, { scale = 0.09, strength = 1, wet = 0 } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.userData.detail = detail;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDetail = { value: detail };
    sh.uniforms.uDS = { value: scale };
    sh.uniforms.uDK = { value: strength };
    sh.vertexShader = "varying vec3 vWp;\n" + sh.vertexShader.replace("#include <fog_vertex>", "#include <fog_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader =
      "varying vec3 vWp;\nuniform sampler2D uDetail;\nuniform float uDS;\nuniform float uDK;\n" +
      sh.fragmentShader.replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        {
          vec3 d1 = texture2D(uDetail, vWp.xz * uDS).rgb;
          vec3 d2 = texture2D(uDetail, vWp.zx * uDS * 0.23 + 0.37).rgb;
          vec3 d3 = texture2D(uDetail, vWp.xz * uDS * 4.3 + 0.11).rgb;
          vec3 dm = d1 * d2 * 4.0 * mix(vec3(1.0), d3 * 2.0, 0.8);
          diffuseColor.rgb *= mix(vec3(1.0), dm, uDK);
        }`
      );
  };
  m.customProgramCacheKey = () => "wkground";
  return m;
}

// 道路
export function roadMat(map, { rough = 0.95, env = 0.15, emissiveMap = null, emissive = 0, normalMap = null, metal = 0, transparent = false, opacity = 1, detail = null, detailK = 0.5 } = {}) {
  const m = new THREE.MeshStandardMaterial({
    map,
    vertexColors: true,
    roughness: rough,
    metalness: metal,
    envMapIntensity: env,
    transparent,
    opacity,
  });
  if (detail) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uDetail = { value: detail };
      sh.uniforms.uDK = { value: detailK };
      sh.vertexShader = "varying vec3 vWp;\n" + sh.vertexShader.replace("#include <fog_vertex>", "#include <fog_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader =
        "varying vec3 vWp;\nuniform sampler2D uDetail;\nuniform float uDK;\n" +
        sh.fragmentShader.replace(
          "#include <color_fragment>",
          /* glsl */ `#include <color_fragment>
          {
            float a = texture2D(uDetail, vWp.xz * 0.9).g;
            float b = texture2D(uDetail, vWp.zx * 0.19 + 0.4).g;
            diffuseColor.rgb *= mix(1.0, a * b * 4.0, uDK);
          }`
        );
    };
    m.customProgramCacheKey = () => "wkroad";
  }
  if (emissiveMap) {
    m.emissiveMap = emissiveMap;
    m.emissive = new THREE.Color(0xffffff);
    m.emissiveIntensity = emissive;
  }
  if (normalMap) {
    m.normalMap = normalMap;
    m.normalScale = new THREE.Vector2(0.6, 0.6);
  }
  return m;
}

// 光るもの（加算）
export function glowMat(color, opacity = 1, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: true, fog: false, ...opts });
}

// 流れる矢印の加速板
export function boostMat(colA, colB) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, a: { value: new THREE.Color(colA) }, b: { value: new THREE.Color(colB) }, ...fogUniforms() },
    vertexShader: /* glsl */ `
      varying vec2 vUv; 
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mvPosition; 
      #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 a; uniform vec3 b; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main(){
        float x = abs(vUv.x - 0.5) * 2.0;
        float t = vUv.y * 3.0 - uTime * 2.6 + x * 0.75;
        float f = fract(t);
        float chev = smoothstep(0.06, 0.12, f) * (1.0 - smoothstep(0.52, 0.58, f));
        float edge = smoothstep(1.0, 0.93, x) * smoothstep(0.0, 0.03, vUv.y) * smoothstep(1.0, 0.97, vUv.y);
        float frame = 1.0 - smoothstep(0.86, 0.9, x);
        vec3 c = mix(a, b, chev * frame);
        c *= mix(1.0, 1.9, chev * frame);
        c = mix(vec3(1.0), c, smoothstep(0.98, 0.93, x));
        gl_FragColor = vec4(c, edge);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    transparent: true,
    fog: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

export function fogUniforms() {
  return THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
}

// 水面
export function waterMat({ deep = 0x0a5a86, shallow = 0x28b7c4, foam = 0xffffff, sky = null, scale = 0.12, speed = 1, opacity = 1, foamAmt = 0.5, glow = 0 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: U.time,
      uDeep: { value: new THREE.Color(deep) },
      uShallow: { value: new THREE.Color(shallow) },
      uFoam: { value: new THREE.Color(foam) },
      uSky: { value: sky },
      uSun: U.sunDir,
      uScale: { value: scale },
      uSpeed: { value: speed },
      uOpacity: { value: opacity },
      uFoamAmt: { value: foamAmt },
      uHasSky: { value: sky ? 1 : 0 },
      uGlow: { value: glow },
      ...fogUniforms(),
    },
    vertexShader: /* glsl */ `
      varying vec3 vWp; varying float vK;
      attribute float shore;
      #include <fog_pars_vertex>
      void main(){
        vec4 w = modelMatrix * vec4(position,1.0);
        vWp = w.xyz; vK = shore;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uScale, uSpeed, uOpacity, uFoamAmt, uHasSky, uGlow;
      uniform vec3 uDeep, uShallow, uFoam, uSun;
      uniform samplerCube uSky;
      varying vec3 vWp; varying float vK;
      #include <fog_pars_fragment>
      vec2 h2(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
      float voro(vec2 x, float t, out float edge){
        vec2 n = floor(x), f = fract(x);
        float d1 = 8.0, d2 = 8.0;
        for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
          vec2 g = vec2(float(i),float(j));
          vec2 o = h2(n+g); o = 0.5 + 0.42*sin(t + 6.2831*o);
          vec2 r = g + o - f; float d = dot(r,r);
          if(d<d1){ d2=d1; d1=d; } else if(d<d2) d2=d;
        }
        edge = sqrt(d2)-sqrt(d1);
        return sqrt(d1);
      }
      void main(){
        vec2 p = vWp.xz * uScale;
        float t = uTime * uSpeed;
        float e1, e2;
        float v1 = voro(p + vec2(t*0.05, t*0.03), t*0.9, e1);
        float v2 = voro(p*2.3 - vec2(t*0.07, -t*0.04) + 5.0, t*1.2, e2);
        vec3 V = normalize(cameraPosition - vWp);
        vec3 N = normalize(vec3((v1-0.45)*0.22 + (v2-0.45)*0.12, 1.0, (e1-0.3)*0.18));
        float fres = pow(1.0 - max(dot(V, N), 0.0), 3.0);
        float dist = length(cameraPosition - vWp);
        float far = smoothstep(180.0, 30.0, dist);
        vec3 c = mix(uDeep, uShallow, clamp(0.28 + 0.35*v1 + vK*0.75, 0.0, 1.0));
        float line = smoothstep(0.075, 0.02, e1) * 0.5 + smoothstep(0.05, 0.0, e2) * 0.18;
        c = mix(c, uFoam, line * uFoamAmt * far);
        vec3 R = reflect(-V, N); R.y = abs(R.y);
        if(uHasSky > 0.5){ vec3 s = textureCube(uSky, R).rgb; c = mix(c, s, clamp(fres*0.8 + 0.04, 0.0, 0.78)); }
        vec3 N2 = normalize(vec3((v2-0.45)*0.34 + (e2-0.3)*0.2, 1.0, (e1-0.3)*0.22 - (v2-0.4)*0.2));
        vec3 R2 = reflect(-V, N2); R2.y = abs(R2.y);
        float spec = pow(max(dot(R2, uSun), 0.0), 260.0) * 1.8 * smoothstep(420.0, 60.0, dist) + pow(max(dot(R, uSun), 0.0), 26.0) * 0.13;
        c += vec3(1.0, 0.92, 0.75) * spec;
        float sh = smoothstep(0.72, 0.98, vK + (v2-0.4)*0.25 + sin(t*0.9 + vK*9.0)*0.05);
        c = mix(c, uFoam, sh * 0.85);
        c += uShallow * uGlow * (0.4 + 0.6*v1);
        gl_FragColor = vec4(c, uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    transparent: opacity < 1,
    fog: true,
  });
}
