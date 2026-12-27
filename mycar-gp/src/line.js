// おすすめの走る線。いまの速さで間に合わない所を、黄色から赤へ変える
import * as THREE from "three";
import { clamp } from "./util.js";
const N = 46, STEP = 3.4;
export class Guide {
  constructor(scene) {
    const g = new THREE.BufferGeometry(), w = 0.62, h = 1.5, t = 0.74;
    g.setAttribute("position", new THREE.Float32BufferAttribute([-w, 0, -h / 2, 0, 0, h / 2 - t + 0.2, 0, 0, h / 2 + 0.2, w, 0, -h / 2, w, 0, -h / 2 + t, -w, 0, -h / 2 + t], 3));
    g.setIndex([0, 1, 2, 0, 2, 5, 1, 3, 4, 1, 4, 2]);
    this.c = new Float32Array(N * 4);
    g.setAttribute("ic", new THREE.InstancedBufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      vertexShader: "attribute vec4 ic; varying vec4 c; void main(){ c = ic; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.0); gl_Position.z -= 0.0005 * gl_Position.w; }",
      fragmentShader: "varying vec4 c; void main(){ gl_FragColor = c;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }", transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,
    }), N);
    this.m.frustumCulled = false;
    this.m.renderOrder = 3;
    this.m.userData.live = true;
    this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.q = new THREE.Object3D();
    this.q.rotation.order = "YXZ";
    this.f = {};
    scene.add(this.m);
  }
  update(r, on) {
    this.m.visible = on;
    if (!on) return;
    const c = r.car, p = c.course.main, D = r.driver, u = Math.max(8, c.u), s0 = Math.ceil((c.q.s + 7) / STEP) * STEP, dec = c.t.brk * 0.62;
    for (let i = 0; i < N; i++) {
      const s = s0 + i * STEP, r0 = s - c.q.s, f = p.frame(s, D.at(p.line, s), this.f), v = D.at(r.plan.v, s) * 0.985;
      // その場所までに落とせる速さとくらべる
      const can = Math.sqrt(Math.max(0, u * u - 2 * dec * Math.max(0, r0 - u * 0.25))), e = clamp((can - v) / 5 + 0.25, 0, 1), k = clamp((u - v) / 9, 0, 1) * e;
      const a = clamp((r0 - 3) / 7, 0, 1) * clamp((N * STEP - r0) / 60, 0, 1) * 0.8;
      // 緑、黄、赤
      this.c.set(k < 0.02 ? [0.05, 0.92, 0.42, a * 0.8] : k < 0.5 ? [0.35 + k * 1.5, 0.95, 0.04, a] : [1.35, 0.78 - (k - 0.5) * 1.5, 0.02, a * 1.1], i * 4);
      this.q.position.set(f.x, f.y + 0.05, f.z);
      this.q.rotation.set(-Math.atan(f.sy), f.yaw, -Math.atan(f.sl));
      this.q.updateMatrix();
      this.m.setMatrixAt(i, this.q.matrix);
    }
    this.m.instanceMatrix.needsUpdate = true;
    this.m.geometry.attributes.ic.needsUpdate = true;
  }
}
