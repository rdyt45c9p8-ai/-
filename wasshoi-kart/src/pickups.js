// 道に並ぶガチャカプセルと、こんぺいとう
import * as THREE from "three";
import { Geo } from "./geo.js";
import { propMat, toyMat } from "./materials.js";
import { TAU, mod, clamp } from "./util.js";

const CAP = [0xff5a4a, 0x2f9bff, 0xffc21f, 0x3fcf7a, 0xc06bff];
const CAN = [0xff8fb4, 0xffdf5a, 0x86dcff, 0xa8ec86, 0xffffff];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export function layout(course) {
  const m = course.main, caps = [], candy = [];
  const bad = (s, r = 9) => {
    for (let d = -r; d <= r; d += 3) {
      const i = m.near(Math.floor(m.wrapS(s + d) / m.ds));
      if (m.gap[i] || m.rampAt[i] || m.padAt[i]) return true;
    }
    return false;
  };
  const curv = (s) => {
    let c = 0;
    for (let d = -8; d <= 8; d += 4) c += Math.abs(m.curv[m.near(Math.floor(m.wrapS(s + d) / m.ds))]);
    return c;
  };
  const rows = course.def.caps?.map((u) => m.sOfU(u)) ?? [];
  if (!rows.length) {
    const n = Math.max(4, Math.round(m.L / 215));
    for (let k = 0; k < n; k++) {
      const s0 = ((k + 0.42) / n) * m.L;
      let best = null, bs = 1e9;
      for (let d = -34; d <= 34; d += 4) {
        const s = s0 + d;
        if (bad(s, 14)) continue;
        const v = curv(s) * 40 + Math.abs(d) * 0.03;
        if (v < bs) {
          bs = v;
          best = s;
        }
      }
      if (best !== null) rows.push(best);
    }
  }
  const put = (list, p, s, d, k) => {
    const f = p.frame(s, d, {});
    list.push({ p, s: f.s, d, x: f.x, y: f.y, z: f.z, k, off: 0, i: list.length, hx: f.hx, hz: f.hz });
  };
  for (const s of rows) {
    const f = m.frame(s, 0, {}), n = f.hw > 9 ? 6 : 5, w = f.hw - 1.7;
    for (let i = 0; i < n; i++) put(caps, m, s, -w + (2 * w * i) / (n - 1), i % 5);
  }
  // こんぺいとうは走りやすい線にそって
  const n = Math.round(m.L / 62);
  for (let k = 0; k < n; k++) {
    const s0 = ((k + 0.5) / n) * m.L;
    if (s0 < 18 || s0 > m.L - 26) continue;
    if (rows.some((r) => Math.abs(mod(r - s0 + m.L / 2, m.L) - m.L / 2) < 20)) continue;
    const side = k % 3 === 0 ? 0 : k % 2 ? 1 : -1;
    for (let j = 0; j < 4; j++) {
      const s = s0 + (j - 1.5) * 3.4;
      if (bad(s, 3)) continue;
      const i = m.near(Math.floor(m.wrapS(s) / m.ds));
      const lim = m.hw[i] - 1.4;
      put(candy, m, s, clamp(m.line[i] * 0.85 + side * 2.6, -lim, lim), (k + j) % 5);
    }
  }
  for (const b of course.branches) {
    for (let s = b.L * 0.2; s < b.L * 0.82; s += 5.5) {
      const i = b.near(Math.floor(b.wrapS(s) / b.ds));
      if (b.gap[i] || b.rampAt[i] || b.padAt[i]) continue;
      put(candy, b, s, Math.sin(s * 0.16) * 1.2, Math.round(s) % 5);
    }
    put(caps, b, b.L * 0.52, -1.7, 1);
    put(caps, b, b.L * 0.52, 1.7, 3);
  }
  return { caps, candy };
}

