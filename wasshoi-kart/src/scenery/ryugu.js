// 6. 竜宮シーロード：海の底、さんご、くらげ、くじら、巻き貝のらせん、竜宮城
import * as THREE from "three";
import * as P from "../props.js";
import { shade } from "../geo.js";
import { fbm, smoothstep, lerp, TAU, clamp } from "../util.js";
import { startGate, grandstand, crowdAlong, cornerSigns, lanternString } from "./common.js";
import { fallField, mist } from "./fxparts.js";
import { U } from "../materials.js";

const _c = new THREE.Color(), _d = new THREE.Color();
const S1 = new THREE.Color(0xf6e6bc), S2 = new THREE.Color(0xd9b98a), TL = new THREE.Color(0x4fb8b4), PU = new THREE.Color(0x8f7ad0), RK = new THREE.Color(0x4a7f9c);

export default {
  theme: {
    under_sea: true,
    bgInt: 1.05,
    sky: { top: 0x9ff4ff, mid: 0x2fb4e0, horizon: 0x1a86c4, low: 0x0d4f94, clouds: 0, puffs: 0, seed: 2, rays: 1.5, sunSize: 0.16, sunGlow: 1.5 },
    fog: [0x2596cc, 60, 400],
    far: 560,
    sun: { color: 0xe4fcff, intensity: 2.5, dir: [0.18, 0.95, 0.24] },
    hemi: [0xa4ecff, 0x9a8ad0, 1.7],
    env: { ground: 0x6aa8b8, boost: 1.2 },
    envInt: 0.95,
    rim: 0x8ff6ff,
    wind: 2.2,
    curb: [0xffffff, 0xff7ba5],
    side: { sand: [0xf4e2b4, 0xfff2d0] },
    under: 0x7a6ab0,
    cliffColor: 0xc88aa8,
    cliff: 0.7,
    pad: [0xff5aa0, 0xffe88a],
    thumb: { u: 2.24, d: 0, h: 5, look: 40, ly: 4, fov: 58 },
    intro: [{ u: 7.55, d: 0, side: 6, h: 6, go: 40, look: 60 }, { u: 2.7, side: 16, h: 9, go: 34, look: 46 }, { u: -0.9, d: 0, side: 13, h: 7, go: 26, look: 44 }],
    terrain: {
      detail: "sand",
      under: 5,
      falloff: () => 24,
      h(x, z, e, ry) {
        const n = fbm(x * 0.02 + 2, z * 0.02 + 6, 4);
        let h = lerp(ry - 0.1, 1.5 + n * 9, smoothstep(5, 50, e));
        // 巻き貝の下はくぼ地
        const c = Math.hypot(x - 218, z - 42);
        h = lerp(-1.6 + n * 1.4, h, smoothstep(44, 74, c) * smoothstep(0, 1, 1));
        if (e < 14) h = lerp(ry - 0.1, h, smoothstep(2, 14, e));
        h += smoothstep(60, 180, e) * n * 40;
        return h;
      },
      color(c, x, y, z, ny, e, n) {
        c.copy(S1).lerp(S2, n * 0.8);
        const f = fbm(x * 0.03 + 9, z * 0.03, 3);
        c.lerp(TL, smoothstep(0.52, 0.66, f) * 0.7);
        c.lerp(PU, smoothstep(0.42, 0.28, f) * 0.6);
        c.lerp(RK, smoothstep(0.8, 0.6, ny));
      },
    },
  },
  build(ctx) {
    const { d, r, anim, scene, course, world } = ctx;
    const X = (x) => d.xz(x), m = course.main;
    startGate(ctx, { c1: 0xff6f91, c2: 0x12508c, roof: 0x19b5b0 });
    grandstand(ctx, -0.44, 1, 2, { len: 24, roof: 0xff7ba5 });
    crowdAlong(ctx, -0.95, -0.1, -1, { off: 1.2, skip: 0.5, step: 1.5 });
    for (const u of [-0.8, -0.3, 0.4, 7.12, 7.3, 7.7, 7.86, 8.3, 8.6]) lanternString(ctx, u, { h: 7, n: 9, cols: [0xffffff, 0xffc8e0, 0xc8ffff] });

    // さんご
    const coral = (seed) => (g) => {
      const q = { c: 0xffffff, c2: 0xb0a0b8, rough: 0.6 };
      const branch = (x, y, z, ax, az, l, w, n) => {
        const e = [x + Math.sin(ax) * l, y + Math.cos(ax) * l * Math.cos(az), z + Math.sin(az) * l];
        g.tube([[x, y, z], [(x + e[0]) / 2 + 0.06, (y + e[1]) / 2, (z + e[2]) / 2], e], w, { ...q, taper: 0.72, seg: 3, radial: 6 });
        if (n <= 0) return void g.sphere(w * 0.92, { p: e, c: 0xffffff, seg: 6, segH: 4 });
        for (let i = 0; i < 2 + (n > 1 ? 1 : 0); i++) branch(...e, ax + (((seed * 7 + i * 5 + n * 3) % 9) / 9 - 0.45) * 1.5, az + (((seed * 5 + i * 7 + n) % 7) / 7 - 0.45) * 1.5, l * 0.7, w * 0.72, n - 1);
      };
      branch(0, -0.2, 0, 0.1, 0, 1.15, 0.24, 2);
    };
    for (let i = 0; i < 3; i++) d.def("cor" + i, coral(i + 1), "prop", { cell: 80 });
    d.def("tube", (g) => {
      for (const [x, z, h, w] of [[0, 0, 2.2, 0.34], [0.6, 0.2, 1.5, 0.28], [-0.5, 0.35, 1.7, 0.3], [0.1, -0.55, 1.2, 0.26]]) g.lathe([[w * 0.7, -0.2], [w * 0.8, h * 0.6], [w * 1.15, h], [w * 0.8, h + 0.06], [w * 0.55, h * 0.8]], { p: [x, 0, z], c: 0xffffff, c2: 0xa090b0, seg: 10 });
    });
    d.def("brain", (g) => {
      g.sphere(1, { p: [0, 0.3, 0], s: [1.2, 0.85, 1.1], c: 0xffffff, c2: 0xb090b0, seg: 16 });
      for (let i = 0; i < 5; i++) g.torus(1.0 - Math.abs(i - 2) * 0.2, 0.07, { p: [0, 0.34 + (Math.abs(i - 2) ? 0.0 : 0.02), (i - 2) * 0.36], s: [1.16, 0.84, 1], c: 0xe8d0e0, seg: 18, tube: 4 });
    });
    d.def("kelp", (g) => {
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.5, h = 4 + (i % 3) * 1.4;
        g.tube([[x, -0.3, 0], [x + 0.3, h * 0.35, 0.2], [x - 0.25, h * 0.7, -0.1], [x + 0.2, h, 0.1]], 0.16, { c: 0x4fd08a, c2: 0x1f7a6a, taper: 0.3, seg: 8, radial: 4, sway: 2.6 });
      }
    }, "leaf");
    d.def("star", (g) => {
      for (let i = 0; i < 5; i++) g.capsule(0.16, 0.5, { p: [Math.cos((i / 5) * TAU) * 0.32, 0.12, Math.sin((i / 5) * TAU) * 0.32], r: [0, -(i / 5) * TAU, Math.PI / 2], c: 0xffffff, seg: 7 });
    });
    d.def("shellS", (g) => {
      for (let i = 0; i < 7; i++) g.capsule(0.12, 0.72, { p: [Math.sin((i - 3) * 0.3) * 0.42, 0.4, 0.06 * Math.abs(i - 3)], r: [0.5, 0, -(i - 3) * 0.32], c: i % 2 ? 0xffffff : 0xffe0ea, seg: 6 });
    });
    const CC = [0xff6f91, 0xff9a5a, 0xffc94a, 0xa66bff, 0x4fe0d0, 0xff5ac0, 0x6a9aff];
    d.scatter(330, { min: 1.4, max: 44, r: 1.2 }, (x, z, y) => {
      const k = r(), n = k < 0.5 ? "cor" + r.int(0, 2) : k < 0.72 ? "tube" : "brain";
      d.put(n, x, y - 0.15, z, r() * TAU, 1 + r() * 1.5, r.pick(CC));
    });
    d.scatter(170, { min: 2.5, max: 60, r: 1 }, (x, z, y) => d.put("kelp", x, y - 0.2, z, r() * TAU, 0.9 + r() * 0.9));
    d.scatter(150, { min: 0.8, max: 30, r: 0.4, keep: false }, (x, z, y) => d.put(r() < 0.5 ? "star" : "shellS", x, y, z, r() * TAU, 0.8 + r() * 0.9, r.pick(CC)));
    d.def("rkS", P.rock(0x5f8fae, { seed: 4 }));
    d.scatter(90, { min: 3, max: 90, r: 2 }, (x, z, y) => d.put("rkS", x, y - 0.6, z, r() * TAU, 1.2 + r() * 3.4));

    // 巻き貝（らせんの真ん中）
    const cx = X(218), cz = 42;
    d.one((g) => {
      // うず巻きが重なり合うように、太さに合わせて上がり方を変える
      const pts = [], N = 132, turns = 4.4, H = 21;
      g.push({ s: [1, 1.32, 1] });
      g.lathe([[13, -2], [12, 4], [8.4, 11], [5, 17], [2, 22], [0, 25]], { c: 0xffc4d0, seg: 24 });
      const R = (t) => 11.4 * Math.pow(1 - t, 1.12) + 0.15, W = (t) => 7.6 * (Math.pow(1 - t, 1.08) * 0.97 + 0.03), Y = (t) => H * (1 - Math.pow(1 - t, 2.06));
      for (let i = 0; i <= N; i++) {
        const t = i / N, a = t * TAU * turns;
        pts.push([Math.cos(a) * R(t), 3 + Y(t), Math.sin(a) * R(t)]);
      }
      g.tube(pts, 7.6, { c: 0xffffff, taper: (t) => W(t) / 7.6, seg: 220, radial: 16, rough: 0.2, colorFn: (v, n, lx, ly, lz) => {
        const k = Math.sin(Math.atan2(lz, lx) * 9 + ly * 0.5), q = clamp((ly + 4) / 40, 0, 1);
        const u = _c.set(0xff86a8).lerp(_d.set(0xffe2c8), q);
        return "#" + (k > 0.35 ? u : _d.set(0xfff4ea).lerp(u, 0.12)).getHexString();
      } });
      for (let i = 0; i < 20; i++) {
        const t = i / 26, a = t * TAU * turns, w = W(t), rr = R(t) + w * 0.86;
        g.cone(w * 0.2, w * 0.62, { p: [Math.cos(a) * rr, 3 + Y(t) + w * 0.42, Math.sin(a) * rr], r: [0, -a, -Math.PI / 2 + 0.7], c: 0xfff0d8, seg: 9, rough: 0.3 });
      }
      g.pop();
    }, cx, -3, cz);

    // らせんを支える柱
    d.def("pil", (g) => {
      g.cyl(0.7, 1.0, 26, { p: [0, -13.4, 0], c: 0x8fd8e0, c2: 0x3f7a9c, seg: 10 });
      g.torus(0.95, 0.24, { p: [0, -0.9, 0], r: [Math.PI / 2, 0, 0], c: 0xff9ab8, seg: 14, tube: 6 });
    });
    for (const s of [-1, 1]) d.along(2.45, 6.35, 21, s * 0.2, (f) => {
      // 下の道をふさがない所だけ
      if (m.n && [...Array(m.n).keys()].some((i) => i % 4 === 0 && m.py[i] < f.y - 3 && Math.hypot(m.px[i] - f.x, m.pz[i] - f.z) < 10.5)) return;
      d.put("pil", f.x, f.y - 0.4, f.z);
    });

    // 竜宮城
    const pf = m.frame(m.sOfU(7.5), 0, {});
    const palace = (g, w = 1) => {
      const red = 0xe8452c, wall = 0xfff4e0, teal = 0x14a79c, gold = 0xffc83a;
      g.box(30 * w, 3, 16, { p: [0, 1.5, 0], c: 0xe8dcd0, c2: 0xb0a0b0 });
      for (const [W, y, h, D] of [[26, 3, 6, 13], [19, 11, 5, 10], [12, 18, 4.4, 7.4]]) {
        g.box(W * w, h, D, { p: [0, y + h / 2, 0], c: wall });
        const n = Math.round(W / 3.2);
        for (let i = 0; i <= n; i++) for (const s of [-1, 1]) g.cyl(0.36, 0.4, h, { p: [((i / n) - 0.5) * W * w, y + h / 2, s * D * 0.5], c: red, seg: 9 });
        for (let i = 0; i < n; i++) for (const s of [-1, 1]) g.box(1.7, h * 0.6, 0.12, { p: [((i + 0.5) / n - 0.5) * W * w, y + h * 0.48, s * (D * 0.5 + 0.05)], c: 0xffd890, glow: 0.9 });
        P.roof4(g, y + h, W * w + 6, 3.2, teal, gold, D + 6);
      }
      for (const s of [-1, 1]) {
        g.group({ p: [s * 21 * w, 0, 1], s: 0.62 }, () => P.pagoda({ c: red, roof: teal, lit: 0.9, n: 4 })(g));
        g.sphere(0.9, { p: [s * 4, 26.6, 0], c: gold, metal: 0.8, rough: 0.2, seg: 12 });
      }
      g.sphere(1.4, { p: [0, 27.2, 0], c: gold, metal: 0.8, rough: 0.2, seg: 16 });
    };
    const pd = d.at(7.5, 26, { out: true });
    d.one((g) => palace(g), pd.x, Math.min(pd.ty, pd.y) - 0.8, pd.z, Math.atan2(pf.x - pd.x, pf.z - pd.z), 1.0);
    d.take(pd.x, pd.z, 24);
    d.glow(pd.x, pd.y + 12, pd.z, 0xffd890, 42);
    // 道をまたぐ竜宮の門
    for (const u of [7.18, 7.84]) {
      const f = m.frame(m.sOfU(u), 0, {}), W = f.wl + f.wr + 4;
      d.one((g) => {
        for (const s of [-1, 1]) {
          g.box(3, 9, 3.4, { p: [(s * W) / 2, 4.4, 0], c: 0xfff4e0, c2: 0xd8c0c8 });
          for (const z of [-1.7, 1.7]) g.cyl(0.32, 0.36, 9, { p: [(s * W) / 2 - s * 1.5, 4.4, z], c: 0xe8452c, seg: 8 });
          g.sphere(0.7, { p: [(s * W) / 2 - s * 1.6, 6, 0], c: 0xfff0b0, glow: 1.6, seg: 12 });
        }
        P.roof4(g, 9.2, W + 8, 3.4, 0x14a79c, 0xffc83a, 7);
        g.box(W + 1, 1.1, 2.6, { p: [0, 8.6, 0], c: 0xe8452c });
        g.disc(1.3, { p: [0, 8.7, 1.36], c: 0xffc83a, seg: 24, metal: 0.6 });
        g.disc(1.3, { p: [0, 8.7, -1.36], r: [0, Math.PI, 0], c: 0xffc83a, seg: 24, metal: 0.6 });
      }, f.x, f.cy - 0.1, f.z, f.yaw);
    }

    // くらげ
    const jl = [];
    const jm = (c) => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: 0.72, roughness: 0.15, emissive: c, emissiveIntensity: 0.55, side: THREE.DoubleSide, depthWrite: false });
    const JC = [0xff8ad0, 0x8ad8ff, 0xc09aff, 0xffd08a].map(jm);
    for (let i = 0; i < 26; i++) {
      const f = m.frame(r() * m.L, (r() < 0.5 ? -1 : 1) * (10 + r() * 26), {});
      const me = d.live((g) => {
        g.lathe([[0, 0.9], [0.5, 0.82], [0.95, 0.45], [1.08, 0], [0.95, -0.12], [0.8, 0.05]], { c: 0xffffff, seg: 18 });
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * TAU;
          g.tube([[Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6], [Math.cos(a) * 0.75, -0.8, Math.sin(a) * 0.5], [Math.cos(a) * 0.45, -1.7, Math.sin(a) * 0.65], [Math.cos(a) * 0.6, -2.5, Math.sin(a) * 0.5]], 0.07, { c: 0xffffff, seg: 6, radial: 4, taper: 0.4 });
        }
      }, JC[i % 4], { cast: false });
      me.userData.live = true;
      me.renderOrder = 6;
      jl.push([me, f.x, f.y + 6 + r() * 14, f.z, r() * TAU, 1.2 + r() * 1.6]);
    }
    anim.push((dt, t) => {
      for (const [q, x, y, z, p, s] of jl) {
        const b = Math.sin(t * 1.7 + p);
        q.position.set(x + Math.sin(t * 0.23 + p) * 2, y + Math.sin(t * 0.6 + p) * 1.6, z + Math.cos(t * 0.2 + p) * 2);
        q.scale.set(s * (1 + b * 0.1), s * (1 - b * 0.12), s * (1 + b * 0.1));
        q.rotation.set(b * 0.08, t * 0.1 + p, 0);
      }
    });
    // 魚の群れ
    const fg = d.live((g) => {
      g.sphere(0.4, { s: [0.42, 0.75, 1.25], c: 0xffffff, seg: 9, segH: 6 });
      g.cone(0.34, 0.5, { p: [0, 0, -0.62], r: [Math.PI / 2, 0, 0], s: [0.3, 1, 1], c: 0xffe08a, seg: 6 });
    });
    fg.removeFromParent();
    const FN = 90, fish = new THREE.InstancedMesh(fg.geometry, fg.material, FN), mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
    fish.userData.live = true;
    fish.frustumCulled = false;
    const FI = [];
    for (let i = 0; i < FN; i++) {
      const g = i % 6;
      FI.push({ g, o: [(r() - 0.5) * 7, (r() - 0.5) * 4, (r() - 0.5) * 7], p: r() * TAU, s: 0.8 + r() * 0.7 });
      fish.setColorAt(i, new THREE.Color([0xffb02a, 0x4fc8ff, 0xff6f91, 0xffe04a, 0xa88aff, 0x5fe0a0][g]));
    }
    const FC = [[40, 24, 90, 34], [120, 30, 60, 30], [218, 30, 42, 36], [280, 16, -50, 26], [190, 18, -100, 34], [40, 22, -160, 30]];
    scene.add(fish);
    anim.push((dt, t) => {
      FI.forEach((q, i) => {
        const [x, y, z, R] = FC[q.g], a = t * (0.22 + q.g * 0.02) + q.g * 2;
        v3.set(X(x) + Math.cos(a) * R + q.o[0] + Math.sin(t + q.p) * 0.5, y + Math.sin(a * 1.7) * 3 + q.o[1], z + Math.sin(a) * R + q.o[2]);
        qt.setFromEuler(eu.set(0, -a, Math.sin(t * 8 + q.p) * 0.12));
        fish.setMatrixAt(i, mt.compose(v3, qt, sc.setScalar(q.s)));
      });
      fish.instanceMatrix.needsUpdate = true;
    });
    // くじら
    const whale = d.live((g) => {
      const c = 0x3f6fae, w = 0xe8f4ff;
      g.sphere(5, { s: [1, 0.86, 2.3], c, c2: shade(c, 0.35), seg: 28 });
      g.sphere(4.7, { p: [0, -1.1, 1.4], s: [0.9, 0.7, 2.05], c: w, seg: 24 });
      g.cone(2.5, 9, { p: [0, 0.6, -13.6], r: [-Math.PI / 2, 0, 0], c, seg: 14 });
      for (const s of [-1, 1]) {
        g.sphere(2.8, { p: [s * 2.8, 1, -18], s: [1.25, 0.2, 0.75], r: [0, -s * 0.5, 0], c, seg: 14 });
        g.sphere(2.6, { p: [s * 5.6, -2.2, 3], s: [1.5, 0.2, 0.7], r: [0, s * 0.4, -s * 0.45], c, seg: 14 });
        g.sphere(0.4, { p: [s * 4.4, 0.2, 7.2], c: 0x10203a, seg: 10 });
        g.sphere(0.14, { p: [s * 4.66, 0.4, 7.4], c: 0xffffff, seg: 6 });
      }
    }, "prop", { cast: false });
    whale.userData.live = true;
    anim.push((dt, t) => {
      const a = t * 0.055;
      whale.position.set(X(150) + Math.cos(a) * 118, 47 + Math.sin(t * 0.3) * 4, -10 + Math.sin(a) * 112);
      whale.rotation.set(Math.sin(t * 0.4) * 0.08, -a, Math.sin(t * 0.3) * 0.08);
    });

    // 差しこむ光
    const rayM = new THREE.ShaderMaterial({
      uniforms: { time: U.time }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec2 v; varying float s; void main(){ v = uv; vec4 w = modelMatrix * vec4(position,1.0); s = w.x * 0.1 + w.z * 0.07; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: "uniform float time; varying vec2 v; varying float s; void main(){ float a = smoothstep(0.0,0.5,v.x)*smoothstep(1.0,0.5,v.x) * smoothstep(0.0,0.4,v.y) * smoothstep(1.0, 0.8, v.y); a *= 0.55 + 0.45*sin(time*0.7 + floor(s)*2.0); gl_FragColor = vec4(vec3(0.55,0.95,1.0) * a * 0.17, 1.0); }",
    });
    for (let i = 0; i < 26; i++) {
      const f = m.frame(((i + r()) / 26) * m.L, (r() < 0.5 ? -1 : 1) * (12 + r() * 20), {});
      const me = new THREE.Mesh(new THREE.PlaneGeometry(7 + r() * 9, 70), rayM);
      me.position.set(f.x, f.y + 24, f.z);
      me.rotation.set(0.16, r() * TAU, 0.18);
      me.userData.live = true;
      me.renderOrder = 5;
      scene.add(me);
    }
    // 光る波もよう（道と砂にうつるゆらぎ）
    const ca = new THREE.ShaderMaterial({
      uniforms: { time: U.time }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
      vertexShader: "varying vec3 w; varying float d; void main(){ vec4 q = modelMatrix * vec4(position,1.0); w = q.xyz; vec4 m = viewMatrix * q; d = -m.z; gl_Position = projectionMatrix * m; }",
      fragmentShader: `uniform float time; varying vec3 w; varying float d; float c(vec2 p, float t){ mat2 m = mat2(1.6,1.2,-1.2,1.6); float v = 0.0; for(int i=0;i<3;i++){ p = m*p*0.62 + vec2(sin(t*0.4+p.y*1.3), cos(t*0.36+p.x*1.2)); v += 0.5 + 0.5*sin(p.x*1.6+sin(p.y*1.5+t)); } v /= 3.0; return pow(1.0-abs(v*2.0-1.0), 6.0); }
        void main(){ float a = c(w.xz*0.4, time*0.9) * smoothstep(90.0, 30.0, d); gl_FragColor = vec4(vec3(0.75,1.0,0.95)*a*0.3, 1.0); }`,
    });
    if (ctx.Q.fx > 0.6) for (const o of world.track.children.slice()) {
      if (!o.isMesh || !o.material?.isMeshStandardMaterial || !o.receiveShadow) continue;
      const q = new THREE.Mesh(o.geometry, ca);
      q.renderOrder = 2;
      world.track.add(q);
    }

    // ---- 道をゆっくり横切る、ふぐ ----
    const L = [];
    for (let i = 0; i < 5; i++) {
      const me = d.live((g) => {
        g.sphere(1.25, { c: 0xffd84a, seg: 20, rough: 0.35, colorFn: (v, n, x, y) => (y < -0.25 ? "#fff6dc" : y > 0.55 ? "#e8952a" : "#ffcf3a") });
        for (let k = 0; k < 26; k++) {
          const y = 1 - (k / 25) * 1.7, q = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.4;
          g.cone(0.1, 0.4, { p: [Math.cos(a) * q * 1.32, y * 1.32, Math.sin(a) * q * 1.32], r: [Math.atan2(Math.sin(a) * q, y) , 0, -Math.asin(clamp(Math.cos(a) * q, -1, 1))], c: 0xffffff, seg: 5 });
        }
        for (const s of [-1, 1]) {
          g.sphere(0.3, { p: [s * 0.52, 0.36, 1.02], c: 0xffffff, seg: 10 });
          g.sphere(0.15, { p: [s * 0.55, 0.38, 1.26], c: 0x1a1530, seg: 8 });
          g.sphere(0.5, { p: [s * 1.3, 0, 0], s: [0.9, 0.5, 0.2], c: 0xff9a3a, seg: 8 });
        }
        g.torus(0.16, 0.08, { p: [0, -0.1, 1.24], c: 0xff7a6a, seg: 10, tube: 5 });
        g.cone(0.4, 0.7, { p: [0, 0, -1.5], r: [Math.PI / 2, 0, 0], s: [0.3, 1, 1], c: 0xff9a3a, seg: 7 });
      });
      me.userData.live = true;
      const h = { x: 0, z: 0, y: 0, r: 1.25, h: 2.6, kind: "spin", s: 0, d: 0, path: m };
      h.onSmash = () => (h.gone = 3);
      h.me = me;
      world.hazards.push(h);
      L.push({ me, h, s: m.sOfU([1.4, 6.6, 8.35, 8.75, 10.5][i]), p: r() * TAU });
    }
    const f = {};
    anim.push((dt, t) => {
      for (const q of L) {
        const a = t * 0.6 + q.p, dd = Math.sin(a) * 6;
        m.frame(q.s, dd, f);
        q.h.gone = Math.max(0, (q.h.gone ?? 0) - dt);
        q.me.visible = q.h.gone <= 0;
        q.me.position.set(f.x, f.y + 1.45 + Math.sin(t * 2 + q.p) * 0.25, f.z);
        q.me.rotation.y = f.yaw + Math.PI + Math.cos(a) * 0.5;
        q.me.scale.setScalar(1 + Math.sin(t * 2.4 + q.p) * 0.08);
        Object.assign(q.h, { x: f.x, z: f.z, y: f.y, s: m.wrapS(q.s), d: dd, off: q.h.gone > 0 });
      }
    });
    cornerSigns(ctx, [[0, 1], [1, 1], [2, -1], [6, 1], [7, 1], [8, 1], [9, -1], [10, 1], [11, 1]].map(([u, q]) => [u, q, { ds: [-5, 3], off: 0.8 }]));
    fallField(ctx, { kind: "bubble", n: 210, cols: [0xffffff, 0xd0f8ff], size: [0.1, 0.42], vel: [0.1, 1.7, 0.1], sway: 0.6, flutter: 0, spin: 0.1, alpha: 0.85 });
    fallField(ctx, { kind: "soft", n: 130, cols: [0xd8ffff], size: [0.05, 0.1], vel: [0.3, -0.2, 0.2], sway: 1.2, flutter: 0, alpha: 0.6, add: true });
    void mist;
  },
};
