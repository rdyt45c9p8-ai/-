// コースの見た目。道、縁石、路肩、壁、橋げた、ジャンプ台、加速板
import * as THREE from "three";
import { Geo, shade, mix } from "./geo.js";
import { propMat, propMat2, groundMat, roadMat, boostMat, leafMat, glowMat, U } from "./materials.js";
import { roadTex, curbTex, detailTex, canvas, tex, FONT_D, signTex } from "./textures.js";
import { SURF_NAMES, CURB } from "./path.js";
import { clamp, lerp, noise2, mod, smoothstep, makeRng, TAU } from "./util.js";

const _c = new THREE.Color(), _c2 = new THREE.Color();

// 同じ値が続く区間に分ける。戻り値は [開始, 終了) で終了は n を超えることがある
export function runs(path, key) {
  const n = path.n, out = [];
  if (path.closed) {
    let st = 0;
    while (st < n && key(st) === key(mod(st - 1, n))) st++;
    if (st === n) {
      const k = key(0);
      if (k !== null && k !== undefined && k !== false) out.push({ a: 0, b: n, k, ring: true });
      return out;
    }
    let i = st;
    while (i < st + n) {
      const k = key(mod(i, n));
      let j = i;
      while (j < st + n && key(mod(j, n)) === k) j++;
      if (k !== null && k !== undefined && k !== false) out.push({ a: i, b: j, k });
      i = j;
    }
  } else {
    let i = 0;
    while (i < n - 1) {
      const k = key(i);
      let j = i;
      while (j < n - 1 && key(j) === k) j++;
      if (k !== null && k !== undefined && k !== false) out.push({ a: i, b: j, k });
      i = j;
    }
  }
  return out;
}

class Strip {
  constructor() {
    this.p = [];
    this.c = [];
    this.uv = [];
    this.ix = [];
    this.cols = 0;
    this.last = -1;
  }
  // hide は本道の下にかくれる点の印。4点ともかくれる面は作らない
  row(list, hide) {
    const st = this.p.length / 3;
    const ph = this.hide;
    this.hide = hide;
    for (const v of list) {
      this.p.push(v[0], v[1], v[2]);
      this.uv.push(v[3], v[4]);
      this.c.push(v[5], v[6], v[7]);
    }
    if (this.last >= 0) {
      const a = this.last, m = list.length;
      for (let i = 0; i < m - 1; i++) {
        if (hide && ph && hide[i] && hide[i + 1] && ph[i] && ph[i + 1]) continue;
        this.ix.push(a + i, a + i + 1, st + i, a + i + 1, st + i + 1, st + i);
      }
    }
    this.last = st;
  }
  cut() {
    this.last = -1;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.ix, 1) : new THREE.Uint16BufferAttribute(this.ix, 1));
    g.computeVertexNormals();
    return g;
  }
}

// 道の断面の点
export function pt(path, i, d, dy = 0) {
  const j = path.near(i);
  const hx = path.hx[j], hz = path.hz[j];
  const a = Math.abs(d) - path.hw[j] - CURB;
  let y = path.py[j] + path.sl[j] * d + dy;
  if (a > 0) y -= Math.min(a * 0.045, 0.45);
  return [path.px[j] - hz * d, y, path.pz[j] + hx * d];
}

// 分かれ道の点を本道と重なる所でうまく合わせる（本道の路面の下にもぐり、路肩の上には出る）
function fitMain(course, path, q) {
  if (!path.id) return q;
  const o = course.main;
  let b = 1e9, bi = 0;
  for (let k = 0; k < o.n; k += 3) {
    const e = (o.px[k] - q[0]) ** 2 + (o.pz[k] - q[2]) ** 2;
    if (e < b) {
      b = e;
      bi = k;
    }
  }
  if (b > 900) return q;
  const pr = o.project(q[0], q[2], bi, {});
  const lim = pr.d > 0 ? pr.wr : pr.wl, a = Math.abs(pr.d);
  const my = o.crossY(pr, pr.d);
  if (Math.abs(my - q[1]) > 3) return q;
  if (a < pr.hw - 0.1) {
    q[1] = my - 0.12;
    q.under = true;
  }
  else if (a < lim + 1.5) q[1] = Math.max(my + 0.045, a > lim ? q[1] : -1e9);
  return q;
}

