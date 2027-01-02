'use strict';
/* 機体を組み立てる部品セット。
   前方 = -Z、右 = +X、上 = +Y。1つ1つの部品は「閉じた立体」で作り、
   体積の符号を見て面の向きを自動でそろえるので、左右反転しても裏返らない。 */
var AK = window.AK || (window.AK = {});

// 1000までの色の役割
AK.ROLE = { main: 0, sub: 1, accent: 2, metal: 3, glass: 4, light: 5, glow: 6, war: 7, hull: 8, dark: 9 };

{
  const R = AK.ROLE, PI = Math.PI;
  const role = r => (typeof r === 'number' ? r : R[r] ?? 0);

  class Builder {
    constructor() {
      this.pos = []; this.rol = [];
      this.glow = [];
      this.spins = [];
      this.ink = { pos: [], rol: [], glow: this.glow };   // 船体に描く文字や線。輪郭線をつけない
      this.eng = []; this.guns = []; this.tips = [];
      this.stack = [];
      this.m = new THREE.Matrix4();
    }

    /* ---- 座標変換 ---- */
    at(x, y, z, fn, rx = 0, ry = 0, rz = 0, s = 1) {
      const old = this.m.clone();
      const t = new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
        new THREE.Vector3(s, s, s));
      this.m.multiply(t);
      fn(this);
      this.m.copy(old);
      return this;
    }
    sym(fn) {
      fn(1);
      const old = this.m.clone();
      this.m.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
      fn(-1);
      this.m.copy(old);
      return this;
    }
    pt(x, y, z) {
      const e = this.m.elements;
      return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]];
    }

    /* ---- 三角形の登録(閉立体) ---- */
    emit(tris, rl, flip) {
      const out = [], rr = [];
      let vol = 0;
      for (let i = 0; i < tris.length; i++) {
        const t = tris[i];
        const a = this.pt(...t[0]), b = this.pt(...t[1]), c = this.pt(...t[2]);
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        if (nx * nx + ny * ny + nz * nz < 1e-10) continue;
        vol += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
        out.push([a, b, c]);
        rr.push(t[3] !== undefined ? role(t[3]) : role(rl));
      }
      const tgt = this.spinTarget || this;
      for (let i = 0; i < out.length; i++) {
        let [a, b, c] = out[i];
        if (vol < 0 !== !!flip) [b, c] = [c, b];
        if (rr[i] === R.glow) tgt.glow.push(...a, ...b, ...c);
        else { tgt.pos.push(...a, ...b, ...c); tgt.rol.push(rr[i]); }
      }
    }

    /* ---- 断面 ---- */
    ring(s, o) {
      const [z, w, ht = w / 2, hb = ht, y = 0, x = 0] = s;
      const P = [];
      const hw = w / 2;
      if (o.prof === 'oct') {
        const c = o.c ?? .34, cx = Math.min(hw, (ht + hb) / 2) * c * 1.5;
        const ix = Math.max(hw - cx, hw * .25);
        P.push([x + hw, y + ht * (1 - c * 1.3), z], [x + ix, y + ht, z], [x - ix, y + ht, z], [x - hw, y + ht * (1 - c * 1.3), z],
          [x - hw, y - hb * (1 - c * 1.3), z], [x - ix, y - hb, z], [x + ix, y - hb, z], [x + hw, y - hb * (1 - c * 1.3), z]);
      } else if (o.prof === 'hex') {
        const a = o.a ?? .5;
        P.push([x + hw, y, z], [x + hw * a, y + ht, z], [x - hw * a, y + ht, z], [x - hw, y, z], [x - hw * a, y - hb, z], [x + hw * a, y - hb, z]);
      } else if (o.prof === 'box') {
        P.push([x + hw, y + ht, z], [x - hw, y + ht, z], [x - hw, y - hb, z], [x + hw, y - hb, z]);
      } else {
        const n = o.seg ?? 12, e = 2 / (o.n ?? 2.3);
        for (let i = 0; i < n; i++) {
          const a = (i + (o.ph ?? 0)) / n * PI * 2, c = Math.cos(a), q = Math.sin(a);
          const yy = Math.sign(q) * Math.pow(Math.abs(q), e);
          P.push([x + Math.sign(c) * Math.pow(Math.abs(c), e) * hw, y + (yy > 0 ? yy * ht : yy * hb), z]);
        }
      }
      return P;
    }

    /* 断面をつないで胴体を作る: secs = [[z, 幅, 上高, 下高, y, x], ...] */
    loft(secs, rl = 'main', o = {}) {
      const rings = secs.map(s => this.ring(s, o)), T = [], n = rings[0].length;
      for (let i = 0; i < rings.length - 1; i++) {
        const A = rings[i], B2 = rings[i + 1];
        for (let k = 0; k < n; k++) {
          const k2 = (k + 1) % n;
          let r = rl;
          if (o.paint) r = o.paint(i, k, n) ?? rl;
          T.push([A[k], B2[k], B2[k2], r], [A[k], B2[k2], A[k2], r]);
        }
      }
      const cap = (ring, r) => { for (let k = 1; k < n - 1; k++) T.push([ring[0], ring[k], ring[k + 1], r]); };
      const f = rings[0], b = rings[rings.length - 1];
      // 前キャップは向きを逆にして体積計算を正しくする
      for (let k = 1; k < n - 1; k++) T.push([f[0], f[k], f[k + 1], o.capF ?? rl]);
      for (let k = 1; k < n - 1; k++) T.push([b[0], b[k + 1], b[k], o.capB ?? rl]);
      this.emit(T, rl);
      return this;
    }

    /* 翼: st = [[x, y, 前縁z, 翼弦, 厚み], ...] */
    wing(st, rl = 'main', o = {}) {
      st = st.map(s => s.slice());
      if (o.tip) {
        const a = st[st.length - 2], b = st[st.length - 1], f = 1 - (o.tipF ?? .14);
        st.splice(st.length - 1, 0, a.map((v, i) => v + (b[i] - v) * f));
      }
      const rings = [], a = st[0], b = st[st.length - 1];
      let sx = b[0] - a[0], sy = b[1] - a[1];
      const sl = Math.hypot(sx, sy) || 1; sx /= sl; sy /= sl;
      const nx = -sy, ny = sx;
      const prof = o.prof ?? [[0, 0], [.22, .5], [.68, .4], [1, .06], [1, -.06], [.68, -.4], [.22, -.5]];
      st.forEach((s, i) => {
        let px = nx, py = ny;
        if (st.length > 2 && o.bend) {
          const p = st[Math.max(0, i - 1)], q = st[Math.min(st.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
          px = -(q[1] - p[1]) / l; py = (q[0] - p[0]) / l;
        }
        rings.push(prof.map(([c, t]) => [s[0] + px * t * s[4], s[1] + py * t * s[4], s[2] + c * s[3]]));
      });
      const T = [], n = prof.length;
      for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
        const k2 = (k + 1) % n, A = rings[i], C = rings[i + 1];
        let r = rl;
        if (o.tip && i === rings.length - 2) r = o.tip;
        if (o.le && (k === 0 || k === n - 1)) r = o.le;
        if (o.te && (k === 2 || k === 4)) r = o.te;
        T.push([A[k], C[k], C[k2], r], [A[k], C[k2], A[k2], r]);
      }
      const f = rings[0], g = rings[rings.length - 1], tr = o.tip ?? rl;
      for (let k = 1; k < n - 1; k++) { T.push([f[0], f[k], f[k + 1], rl]); T.push([g[0], g[k + 1], g[k], tr]); }
      this.emit(T, rl);
      return this;
    }

    /* 箱(面取りつき) */
    box(w, h, d, x = 0, y = 0, z = 0, rl = 'main', c = .22, taper = 1) {
      return this.loft([[z - d / 2, w * taper, h / 2 * taper, h / 2 * taper, y, x], [z + d / 2, w, h / 2, h / 2, y, x]], rl, c ? { prof: 'oct', c } : { prof: 'box' });
    }
    /* Z方向の円柱 r0=前 r1=後 */
    cyl(r0, r1, l, x = 0, y = 0, z = 0, rl = 'metal', seg = 10, o = {}) {
      return this.loft([[z - l / 2, r0 * 2, r0, r0, y, x], [z + l / 2, r1 * 2, r1, r1, y, x]], rl, { seg, n: 2, ...o });
    }
    /* Y軸まわりの回転体: prof = [[r, y], ...] */
    rev(prof, x = 0, y = 0, z = 0, rl = 'main', seg = 14, closed = false, paint) {
      const rings = prof.map(([r, h]) => { const P = []; for (let i = 0; i < seg; i++) { const a = i / seg * PI * 2; P.push([x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]); } return P; });
      const T = [], m = closed ? rings.length : rings.length - 1;
      for (let i = 0; i < m; i++) { const A = rings[i], C = rings[(i + 1) % rings.length]; for (let k = 0; k < seg; k++) { const k2 = (k + 1) % seg, r = paint ? (paint(i, k) ?? rl) : rl; T.push([A[k], C[k], C[k2], r], [A[k], C[k2], A[k2], r]); } }
      if (!closed) {
        const f = rings[0], g = rings[rings.length - 1];
        for (let k = 1; k < seg - 1; k++) { T.push([f[0], f[k], f[k + 1], rl]); T.push([g[0], g[k + 1], g[k], rl]); }
      }
      this.emit(T, rl);
      return this;
    }
    ball(r, x, y, z, rl = 'main', seg = 10) {
      const p = []; for (let i = 0; i <= 6; i++) { const a = -PI / 2 + i / 6 * PI; p.push([Math.cos(a) * r + 1e-4, Math.sin(a) * r]); }
      return this.rev(p, x, y, z, rl, seg);
    }

    /* ---- 機体の部品 ---- */
    canopy(x, y, z, w, h, l, o = {}) {
      const g = o.glass ?? 'glass', sec = [];
      const k = [[0, .12, .05], [.16, .55, .55], [.38, .92, .95], [.58, 1, 1], [.82, .78, .8], [1, .3, .3]];
      for (const [t, ww, hh] of k) sec.push([z - l / 2 + t * l, w * ww, h * hh, h * .25, y, x]);
      this.loft(sec, g, { prof: 'oct', c: .42 });
      if (o.frame !== 0) for (const t of [.3, .66]) {
        const zz = z - l / 2 + t * l;
        this.loft([[zz - l * .018, w * (t < .5 ? .84 : .99), h * (t < .5 ? .86 : .99), h * .2, y, x], [zz + l * .018, w * (t < .5 ? .88 : .97), h * (t < .5 ? .9 : .97), h * .2, y, x]], o.fr ?? 'main', { prof: 'oct', c: .42 });
      }
      return this;
    }
    intake(x, y, z, w, h, l, rl = 'main', o = {}) {
      this.loft([[z - l / 2, w, h / 2, h / 2, y, x], [z - l / 2 + l * .3, w * 1.06, h * .54, h * .54, y, x], [z + l / 2, w * (o.t ?? .7), h * .5 * (o.t ?? .7), h * .5, y, x]], rl, { prof: 'oct', c: o.c ?? .22 });
      this.loft([[z - l / 2 - l * .015, w * .8, h * .37, h * .37, y, x], [z - l / 2 + l * .05, w * .78, h * .36, h * .36, y, x]], 'dark', { prof: 'oct', c: .18 });
      for (let i = -1; i <= 1; i++) this.box(w * .7, h * .05, l * .03, x, y + i * h * .2, z - l / 2 - l * .02, 'metal', 0);
      return this;
    }
    nozzle(x, y, z, r, l = r * 1.6, o = {}) {
      this.cyl(r * 1.02, r * 1.08, l * .4, x, y, z - l * .3, 'metal', 10);
      this.cyl(r * 1.02, r * .78, l * .62, x, y, z + l * .18, 'dark', 10);
      this.cyl(r * .6, r * .6, l * .06, x, y, z + l * .5, 'glow', 10);
      const p = this.pt(x, y, z + l * .5), q = this.pt(x, y, z + l * .5 + 1), d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 1; this.eng.push([...p, r, (q[0] - p[0]) / d, (q[1] - p[1]) / d, (q[2] - p[2]) / d]);
      return this;
    }
    missile(x, y, z, l = 2, r = .13, rl = 'war') {
      this.loft([[z - l / 2, 0, 0], [z - l * .36, r * 2], [z + l / 2, r * 2]].map(s => [s[0], s[1], s[1] / 2, s[1] / 2, y, x]), rl, { seg: 6, n: 2, paint: i => (i === 0 ? 'light' : rl) });
      this.cyl(r * 1.06, r * 1.06, l * .05, x, y, z - l * .22, 'accent', 6);
      this.box(r * 6, r * .28, l * .14, x, y, z + l * .4, 'sub', 0, .5);
      this.box(r * .28, r * 6, l * .14, x, y, z + l * .4, 'sub', 0, .5);
      return this;
    }
    bomb(x, y, z, l = 2, r = .3, rl = 'war') {
      const s = [[0, .1], [.12, .7], [.3, 1], [.62, 1], [.85, .6], [1, .35]];
      this.loft(s.map(([t, k]) => [z - l / 2 + t * l, r * 2 * k, r * k, r * k, y, x]), rl, { seg: 8, n: 2 });
      this.cyl(r * 1.04, r * 1.04, l * .05, x, y, z - l * .12, 'accent', 8);
      this.box(r * 2.6, r * .18, l * .2, x, y, z + l * .42, 'sub', 0, .6);
      this.box(r * .18, r * 2.6, l * .2, x, y, z + l * .42, 'sub', 0, .6);
      return this;
    }
    pylon(x, y, z, h = .5, l = 1) { return this.wing([[x, y, z - l * .5, l, .16], [x, y - h, z - l * .3, l * .8, .14]], 'sub'); }
    hang(x, y, z, kind = 'm', s = 1) {
      this.pylon(x, y + .1, z, .5 * s, 1.1 * s);
      const yy = y - .5 * s;
      if (kind === 'm') this.missile(x, yy, z - .2 * s, 2.3 * s, .14 * s);
      if (kind === 'mm') { this.missile(x - .24 * s, yy, z - .2 * s, 2.2 * s, .13 * s); this.missile(x + .24 * s, yy, z - .2 * s, 2.2 * s, .13 * s); }
      if (kind === 'q') for (const a of [-1, 1]) for (const b of [0, 1]) this.missile(x + a * .22 * s, yy - b * .36 * s + .05, z - .2 * s, 2.1 * s, .14 * s, 'metal');
      if (kind === 'b') this.bomb(x, yy - .12 * s, z - .1, 2.3 * s, .32 * s);
      if (kind === 't') this.bomb(x, yy - .2 * s, z - .1, 3.2 * s, .42 * s, 'sub');
      if (kind === 'r') this.rpod(x, yy - .16 * s, z - .1, .42 * s, 2 * s);
      if (kind === 'g') this.gat(x, yy - .1 * s, z - .9 * s, 2.6 * s, .24 * s);
      if (kind === 's') this.sensor(x, yy, z - .6 * s, .36 * s);
      return this;
    }
    rpod(x, y, z, r, l, sq = false) {
      if (sq) this.box(r * 2, r * 2, l, x, y, z, 'sub', .2); else this.cyl(r, r, l, x, y, z, 'sub', 8);
      for (let i = 0; i < 7; i++) { const a = i / 6 * PI * 2, q = i === 6 ? 0 : r * .58; this.cyl(r * .2, r * .2, l * .05, x + Math.cos(a) * q, y + Math.sin(a) * q, z - l / 2 - l * .01, i % 2 ? 'light' : 'dark', 6); }
      this.box(r * 2.04, r * 2.04, l * .06, x, y, z - l * .2, 'accent', .2);
      return this;
    }
    /* 箱型ミサイルランチャー(nx × ny) */
    rack(x, y, z, w, h, l, nx, ny, tip = 'accent') {
      this.box(w, h, l, x, y, z, 'main', .1);
      this.box(w * 1.06, h * 1.06, l * .1, x, y, z - l * .42, 'sub', .1);
      const cw = w * .9 / nx, ch = h * .9 / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const px = x + (i - (nx - 1) / 2) * cw, py = y + (j - (ny - 1) / 2) * ch, q = Math.min(cw, ch) * .4;
        this.cyl(q, q, l * .04, px, py, z - l * .49, 'dark', 8);
        this.cyl(q * .2, q * .62, l * .05, px, py, z - l * .51, tip, 8);
      }
      return this;
    }
    gat(x, y, z, l = 3, r = .3, n = 6) {
      this.cyl(r * 1.15, r * 1.3, l * .34, x, y, z + l * .33, 'sub', 8);
      for (let i = 0; i < n; i++) { const a = i / n * PI * 2; this.cyl(r * .24, r * .24, l * .72, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, z - l * .14, 'metal', 5); }
      this.cyl(r * .98, r * .98, l * .05, x, y, z - l * .1, 'sub', 8);
      this.cyl(r, r, l * .14, x, y, z - l * .44, 'metal', 8);
      this.cyl(r * .6, r * .6, l * .02, x, y, z - l * .515, 'dark', 8);
      this.guns.push(this.pt(x, y, z - l * .52));
      return this;
    }
    gun(x, y, z, l = 2, r = .1, rl = 'metal') {
      this.cyl(r, r, l, x, y, z, rl, 6);
      this.cyl(r * 1.5, r * 1.5, l * .12, x, y, z - l * .44, rl, 6);
      this.cyl(r * 1.9, r * 1.9, l * .2, x, y, z + l * .4, 'sub', 6);
      this.guns.push(this.pt(x, y, z - l * .5));
      return this;
    }
    /* レールガン: 上下2本のレールの間が光る */
    rail(x, y, z, l = 6, s = .3) {
      const d = s * .62;
      for (const q of [1, -1]) {
        this.box(s * 1.25, s * .52, l, x, y + q * d, z, 'sub', .2);
        this.box(s * 1.34, s * .2, l * .12, x, y + q * d * 1.28, z - l * .42, 'light', .2);
      }
      this.box(s * .5, s * .5, l * .8, x, y, z + l * .06, 'glow', 0);
      for (let i = 0; i < 7; i++) this.box(s * .95, s * 1.1, l * .018, x, y, z - l * .28 + i * l * .1, 'metal', 0);
      this.box(s * 2.1, s * 2.4, l * .26, x, y, z + l * .46, 'main', .28);
      this.box(s * 2.2, s * .25, l * .12, x, y + s * .4, z + l * .44, 'glow', 0);
      this.cyl(s * .9, s * .9, l * .1, x, y, z + l * .28, 'metal', 8);
      this.guns.push(this.pt(x, y, z - l * .5));
      return this;
    }
    /* 砲塔(上向き。下向きは at で回転) */
    turret(x, y, z, s = 1, o = {}) {
      const n = o.n ?? 2, l = o.l ?? 2.2;
      this.rev([[.62 * s, 0], [.66 * s, .12 * s], [.5 * s, .2 * s]], x, y, z, 'sub', 10);
      this.loft([[z - .62 * s, .62 * s, .2 * s, .12 * s, y + .34 * s, x], [z - .1 * s, 1 * s, .34 * s, .2 * s, y + .36 * s, x], [z + .58 * s, .8 * s, .26 * s, .18 * s, y + .36 * s, x]], o.rl ?? 'main', { prof: 'oct', c: .3 });
      for (let i = 0; i < n; i++) this.gun(x + (i - (n - 1) / 2) * .36 * s, y + .38 * s, z - (.5 + l / 2) * s, l * s, (o.r ?? .09) * s);
      return this;
    }
    radome(x, y, z, r, h = 1, o = {}) {
      this.wing([[x - .25, y - h, z - .55, 1.3, .2], [x - .25, y, z - .5, 1.1, .2]], 'sub');
      this.wing([[x + .25, y - h, z - .55, 1.3, .2], [x + .25, y, z - .5, 1.1, .2]], 'sub');
      const t = o.t ?? r * .2, seg = o.seg ?? 16;
      this.rev([[r * .55, -t * .4], [r * .96, -t * .1], [r, t * .16], [r * .94, t * .5], [r * .6, t * .72], [.001, t * .8]], x, y, z, o.rl ?? 'main', seg, false, i => (i === 1 || i === 2 ? (o.rim ?? 'sub') : undefined));
      if (o.stripe !== 0) this.box(r * 1.5, t * .14, r * .16, x, y + t * .78, z, o.st ?? 'light', 0);
      return this;
    }
    sensor(x, y, z, r, o = {}) {
      this.ball(r, x, y, z, o.rl ?? 'sub', 10);
      this.cyl(r * .5, r * .56, r * .4, x, y, z - r * .86, 'metal', 8);
      this.cyl(r * .36, r * .36, r * .12, x, y, z - r * 1.1, o.lens ?? 'glow', 8);
      return this;
    }
    ant(x, y, z, h = .8, c = .5) { return this.wing([[x, y, z, c, .07], [x, y + h, z + c * .5, c * .4, .03]], 'metal'); }
    vent(x, y, z, w, d, n = 4, rl = 'dark') { for (let i = 0; i < n; i++) this.box(w, .05, d / n * .55, x, y, z + (i - (n - 1) / 2) * d / n, rl, 0); return this; }
    lamp(x, y, z, w = .3, h = .08, d = .1) { return this.box(w, h, d, x, y, z, 'glow', 0); }
    gear(x, y, z, h = .8) { this.box(.1, h, .12, x, y - h / 2, z, 'metal', 0); this.at(x, y - h, z, () => this.cyl(.24, .24, .16, 0, 0, 0, 'dark', 8), 0, PI / 2); return this; }

    mark(fn) { const t = this.spinTarget; this.spinTarget = this.ink; fn(this); this.spinTarget = t; return this; }
    /* 回転する部品。axis: 'z' プロペラ / 'y' ローター */
    spin(x, y, z, axis, speed, fn) {
      const sub = { pos: [], rol: [], glow: [], pivot: this.pt(x, y, z), axis, speed };
      const old = this.m.clone(), e = this.m.elements, det = this.m.determinant();
      const sc = Math.cbrt(Math.abs(det));
      // 回転部品は軸を原点にして作る
      this.m = new THREE.Matrix4().makeScale(sc, sc, sc);
      this.spinTarget = sub; fn(this); this.spinTarget = null;
      this.m.copy(old);
      sub.speed = det < 0 ? -speed : speed;
      const q = new THREE.Quaternion(); const mm = new THREE.Matrix4().copy(old); if (det < 0) mm.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
      mm.decompose(new THREE.Vector3(), q, new THREE.Vector3());
      sub.quat = q; this.spins.push(sub);
      return this;
    }
    prop(x, y, z, r, n = 4, o = {}) {
      this.spin(x, y, z, o.axis ?? 'z', o.sp ?? 28, () => {
        const ax = o.axis ?? 'z';
        for (let i = 0; i < n; i++) {
          const a = i / n * PI * 2;
          if (ax === 'z') this.at(0, 0, 0, () => this.wing([[.05, 0, -.12 * (o.w ?? 1), .24 * (o.w ?? 1), .07], [r * .55, 0, -.2 * (o.w ?? 1), .4 * (o.w ?? 1), .05], [r, 0, -.12 * (o.w ?? 1), .22 * (o.w ?? 1), .03]], 'metal', { tip: 'accent' }), 0, 0, a);
          else this.at(0, 0, 0, () => this.wing([[.05, 0, -.2, .4, .08], [r, 0, -.16, .32, .03]], 'metal', { tip: 'accent' }), 0, a, 0);
        }
        if (ax === 'z') this.loft([[-.5 * (o.h ?? 1), 0, 0], [-.25 * (o.h ?? 1), .3, .15], [.15, .44, .22]], 'sub', { seg: 8, n: 2 });
        else this.rev([[.26, -.15], [.24, .1], [.05, .3]], 0, 0, 0, 'sub', 8);
      });
      return this;
    }
    /* ダクテッドファン(Y軸) */
    duct(x, y, z, r, h = .8, o = {}) {
      this.rev([[r * .86, -h * .5], [r * .97, -h * .42], [r, 0], [r * .96, h * .42], [r * .88, h * .5], [r * .8, h * .3], [r * .8, -h * .4]], x, y, z, 'main', o.seg ?? 18, true, i => (i >= 4 && i <= 6 ? 'sub' : (i === 1 ? (o.band ?? 'main') : 'main')));
      for (let i = 0; i < 3; i++) this.at(x, y - h * .2, z, () => this.box(r * 1.66, h * .12, r * .07, 0, 0, 0, 'metal', 0), 0, i / 3 * PI + .3);
      this.rev([[r * .2, -h * .34], [r * .24, 0], [r * .16, h * .24], [r * .03, h * .32]], x, y, z, 'sub', 10);
      this.spin(x, y + h * .06, z, 'y', 24, () => { for (let i = 0; i < 5; i++) this.at(0, 0, 0, () => this.wing([[r * .18, 0, -r * .1, r * .22, .06], [r * .76, .04, -r * .15, r * .28, .03]], 'metal'), 0, i / 5 * PI * 2); });
      this.cylY(r * .55, .04, x, y - h * .46, z, 'glow');
      return this;
    }
    cylY(r, h, x, y, z, rl = 'main', seg = 12) { return this.rev([[r, -h / 2], [r, h / 2]], x, y, z, rl, seg); }
    /* ナセル(下向き/前向きジェット) */
    nacelle(x, y, z, r, l, o = {}) {
      this.loft([[z - l / 2, r * 1.7, r * .85, r * .85, y, x], [z - l * .36, r * 2, r, r, y, x], [z + l * .1, r * 2.04, r * 1.02, r * 1.02, y, x], [z + l * .42, r * 1.3, r * .65, r * .65, y, x]], o.rl ?? 'main', { seg: o.seg ?? 10, n: 2 });
      this.cyl(r * .68, r * .66, l * .03, x, y, z - l / 2 - l * .005, 'dark', 10);
      this.cyl(r * .08, r * .26, l * .08, x, y, z - l / 2 - l * .02, 'metal', 8);
      this.nozzle(x, y, z + l * .48, r * .56, r * .7);
      if (o.band !== 0) this.cyl(r * 1.04, r * 1.04, l * .05, x, y, z - l * .2, o.band ?? 'sub', o.seg ?? 10);
      return this;
    }
    tip(x, y, z) { this.tips.push(this.pt(x, y, z)); return this; }
  }

  AK.Builder = Builder;
}
