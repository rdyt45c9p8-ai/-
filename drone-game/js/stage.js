'use strict';
/* 格納庫: 図面の上に機体とポッドを置いて見せる */
{
  const V3 = THREE.Vector3;
  AK.Stage = class {
    constructor(renderer) {
      this.r = renderer; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(21, 1, .5, 200); this.yaw0 = -.96 + Math.PI; this.yaw = this.yaw0; this.tilt = .5; this.vy = 0; this.t = 0; this.idle = 9; this.rect = null;
      const fl = this.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: new THREE.Color('#8499a6') }, uS: { value: 1 } }, vertexShader: 'varying vec2 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }',
        fragmentShader: 'precision highp float; varying vec2 vP; uniform vec3 uC; uniform float uS; float ln(vec2 p,float w){ vec2 f=abs(fract(p-.5)-.5)/fwidth(p); return 1.-min(min(f.x,f.y)/w,1.); } void main(){ vec2 p=vP/uS; float a=ln(p,1.)*.30+ln(p/4.,1.3)*.34; a*=1.-smoothstep(3.2,7.5,length(p)); gl_FragColor=vec4(uC,a); }' })); fl.rotation.x = -Math.PI / 2; fl.renderOrder = -3; this.scene.add(fl);
      this.label = null;
    }
    clear() { for (const o of [this.craft, this.pod, this.sh1, this.sh2, this.dim]) if (o) this.scene.remove(o); if (this.craft) { this.craft.userData.body.dispose(); this.craft.userData.line.dispose(); (this.craft.userData.jets || []).forEach(m => m.dispose()); } this.craft = null; }
    show(spec, o = {}) {
      const key = [spec.id, o.paint, o.owned ? 1 : 0].join(); if (key === this.key && !o.force) return; const same = this.spec === spec; this.key = key; this.spec = spec; this.o = o; this.clear(); AK.studioLight();
      const c = this.craft = AK.makeCraft(spec.id, { side: 'own', paint: o.paint, edges: true, deck: true }), sh = this.shape = c.userData.sh, L = sh.size; this.L = L; c.userData.line.uniforms.uW.value = spec.ship ? 1.15 : 2.1; c.userData.edge.material.uniforms.uA.value = .5;
      const y = this.y = L * .16 + sh.dim[1] / 2; c.position.y = y; this.scene.add(c); this.rev = o.owned ? 99 : -99; c.userData.set('uReveal', this.rev); this.rv = null;
      const pod = this.pod = spec.ship ? AK.makeCraft('X02', { side: 'own', edges: true }) : AK.makePod(spec, { side: 'own', paint: o.paint }), ps = spec.ship ? L * .075 : L * .34; pod.scale.setScalar(ps); pod.userData.set('uReveal', o.owned ? 99 : -99); pod.position.set(-L * .36, pod.userData.sh.dim[1] * ps / 2, -L * .56); pod.rotation.y = this.yaw0 + .05; if (spec.ship) { AK.sweep(pod.userData.spins, .25); pod.position.set(-L * .34, L * .46, -L * .3); pod.rotation.set(.12, this.yaw0 + .25, .2, 'YXZ'); } pod.userData.line.uniforms.uW.value = spec.ship ? .8 : 1.8; this.scene.add(pod);
      this.sh1 = AK.makeShadow(c, '#ccd5da', .002); this.sh2 = AK.makeShadow(pod, '#ccd5da', .001); this.scene.add(this.sh1, this.sh2); this.sh2.visible = !spec.ship;
      this.floor.scale.setScalar(L * 9); this.floor.material.uniforms.uS.value = L * .25; this.floor.position.y = -.002;
      // 寸法線
      const g = this.dim = new THREE.Group(), lz = sh.dim[2] >= sh.dim[0], H = Math.max(sh.dim[0], sh.dim[2]) / 2, off = Math.min((lz ? sh.dim[0] : sh.dim[2]) * .36 + L * .05, L * .36), pts = [], A = (a, b) => (lz ? pts.push(-off, .01, a, -off, .01, b) : pts.push(a, .01, -off, b, .01, -off)), T = (a, k) => (lz ? pts.push(-off - k, .01, a, -off + k, .01, a) : pts.push(a, .01, -off - k, a, .01, -off + k)); A(-H, H); T(-H, L * .035); T(H, L * .035);
      for (const s of [-1, 1]) { const e = s * H, i = s * (H - L * .04); if (lz) pts.push(-off, .01, e, -off - L * .015, .01, i, -off, .01, e, -off + L * .015, .01, i); else pts.push(e, .01, -off, i, .01, -off + L * .015, e, .01, -off, i, .01, -off - L * .015); }
      const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.add(new THREE.LineSegments(dg, new THREE.LineBasicMaterial({ color: '#15191d', fog: false }))); this.mid = [new V3(lz ? -off : -H * .2, .01, lz ? -H * .2 : -off), new V3(lz ? -off : H * .2, .01, lz ? H * .2 : -off)];
      const d2 = new THREE.BufferGeometry(); this.dash = new THREE.LineSegments(d2, new THREE.LineDashedMaterial({ color: '#6d7b85', dashSize: L * .03, gapSize: L * .022, fog: false })); g.add(this.dash); this.scene.add(g); if (!same) { this.yaw = this.yaw0; this.vy = 0; } this.fit(); this.drop = same ? 1 : 0;
    }
    fit() { if (!this.rect || !this.craft) return; const a = this.rect.w / this.rect.h, c = this.craft; c.rotation.y = this.yaw0; c.position.y = this.y; this.cam.aspect = a; this.cam.updateProjectionMatrix(); const f = AK.fitCamera(this.cam, c, this.shape, new V3(0, this.tilt, 1), a, a < 1.15 ? 1.16 : 1.52); this.at = f.at; this.dist = f.dist; this.at.y -= this.L * (a < 1.15 ? .085 : .07); }
    reveal(done) { this.rv = { t: 0, done }; this.pod.userData.set('uReveal', 99); }
    spinBy(dx, dy) { this.yaw += dx * .008; this.vy = dx * .008; this.tilt = AK.clamp(this.tilt + dy * .004, .12, 1.5); this.idle = 0; }
    setRect(x, y, w, h, full) { this.rect = { x, y, w: Math.max(w, 10), h: Math.max(h, 10) }; this.full = full; if (full) this.cam.setViewOffset(w, h, -x, -y, full[0], full[1]); else this.cam.clearViewOffset(); this.fit(); }
    update(dt) {
      if (!this.craft) return; this.t += dt; this.idle += dt; AK.U.uTime.value = this.t; const c = this.craft, u = c.userData; u.spin(dt * .25);
      if (this.idle > 3.5) { const want = this.yaw0 + Math.sin(this.t * .22) * .34; this.yaw += Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)) * Math.min(1, dt * .9); this.tilt = AK.damp(this.tilt, .5, 1, dt); } else if (this.idle > .05) { this.yaw += this.vy; this.vy *= Math.exp(-dt * 3); }
      this.drop = Math.min(1, this.drop + dt * 2.6); const k = 1 - Math.pow(1 - this.drop, 3); c.rotation.y = this.yaw; c.position.y = this.y + (1 - k) * this.L * .18 + Math.sin(this.t * 1.1) * this.L * .006;
      if (this.rv) { this.rv.t += dt; const q = AK.clamp(this.rv.t / 1.7, 0, 1), e = q * q * (3 - 2 * q), H = this.shape.dim[2] / 2 + .15; u.set('uReveal', AK.lerp(-H, H, e)); if (q >= 1) { u.set('uReveal', 99); const d = this.rv.done; this.rv = null; this.key = [this.spec.id, this.o.paint, 1].join(); d && d(); } }
      this.dim.rotation.y = this.yaw; c.updateMatrixWorld(true); this.pod.updateMatrixWorld(true); this.sh1.userData.update(); this.sh2.userData.update(); this.dim.updateMatrixWorld(true);
      // ポッドと機体を結ぶ点線
      const p = this.pod.position, L = this.L, inv = this.dim.matrixWorld.clone().invert(), a = []; for (const [x, y, z, X, Y, Z] of [[p.x + L * .17, L * .03, p.z - L * .02, L * .10, this.y * .8, -L * .16], [p.x - L * .08, L * .02, p.z + L * .13, -L * .26, this.y * .7, L * .05]]) { a.push(new V3(x, y, z).applyMatrix4(inv), new V3(X, Y, Z).applyMatrix4(inv)); } this.dash.geometry.setFromPoints(a); this.dash.computeLineDistances();
      this.cam.position.copy(this.at).addScaledVector(new V3(0, this.tilt, 1).normalize(), this.dist); this.cam.lookAt(this.at); this.cam.updateMatrixWorld();
      if (this.label) { const [q, q2] = this.mid.map(m => m.clone().applyMatrix4(this.dim.matrixWorld).project(this.cam)), r = this.rect; if (q2.x < q.x) q.copy(q2); this.label.style.transform = `translate(${(q.x * .5 + .5) * r.w}px,${(-q.y * .5 + .5) * r.h}px) translate(-50%,-50%)`; }
    }
    render(W, H) { if (!this.rect) return; const { x, y, w, h } = this.full ? { x: 0, y: 0, w: W, h: H } : this.rect; AK.U.uPx.value.set(2 / w, 2 / h); this.r.setScissorTest(true); this.r.setViewport(x, H - y - h, w, h); this.r.setScissor(x, H - y - h, w, h); this.r.setClearColor(0, 0); this.r.render(this.scene, this.cam); this.r.setScissorTest(false); this.r.setViewport(0, 0, W, H); }
  };
}