export function buildTrack(course, theme, Q) {
  const group = new THREE.Group();
  const anim = [];
  const add = (geo, mat, o = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = o.receive !== false;
    m.castShadow = !!o.cast;
    if (o.order) m.renderOrder = o.order;
    group.add(m);
    return m;
  };

  for (const path of course.paths) {
    const vK = Math.round(path.L / 20) / path.L * path.ds;
    const lift = path.id ? -0.035 : 0; // 重なる所で本道を上に見せる
    // ---- 路面 ----
    const bySurf = new Map();
    for (const r of runs(path, (i) => (path.gap[i] ? null : SURF_NAMES[path.surf[i]]))) {
      const long = 26; // 見えない部分を描かないように小分けにする
      for (let a = r.a; a < r.b; a += long) {
        const b = Math.min(a + long, r.b);
        const st = new Strip();
        for (let i = a; i <= b; i++) {
          const j = path.near(i);
          const hw = path.hw[j];
          const row = [], hide = path.id ? [] : undefined, C = path.id ? 7 : 4;
          for (let k = -C; k <= C; k++) {
            const t = k / C;
            const q = fitMain(course, path, pt(path, i, t * hw, lift));
            hide?.push(q.under);
            const n = noise2(q[0] * 0.05, q[2] * 0.05) * 0.16 + noise2(q[0] * 0.21 + 9, q[2] * 0.21) * 0.08;
            const e = 1.02 - 0.2 * Math.pow(Math.abs(t), 4) - n;
            row.push([...q, t * 0.5 + 0.5, i * vK, e, e, e]);
          }
          st.row(row, hide);
        }
        const o = theme.road?.[r.k] ?? {};
        const bk = r.k + (path.id ? "|b" : "");
        if (!bySurf.has(bk)) {
          const rm = theme.roadMat ?? {};
          bySurf.set(bk, roadMat(roadTex(r.k, o.tex ?? {}), { detail: detailTex(r.k === "asphalt" || r.k === "farm" ? "asphalt" : "dirt"), detailK: ROAD_DK[r.k] ?? 0.35, ...rm, ...(o.mat ?? {}) }));
        }
        const mt = bySurf.get(bk);
        if (path.id) {
          // 本道の路肩と重なる所でちらつかないように
          mt.polygonOffset = true;
          mt.polygonOffsetFactor = -2;
          mt.polygonOffsetUnits = -4;
        }
        if (st.ix.length) add(st.build(), mt);
      }
    }
    // ---- 縁石 ----
    const cb = theme.curb ?? [0xffffff, 0xe5352b];
    const curbM = new THREE.MeshLambertMaterial({ map: curbTex(cb[0], cb[1]), vertexColors: true });
    const isCurb = (i) => {
      if (!path.curb[i] || path.gap[i]) return null;
      for (let k = -5; k <= 5; k++) if (Math.abs(path.curv[path.near(i + k)]) > 1 / 78) return 1;
      return null;
    };
    for (const r of runs(path, isCurb)) {
      for (const sd of [-1, 1]) {
        const st = new Strip();
        for (let i = r.a; i <= r.b; i++) {
          const j = path.near(i);
          if (insideOther(course, path, i, sd * (path.hw[j] + 0.6), 0.2)) {
            st.cut();
            continue;
          }
          const hw = path.hw[j];
          const f = Math.min(1, (i - r.a) / 2, (r.b - i) / 2);
          const pr = [[hw - 0.05, 0.005, 0], [hw + 0.14, 0.1 * f, 0.15], [hw + 0.72, 0.08 * f, 0.8], [hw + 0.95, -0.03, 1]];
          const row = pr.map((q) => {
            const v = pt(path, i, sd * q[0], q[1] + lift);
            return [...v, q[2], (i * path.ds) / 4.2, 1, 1, 1];
          });
          if (sd < 0) row.reverse();
          st.row(row);
        }
        if (st.ix.length) add(st.build(), curbM);
      }
    }
    // ---- 路肩 ----
    for (const sd of [-1, 1]) {
      const lim = sd > 0 ? path.wr : path.wl, sh = sd > 0 ? path.shR : path.shL, ed = sd > 0 ? path.edR : path.edL;
      for (const r of runs(path, (i) => (path.gap[i] ? null : SURF_NAMES[sh[i]] + (ed[i] === "fall" ? "|f" : "|w")))) {
        const [name, kind] = r.k.split("|");
        const col = theme.side?.[name] ?? DEF_SIDE[name] ?? [0x6fae4a, 0x8cc65a];
        const mat = groundMat(detailTex(theme.detail?.[name] ?? DET[name] ?? "flat"), { scale: 0.11, strength: 0.8 });
        const long = 40;
        for (let a = r.a; a < r.b; a += long) {
          const b = Math.min(a + long, r.b);
          const st = new Strip();
          for (let i = a; i <= b; i++) {
            const j = path.near(i);
            const w0 = path.hw[j] - 0.06, w1 = lim[j];
            const row = [], hide = path.id ? [] : undefined;
            const K = w1 - w0 > 2 ? 5 : 2;
            for (let k = 0; k <= K; k++) {
              const d = lerp(w0, w1, k / K);
              const q = fitMain(course, path, pt(path, i, sd * d, lift - 0.02));
              hide?.push(q.under);
              if (path.id) q[1] -= 0.015;
              const n = noise2(q[0] * 0.09 + 3, q[2] * 0.09 + 5);
              _c.set(col[0]).lerp(_c2.set(col[1]), clamp(n * 1.3 - 0.1, 0, 1));
              const e = k === 0 ? 0.82 : k === K && kind === "w" ? 0.8 : 1;
              row.push([...q, 0, 0, _c.r * e, _c.g * e, _c.b * e]);
            }
            // すそ
            const elev = path.elev[j];
            const q = fitMain(course, path, pt(path, i, sd * w1, 0));
            const hid = path.id && insideOther(course, path, i, sd * w1, -1.6);
            const drop = kind === "f" || elev ? theme.cliff ?? 1.1 : 3.2;
            const out = kind === "f" || elev ? 0.05 : 1.8;
            const q2 = hid ? [q[0], q[1] - 0.3, q[2]] : pt(path, i, sd * (w1 + out), -drop);
            _c.set(kind === "f" || elev ? theme.cliffColor ?? 0x7d5a40 : col[0]);
            row.push([q[0], q[1] - 0.03, q[2], 0, 0, _c.r * 0.9, _c.g * 0.9, _c.b * 0.9]);
            row.push([...q2, 0, 0, _c.r * 0.55, _c.g * 0.55, _c.b * 0.55]);
            hide?.push(hide[K], hide[K]);
            if (sd < 0) {
              row.reverse();
              hide?.reverse();
            }
            st.row(row, hide);
          }
          if (st.ix.length) add(st.build(), mat);
        }
      }
    }
    // ---- 橋の裏と柱 ----
    for (const r of runs(path, (i) => (path.elev[i] && !path.gap[i] ? 1 : null))) {
      const st = new Strip();
      _c.set(theme.under ?? 0x6b4a34);
      const dp = theme.cliff ?? 1.1;
      for (let i = r.a; i <= r.b; i++) {
        const j = path.near(i);
        st.row([[...pt(path, i, path.wr[j], -dp), 0, 0, _c.r * 0.5, _c.g * 0.5, _c.b * 0.5], [...pt(path, i, -path.wl[j], -dp), 0, 0, _c.r * 0.5, _c.g * 0.5, _c.b * 0.5]]);
      }
      add(st.build(), propMat2Flat());
    }
    // ---- 壁 ----
    for (const sd of [-1, 1]) {
      const lim = sd > 0 ? path.wr : path.wl, ed = sd > 0 ? path.edR : path.edL;
      for (const r of runs(path, (i) => (path.gap[i] || ed[i] === "fall" || ed[i] === "open" ? null : ed[i]))) {
        let seg = [];
        const flush = () => {
          if (seg.length > 1) wallSegment(r.k, seg, sd, theme, add, course, Q, group, anim);
          seg = [];
        };
        for (let i = r.a; i <= r.b; i++) {
          const j = path.near(i);
          if (insideOther(course, path, i, sd * lim[j], 0.4)) {
            flush();
            continue;
          }
          const q = pt(path, i, sd * lim[j]);
          const s = i * path.ds;
          seg.push({ x: q[0], y: q[1], z: q[2], ox: -path.hz[j] * sd, oz: path.hx[j] * sd, hx: path.hx[j], hz: path.hz[j], s, i: j });
          if (seg.length > 30) {
            const last = seg[seg.length - 1];
            flush();
            seg.push(last);
          }
        }
        flush();
      }
    }
  }

  // ---- ジャンプ台 ----
  for (const r of course.ramps) {
    const p = r.path;
    const st = new Strip(), side = new Geo();
    const rows = 14;
    const mid = p.near(Math.round((r.s0 + r.len / 2) / p.ds));
    const d0 = Math.max(r.d0, -p.hw[mid]), d1 = Math.min(r.d1, p.hw[mid]);
    const fr = {};
    const edge = [[], []];
    for (let k = 0; k <= rows; k++) {
      const t = k / rows;
      const s = r.s0 + r.len * t;
      const row = [];
      for (let c = 0; c <= 6; c++) {
        const d = lerp(d0, d1, c / 6);
        const f = p.frame(s, d, fr);
        const y = f.y + r.h * Math.pow(t, r.curve) + 0.03;
        row.push([f.x, y, f.z, c / 6, t, 1, 1, 1]);
        if (c === 0) edge[0].push([f.x, y, f.z, f.y]);
        if (c === 6) edge[1].push([f.x, y, f.z, f.y]);
      }
      st.row(row);
    }
    add(st.build(), new THREE.MeshStandardMaterial({ map: rampTex(r.glide), roughness: 0.55, vertexColors: true, emissive: 0xffffff, emissiveMap: rampTex(r.glide), emissiveIntensity: theme.night ? 0.55 : 0.12 }), { cast: true });
    // 横と後ろの面
    const sg = new THREE.BufferGeometry(), sp = [];
    for (const [q, fl] of [[edge[0], 1], [edge[1], 0]])
      for (let k = 0; k < rows; k++) {
        const a = q[k], b = q[k + 1];
        const v = [[a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[3] - 0.4, b[2]], [a[0], a[1], a[2]], [b[0], b[3] - 0.4, b[2]], [a[0], a[3] - 0.4, a[2]]];
        if (fl) v.reverse();
        for (const w of v) sp.push(...w);
      }
    {
      const a = edge[0][rows], b = edge[1][rows];
      const v = [[a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[3] - 1, b[2]], [a[0], a[1], a[2]], [b[0], b[3] - 1, b[2]], [a[0], a[3] - 1, a[2]]];
      for (const w of v) sp.push(...w);
    }
    void side;
    sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    sg.computeVertexNormals();
    add(sg, new THREE.MeshLambertMaterial({ color: r.glide ? 0x3a53c9 : 0xc9462f, side: THREE.DoubleSide }), { cast: true });
  }
  // ---- 加速板 ----
  const bm = boostMat(...(theme.pad ?? [0xff5a1f, 0xffe14a]));
  for (const b of course.pads) {
    const p = b.path, st = new Strip(), fr = {};
    const len = b.s1 - b.s0;
    for (let k = 0; k <= 6; k++) {
      const row = [];
      for (let c = 0; c <= 4; c++) {
        const f = p.frame(b.s0 + (len * k) / 6, b.d + (c / 4 - 0.5) * b.w, fr);
        row.push([f.x, f.y + 0.045, f.z, c / 4, k / 6, 1, 1, 1]);
      }
      st.row(row);
    }
    add(st.build(), bm, { order: 2, receive: false });
  }
  // ---- スタート線とならぶ枠 ----
  {
    const p = course.main, st = new Strip(), fr = {};
    for (let k = 0; k <= 2; k++) {
      const row = [];
      for (let c = 0; c <= 8; c++) {
        const f = p.frame(-1.3 + 1.3 * k, lerp(-1, 1, c / 8) * (p.hw[0] - 0.4), fr);
        row.push([f.x, f.y + 0.035, f.z, (c / 8) * 8, k / 2, 1, 1, 1]);
      }
      st.row(row);
    }
    const [c, g] = canvas(64, 64);
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#16142b";
    g.fillRect(0, 0, 32, 32);
    g.fillRect(32, 32, 32, 32);
    const t = tex(c);
    add(st.build(), new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { order: 1 });
    const gr = new Strip();
    for (let k = 0; k < 10; k++) {
      const { s, d } = gridSlot(k);
      for (const [d0, d1, s0, s1] of [[-1.2, 1.2, 1.5, 1.72], [-1.2, -1.0, 0.4, 1.5], [1.0, 1.2, 0.4, 1.5]]) {
        gr.cut();
        for (const sv of [s0, s1]) {
          const a = p.frame(s + sv, d + d0, {}), b = p.frame(s + sv, d + d1, {});
          gr.row([[a.x, a.y + 0.03, a.z, 0, 0, 1, 1, 1], [b.x, b.y + 0.03, b.z, 0, 0, 1, 1, 1]]);
        }
      }
    }
    add(gr.build(), new THREE.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { order: 1 });
  }
  return { group, anim };
}
export function gridSlot(k) {
  // 10台を左右交互にならべる
  return { s: -5.5 - k * 3.6, d: (k % 2 ? 1 : -1) * 2.9 };
}

