// 質感。景色で使う素材をここにまとめる
import * as THREE from "three";
import { fbmTile, memo, canvas, tex } from "./textures.js";

export const U = { time: { value: 0 }, wind: { value: 1 }, sunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() }, sunCol: { value: new THREE.Color(1, 0.95, 0.85) }, amb: { value: new THREE.Color(0.5, 0.6, 0.7) }, wet: { value: 0 } };
const shared = (m) => ((m.userData.shared = true), m);

// 小物や建物用。頂点の色 ＋ ざらつき・金属・光り
function surf(mat, key) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = "attribute vec3 surf; varying vec3 vSurf;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvSurf = surf;")
      // surf.y が負の所は、置くときの色で染めない
      .replace("#include <color_vertex>", "#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\n if (surf.y < -0.5) vColor.xyz = color.xyz;\n#endif\n");
    let f = "varying vec3 vSurf;\n" + sh.fragmentShader;
    if (mat.isMeshStandardMaterial) f = f.replace("#include <roughnessmap_fragment>", "float roughnessFactor = vSurf.x;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = max(vSurf.y, 0.0);");
    sh.fragmentShader = f.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vSurf.z;");
  };
  mat.customProgramCacheKey = () => "mg|" + key;
  return shared(mat);
}
export const propMat = () => memo("m:prop", () => surf(new THREE.MeshLambertMaterial({ vertexColors: true }), "prop"));
export const propMat2 = () => memo("m:prop2", () => surf(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), "prop2"));
export const metalMat = () => memo("m:metal", () => surf(new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 0.9, side: THREE.DoubleSide }), "metal"));

// 木の板。色は「葉の色（置くときの色）×明るさ」と「幹の色」
export function treeMat(map, { wood = 0x6b5a4a, sway = 1, alpha = 0.42, snow = false } = {}) {
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: alpha });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.time;
    sh.uniforms.uWind = U.wind;
    sh.uniforms.uWood = { value: new THREE.Color(wood) };
    sh.uniforms.uSun = U.sunDir;
    sh.uniforms.uSunC = U.sunCol;
    sh.vertexShader = "uniform float uTime, uWind; varying float vH; varying vec3 vWp;\n" + sh.vertexShader.replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
      vH = position.y;
      { vec3 ip = instanceMatrix[3].xyz; float ph = ip.x*0.13 + ip.z*0.17; float w = sin(uTime*1.3+ph)*0.6 + sin(uTime*2.7+ph*2.3)*0.4;
        transformed.x += w * position.y * position.y * 0.014 * uWind * ${sway.toFixed(2)}; }`)
      .replace("#include <fog_vertex>", "#include <fog_vertex>\n vWp = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = "uniform vec3 uWood, uSun, uSunC; varying float vH; varying vec3 vWp;\n" + sh.fragmentShader
      .replace("#include <map_fragment>", /* glsl */ `
        vec4 tx = texture2D(map, vMapUv);
        // 遠くで葉がやせて見えないようにする
        float lod = max(0.0, log2(max(length(dFdx(vMapUv)), length(dFdy(vMapUv))) * 512.0)); tx.a *= 1.0 + lod * 0.3;
        float leafK = smoothstep(0.35, 0.65, tx.b);
        ${snow ? "float sn = smoothstep(0.72, 0.9, tx.r);" : ""}`)
      .replace("#include <color_fragment>", /* glsl */ `
        vec3 lc = vec3(0.3);
        #if defined( USE_INSTANCING_COLOR ) || defined( USE_COLOR )
          lc = vColor.rgb;
        #endif
        lc *= (0.12 + pow(tx.r, 1.3) * 2.1) * vec3(1.0 - (tx.g - 0.5) * 0.34, 1.0 + (tx.g - 0.5) * 0.62, 1.0);
        ${snow ? "lc = mix(lc, vec3(0.86, 0.9, 0.97), sn);" : ""}
        diffuseColor = vec4(mix(uWood * (0.2 + tx.g * 1.5), lc, leafK), tx.a);`)
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;")
      .replace("#include <emissivemap_fragment>", /* glsl */ `
        // 葉をすける光
        { vec3 V = normalize(cameraPosition - vWp); float b = pow(max(dot(-V, uSun), 0.0), 3.0); totalEmissiveRadiance += diffuseColor.rgb * uSunC * leafK * (0.03 + b * 0.4); }`);
  };
  m.customProgramCacheKey = () => `mg|tree|${sway}|${snow}`;
  m.userData.shared = true;
  m.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.35, side: THREE.DoubleSide });
  return m;
}

// 林の板。色は絵のほうに入っている
export function groveMat(map) {
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.4 });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;")
      .replace("#include <map_fragment>", "vec4 tx = texture2D(map, vMapUv); float lod = max(0.0, log2(max(length(dFdx(vMapUv)) * 1024.0, length(dFdy(vMapUv)) * 320.0))); tx.a *= 1.0 + lod * 0.28; diffuseColor *= tx;");
  };
  m.customProgramCacheKey = () => "mg|grove";
  m.userData.shared = true;
  return m;
}

// 地面。細かい模様を3つの大きさで掛け合わせて、くり返しを目立たなくする
export function groundMat(detail, { scale = 0.12, strength = 0.9, rough = null } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uDetail: { value: detail }, uDS: { value: scale }, uDK: { value: strength } });
    sh.vertexShader = "varying vec3 vWp;\n" + sh.vertexShader.replace("#include <fog_vertex>", "#include <fog_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = "varying vec3 vWp; uniform sampler2D uDetail; uniform float uDS, uDK;\n" + sh.fragmentShader.replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
      { float a = texture2D(uDetail, vWp.xz * uDS * 2.3).g, b = texture2D(uDetail, vWp.zx * uDS * 0.41 + 0.37).g, c = texture2D(uDetail, vWp.xz * uDS * 0.077 + 0.11).g;
        float dist = length(cameraPosition - vWp); a = mix(a, 0.45, smoothstep(30.0, 140.0, dist));
        diffuseColor.rgb *= mix(1.0, a * b * c * 10.2, uDK); }`);
  };
  m.customProgramCacheKey = () => "mg|ground";
  void rough;
  return m;
}
// 道路。くり返しが見えないように大きなむらを足し、ぬれた路面では空と明かりを映す
export function roadMat(map, { rough = 0.86, env = 0.55, tint = 1, gloss = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: rough, metalness: 0, envMapIntensity: env });
  const n = noiseTex();
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uN: { value: n }, uGl: { value: gloss }, uTi: { value: tint } });
    sh.vertexShader = "varying vec3 vWp;\n" + sh.vertexShader.replace("#include <fog_vertex>", "#include <fog_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = "varying vec3 vWp; uniform sampler2D uN; uniform float uGl, uTi;\n" + sh.fragmentShader
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
        float nb = texture2D(uN, vWp.xz * 0.013).r, ns = texture2D(uN, vWp.xz * 0.11 + 0.3).r;
        diffuseColor.rgb *= uTi * (0.87 + nb * 0.17 + ns * 0.09);
        float wetK = uGl * smoothstep(0.42, 0.62, nb * 0.7 + ns * 0.35); diffuseColor.rgb *= 1.0 - wetK * 0.42;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, 0.13, wetK) - ns * 0.08;");
  };
  m.customProgramCacheKey = () => "mg|road";
  return m;
}
export const noiseTex = () => memo("t:noise", () => {
  const S = 256, a = fbmTile(S, 4, 6, 71), b = fbmTile(S, 8, 5, 73), [c, g] = canvas(S, S), d = g.createImageData(S, S);
  for (let i = 0; i < S * S; i++) d.data.set([a[i] * 255, b[i] * 255, (a[i] + b[i]) * 127, 255], i * 4);
  g.putImageData(d, 0, 0);
  return tex(c, { srgb: false });
});
const waveTex = () => memo("t:wave", () => {
  const S = 256, h = fbmTile(S, 6, 5, 81, 0.6), [c, g] = canvas(S, S), d = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = y * S + x, dx = h[y * S + ((x + 1) % S)] - h[y * S + ((x + S - 1) % S)], dy = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x]; d.data.set([128 + dx * 900, 128 + dy * 900, h[k] * 255, 255], k * 4); }
  g.putImageData(d, 0, 0);
  return tex(c, { srgb: false });
});
export const glowMat = (color, opacity = 1, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, ...o });
export const fogUniforms = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);

