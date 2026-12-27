// 地形。道のまわりはなめらかにつなぎ、離れるほど自然の起伏にする
import * as THREE from "three";
import { groundMat, waterMat } from "./materials.js";
import { detailTex } from "./textures.js";
import { clamp, lerp, smoothstep, fbm } from "./util.js";

const _c = new THREE.Color();

export class Terrain {
  constructor(course, theme, { step = 8, margin = 240 } = {}) {
    const T = theme.terrain;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const p of course.paths)
      for (let i = 0; i < p.n; i++) {
        x0 = Math.min(x0, p.px[i]);
        x1 = Math.max(x1, p.px[i]);
        z0 = Math.min(z0, p.pz[i]);
        z1 = Math.max(z1, p.pz[i]);
      }
    margin = T?.margin ?? margin;
    x0 -= margin;
    z0 -= margin;
    x1 += margin;
    z1 += margin;
    this.box = { x0, x1, z0, z1 };
    this.cx = (x0 + x1) / 2;
    this.cz = (z0 + z1) / 2;
    const nx = Math.ceil((x1 - x0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1;
    this.nx = nx;
    this.nz = nz;
    this.step = step;
    this.x0 = x0;
    this.z0 = z0;
    const N = nx * nz;
    const E = new Float32Array(N).fill(999), RY = new Float32Array(N), CAP = new Float32Array(N).fill(1e9);
    const Rm = 130;
    for (const p of course.paths) {
      for (let i = 0; i < p.n; i++) {
        const elev = p.elev[i];
        const R = elev ? 40 : Rm;
        const gx0 = Math.max(0, Math.floor((p.px[i] - R - x0) / step)), gx1 = Math.min(nx - 1, Math.ceil((p.px[i] + R - x0) / step));
        const gz0 = Math.max(0, Math.floor((p.pz[i] - R - z0) / step)), gz1 = Math.min(nz - 1, Math.ceil((p.pz[i] + R - z0) / step));
        for (let gz = gz0; gz <= gz1; gz++)
          for (let gx = gx0; gx <= gx1; gx++) {
            const dx = x0 + gx * step - p.px[i], dz = z0 + gz * step - p.pz[i];
            const d = Math.sqrt(dx * dx + dz * dz);
            if (d > R) continue;
            const lat = -dx * p.hz[i] + dz * p.hx[i];
            const lim = lat > 0 ? p.wr[i] : p.wl[i];
            const e = d - lim;
            const k = gz * nx + gx;
            const ry = p.py[i] + p.sl[i] * clamp(lat, -lim, lim);
            if (elev) {
              if (e < step * 1.5) CAP[k] = Math.min(CAP[k], ry - (T?.under ?? 3.5));
              continue;
            }
            if (e < E[k]) {
              E[k] = e;
              RY[k] = ry;
            }
            CAP[k] = Math.min(CAP[k], ry - 0.75 + Math.max(0, e - step * 0.8) * (T?.rise ?? 0.9));
          }
      }
    }
    this.H = new Float32Array(N);
    this.E = E;
    // コースの輪の内側かどうか
    const mp = course.main, poly = [];
    for (let i = 0; i < mp.n; i += 4) poly.push([mp.px[i], mp.pz[i]]);
    const inside = (x, z) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i], b = poly[j];
        if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
      }
      return c;
    };
    this.inside = inside;
    const mx = course.mirror ? -1 : 1;
    const fallF = typeof T?.falloff === "function" ? T.falloff : () => T?.falloff ?? 24;
    for (let gz = 0; gz < nz; gz++)
      for (let gx = 0; gx < nx; gx++) {
        const k = gz * nx + gx;
        const x = x0 + gx * step, z = z0 + gz * step;
        const e = E[k];
        const ins = T ? inside(x, z) : false;
        const nat = T ? T.h(x * mx, z, e, RY[k], ins) : 0;
        const w = e > 900 ? 1 : smoothstep(0, fallF(x * mx, z, ins, e), e);
        let h = lerp(RY[k] - 0.75, nat, w);
        h = Math.min(h, CAP[k]);
        this.H[k] = h;
      }
    if (!T) return;
    // 見た目
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let gz = 0; gz < nz; gz++)
      for (let gx = 0; gx < nx; gx++) {
        const k = gz * nx + gx;
        pos[k * 3] = x0 + gx * step;
        pos[k * 3 + 1] = this.H[k];
        pos[k * 3 + 2] = z0 + gz * step;
      }
    const idx = [];
    const wy = theme.water ? theme.water.y - 7 : -1e9;
    for (let gz = 0; gz < nz - 1; gz++)
      for (let gx = 0; gx < nx - 1; gx++) {
        const a = gz * nx + gx, b = a + 1, c = a + nx, d = c + 1;
        if (Math.max(this.H[a], this.H[b], this.H[c], this.H[d]) < wy) continue;
        // 対角線の向きを高さで選ぶ
        if (Math.abs(this.H[a] - this.H[d]) < Math.abs(this.H[b] - this.H[c])) idx.push(a, c, d, a, d, b);
        else idx.push(a, c, b, b, c, d);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setIndex(new THREE.Uint32BufferAttribute(idx, 1));
    g.computeVertexNormals();
    const nor = g.attributes.normal;

    for (let k = 0; k < N; k++) {
      const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2];
      T.color(_c, x * mx, y, z, nor.getY(k), E[k], fbm(x * 0.03, z * 0.03, 3));
      col[k * 3] = _c.r;
      col[k * 3 + 1] = _c.g;
      col[k * 3 + 2] = _c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const mat = T.mat ? T.mat() : groundMat(detailTex(T.detail ?? "grass"), { scale: T.dScale ?? 0.12, strength: T.dK ?? 0.85 });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.receiveShadow = true;
    if (theme.water) this.buildWater(theme.water);
    if (T.far !== false) this.buildFar(T, mat, mx);
  }
  // 外がわの遠い地形。あらい目で遠くまで広げる
  buildFar(T, mat, mx) {
    const { nx, nz, step, x0, z0 } = this, xe = x0 + (nx - 1) * step, ze = z0 + (nz - 1) * step, S = 56, R = T.farR ?? 1700;
    const axis = (a, b) => {
      const o = [];
      for (let v = a - R; v < a - 1; v += S) o.push(v);
      const k = Math.max(4, Math.round((b - a) / S));
      for (let i = 0; i <= k; i++) o.push(lerp(a, b, i / k));
      for (let v = b + S; v < b + R; v += S) o.push(v);
      return o;
    };
    const X = axis(x0, xe), Z = axis(z0, ze), W = X.length, pos = [], col = [], idx = [];
    for (const z of Z) for (const x of X) {
      const inn = x >= x0 - 1 && x <= xe + 1 && z >= z0 - 1 && z <= ze + 1;
      const dp = Math.min(x - x0, xe - x, z - z0, ze - z), h = inn ? this.height(x, z) - (dp > 1 ? 9 : 0.05) : T.h(x * mx, z, 999, 0, false);
      pos.push(x, h, z);
    }
    for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < W - 1; i++) {
      // 内がわは1まわりだけ重ねて、すき間をなくす
      if (X[i] > x0 + 1 && X[i + 1] < xe - 1 && Z[j] > z0 + 1 && Z[j + 1] < ze - 1) continue;
      const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(new THREE.Uint32BufferAttribute(idx, 1));
    g.computeVertexNormals();
    for (let k = 0; k < pos.length / 3; k++) {
      T.color(_c, pos[k * 3] * mx, pos[k * 3 + 1], pos[k * 3 + 2], g.attributes.normal.getY(k), 999, fbm(pos[k * 3] * 0.012, pos[k * 3 + 2] * 0.012, 3));
      col.push(_c.r, _c.g, _c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    this.farMesh = new THREE.Mesh(g, mat);
  }
  buildWater(W) {
    const { nx, nz, step, x0, z0, H } = this;
    const pos = [], sh = [], idx = [];
    const map = new Int32Array(nx * nz).fill(-1);
    const v = (gx, gz) => {
      const k = gz * nx + gx;
      if (map[k] < 0) {
        map[k] = pos.length / 3;
        pos.push(x0 + gx * step, W.y, z0 + gz * step);
        sh.push(smoothstep(-(W.shoreDepth ?? 4), 0.2, H[k] - W.y));
      }
      return map[k];
    };
    for (let gz = 0; gz < nz - 1; gz++)
      for (let gx = 0; gx < nx - 1; gx++) {
        const k = gz * nx + gx;
        if (Math.min(H[k], H[k + 1], H[k + nx], H[k + nx + 1]) > W.y + 0.2) continue;
        const a = v(gx, gz), b = v(gx + 1, gz), c = v(gx, gz + 1), d = v(gx + 1, gz + 1);
        idx.push(a, c, b, b, c, d);
      }
    // 外の海
    if (W.outer !== false) {
      const R = 5200, xs = [this.cx - R, x0, x0 + (nx - 1) * step, this.cx + R], zs = [this.cz - R, z0, z0 + (nz - 1) * step, this.cz + R];
      for (let a = 0; a < 3; a++)
        for (let b = 0; b < 3; b++) {
          if (a === 1 && b === 1) continue;
          const st = pos.length / 3;
          for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
            pos.push(xs[a + i], W.y, zs[b + j]);
            sh.push(0);
          }
          idx.push(st, st + 2, st + 1, st + 1, st + 2, st + 3);
        }
    }
    if (!idx.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("shore", new THREE.Float32BufferAttribute(sh, 1));
    g.setIndex(new THREE.Uint32BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    this.waterMat = waterMat(W);
    this.water = new THREE.Mesh(g, this.waterMat);
    this.water.renderOrder = W.opacity < 1 ? 3 : 0;
  }
  height(x, z) {
    const { nx, nz, step, x0, z0, H } = this;
    const fx = clamp((x - x0) / step, 0, nx - 1.001), fz = clamp((z - z0) / step, 0, nz - 1.001);
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const k = iz * nx + ix;
    return lerp(lerp(H[k], H[k + 1], tx), lerp(H[k + nx], H[k + nx + 1], tx), tz);
  }
  // 道からの距離（路肩の外側から）
  dist(x, z) {
    const { nx, nz, step, x0, z0, E } = this;
    const fx = clamp((x - x0) / step, 0, nx - 1.001), fz = clamp((z - z0) / step, 0, nz - 1.001);
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const k = iz * nx + ix;
    return Math.min(E[k], E[k + 1], E[k + nx], E[k + nx + 1]) * 0.5 + 0.5 * lerp(lerp(E[k], E[k + 1], tx), lerp(E[k + nx], E[k + nx + 1], tx), tz);
  }
}