let _p2f;
const propMat2Flat = () => (_p2f ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));

const ROAD_DK = { asphalt: 0.6, farm: 0.6, stone: 0.4, wood: 0.25, ice: 0.12, snow: 0.18, tatami: 0.15, floor: 0.2, cloud: 0.05, shell: 0.3, sand: 0.5, dirt: 0.55 };
const DEF_SIDE = {
  grass: [0x5fa845, 0x86c44f],
  sand: [0xe9d29b, 0xf5e4b8],
  stone: [0x8f8a99, 0xa9a4b2],
  snow: [0xe6f1fa, 0xffffff],
  ice: [0xa9dcf2, 0xd2f1fd],
  dirt: [0xa87b4b, 0xbf9260],
  floor: [0x6d4024, 0x81502f],
  cloud: [0xe9ecff, 0xffffff],
  moss: [0x4c7f5c, 0x6fa36f],
  wood: [0x8d5f39, 0xa87447],
};
const DET = { grass: "grass", sand: "sand", stone: "rock", snow: "snow", dirt: "dirt", floor: "flat", moss: "grass", rock: "rock", ice: "snow", wood: "dirt" };

function insideOther(course, path, i, d, m) {
  if (course.paths.length < 2) return false;
  const q = pt(path, i, d);
  for (const o of course.paths) {
    if (o === path) continue;
    if (path.id && o.id) continue;
    // ざっくり近い点を探す
    let b = 1e9, bi = 0;
    for (let k = 0; k < o.n; k += 2) {
      const e = (o.px[k] - q[0]) ** 2 + (o.pz[k] - q[2]) ** 2;
      if (e < b) {
        b = e;
        bi = k;
      }
    }
    if (b > 900) continue;
    const pr = o.project(q[0], q[2], bi, {});
    if (!pr.valid) continue;
    const lim = pr.d > 0 ? pr.wr : pr.wl;
    if (Math.abs(pr.d) < lim - m && Math.abs(pr.cy + pr.sl * pr.d - q[1]) < 3.5) return true;
  }
  return false;
}