export class Pickups {
  constructor(scene, course, { items = true, fx } = {}) {
    const L = layout(course);
    this.caps = items ? L.caps : [];
    this.candy = L.candy;
    this.fx = fx;
    this.course = course;
    this.g = new THREE.Group();
    scene.add(this.g);
    const mk = (geo, mat, n, cast) => {
      const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n));
      m.count = n;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.castShadow = cast;
      m.userData.live = true;
      this.g.add(m);
      return m;
    };
    const a = new Geo();
    a.sphere(1, { c: 0xffffff, seg: 20, theta: Math.PI / 2, rough: 0.2, r: [Math.PI, 0, 0] });
    a.torus(0.985, 0.07, { r: [Math.PI / 2, 0, 0], c: 0xffffff, seg: 24, tube: 6 });
    const star = new Geo();
    star.blob(0.42, { c: 0xffe27a, detail: 2, bump: 0.42, freq: 3.4, seed: 4, glow: 0.55 });
    const capG = new Geo();
    capG.lathe([[0, -1], [0.38, -0.92], [0.72, -0.7], [0.93, -0.36], [1, 0], [1.05, 0.02], [1.05, 0.12], [0.97, 0.12]], { c: 0xffffff, seg: 22, rough: 0.2 });
    this.mCap = mk(capG.build(), toyMat(), this.caps.length, true);
    this.mStar = mk(star.build(), propMat(), this.caps.length, false);
    this.mDome = mk(new THREE.SphereGeometry(0.97, 22, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.04, metalness: 0, envMapIntensity: 1.6, depthWrite: false }), this.caps.length, false);
    this.mDome.renderOrder = 6;
    const k = new Geo();
    k.blob(0.42, { c: 0xffffff, detail: 2, bump: 0.36, freq: 3.6, seed: 9, rough: 0.35, glow: 0.12 });
    this.mCan = mk(k.build(), toyMat(), this.candy.length, false);
    this.caps.forEach((q, i) => this.mCap.setColorAt(i, _c.set(CAP[q.k])));
    this.candy.forEach((q, i) => this.mCan.setColorAt(i, _c.set(CAN[q.k])));
    if (this.mCap.instanceColor) this.mCap.instanceColor.needsUpdate = true;
    if (this.mCan.instanceColor) this.mCan.instanceColor.needsUpdate = true;
    this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const t = this.t;
    this.caps.forEach((q, i) => {
      if (q.off > 0) q.off = Math.max(0, q.off - dt);
      const g = q.off > 0.35 ? 0 : 1 - q.off / 0.35;
      const s = 0.98 * g + 0.0001;
      _p.set(q.x, q.y + 1.45 + Math.sin(t * 2.2 + i) * 0.14, q.z);
      _q.setFromEuler(_e.set(Math.sin(t * 1.3 + i) * 0.22, t * 0.9 + i, 0.32));
      _m.compose(_p, _q, _s.setScalar(s));
      this.mCap.setMatrixAt(i, _m);
      this.mDome.setMatrixAt(i, _m);
      _q.setFromEuler(_e.set(t, t * 1.7 + i, 0));
      _m.compose(_p, _q, _s.setScalar(s));
      this.mStar.setMatrixAt(i, _m);
    });
    this.candy.forEach((q, i) => {
      let x = q.x, y = q.y + 0.75 + Math.sin(t * 2.6 + i * 0.7) * 0.08, z = q.z;
      let s = 1;
      if (q.pull) {
        // まねきネコに引き寄せられる
        q.pt += dt * 2.6;
        const k = q.pull, e = Math.min(1, q.pt);
        x += (k.x - x) * e * e;
        y += (k.y + 1 - y) * e * e;
        z += (k.z - z) * e * e;
        if (e >= 1) {
          this.takeCandy(q, k);
          q.pull = null;
        }
      }
      if (q.off > 0) {
        q.off = Math.max(0, q.off - dt);
        s = q.off > 0.3 ? 0.0001 : 1 - q.off / 0.3;
      }
      _q.setFromEuler(_e.set(0.4, t * 2.2 + i * 0.5, 0));
      _m.compose(_p.set(x, y, z), _q, _s.setScalar(s));
      this.mCan.setMatrixAt(i, _m);
    });
    for (const m of [this.mCap, this.mDome, this.mStar, this.mCan]) m.instanceMatrix.needsUpdate = true;
  }
  takeCandy(q, k) {
    q.off = 7;
    if (k.candy < 10) k.candy++;
    this.onCandy?.(k, q);
    this.fx?.candyPick(k.x, k.y + 1, k.z, CAN[q.k]);
  }
  // 触れたかどうか
  touch(k) {
    if (k.rescueT > 0) return;
    const R = k.daruma > 0 || k.dragon > 0 ? 2.8 : 2.0;
    for (const q of this.caps) {
      if (q.off > 0) continue;
      const dx = q.x - k.x, dz = q.z - k.z;
      if (dx * dx + dz * dz < R * R && Math.abs(q.y - k.y) < 3) {
        q.off = 1.9;
        this.fx?.pop(q.x, q.y + 1.4, q.z, [CAP[q.k], 0xffffff, 0xffe27a], 16);
        this.onCap?.(k, q);
      }
    }
    for (const q of this.candy) {
      if (q.off > 0 || q.pull) continue;
      const dx = q.x - k.x, dz = q.z - k.z, d2 = dx * dx + dz * dz;
      if (d2 < 3.1 && Math.abs(q.y - k.y) < 2.4) this.takeCandy(q, k);
      else if (k.magnet > 0 && d2 < 270) {
        q.pull = k;
        q.pt = 0;
      }
    }
  }
  // CPUが取りに行く先
  attract(k, p, s, near, far, d0) {
    const len = p.L;
    let best = null, bv = 1e9;
    const room = !k.item || !k.item2;
    if (room)
      for (const q of this.caps) {
        if (q.p !== p || q.off > 0.6) continue;
        let r = q.s - s;
        if (p.closed && r < 0) r += len;
        if (r < near - 4 || r > far) continue;
        const v = r + Math.abs(q.d - (d0 * 0.5 + k.q.d * 0.5)) * 2.4;
        if (v < bv) {
          bv = v;
          best = q.d;
        }
      }
    if (best !== null || k.candy >= 10) return best;
    for (const q of this.candy) {
      if (q.p !== p || q.off > 0) continue;
      let r = q.s - s;
      if (p.closed && r < 0) r += len;
      if (r < near - 4 || r > far * 0.6) continue;
      const dd = Math.abs(q.d - (d0 * 0.5 + k.q.d * 0.5));
      if (dd > 3.4) continue;
      const v = r + dd * 4;
      if (v < bv) {
        bv = v;
        best = q.d;
      }
    }
    return best;
  }
  dispose() {
    for (const m of [this.mCap, this.mDome, this.mStar, this.mCan]) {
      m.geometry.dispose();
      m.dispose();
    }
    this.mDome.material.dispose();
  }
}