// 海や川。空の映り込み、太陽のきらめき、岸の泡
export function waterMat({ deep = 0x0b2f45, shallow = 0x2f7f86, sky = null, scale = 0.12, speed = 1, foam = 1, spark = 1 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: U.time, uN: { value: waveTex() }, uDeep: { value: new THREE.Color(deep) }, uSh: { value: new THREE.Color(shallow) }, uSky: { value: sky }, uSun: U.sunDir, uSunC: U.sunCol, uSc: { value: scale }, uSp: { value: speed }, uFo: { value: foam }, uSpk: { value: spark }, ...fogUniforms() },
    vertexShader: /* glsl */ `varying vec3 vWp; varying float vK; attribute float shore;
      #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vWp = w.xyz; vK = shore; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `uniform float uTime, uSc, uSp, uFo, uSpk; uniform vec3 uDeep, uSh, uSun, uSunC; uniform samplerCube uSky; uniform sampler2D uN; varying vec3 vWp; varying float vK;
      #include <fog_pars_fragment>
      void main(){
        float t = uTime * uSp; vec2 p = vWp.xz * uSc; float D = length(cameraPosition - vWp);
        vec3 a = texture2D(uN, p + vec2(t*0.012, t*0.009)).xyz, b = texture2D(uN, p*2.7 - vec2(t*0.021, -t*0.013)).xyz, c = texture2D(uN, p*0.21 + t*0.002).xyz;
        vec2 s = ((a.xy + b.xy*0.8 + c.xy*0.9) - 1.355) ; s *= mix(0.55, 0.16, smoothstep(30.0, 600.0, D));
        vec3 N = normalize(vec3(-s.x*0.85, 1.0, -s.y*0.85)), V = normalize(cameraPosition - vWp);
        float F = 0.02 + 0.98 * pow(1.0 - max(dot(V, N), 0.0), 5.0);
        vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02;
        vec3 sk = min(textureCube(uSky, R).rgb, vec3(3.0));
        vec3 base = mix(uDeep, uSh, clamp(vK*0.9 + (a.z-0.5)*0.25, 0.0, 1.0));
        vec3 col = mix(base, sk, clamp(F, 0.0, 0.92));
        float sp = pow(max(dot(normalize(R), uSun), 0.0), 420.0); col += uSunC * min(sp * 9.0, 4.0) * uSpk;
        float f = smoothstep(0.80, 0.97, vK + (b.z - 0.5)*0.42 + sin(t*0.7 + vK*14.0)*0.045); col = mix(col, vec3(0.86, 0.9, 0.92) * (0.35 + 0.65*max(uSun.y, 0.0)), f * uFo * 0.8);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    fog: true,
  });
}