function rampTex(glide) {
  const [c, g] = canvas(256, 256);
  const a = glide ? "#2f49d1" : "#e5352b", b = glide ? "#8fe6ff" : "#ffffff";
  g.fillStyle = a;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = b;
  for (let k = -1; k < 4; k++) {
    const y = 256 - k * 84;
    g.beginPath();
    g.moveTo(20, y);
    g.lineTo(128, y - 58);
    g.lineTo(236, y);
    g.lineTo(236, y - 34);
    g.lineTo(128, y - 92);
    g.lineTo(20, y - 34);
    g.closePath();
    g.fill();
  }
  g.fillStyle = "#ffc61a";
  g.fillRect(0, 0, 256, 14);
  g.fillRect(0, 0, 10, 256);
  g.fillRect(246, 0, 10, 256);
  return tex(c, { repeat: false });
}

// 断面 prof: [[外へのずれ, 高さ, 色, 光り], ...] を道に沿って押し出す
export function extrudeAlong(geo, seg, prof, { capEnds = false, colorFn = null } = {}) {
  const base = geo.pos.length / 3;
  void base;
  for (let j = 0; j < prof.length - 1; j++) {
    const a = prof[j], b = prof[j + 1];
    // 断面の法線
    let nx = -(b[1] - a[1]), ny = b[0] - a[0];
    const l = Math.hypot(nx, ny) || 1;
    nx /= l;
    ny /= l;
    let last = -1;
    for (const q of seg) {
      const st = geo.pos.length / 3;
      for (const e of [a, b]) {
        geo.pos.push(q.x + q.ox * e[0], q.y + e[1], q.z + q.oz * e[0]);
        geo.nor.push(q.ox * nx, ny, q.oz * nx);
        _c.set(colorFn ? colorFn(q, e, j) : a[2] ?? 0xffffff);
        const k = e === a ? a[4] ?? 1 : b[4] ?? 1;
        geo.col.push(_c.r * k, _c.g * k, _c.b * k);
        geo.surf.push(0.7, 0, a[3] ?? 0);
        geo.sway.push(0);
        geo.uv.push(0, 0);
      }
      if (last >= 0) {
        const p = seg.dirFlip;
        if (p) geo.idx.push(last, last + 1, st, last + 1, st + 1, st);
        else geo.idx.push(last, st, last + 1, last + 1, st, st + 1);
      }
      last = st;
    }
  }
}

