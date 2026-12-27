// 8. かみなり雲海ハイウェイ：夜明け前の雲の上、浮き島、大だこ、龍、いなずま
import * as THREE from "three";
import * as P from "../props.js";
import { shade } from "../geo.js";
import { smoothstep, lerp, TAU, clamp } from "../util.js";
import { startGate, crowdAlong, mountains } from "./common.js";
import { fallField } from "./fxparts.js";
import { dragonHead, dragonSegment } from "../itemdefs.js";
import { U } from "../materials.js";
import { patternTex } from "../textures.js";

export default {
  theme: {
    night: true,
    bgInt: 1.08,
    sky: { top: 0x0f1650, mid: 0x4a3fa8, horizon: 0xffa070, low: 0xb868a8, clouds: 0.3, puffs: 0.7, cloudColor: 0xffc0b0, cloudShade: 0x5a48a8, seed: 31, stars: 0.85, milky: 0.4, sunSize: 0.055, sunGlow: 1.9, rays: 0.8 },
    fog: [0xb478b4, 150, 760],
    far: 1050,
    sun: { color: 0xffcfa0, intensity: 2.9, dir: [0.62, 0.36, 0.5] },
    hemi: [0xa8a8ff, 0xd890b8, 1.75],
    env: { ground: 0xd8a8d0, boost: 1.2 },
    envInt: 1.0,
    rim: 0xffc890,
    shadow: 0.65,
    side: { cloud: [0xf0e4ff, 0xffffff] },
    under: 0xd8c4f0,
    cliffColor: 0xe8d8ff,
    cliff: 1.3,
    pad: [0xffb01f, 0xfff6a0],
    thumb: { u: 2.55, d: 0, h: 6, look: 46, ly: 4, fov: 62 },
    intro: [{ u: -0.95, d: 0, side: 14, h: 9, go: 34, look: 50 }, { u: 3.4, side: -16, h: 12, go: 40, look: 60 }, { u: 5.7, side: 16, h: 9, go: 30, look: 46 }],
  },
  build(ctx) {
    const { d, r, anim, scene, course, world } = ctx;
    const X = (x) => d.xz(x), m = course.main;
    startGate(ctx, { c1: 0xffb01f, c2: 0x2a1f6a, roof: 0x4a3fa8, h: 9 });
    crowdAlong(ctx, -0.95, -0.12, 1, { off: 2.6, skip: 0.45, step: 1.5 });
    crowdAlong(ctx, -0.95, -0.12, -1, { off: 2.6, skip: 0.45, step: 1.5 });

    // ---- 雲海 ----
    const sea = new THREE.Mesh(new THREE.CircleGeometry(1100, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: { time: U.time, a: { value: new THREE.Color(0xfff0ec) }, b: { value: new THREE.Color(0x8a68c0) }, h: { value: new THREE.Color(0xffa888) }, sun: { value: U.sunDir.value } },
      vertexShader: "varying vec3 w; void main(){ vec4 q = modelMatrix * vec4(position,1.0); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }",
      fragmentShader: /* glsl */ `uniform float time; uniform vec3 a, b, h, sun; varying vec3 w;
        float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x), mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x), f.y); }
        float fb(vec2 p){ float s=0.0,k=0.5; for(int i=0;i<5;i++){ s+=k*n(p); p=p*2.03+3.1; k*=0.5; } return s; }
        void main(){ vec2 p = w.xz*0.011 + vec2(time*0.012, time*0.006); float f = fb(p + 0.6*fb(p*1.7)); vec2 s = normalize(sun.xz)*0.16; float g = fb(p + s + 0.6*fb((p+s)*1.7));
          float l = clamp(0.55 + (f - g)*3.2, 0.0, 1.0); vec3 c = mix(b, a, l*0.75 + smoothstep(0.35,0.7,f)*0.35);
          float dist = length(w.xz - cameraPosition.xz); c = mix(c, h, smoothstep(180.0, 900.0, dist)); gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    sea.position.set(X(100), -9, 0);
    sea.userData.live = true;
    scene.add(sea);
    for (let i = 0; i < 4; i++) d.def("cl" + i, P.cloudPuff({ seed: i + 1, n: 6 + (i % 3), c: 0xfff4f4, c2: 0xb898e0, seg: 9 + (i % 2) }), "prop", { cast: false, cell: 130, far: 1 });
    // 道の下を支える雲
    for (const s of [-1, 1]) d.along(-0.98, m.uOfS ? 8.45 : 8.45, 7.5, s * 0.5, (f) => {
      if (course.main.gap[f.i]) return;
      d.put("cl" + r.int(0, 3), f.x, f.y - 3.4 - r() * 0.7, f.z, f.face + Math.PI / 2 + (r() - 0.5) * 0.5, 1.05 + r() * 0.5);
    });
    for (let i = 0; i < 230; i++) {
      const a = r() * TAU, R = 40 + r() * 420, x = X(105) + Math.cos(a) * R, z = -10 + Math.sin(a) * R;
      if (ctx.terrain.dist(x, z) < 14) continue;
      d.put("cl" + r.int(0, 3), x, -8 + r() * 7, z, r() * TAU, 2.4 + r() * 5);
    }
    // ふちの明かり（落ちない目印）
    d.def("andon", (g) => {
      g.box(0.62, 0.95, 0.62, { p: [0, 0.6, 0], c: 0xffd070, glow: 1.6 });
      for (const y of [0.1, 1.1]) g.box(0.78, 0.12, 0.78, { p: [0, y, 0], c: 0x5a2a4a });
      g.sphere(0.5, { p: [0, -0.05, 0], s: [1.6, 0.5, 1.6], c: 0xffffff, seg: 9 });
    });
    for (const s of [-1, 1]) d.along(-0.98, 8.48, 11, s * 0.1, (f) => {
      if (course.main.gap[f.i]) return;
      d.put("andon", f.x, f.y - 0.02, f.z, f.face, 1);
      d.glow(f.x, f.y + 0.7, f.z, 0xffa040, 4);
    });

    // ---- 浮き島 ----
    d.def("pinT", P.matsu(0x3f8a5a), "leaf");
    d.def("sakT", P.maple({ seed: 5 }), "leaf");
    const isle = (x, y, z, R, top) => {
      d.one((g) => {
        g.blob(1, { p: [0, -R * 0.72, 0], s: [R, R * 0.95, R], c: 0x9a7ab0, c2: 0x4f3a78, flat: true, bump: 0.42, seed: Math.round(x + z), detail: 3 });
        g.sphere(1, { p: [0, -0.1, 0], s: [R * 0.97, R * 0.14, R * 0.97], c: 0x8fd060, c2: 0x5f9a50, seg: 24 });
      }, X(x), y, z);
      top?.(X(x), y + R * 0.02, z, R);
      for (let i = 0; i < R * 0.8; i++) {
        const a = r() * TAU, q = R * (0.45 + r() * 0.4);
        d.put(r() < 0.5 ? "pinT" : "sakT", X(x) + Math.cos(a) * q, y - 0.2, z + Math.sin(a) * q, r() * TAU, 0.8 + r() * 0.5, r.pick([0xffc4dc, 0xffffff, 0xffb0d0]));
      }
      d.put("cl1", X(x), y - R * 1.5, z, r() * TAU, R * 0.34);
    };
    const pag = (x, y, z) => (d.one(P.pagoda({ lit: 1, roof: 0x4a3fa8, c: 0xe8452c }), x, y, z, 0.3, 0.8), d.glow(x, y + 9, z, 0xffb060, 20));
    const tor = (x, y, z, R) => d.one(P.torii(0xe8452c, R * 0.7, R * 0.6), x, y, z, 0.6);
    isle(44, 18, 106, 13, pag);
    isle(160, 24, 60, 15, pag);
    isle(150, 34, 210, 11, tor);
    isle(270, 30, 60, 13, pag);
    isle(272, 26, -70, 10, tor);
    isle(48, 20, -100, 15, pag);
    isle(150, 20, -230, 11, tor);
    isle(-60, 24, -60, 14, pag);
    isle(-58, 20, 90, 10, tor);

    // 空の大鳥居（道をまたぐ）
    for (const [u, s] of [[2.5, 1], [3.55, 1], [4.62, 1.25], [7.5, 1]]) {
      const f = m.frame(m.sOfU(u), 0, {});
      d.one(P.torii(0xf0502c, (f.wl + f.wr + 5) * s, 13 * s), f.x, f.cy - 0.6, f.z, f.yaw);
      for (const q of [-1, 1]) d.glow(f.x - f.hz * q * (f.wr + 3), f.cy + 3, f.z + f.hx * q * (f.wr + 3), 0xff8040, 9);
    }

    // ---- 凧 ----
    const kites = [];
    const kt = [["wave", "#17307a", "#ffffff"], ["check", "#e5352b", "#ffffff"], ["asanoha", "#19a88f", "#ffffff"], ["stripe", "#ffb300", "#e5352b"], ["dots", "#7a4fd0", "#ffffff"]].map(([k, a, b]) => {
      const t = patternTex(k, a, b, 64).clone();
      t.repeat.set(2, 2.6);
      t.needsUpdate = true;
      return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.28 });
    });
    const kg = new THREE.PlaneGeometry(6, 8, 6, 8), kp = kg.attributes.position;
    for (let i = 0; i < kp.count; i++) kp.setZ(i, -Math.pow(kp.getX(i) / 3, 2) * 0.8);
    kg.computeVertexNormals();
    for (let i = 0; i < 20; i++) {
      const f = m.frame(((i + r()) / 20) * m.L, (i % 2 ? 1 : -1) * (17 + r() * 24), {});
      const g = new THREE.Group(), k = new THREE.Mesh(kg, kt[i % 5]);
      g.add(k);
      const tail = d.live((q) => {
        for (const s of [-1, 1]) q.tube([[s * 1.6, -4, 0], [s * 1.9, -7, 0.6], [s * 1.2, -10, -0.4], [s * 1.8, -13, 0.5]], 0.17, { c: 0xffffff, c2: 0xff6a4a, seg: 10, radial: 4 });
      }, "prop", { cast: false });
      tail.removeFromParent();
      g.add(tail);
      g.traverse((o) => (o.userData.live = true));
      g.position.set(f.x, f.y + 9 + r() * 16, f.z);
      g.scale.setScalar(0.8 + r() * 0.9);
      const c = m.frame(f.s - 30, 0, {});
      g.rotation.y = Math.atan2(c.x - f.x, c.z - f.z);
      scene.add(g);
      kites.push([g, g.position.clone(), g.rotation.y, r() * TAU]);
    }
    anim.push((dt, t) => {
      for (const [g, p, y, q] of kites) {
        g.position.set(p.x + Math.sin(t * 0.5 + q) * 2, p.y + Math.sin(t * 0.8 + q) * 1.5, p.z + Math.cos(t * 0.4 + q) * 2);
        g.rotation.set(-0.3 + Math.sin(t * 0.9 + q) * 0.12, y, Math.sin(t * 0.7 + q) * 0.2);
      }
    });

    // ---- かみなり太鼓の小鬼（雲の上で太鼓をたたく） ----
    const gx = X(152), gz = -72, gy = 6;
    const oni = d.live((g) => {
      const sk = 0xffd04a, dark = 0x3a2a6a;
      g.capsule(5.4, 3.4, { p: [0, 6.4, 0], c: sk, seg: 22 });
      g.sphere(5.6, { p: [0, 14.6, 0.6], s: [1.12, 0.95, 1], c: sk, seg: 26 });
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU, q = i % 2 ? 0.75 : 1;
        g.sphere(1.9 * q, { p: [Math.cos(a) * 4.9 * q, 18.2 + (i % 2 ? 1.2 : 0), Math.sin(a) * 4.4 * q - 0.2], c: 0x3fb8d8, seg: 12 });
      }
      g.sphere(3.6, { p: [0, 19.2, 0], c: 0x3fb8d8, seg: 14 });
      for (const s of [-1, 1]) {
        g.cone(0.95, 3.4, { p: [s * 2.5, 22.2, 0.6], r: [0, 0, -s * 0.25], c: 0xfff4d8, seg: 12 });
        g.sphere(1.25, { p: [s * 2.1, 15.2, 5.1], s: [1, 1.2, 0.55], c: 0xffffff, seg: 14 });
        g.sphere(0.62, { p: [s * 1.95, 15.1, 5.85], c: 0x1a1530, seg: 12 });
        g.sphere(0.2, { p: [s * 1.75, 15.5, 6.35], c: 0xffffff, seg: 8 });
        g.sphere(1.0, { p: [s * 3.9, 13.2, 4.4], s: [1, 0.7, 0.4], c: 0xff8a5a, seg: 10 });
        g.box(2.4, 0.6, 0.6, { p: [s * 2.1, 17.2, 5.0], r: [0, 0, s * -0.34], c: 0x2a6a9a });
        g.cone(0.3, 0.8, { p: [s * 1.2, 12.1, 5.7], c: 0xffffff, seg: 8 });
        g.capsule(2.0, 2.8, { p: [s * 3.4, 2.0, 3.0], r: [1.3, 0, s * 0.5], c: sk, seg: 12 });
      }
      g.sphere(1.9, { p: [0, 12.2, 5.2], s: [1.15, 0.5, 0.4], c: 0xa02a2a, seg: 14 });
      g.sphere(0.6, { p: [0, 13.8, 6.2], c: 0xffb83a, seg: 10 });
      g.torus(5.35, 1.2, { p: [0, 4.4, 0], r: [Math.PI / 2, 0, 0], c: 0x3f9a4a, seg: 26, tube: 9 });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        g.cone(0.6, 1.5, { p: [Math.cos(a) * 6.3, 4.4, Math.sin(a) * 6.3], r: [0, -a, -Math.PI / 2], c: dark, seg: 5 });
      }
    }, "prop");
    oni.userData.live = true;
    const og = new THREE.Group();
    og.position.set(gx, gy, gz);
    og.userData.live = true;
    oni.removeFromParent();
    og.add(oni);
    const drums = d.live((g) => {
      g.torus(13.4, 0.4, { p: [0, 13, -3.4], c: 0x7a4fd0, seg: 44, tube: 7 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + TAU / 16;
        g.group({ p: [Math.cos(a) * 13.4, 13 + Math.sin(a) * 13.4, -3.4], r: [Math.PI / 2, 0, 0], s: 2.3 }, () => {
          g.lathe([[0, -0.6], [0.8, -0.6], [1.0, 0], [0.8, 0.6], [0, 0.6]], { c: 0xc8322a, seg: 18, rough: 0.35 });
          for (const y of [-0.61, 0.61]) {
            g.cyl(0.78, 0.78, 0.05, { p: [0, y, 0], c: 0xfff0d0, seg: 18 });
            for (let k = 0; k < 3; k++) g.sphere(0.2, { p: [Math.cos((k / 3) * TAU) * 0.28, y * 1.06, Math.sin((k / 3) * TAU) * 0.28], s: [1, 0.2, 1], c: 0x2a1f6a, seg: 8 });
          }
        });
      }
    });
    drums.userData.live = true;
    drums.removeFromParent();
    og.add(drums);
    const arms = [-1, 1].map((s) => {
      const p = new THREE.Group(), a = d.live((g) => {
        g.capsule(1.45, 4.8, { p: [0, 3, 0], c: 0xffd04a, seg: 12 });
        g.cyl(0.42, 0.42, 6.2, { p: [0, 7.6, 1.6], r: [0.9, 0, 0], c: 0xb87a3a, seg: 9 });
        g.sphere(0.85, { p: [0, 9.6, 4.1], c: 0xff5a3a, seg: 10 });
      });
      a.userData.live = true;
      a.removeFromParent();
      p.add(a);
      p.position.set(s * 5, 9, 0);
      og.add(p);
      return p;
    });
    scene.add(og);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU;
      d.put("cl" + (i % 4), gx + Math.cos(a) * 9, gy - 3 + r() * 2, gz + Math.sin(a) * 9, r() * TAU, 3 + r());
    }

    // ---- 龍 ----
    const N = 26, dg = d.live((g) => dragonHead(g, 5.2)), sg = d.live((g) => dragonSegment(g, 0.7));
    dg.userData.live = true;
    sg.removeFromParent();
    const body = new THREE.InstancedMesh(sg.geometry, sg.material, N);
    body.frustumCulled = false;
    body.userData.live = true;
    scene.add(body);
    const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), W = new THREE.Vector3(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
    const dpos = (t, o) => {
      const a = t * 0.13;
      return o.set(X(110) + Math.cos(a) * (165 + 26 * Math.sin(a * 3)), 48 + Math.sin(a * 5) * 13, -10 + Math.sin(a) * (180 + 20 * Math.cos(a * 2)));
    };
    anim.push((dt, t) => {
      dpos(t, V);
      dpos(t + 0.12, W);
      dg.position.copy(V);
      dg.lookAt(W);
      for (let i = 0; i < N; i++) {
        dpos(t - 0.24 * (i + 1), V);
        dpos(t - 0.24 * i, W).sub(V).normalize();
        Q.setFromUnitVectors(Z, W);
        const k = 5.2 * (1 - Math.pow(i / N, 2) * 0.72);
        body.setMatrixAt(i, M4.compose(V, Q, S3.set(k, k, k * 1.35)));
      }
      body.instanceMatrix.needsUpdate = true;
    });

    // 虹
    const rb = new THREE.Mesh(new THREE.RingGeometry(150, 172, 80, 1, 0, Math.PI), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "varying vec2 p; vec3 hsv(float h){ return clamp(abs(mod(h*6.0+vec3(0,4,2),6.0)-3.0)-1.0,0.0,1.0); } void main(){ float k = (length(p)-150.0)/22.0; float a = smoothstep(0.0,0.12,k)*smoothstep(1.0,0.88,k)*smoothstep(0.0,0.3,p.y/150.0); gl_FragColor = vec4(mix(hsv((1.0-k)*0.78), vec3(1.0), 0.3), a*0.42); }",
    }));
    rb.position.set(X(150), -12, -330);
    rb.userData.live = true;
    scene.add(rb);

    // ---- いなずま（予告の輪のあとに落ちる） ----
    const ring = [], bolts = [];
    const boltG = () => {
      const pts = [], n = 9;
      for (let i = 0; i <= n; i++) pts.push([i === 0 ? 0 : (r() - 0.5) * 7 * (i / n + 0.25), i * 6.4, i === 0 ? 0 : (r() - 0.5) * 7 * (i / n + 0.25)]);
      return (g) => {
        for (let i = 0; i < n; i++) g.tube([pts[i], pts[i + 1]], 0.42, { c: 0xffffff, glow: 3, seg: 1, radial: 5 });
        g.tube([pts[4], [pts[4][0] + 6, pts[4][1] - 6, 3], [pts[4][0] + 8, pts[4][1] - 12, 2]], 0.24, { c: 0xffffff, glow: 3, seg: 2, radial: 4 });
      };
    };
    const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff4a8).multiplyScalar(2.6), fog: false });
    for (let i = 0; i < 4; i++) {
      const b = d.live(boltG(), bm, { cast: false });
      b.userData.live = true;
      b.visible = false;
      const q = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe040).multiplyScalar(1.6), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
      q.userData.live = true;
      q.visible = false;
      q.renderOrder = 4;
      scene.add(q);
      const h = { x: 0, z: 0, y: 0, r: 2.6, h: 9, kind: "spin", off: true };
      world.hazards.push(h);
      bolts.push(b);
      ring.push({ q, h, b, t: -1 - i * 1.7 });
    }
    const base = world.hemi.intensity, f = {};
    let flash = 0, hit = 0;
    anim.push((dt, t, race) => {
      flash = Math.max(0, flash - dt * 3.4);
      hit = Math.max(0, hit - dt * 2.2);
      world.hemi.intensity = base * (1 + flash * 0.9);
      arms.forEach((p, i) => (p.rotation.set(-0.5 + Math.sin(t * 5 + i * Math.PI) * 0.55 - hit * 0.4, 0, (i ? -1 : 1) * 0.55)));
      oni.position.y = Math.abs(Math.sin(t * 5)) * 0.5;
      drums.rotation.z = Math.sin(t * 0.5) * 0.08;
      og.rotation.y = Math.atan2((race?.humans?.[0]?.kart.x ?? gx) - gx, (race?.humans?.[0]?.kart.z ?? gz + 10) - gz);
      if (!race || race.state !== "race") return;
      for (const o of ring) {
        o.t += dt;
        if (o.t < 0) continue;
        if (!o.on) {
          // 走っている人の少し先をねらう
          const L = race.humans.length ? race.humans : race.racers, k = L[Math.floor(r() * L.length)]?.kart;
          if (!k) continue;
          m.frame(k.q.s + 26 + Math.max(12, k.v) * 1.5, (r() - 0.5) * 9, f);
          if (m.gap[f.i]) {
            o.t = -1;
            continue;
          }
          o.on = 1;
          o.q.position.set(f.x, f.y + 0.09, f.z);
          o.b.position.set(f.x, f.y, f.z);
          o.b.rotation.y = r() * TAU;
          Object.assign(o.h, { x: f.x, z: f.z, y: f.y });
          o.q.visible = true;
        }
        const c = o.t / 1.45;
        if (c < 1) {
          o.q.scale.setScalar(3 + (1 - c) * 4);
          o.q.material.opacity = 0.45 + 0.55 * Math.abs(Math.sin(o.t * 13));
        } else {
          if (o.on === 1) {
            o.on = 2;
            o.h.off = false;
            o.b.visible = true;
            flash = 1;
            hit = 1;
            race.sound("thunder", o.h, 1);
            race.fx.hitStars?.(o.h.x, o.h.y + 0.5, o.h.z);
          }
          const e = o.t - 1.45;
          o.b.visible = e < 0.12 || (e > 0.17 && e < 0.26);
          o.q.scale.setScalar(3 + e * 12);
          o.q.material.opacity = clamp(1 - e * 3, 0, 1);
          if (e > 0.3) o.h.off = true;
          if (e > 0.5) {
            o.on = 0;
            o.q.visible = o.b.visible = false;
            o.t = -2.4 - r() * 3.4;
          }
        }
      }
    });
    // 富士のような高い山
    d.one((g) => {
      g.lathe([[250, -20], [170, 34], [104, 82], [58, 124], [30, 152], [22, 158], [0, 154]], { c: 0x6a58b0, c2: 0xb088c8, seg: 40 });
      g.lathe([[84, 100], [58, 126], [30, 154], [22, 160], [0, 156]], { c: 0xffffff, c2: 0xffd8d8, seg: 40 });
    }, X(-420), -14, 420, 0, 1);
    mountains(ctx, { r: 820, h: 46, n: 26, y: -20, c: 0x8a68b8, c2: 0xe8a0b0 });
    fallField(ctx, { kind: "soft", n: 150, cols: [0xffe0a0, 0xffffff, 0xffc0e0], size: [0.06, 0.16], vel: [2.4, 0.2, 1.2], sway: 1, flutter: 0, add: true, alpha: 0.8 });
    void smoothstep;
    void lerp;
    void shade;
  },
};
