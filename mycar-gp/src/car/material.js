// 車の質感。写真を「横・前・後ろ・上」から投影してはり、塗装のつやとライトの光を足す
import * as THREE from "three";

const v4 = (r, W, H) => new THREE.Vector4(r[0], r[1], r[2], r[3]);
export function carMaterial(s, tex, D) {
  const R = s.rects, [AW, AH] = s.size, u = {
    uTex: { value: tex }, uInv: { value: new THREE.Vector2(1 / AW, 1 / AH) },
    uDim: { value: new THREE.Vector4(D.uc, 1 / s.L, 1 / s.H, s.XM) },
    uScl: { value: new THREE.Vector4(s.pad, s.S, s.SF, D.rim * 1.03) },
    uSide: { value: v4(R.side) }, uSideR: { value: v4(R.sideR ?? R.side) }, uFront: { value: v4(R.front) }, uRear: { value: v4(R.rear) }, uTop: { value: v4(R.top) }, uWF: { value: v4(R.wheelF) }, uWR: { value: v4(R.wheelR) },
    uKeys: { value: new THREE.Vector4(...s.keys) }, uLF: { value: new THREE.Vector4(...s.lamps[0]) }, uLR: { value: new THREE.Vector4(...s.lamps[1]) },
    uLamp: { value: new THREE.Vector3(0, 0, 0) }, // 前のライト、尾灯、ブレーキ
    uGain: { value: s.gain ?? 1.0 },
    uFade: { value: 1 }, // 1より小さいと、細かい網目ですける
  };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0, envMapIntensity: 1 });
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = "attribute vec4 aC; attribute vec3 aS; varying vec4 vC; varying vec3 vS; varying vec3 vP; varying vec3 vNo;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vC = aC; vS = aS; vP = position; vNo = normal;");
    sh.fragmentShader = /* glsl */ `
      varying vec4 vC; varying vec3 vS; varying vec3 vP; varying vec3 vNo;
      uniform sampler2D uTex; uniform vec2 uInv; uniform vec4 uDim, uScl, uSide, uSideR, uFront, uRear, uTop, uWF, uWR, uKeys, uLF, uLR; uniform vec3 uLamp; uniform float uGain, uFade;
      vec3 gGlow;
      vec3 pick(vec4 r, vec2 p){ return texture2D(uTex, (r.xy + clamp(p, vec2(0.5), r.zw - 0.5)) * uInv).rgb; }
      float box(vec4 b, vec2 p){ vec2 a = smoothstep(b.xy - 0.012, b.xy + 0.012, p) * (1.0 - smoothstep(b.zw - 0.012, b.zw + 0.012, p)); return a.x * a.y; }
    ` + sh.fragmentShader
      .replace("#include <color_fragment>", /* glsl */ `
      {
        if (uFade < 0.999 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) >= uFade) discard;
        gGlow = vec3(0.0);
        float u = uDim.x - vP.z * uDim.y, v = vP.y * uDim.y; vec2 pq = vP.xy * uDim.z; vec3 n = normalize(vNo);
        if (vC.a > 1.5) {
          vec4 r = vC.a > 2.5 ? uWR : uWF; diffuseColor.rgb = pick(r, (0.5 - vP.zy / (2.0 * uScl.w)) * r.zw);
        } else {
          vec4 sr = vP.x > 0.0 ? uSide : uSideR;
          vec3 cs = pick(sr, vec2(uScl.x + u * uScl.y, sr.w - 1.0 - v * uScl.y));
          vec3 cf = pick(uFront, vec2(uFront.z * 0.5 + pq.x * uScl.z, uFront.w - 1.0 - pq.y * uScl.z));
          vec3 cr = pick(uRear, vec2(uRear.z * 0.5 - pq.x * uScl.z, uRear.w - 1.0 - pq.y * uScl.z));
          vec3 ct = pick(uTop, vec2(uScl.x + u * uScl.y, abs(vP.x) / uDim.w * uTop.w));
          float ax = abs(n.x), nz = n.z;
          // ガラス（前と後ろ）は、前後の写真
          float e = 0.0015;
          float gf = smoothstep(uKeys.x - e, uKeys.x + e, u) * (1.0 - smoothstep(uKeys.y - e, uKeys.y + e, u));
          float gr = smoothstep(uKeys.z - e, uKeys.z + e, u) * (1.0 - smoothstep(uKeys.w - e, uKeys.w + e, u));
          float tf = smoothstep(0.25, 0.75, vS.z); gf *= tf; gr *= tf;
          float up = smoothstep(0.62, 0.86, n.y);
          float wf = smoothstep(-0.08, 0.08, abs(nz) - ax * 0.78);          // 前後を向いた面
          vec3 cz = nz > 0.0 ? cf : cr;
          vec3 c = mix(cs, cz, wf);
          float isTop = up * (1.0 - max(gf, gr));
          c = mix(c, ct, isTop);
          float notSide = 1.0 - smoothstep(0.86, 0.95, ax);
          c = mix(c, cf, gf * notSide); c = mix(c, cr, gr * notSide);
          // ライト
          vec2 ap = vec2(abs(pq.x), pq.y);
          float zF = wf * (1.0 - isTop) * (1.0 - vC.a);
          float lum = max(c.r, max(c.g, c.b));
          float red = smoothstep(0.02, 0.16, c.r - max(c.g, c.b) * 1.35);
          float fr = nz > 0.0 ? 1.0 : 0.0;
          gGlow += vec3(1.0, 0.97, 0.9) * fr * zF * box(uLF, ap) * smoothstep(0.12, 0.5, lum) * (1.0 - smoothstep(0.32, 0.55, 1.0 - min(c.r, min(c.g, c.b)) / max(lum, 0.001))) * uLamp.x * 3.2;
          float rb = (1.0 - fr) * zF * box(uLR, ap) * red;
          gGlow += vec3(1.0, 0.045, 0.02) * rb * (uLamp.y * 0.55 + uLamp.z * 2.6);
          c = mix(c, vC.rgb, clamp(vC.a, 0.0, 1.0));
          diffuseColor.rgb = c * mix(uGain, 1.0, clamp(vC.a, 0.0, 1.0));
        }
      }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vS.x;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vS.y;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += gGlow;")
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.9));");
  };
  m.customProgramCacheKey = () => "mycar";
  return m;
}