function wallSegment(kind, seg, sd, theme, add, course, Q, group, anim) {
  seg.dirFlip = sd > 0;
  const g = new Geo();
  const W = WALLS[kind] ?? WALLS.rail;
  const r = makeRng(Math.floor(seg[0].s * 13 + (sd > 0 ? 7 : 3)));
  const o = W(g, seg, { sd, theme, r, course, anim, Q }) ?? {};
  if (g.pos.length) add(g.build(), o.mat ?? propMat2(), { cast: o.cast !== false });
  if (o.extra) for (const [geo, mat, opt] of o.extra) add(geo, mat, opt ?? {});
}

// 一定間隔で柱を立てる
function each(seg, step, fn) {
  let n = 0;
  for (let k = 0; k < seg.length; k++) {
    const q = seg[k], nx = seg[k + 1];
    if (!nx) break;
    const i0 = Math.ceil(q.s / step), i1 = nx.s / step;
    for (let i = i0; i < i1; i++) {
      const f = clamp((i * step - q.s) / Math.max(0.01, nx.s - q.s), 0, 1);
      fn({ x: lerp(q.x, nx.x, f), y: lerp(q.y, nx.y, f), z: lerp(q.z, nx.z, f), ox: q.ox, oz: q.oz, yaw: Math.atan2(q.ox, q.oz), i, n: n++ });
    }
  }
}
const at = (q, o = 0, h = 0) => [q.x + q.ox * o, q.y + h, q.z + q.oz * o];

