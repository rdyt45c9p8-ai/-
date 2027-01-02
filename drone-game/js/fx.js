'use strict';
/* 粒子・弾・炎・軌跡。まとめて少ない描画回数で出す */
{
  const V3 = THREE.Vector3;
  AK.FX = class {
    constructor(scene, hi = true) {
      this.scene = scene; this.n = hi ? 1400 : 700; this.i = 0;
      const n = this.n, g = this.g = new THREE.BufferGeometry();
      this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n * 2);
      this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.s0 = new Float32Array(n); this.s1 = new Float32Array(n); this.a0 = new Float32Array(n); this.drag = new Float32Array(n); this.grav = new Float32Array(n);
      g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aC', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aS', new THREE.BufferAttribute(this.s, 2).setUsage(THREE.DynamicDrawUsage));
      this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: AK.shareU({ uH: { value: 800 } }, ['uFogC', 'uFog']),
        vertexShader: 'attribute vec4 aC; attribute vec2 aS; varying vec4 vC; varying float vK,vD; uniform float uH; void main(){ vC=aC; vK=aS.y; vec4 m=modelViewMatrix*vec4(position,1.); vD=-m.z; gl_Position=projectionMatrix*m; gl_PointSize=min(aS.x*uH*projectionMatrix[1][1]/max(-m.z,1.)*.5,480.); if(aC.a<=0.) gl_Position=vec4(2.,2.,2.,1.); }',
        // 種類 0:煙 1:火花(加算) 2:輪 3:コイン
        fragmentShader: `precision highp float; varying vec4 vC; varying float vK,vD; uniform vec3 uFogC; uniform vec2 uFog; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); if(r>1.) discard; float f=smoothstep(uFog.x,uFog.y,vD);
          if(vK<.5){ float a=smoothstep(1.,.86,r)*vC.a; vec3 c=vC.rgb*(q.y+q.x*.5<-.25?1.12:(q.y+q.x*.4>.35?.78:.94)); gl_FragColor=vec4(mix(c,uFogC,f)*a,a); }
          else if(vK<1.5){ float a=(smoothstep(1.,.0,r)*.55+smoothstep(.5,.42,r))*vC.a; gl_FragColor=vec4(vC.rgb*a+vec3(smoothstep(.3,.24,r)*vC.a*.7),a*.25); }
          else if(vK<2.5){ float a=smoothstep(.80,.86,r)*smoothstep(1.,.95,r)*vC.a; gl_FragColor=vec4(vC.rgb*a,a*.4); }
          else { float a=smoothstep(1.,.93,r); vec3 c=r>.72?vec3(.62,.38,.05):(abs(q.x)<.13&&abs(q.y)<.42?vec3(.7,.44,.06):vec3(1.,.82,.26)); gl_FragColor=vec4(c*a,a); } }` });
      this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5; scene.add(this.pts);

      /* 弾 */
      this.bn = hi ? 520 : 320; const bg = new THREE.OctahedronGeometry(.62, 0);
      this.bm = new THREE.InstancedMesh(bg, new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vC; varying vec3 vP; void main(){ vP=position; vC=instanceColor; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'precision mediump float; varying vec3 vC; varying vec3 vP; void main(){ gl_FragColor=vec4(mix(vC,vec3(1.),step(.10,-vP.z)*.72),1.); }' }), this.bn);
      this.bm.setColorAt(0, new THREE.Color()); this.bm.frustumCulled = false; this.bm.count = 0; scene.add(this.bm); this.bi = 0;
      /* エンジンの炎 */
      const cg = new THREE.ConeGeometry(.5, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5);
      this.fn = 160; this.fm = new THREE.InstancedMesh(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vZ; varying vec3 vC; void main(){ vZ=position.z; vC=instanceColor; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'precision mediump float; varying float vZ; varying vec3 vC; void main(){ float a=pow(1.-vZ,1.6); gl_FragColor=vec4(mix(vC,vec3(1.),smoothstep(.35,0.,vZ)*.8)*a,a); }' }), this.fn);
      this.fm.setColorAt(0, new THREE.Color()); this.fm.frustumCulled = false; this.fm.count = 0; this.fm.renderOrder = 4; scene.add(this.fm); this.fi = 0;
      /* 翼端の軌跡 */
      this.rn = 26; this.rl = 22; const vn = this.rn * this.rl * 2; this.rp = new Float32Array(vn * 3); this.ra = new Float32Array(vn * 4); const idx = [];
      for (let r = 0; r < this.rn; r++) for (let i = 0; i < this.rl - 1; i++) { const a = (r * this.rl + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const rg = this.rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(this.rp, 3).setUsage(THREE.DynamicDrawUsage)); rg.setAttribute('aC', new THREE.BufferAttribute(this.ra, 4).setUsage(THREE.DynamicDrawUsage)); rg.setIndex(idx);
      const rm = new THREE.Mesh(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute vec4 aC; varying vec4 vC; void main(){ vC=aC; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'precision mediump float; varying vec4 vC; void main(){ if(vC.a<.01) discard; gl_FragColor=vC; }' })); rm.frustumCulled = false; rm.renderOrder = 3; scene.add(rm);
      this.ribs = []; for (let r = 0; r < this.rn; r++) this.ribs.push({ used: false, pts: [], t: 0 });
      /* ビーム */
      this.beams = []; this.beamG = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, -.5);
      this.M = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.z = new V3(0, 0, 1); this.t = new V3(); this.sc = new V3(); this.col = new THREE.Color();
    }
    add(x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, kind = 0, drag = 1, grav = 0) {
      const i = this.i; this.i = (i + 1) % this.n; const k = i * 3; this.p[k] = x; this.p[k + 1] = y; this.p[k + 2] = z; this.v[k] = vx; this.v[k + 1] = vy; this.v[k + 2] = vz; this.life[i] = this.max[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.a0[i] = a; this.drag[i] = drag; this.grav[i] = grav; this.s[i * 2] = s0; this.s[i * 2 + 1] = kind; const c = i * 4; this.c[c] = r; this.c[c + 1] = g; this.c[c + 2] = b; this.c[c + 3] = a; return i;
    }
    begin() { this.bi = 0; this.fi = 0; }
    bullet(pos, dir, len, w, hex) { if (this.bi >= this.bn) return; this.q.setFromUnitVectors(this.z, dir); this.M.compose(pos, this.q, this.sc.set(w, w, len)); this.bm.setMatrixAt(this.bi, this.M); this.bm.setColorAt(this.bi++, this.col.set(hex)); }
    flame(pos, quat, r, len, hex) { if (this.fi >= this.fn) return; this.M.compose(pos, quat, this.sc.set(r * 2, r * 2, len)); this.fm.setMatrixAt(this.fi, this.M); this.fm.setColorAt(this.fi++, this.col.set(hex)); }
    smoke(p, s, life = .9, g = .8) { const k = g + Math.random() * .1; this.add(p.x, p.y, p.z, AK.rand(-3, 3), AK.rand(-2, 4), AK.rand(-3, 3), life, s, s * 2.4, k, k, k * 1.02, .55, 0, 1); }
    spark(p, n, sp, hex = '#ffb347', s = 1.6) { this.col.set(hex); const { r, g, b } = this.col; for (let i = 0; i < n; i++) this.add(p.x, p.y, p.z, AK.rand(-sp, sp), AK.rand(-sp, sp), AK.rand(-sp, sp), AK.rand(.18, .5), s, .2, r, g, b, 1, 1, 3, 20); }
    boom(p, s, o = {}) {
      const n = Math.round(Math.min(26, 8 + s * .5) * (this.n > 1000 ? 1 : .6));
      this.add(p.x, p.y, p.z, 0, 0, 0, .16, s * 2.6, s * 3.4, 1, .93, .7, 1, 1, 0); this.add(p.x, p.y, p.z, 0, 0, 0, .55, s * 1.1, s * 6.5, 1, .9, .72, .95, 2, 0);
      for (let i = 0; i < n; i++) { const a = new V3(AK.rand(-1, 1), AK.rand(-1, 1), AK.rand(-1, 1)).normalize(), v = AK.rand(.4, 1.9) * s; this.add(p.x + a.x * s * .3, p.y + a.y * s * .3, p.z + a.z * s * .3, a.x * v, a.y * v, a.z * v, AK.rand(.3, .75), s * AK.rand(.6, 1.2), s * .2, 1, AK.rand(.42, .75), .18, 1, 1, 2.4); }
      for (let i = 0; i < n * .8; i++) { const a = new V3(AK.rand(-1, 1), AK.rand(-.6, 1), AK.rand(-1, 1)).normalize(), v = AK.rand(.2, 1) * s, k = AK.rand(.16, .34); this.add(p.x + a.x * s * .5, p.y + a.y * s * .5, p.z + a.z * s * .5, a.x * v, a.y * v + s * .15, a.z * v, AK.rand(.8, 1.9), s * AK.rand(.5, .9), s * AK.rand(1.4, 2.2), k, k * .96, k * .98, .8, 0, 1.6); }
      this.spark(p, n, s * 5, '#ffd27a', s * .18 + .8);
      if (o.ring) this.add(p.x, p.y, p.z, 0, 0, 0, 1.1, s * 2, s * 14, 1, .8, .5, .8, 2, 0);
    }
    ring(p, s, hex, life = .7) { this.col.set(hex); this.add(p.x, p.y, p.z, 0, 0, 0, life, s * .2, s, this.col.r, this.col.g, this.col.b, 1, 2, 0); }
    beam(a, b, w, hex, life) { const m = new THREE.Mesh(this.beamG, new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })), c = new THREE.Mesh(this.beamG, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false, fog: false })); m.add(c); c.scale.set(.45, .45, 1); this.scene.add(m); const o = { m, c, w, life, max: life, set(p, q) { m.position.copy(p); m.lookAt(q.clone().multiplyScalar(-1).add(p.clone().multiplyScalar(2))); m.scale.set(o.w, o.w, p.distanceTo(q)); } }; o.set(a, b); this.beams.push(o); return o; }
    ribbon(hex, w = .5, a = .6) { const r = this.ribs.find(q => !q.used); if (!r) return null; this.col.set(hex); r.used = true; r.pts.length = 0; r.r = this.col.r; r.g = this.col.g; r.b = this.col.b; r.w = w; r.a = a; r.t = 0; return r; }
    feed(r, p, k, dt) { if (!r) return; r.t -= dt; if (r.t <= 0 || !r.pts.length) { r.t = .035; r.pts.unshift([p.x, p.y, p.z, k]); if (r.pts.length > this.rl) r.pts.pop(); } else { const q = r.pts[0]; q[0] = p.x; q[1] = p.y; q[2] = p.z; q[3] = k; } }
    free(r) { if (r) r.dying = true; }
    update(dt, cam, h) {
      this.mat.uniforms.uH.value = h;
      for (let i = 0; i < this.n; i++) { if (this.life[i] <= 0) continue; const L = this.life[i] -= dt, k = i * 3; if (L <= 0) { this.c[i * 4 + 3] = 0; continue; } const t = 1 - L / this.max[i], d = Math.exp(-this.drag[i] * dt); this.v[k] *= d; this.v[k + 1] = this.v[k + 1] * d - this.grav[i] * dt; this.v[k + 2] *= d; this.p[k] += this.v[k] * dt; this.p[k + 1] += this.v[k + 1] * dt; this.p[k + 2] += this.v[k + 2] * dt; this.s[i * 2] = this.s0[i] + (this.s1[i] - this.s0[i]) * (1 - (1 - t) * (1 - t)); this.c[i * 4 + 3] = this.a0[i] * (t < .5 ? 1 : 2 - t * 2); }
      for (const a of ['position', 'aC', 'aS']) this.g.attributes[a].needsUpdate = true;
      this.bm.count = this.bi; this.bm.instanceMatrix.needsUpdate = true; if (this.bm.instanceColor) this.bm.instanceColor.needsUpdate = true;
      this.fm.count = this.fi; this.fm.instanceMatrix.needsUpdate = true; if (this.fm.instanceColor) this.fm.instanceColor.needsUpdate = true;
      for (let i = this.beams.length - 1; i >= 0; i--) { const b = this.beams[i]; b.life -= dt; const k = Math.max(0, b.life / b.max); b.m.material.opacity = k; b.c.material.opacity = k; if (!b.hold) { b.m.scale.x = b.m.scale.y = b.w * (.3 + .7 * k); } if (b.life <= 0) { this.scene.remove(b.m); b.m.material.dispose(); b.c.material.dispose(); this.beams.splice(i, 1); } }
      const a = new V3(), T = new V3(), P = new V3();
      for (let r = 0; r < this.rn; r++) { const R = this.ribs[r]; if (R.dying) { R.pts.pop(); if (!R.pts.length) { R.used = false; R.dying = false; } } const n = R.pts.length; for (let i = 0; i < this.rl; i++) { const o = (r * this.rl + i) * 6, q = (r * this.rl + i) * 8; if (i >= n || n < 2) { this.ra[q + 3] = this.ra[q + 7] = 0; if (n) { const l = R.pts[n - 1]; this.rp.set([l[0], l[1], l[2], l[0], l[1], l[2]], o); } continue; }
          const u = R.pts[i], w = R.pts[Math.min(n - 1, i + 1)], x = R.pts[Math.max(0, i - 1)]; T.set(x[0] - w[0], x[1] - w[1], x[2] - w[2]); P.set(u[0], u[1], u[2]); a.subVectors(cam, P).cross(T).normalize().multiplyScalar(R.w * (1 - i / this.rl * .4)); this.rp[o] = u[0] + a.x; this.rp[o + 1] = u[1] + a.y; this.rp[o + 2] = u[2] + a.z; this.rp[o + 3] = u[0] - a.x; this.rp[o + 4] = u[1] - a.y; this.rp[o + 5] = u[2] - a.z; const al = R.a * u[3] * (1 - i / (this.rl - 1)); this.ra.set([R.r, R.g, R.b, al, R.r, R.g, R.b, al], q); } }
      this.rg.attributes.position.needsUpdate = true; this.rg.attributes.aC.needsUpdate = true;
    }
  };
}