export const WALLS = {
  // ガードレール
  rail(g, seg, { theme }) {
    const c = theme.rail ?? 0xf4f6fb;
    const d = shade(c, -0.25);
    extrudeAlong(g, seg, [[0.1, 0.42, d], [0.0, 0.5, c], [0.0, 0.62, c], [0.09, 0.7, d], [0.0, 0.78, c], [0.0, 0.92, c], [0.14, 1.0, c], [0.2, 1.0, d], [0.2, 0.42, d], [0.1, 0.42, d]]);
    each(seg, 4, (q) => {
      g.box(0.16, 1.1, 0.2, { p: at(q, 0.3, 0.45), r: [0, q.yaw, 0], c: 0x9aa3b5 });
      g.box(0.1, 0.12, 0.12, { p: at(q, 0.0, 0.7), r: [0, q.yaw, 0], c: q.i % 2 ? 0xffb700 : 0xe5352b, glow: 0.5 });
    });
  },
  // 朱塗りの欄干
  redrail(g, seg) {
    const c = 0xd8342a, d = 0xa92218;
    extrudeAlong(g, seg, [[-0.02, 0.95, c], [-0.06, 1.05, c], [0.0, 1.18, c], [0.16, 1.18, c], [0.22, 1.05, d], [0.18, 0.95, d], [-0.02, 0.95, d]]);
    extrudeAlong(g, seg, [[0.02, 0.45, c], [0.02, 0.6, c], [0.14, 0.6, d], [0.14, 0.45, d], [0.02, 0.45, d]]);
    extrudeAlong(g, seg, [[-0.05, 0.0, d], [-0.05, 0.16, c], [0.25, 0.16, d], [0.25, 0, d]]);
    each(seg, 3, (q) => {
      g.cyl(0.13, 0.13, 1.3, { p: at(q, 0.08, 0.65), c, seg: 8 });
      if (q.i % 2 === 0) {
        g.lathe([[0, 0.42], [0.05, 0.34], [0.15, 0.2], [0.17, 0.1], [0.12, 0], [0.15, -0.05], [0, -0.05]], { p: at(q, 0.08, 1.34), c: 0xf2b632, rough: 0.35, seg: 8 });
      }
    });
  },
  // 木の柵
  wood(g, seg, { r }) {
    const c = 0xb98552, d = 0x8c5f36;
    for (const h of [0.45, 0.85]) extrudeAlong(g, seg, [[0.0, h - 0.09, c], [0.0, h + 0.09, c], [0.1, h + 0.09, c], [0.1, h - 0.09, d], [0.0, h - 0.09, d]]);
    each(seg, 3, (q) => g.cyl(0.13, 0.15, 1.25, { p: at(q, 0.14, 0.5), r: [(r() - 0.5) * 0.08, 0, (r() - 0.5) * 0.08], c: shade(c, (r() - 0.5) * 0.25), c2: d, seg: 7 }));
  },
  // ロープと浮き
  rope(g, seg, { r }) {
    const posts = [];
    each(seg, 4, (q) => {
      g.cyl(0.16, 0.2, 1.4, { p: at(q, 0.15, 0.5), c: 0x9a6a40, c2: 0x6b4527, seg: 8 });
      g.cyl(0.19, 0.19, 0.12, { p: at(q, 0.15, 1.0), c: 0xf5efe0, seg: 8 });
      posts.push(q);
      if (q.i % 3 === 0) g.sphere(0.36, { p: at(q, 0.1, 0.35), c: r.pick([0xff7a2a, 0xffc61a, 0xe5352b, 0x19b5b0]), rough: 0.4, seg: 10 });
    });
    for (let k = 0; k < posts.length - 1; k++) {
      const a = at(posts[k], 0.05, 0.98), b = at(posts[k + 1], 0.05, 0.98);
      if (posts[k + 1].i !== posts[k].i + 1) continue;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.35, (a[2] + b[2]) / 2];
      g.tube([a, m, b], 0.055, { c: 0xf0e2bd, seg: 8, radial: 5 });
    }
  },
  // 石積み
  stone(g, seg, { theme, r }) {
    const c = theme.stone ?? 0x9b97a3;
    const cache = new Map();
    const col = (q, e, j) => {
      const k = Math.floor(q.s / 1.9) * 31 + j * 7;
      if (!cache.has(k)) cache.set(k, shade(c, (r() - 0.55) * 0.34));
      return cache.get(k);
    };
    extrudeAlong(g, seg, [[-0.02, -0.2, c, 0, 0.7], [0.04, 0.36, c], [0.08, 0.72, c]], { colorFn: col });
    extrudeAlong(g, seg, [[-0.06, 0.72, shade(c, 0.2)], [-0.06, 0.9, shade(c, 0.24)], [0.62, 0.9, shade(c, 0.1)], [0.66, -0.4, shade(c, -0.3)]]);
  },
  // 白い塀と瓦
  plaster(g, seg, { r }) {
    void r;
    extrudeAlong(g, seg, [[0, -0.3, 0x77727f, 0, 0.7], [0.02, 0.45, 0x8f8a97], [0.08, 0.45, 0xf6f1e6]]);
    extrudeAlong(g, seg, [[0.08, 0.45, 0xf6f1e6, 0, 0.8], [0.08, 1.7, 0xfffaf0]]);
    extrudeAlong(g, seg, [[-0.3, 1.62, 0x3b4256], [-0.34, 1.72, 0x4a526b], [0.3, 2.12, 0x59627e], [0.94, 1.72, 0x4a526b], [0.9, 1.62, 0x3b4256]]);
    extrudeAlong(g, seg, [[0.18, 2.06, 0x3b4256], [0.18, 2.24, 0x59627e], [0.42, 2.24, 0x59627e], [0.42, 2.06, 0x3b4256]]);
    each(seg, 0.8, (q) => {
      g.cyl(0.075, 0.075, 0.74, { p: at(q, -0.02, 1.93), r: [0, q.yaw, 0], q: tilt(q, -0.98), c: 0x5d6685, seg: 5 });
      g.disc(0.1, { p: at(q, -0.37, 1.72), r: [0, q.yaw + Math.PI, 0], c: 0x8b95b3, seg: 7 });
    });
    each(seg, 6, (q) => g.box(0.22, 1.35, 0.1, { p: at(q, 0.05, 1.1), r: [0, q.yaw, 0], c: 0x5a3a26 }));
  },
  // 板塀（祭りの協賛ちょうちん風の看板）
  boards(g, seg, { theme, sd }) {
    extrudeAlong(g, seg, [[0, 0, 0x1d2350], [0, 0.1, 0x1d2350]]);
    extrudeAlong(g, seg, [[0.0, 0.0, 0x232a5c], [0.0, 1.16, 0x2b3470], [0.14, 1.16, 0xffc61a, 0.6], [0.14, 0, 0x1a1f45]]);
    each(seg, 6, (q) => g.box(0.24, 1.36, 0.24, { p: at(q, 0.08, 0.62), r: [0, q.yaw, 0], c: 0xd8342a }));
    // 看板の文字
    const words = theme.boardWords ?? ["わっしょい", "まつり島", "お祭り", "千客万来", "大当たり"];
    const extra = [];
    const byW = new Map();
    each(seg, 6, (q) => {
      const w = words[mod(q.i, words.length)];
      if (!byW.has(w)) byW.set(w, new Geo());
      const G = byW.get(w);
      const mx = q.x - q.oz * 0 + 0, mz = q.z;
      void mx;
      void mz;
      const tx = -q.oz * sd, tz = q.ox * sd; // 道に沿う向き
      G.plane(4.9, 0.86, { p: [q.x - q.ox * 0.02 - tx * 3 * sd * sd, q.y + 0.6, q.z - q.oz * 0.02 - tz * 3], r: [0, q.yaw + Math.PI, 0], uv: true });
    });
    const cols = [["#e5352b", "#ffffff"], ["#ffffff", "#e5352b"], ["#ffc61a", "#17307a"], ["#17307a", "#ffffff"], ["#19b5b0", "#ffffff"]];
    for (const [w, G] of byW) {
      const k = words.indexOf(w) % cols.length;
      const t = signTex(w, { w: 512, h: 96, bg: cols[k][0], fg: cols[k][1] });
      extra.push([G.build(), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: theme.night ? 0.75 : 0.1, side: THREE.DoubleSide }), {}]);
    }
    return { extra };
  },
  // 雪の土手
  snowbank(g, seg, { r }) {
    const w = (s) => 0.8 + noise2(s * 0.13, 4) * 0.9;
    const list = [[-0.5, -0.05], [-0.2, 0.45], [0.35, 0.85], [1.1, 0.9], [1.9, 0.55], [2.5, -0.4]];
    void r;
    const st = seg.map((q) => ({ ...q, k: w(q.s) }));
    st.dirFlip = seg.dirFlip;
    for (let j = 0; j < list.length - 1; j++) {
      let last = -1;
      for (const q of st) {
        const b0 = g.pos.length / 3;
        for (const jj of [j, j + 1]) {
          const e = list[jj], p0 = list[Math.max(0, jj - 1)], p1 = list[Math.min(list.length - 1, jj + 1)];
          let nx = -(p1[1] - p0[1]) * q.k, ny = p1[0] - p0[0];
          const l = Math.hypot(nx, ny) || 1;
          nx /= l;
          ny /= l;
          g.pos.push(q.x + q.ox * e[0], q.y + e[1] * q.k, q.z + q.oz * e[0]);
          g.nor.push(q.ox * nx, ny, q.oz * nx);
          _c.set(mix(0xbcd6ee, 0xffffff, clamp(e[1] * 1.2 + 0.1, 0, 1)));
          g.col.push(_c.r, _c.g, _c.b);
          g.surf.push(0.8, 0, 0.04);
          g.sway.push(0);
          g.uv.push(0, 0);
        }
        if (last >= 0) {
          if (st.dirFlip) g.idx.push(last, last + 1, b0, last + 1, b0 + 1, b0);
          else g.idx.push(last, b0, last + 1, last + 1, b0, b0 + 1);
        }
        last = b0;
      }
    }
  },
  // 珊瑚と岩
  coral(g, seg, { r }) {
    const cols = [0xff6f91, 0xff9a5a, 0xffd166, 0xb06cff, 0x3fd0c9, 0xff5470];
    each(seg, 1.6, (q) => {
      const s = 0.55 + r() * 0.5;
      if (r() < 0.5) g.blob(s, { p: at(q, 0.4 + r() * 0.3, 0.1), s: [1, 0.8 + r() * 0.5, 1], c: r.pick([0x7a86a8, 0x8f7fa8, 0x6c93a3]), c2: 0x3d4a72, seed: r.int(0, 9), detail: 1 });
      else {
        const c = r.pick(cols);
        const n = r.int(3, 5);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * TAU + r(), t = 0.25 + r() * 0.4;
          const h = 0.7 + r() * 0.8;
          g.capsule(0.13, h, { p: at(q, 0.4 + Math.cos(a) * 0.25, h * 0.45), r: [Math.sin(a) * t, 0, Math.cos(a) * t], c: shade(c, 0.25), c2: shade(c, -0.2), glow: 0.12, seg: 6, cap: 2 });
        }
      }
    });
  },
  // すきとおった壁（海の底、空の道）
  glass(g, seg, { theme, anim }) {
    void anim;
    const c = theme.glass ?? 0x7fe8ff;
    extrudeAlong(g, seg, [[0.0, 0.0, 0xffffff, 0.2], [0.0, 0.16, 0xffffff, 0.5], [0.22, 0.16, 0xdfe8ff, 0.2], [0.22, -0.2, 0xb5c4ea]]);
    extrudeAlong(g, seg, [[0.04, 1.36, c, 1.2], [0.04, 1.5, c, 1.2], [0.16, 1.5, c, 1.2], [0.16, 1.36, c, 1.2], [0.04, 1.36, c, 1.2]]);
    each(seg, 6, (q) => g.cyl(0.09, 0.09, 1.4, { p: at(q, 0.1, 0.7), c: 0xffffff, seg: 6, glow: 0.3 }));
    const e = new Geo();
    extrudeAlong(e, seg, [[0.08, 0.16, c], [0.08, 1.36, c]]);
    return { extra: [[e.build(), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }), { receive: false, order: 5 }]] };
  },
  // 生け垣
  hedge(g, seg, { r }) {
    void r;
    const c = 0x4f9a45;
    extrudeAlong(g, seg, [[0.0, -0.1, shade(c, -0.4)], [-0.06, 0.6, c], [0.06, 1.0, shade(c, 0.12)], [0.7, 1.02, shade(c, 0.2)], [0.84, 0.6, c], [0.8, -0.3, shade(c, -0.4)]]);
    each(seg, 0.9, (q) => g.blob(0.36, { p: at(q, 0.3, 0.92), c: shade(c, 0.05 + r() * 0.2), c2: shade(c, -0.15), seed: r.int(0, 6), detail: 1 }));
  },
  // 竹垣
  bamboo(g, seg, { r }) {
    each(seg, 0.55, (q) => g.cyl(0.13, 0.13, 1.3 + r() * 0.16, { p: at(q, 0.12, 0.5), c: mix(0xa9b85a, 0xc9c26e, r()), c2: 0x7d8a3e, seg: 6 }));
    for (const h of [0.35, 0.95]) extrudeAlong(g, seg, [[-0.06, h - 0.07, 0x6b5a2e], [-0.06, h + 0.07, 0x8a7440], [0.3, h + 0.07, 0x8a7440]]);
  },
  // タイヤ積み
  tire(g, seg, { r }) {
    each(seg, 1.25, (q) => {
      const c = q.i % 4 < 2 ? 0xe5352b : 0xf4f6fb;
      for (let k = 0; k < 2; k++) g.torus(0.42, 0.2, { p: at(q, 0.45, 0.2 + k * 0.4), r: [Math.PI / 2, 0, 0], c: k ? c : 0x33364a, seg: 12, tube: 6, rough: 0.8 });
    });
    void r;
  },
  // コンテナや建物の前の低い縁
  kerbwall(g, seg, { theme }) {
    const c = theme.kerb ?? 0xc9ccd6;
    extrudeAlong(g, seg, [[0, -0.2, shade(c, -0.3)], [0, 0.55, c], [0.35, 0.55, c], [0.35, -0.3, shade(c, -0.4)]]);
    each(seg, 2.4, (q) => q.i % 2 && g.box(0.02, 0.36, 1.1, { p: at(q, -0.02, 0.3), r: [0, q.yaw + Math.PI / 2, 0], c: 0xffc61a }));
  },
  // 屏風やふすま（城の中）
  fusuma(g, seg, { r }) {
    extrudeAlong(g, seg, [[0, -0.1, 0x3a2114], [0, 0.2, 0x4d2d1a], [0.2, 0.2, 0x4d2d1a]]);
    extrudeAlong(g, seg, [[0.05, 0.2, 0xe9b94a, 0.1, 0.72], [0.05, 1.7, 0xffdf85, 0.14]]);
    extrudeAlong(g, seg, [[-0.03, 1.7, 0x3a2114], [-0.03, 1.92, 0x5d3820], [0.25, 1.92, 0x5d3820], [0.25, 1.7, 0x3a2114]]);
    each(seg, 2.5, (q) => {
      g.box(0.14, 1.6, 0.12, { p: at(q, 0.03, 0.95), r: [0, q.yaw, 0], c: 0x2a1710 });
      if (q.i % 3 === 0) {
        g.sphere(0.3, { p: at(q, 0.03, 1.1), s: [1, 1, 0.1], r: [0, q.yaw, 0], c: 0xd8342a, seg: 12 });
      } else if (r() < 0.4) g.blob(0.34, { p: at(q, 0.05, 0.75), s: [1.6, 0.5, 0.12], r: [0, q.yaw, 0], c: 0x2f7d5a, seed: r.int(0, 5) });
    });
  },
};
function tilt(q, a) {
  const e = new THREE.Euler(0, Math.atan2(q.ox, q.oz), 0);
  const Q = new THREE.Quaternion().setFromEuler(e);
  return Q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), a));
}
export { propMat, leafMat, glowMat, U, smoothstep, FONT_D };
