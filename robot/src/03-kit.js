// ───────── 機体の部品づくり：面取りした箱・板・筒を組み合わせる ─────────
const cellUV = (cell, u, v) => { const m = 0.035; return [((cell % 4) + m + u * (1 - 2 * m)) / 4, 1 - ((cell >> 2) + m + (1 - v) * (1 - 2 * m)) / 4]; };

// 装甲の表面：色・凹凸(法線)・ざらつき/金属感の3枚を同時に描く
const armorMaps = () => {
  if (armorMaps.t) return armorMaps.t;
  const W = 2048, S = 512, mk = (c) => { const e = document.createElement('canvas'); e.width = e.height = W; const g = e.getContext('2d', { willReadFrequently: true }); g.fillStyle = c; g.fillRect(0, 0, W, W); return g; };
  const C = mk('#fff'), H = mk('#808080'), M = mk('#00963c'), all = [C, H, M], r = seeded(12);
  const cell = (i, f) => { for (const g of all) { g.save(); g.beginPath(); g.rect((i % 4) * S, (i >> 2) * S, S, S); g.clip(); g.translate((i % 4) * S, (i >> 2) * S); } f(); for (const g of all) g.restore(); };
  const path = (g, p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
  const groove = (w, ...p) => { path(H, p); H.strokeStyle = '#a4a4a4'; H.lineWidth = w + 5; H.stroke(); path(H, p); H.strokeStyle = '#1c1c1c'; H.lineWidth = w; H.stroke(); path(C, p); C.strokeStyle = 'rgba(10,12,15,.62)'; C.lineWidth = w; C.stroke(); };
  const plate = (x, y, w, h, up = 1, tone = 0) => { H.fillStyle = up ? '#c4c4c4' : '#3a3a3a'; H.fillRect(x, y, w, h); C.strokeStyle = 'rgba(8,10,12,.5)'; C.lineWidth = 3; C.strokeRect(x, y, w, h); if (tone) { C.fillStyle = tone > 0 ? `rgba(255,255,255,${tone})` : `rgba(8,10,14,${-tone})`; C.fillRect(x, y, w, h); } };
  const bolt = (x, y, q = 6) => { H.fillStyle = '#2a2a2a'; H.beginPath(); H.arc(x, y, q + 3, 0, TAU); H.fill(); H.fillStyle = '#d0d0d0'; H.beginPath(); H.arc(x, y, q, 0, TAU); H.fill(); C.fillStyle = 'rgba(10,12,14,.35)'; C.beginPath(); C.arc(x, y, q + 2, 0, TAU); C.fill(); M.fillStyle = '#0060c0'; M.beginPath(); M.arc(x, y, q, 0, TAU); M.fill(); };
  const vent = (x, y, w, h, n) => { H.fillStyle = '#404040'; H.fillRect(x, y, w, h); C.fillStyle = 'rgba(8,9,11,.78)'; C.fillRect(x, y, w, h); for (let i = 0; i < n; i++) { const yy = y + (i + 0.35) * (h / n); H.fillStyle = '#d8d8d8'; H.fillRect(x + 3, yy, w - 6, (h / n) * 0.42); C.fillStyle = 'rgba(150,155,160,.38)'; C.fillRect(x + 3, yy, w - 6, (h / n) * 0.42); } };
  const mark = (x, y, t, z = 22) => { C.fillStyle = 'rgba(20,22,26,.72)'; C.font = `700 ${z}px "Arial Narrow",Arial,sans-serif`; C.fillText(t, x, y); };
  const wear = (n = 26) => { // 汚れと擦り傷
    for (let i = 0; i < n; i++) { const x = r(S), y = r(S), q = r(20, 110), g = C.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(28,24,20,${r(0.03, 0.12)})`); g.addColorStop(1, 'rgba(28,24,20,0)'); C.fillStyle = g; C.fillRect(x - q, y - q, q * 2, q * 2); M.globalAlpha = 0.16; M.fillStyle = '#00dc20'; M.beginPath(); M.arc(x, y, q * 0.7, 0, TAU); M.fill(); M.globalAlpha = 1; }
    for (let i = 0; i < n * 0.7; i++) { const x = r(S), y = r(S), L = r(14, 90), a = r(-0.35, 0.35) + PI / 2; C.strokeStyle = `rgba(40,32,26,${r(0.05, 0.2)})`; C.lineWidth = r(1, 5); C.beginPath(); C.moveTo(x, y); C.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); C.stroke(); }
    for (let i = 0; i < n * 0.5; i++) { const x = r(S), y = r(S), a = r(TAU), L = r(6, 34); for (const [g, c] of [[C, 'rgba(232,234,236,.42)'], [M, '#0050d8'], [H, '#6a6a6a']]) { g.strokeStyle = c; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } } };
  cell(0, () => { groove(3, 0, 470, 512, 470); groove(3, 40, 0, 40, 512); wear(18); bolt(20, 30, 4); bolt(20, 490, 4); });
  cell(1, () => { groove(4, 70, 0, 70, 400, 126, 456, 512, 456); groove(4, 444, 0, 444, 240, 512, 308); groove(3, 70, 170, 260, 170, 300, 210, 444, 210); plate(150, 240, 150, 90, 1, -0.1); vent(330, 330, 84, 90, 5); for (const [x, y] of [[96, 26], [96, 380], [420, 26], [420, 180], [290, 430]]) bolt(x, y); mark(160, 230, 'AX-01 / HYD-3', 20); C.fillStyle = 'rgba(190,80,30,.8)'; C.fillRect(150, 344, 60, 8); wear(30); });
  cell(2, () => { groove(4, 256, 0, 256, 190, 200, 246, 200, 512); groove(4, 0, 184, 120, 184, 200, 246); groove(3, 256, 190, 512, 190); groove(3, 360, 190, 360, 512); plate(290, 40, 170, 100, 0, -0.12); vent(300, 50, 150, 80, 6); plate(30, 320, 120, 130, 1, 0.05); for (const [x, y] of [[24, 24], [230, 24], [24, 490], [180, 490], [486, 486], [486, 216], [384, 216]]) bolt(x, y); mark(386, 400, 'NO STEP', 18); wear(30); });
  cell(3, () => { vent(16, 16, 480, 480, 11); groove(4, 256, 16, 256, 496); });
  cell(4, () => { C.fillStyle = 'rgba(20,22,26,.35)'; C.fillRect(0, 0, S, S); M.fillStyle = '#006eb0'; M.fillRect(0, 0, S, S); for (let i = 0; i < 46; i++) plate(r(460), r(460), r(24, 150), r(14, 70), r() < 0.7, r(-0.35, 0.08)); for (let i = 0; i < 7; i++) groove(7, 0, 40 + i * 70, r(100, 300), 40 + i * 70, r(300, 400), 40 + i * 70 + r(-20, 20), 512, 40 + i * 70); for (let i = 0; i < 18; i++) bolt(r(20, 490), r(20, 490), r(4, 8)); wear(20); });
  cell(5, () => { C.fillStyle = '#a8741c'; C.fillRect(0, 0, S, S); C.fillStyle = '#1b1c1f'; for (let i = -4; i < 6; i++) { path(C, [i * 128, 512, i * 128 + 64, 512, i * 128 + 320, 0, i * 128 + 256, 0]); C.fill(); } groove(4, 0, 30, 512, 30); groove(4, 0, 482, 512, 482); wear(44); });
  cell(6, () => { groove(4, 40, 40, 472, 40, 472, 472, 40, 472, 40, 40); C.fillStyle = 'rgba(20,22,26,.8)'; C.font = '900 170px "Arial Narrow",Arial,sans-serif'; C.textAlign = 'center'; C.fillText('01', 256, 300); C.fillRect(110, 340, 292, 14); C.textAlign = 'left'; bolt(60, 60); bolt(452, 60); bolt(60, 452); bolt(452, 452); wear(34); });
  cell(7, () => { groove(4, 0, 150, 512, 150); groove(4, 0, 362, 512, 362); C.fillStyle = 'rgba(20,22,26,.7)'; for (let i = 0; i < 5; i++) C.fillRect(60 + i * 44, 180, 22, 150); wear(34); bolt(30, 30); bolt(480, 480); });
  cell(8, () => { groove(4, 0, 120, 180, 120, 240, 180, 512, 180); groove(4, 0, 360, 512, 360); groove(3, 340, 360, 340, 512); plate(60, 200, 110, 110, 0, -0.2); for (let i = 0; i < 4; i++) bolt(80 + i * 110, 400, 5); wear(30); mark(360, 330, '▲ 24V', 20); });
  cell(9, () => { C.fillStyle = 'rgba(18,20,24,.4)'; C.fillRect(0, 0, S, S); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = 70 + x * 124, cy = 70 + y * 124; H.fillStyle = '#d0d0d0'; H.beginPath(); H.arc(cx, cy, 52, 0, TAU); H.fill(); H.fillStyle = '#101010'; H.beginPath(); H.arc(cx, cy, 40, 0, TAU); H.fill(); C.fillStyle = '#0a0b0d'; C.beginPath(); C.arc(cx, cy, 40, 0, TAU); C.fill(); C.fillStyle = 'rgba(150,40,20,.8)'; C.beginPath(); C.arc(cx, cy, 14, 0, TAU); C.fill(); } });
  cell(10, () => { C.fillStyle = '#10151b'; C.fillRect(0, 0, S, S); M.fillStyle = '#001490'; M.fillRect(0, 0, S, S); const q = C.createLinearGradient(0, 0, 200, 512); q.addColorStop(0, 'rgba(150,190,220,.35)'); q.addColorStop(0.5, 'rgba(60,90,120,.1)'); C.fillStyle = q; C.fillRect(0, 0, S, S); groove(12, 256, 0, 256, 512); groove(12, 0, 230, 512, 230); }); // 風防
  cell(11, () => { M.fillStyle = '#0078a0'; M.fillRect(0, 0, S, S); for (let i = 0; i < 13; i++) { const y = i * 40; H.fillStyle = '#d6d6d6'; H.fillRect(0, y, S, 20); H.fillStyle = '#2a2a2a'; H.fillRect(0, y + 20, S, 20); C.fillStyle = 'rgba(8,9,11,.6)'; C.fillRect(0, y + 22, S, 17); } wear(14); });
  // 凹凸の絵から法線マップを作る
  const hd = H.getImageData(0, 0, W, W).data, out = C.createImageData(W, W), o = out.data; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, L = hd[x ? i - 4 : i], R = hd[x < W - 1 ? i + 4 : i], U = hd[y ? i - W * 4 : i], D = hd[y < W - 1 ? i + W * 4 : i], nx = (L - R) / 90, ny = (D - U) / 90, k = 1 / Math.sqrt(nx * nx + ny * ny + 1); o[i] = (nx * k * 0.5 + 0.5) * 255; o[i + 1] = (ny * k * 0.5 + 0.5) * 255; o[i + 2] = (k * 0.5 + 0.5) * 255; o[i + 3] = 255; } H.putImageData(out, 0, 0);
  const tx = (g, srgb) => { const t = new THREE.CanvasTexture(g.canvas); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; };
  return (armorMaps.t = { map: tx(C, 1), normalMap: tx(H), orm: tx(M) });
};
// くり返しに使うノイズ模様（汚れ・岩肌・砂）
const grain = () => grain.t || (grain.t = (() => { const W = 512, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), im = g.createImageData(W, W), h = new Float32Array(W * W), P = 8; const pn = (x, y, p) => { const wrap = (a) => ((a % p) + p) % p, xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi), q = (a, b) => noise2(wrap(a) * 7.13 + p * 3, wrap(b) * 5.77 + p); return lerp(lerp(q(xi, yi), q(xi + 1, yi), u), lerp(q(xi, yi + 1), q(xi + 1, yi + 1), u), v); };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let a = 0.5, s = 0; for (let o = 0, p = P; o < 6; o++, p *= 2) { s += a * pn((x / W) * p, (y / W) * p, p); a *= 0.55; } h[y * W + x] = s; } for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = y * W + x, v = h[i], dx = h[y * W + ((x + 1) % W)] - v, dy = h[((y + 1) % W) * W + x] - v; im.data.set([clamp(128 - dx * 1500, 0, 255), clamp(128 - dy * 1500, 0, 255), clamp((v - 0.2) * 300, 0, 255), 255], i * 4); } g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })());

// 形は {p:頂点, u:UV, e:縁の明るさ, n?:法線} の三角形の並び
const G = {
  // 面取りした箱。tx,tz=上面の大きさ / bx,bz=下面 / sx,sz=上面のずれ / fx,fy=前面の大きさ
  box(w, h, d, o = {}) {
    const c = Math.min(o.c ?? Math.min(w, h, d) * 0.13, Math.min(w, h, d) * 0.48), tex = o.t ?? 0;
    const X = w / 2, Y = h / 2, Z = d / 2, p = [], u = [], e = [];
    const def = (v) => {
      const t = v[1] / h + 0.5, f = v[2] / d + 0.5;
      let x = v[0] * lerp(o.bx ?? 1, o.tx ?? 1, t) * lerp(1, o.fx ?? 1, f) + (o.sx || 0) * (t - 0.5);
      let z = v[2] * lerp(o.bz ?? 1, o.tz ?? 1, t) + (o.sz || 0) * (t - 0.5);
      let y = v[1] * lerp(1, o.fy ?? 1, f) + (o.sy || 0) * (f - 0.5);
      return [x, y, z];
    };
    const tri = (a, b, c2, ua, ub, uc, edge) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const out = nx * (a[0] + b[0] + c2[0]) + ny * (a[1] + b[1] + c2[1]) + nz * (a[2] + b[2] + c2[2]) > 0;
      const T = out ? [a, b, c2] : [a, c2, b], U = out ? [ua, ub, uc] : [ua, uc, ub];
      T.forEach((v, i) => { p.push(...def(v)); u.push(...U[i]); e.push(edge); });
    };
    const quad = (a, b, c2, d2, U, edge) => { tri(a, b, c2, U[0], U[1], U[2], edge); tri(a, c2, d2, U[0], U[2], U[3], edge); };
    const cuv = (t2) => [cellUV(t2, 0, 0), cellUV(t2, 1, 0), cellUV(t2, 1, 1), cellUV(t2, 0, 1)];
    const main = cuv(tex), flat = cellUV(0, 0.5, 0.75), pl = [flat, flat, flat, flat], topT = cuv(o.tt ?? (tex === 3 || tex === 4 ? tex : 0));
    const x = X - c, y = Y - c, z = Z - c;
    for (const s of [-1, 1]) {
      quad([s * X, -y, -z], [s * X, -y, z], [s * X, y, z], [s * X, y, -z], main, 0);
      quad([-x, s * Y, z], [x, s * Y, z], [x, s * Y, -z], [-x, s * Y, -z], topT, 0);
      quad([-x, -y, s * Z], [x, -y, s * Z], [x, y, s * Z], [-x, y, s * Z], main, 0);
      for (const r of [-1, 1]) {
        quad([s * X, r * y, -z], [s * X, r * y, z], [s * x, r * Y, z], [s * x, r * Y, -z], pl, 1);
        quad([s * X, -y, r * z], [s * X, y, r * z], [s * x, y, r * Z], [s * x, -y, r * Z], pl, 1);
        quad([-x, s * Y, r * z], [x, s * Y, r * z], [x, s * y, r * Z], [-x, s * y, r * Z], pl, 1);
        for (const q of [-1, 1]) tri([s * X, r * y, q * z], [s * x, r * Y, q * z], [s * x, r * y, q * Z], flat, flat, flat, 1);
      }
    }
    return { p, u, e };
  },
  _from(geo, tex, edgeFn) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, p = Array.from(P.array), u = [], e = [];
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (let i = 0; i < P.count; i++) { a = Math.min(a, P.getX(i)); b = Math.max(b, P.getX(i)); c = Math.min(c, P.getY(i)); d = Math.max(d, P.getY(i)); }
    for (let i = 0; i < P.count; i++) { u.push(...cellUV(tex, (P.getX(i) - a) / (b - a || 1), (P.getY(i) - c) / (d - c || 1))); e.push(edgeFn ? edgeFn(P.getX(i), P.getY(i), P.getZ(i)) : 0); }
    return { p, u, e, g };
  },
  // XY平面の形を厚みdで押し出した板（縁は面取り）
  plate(pts, d, o = {}) {
    const b = o.c ?? 0.08, s = new THREE.Shape(pts.map((q) => new THREE.Vector2(q[0], q[1]))); for (const H of o.holes || []) s.holes.push(new THREE.Path(H.map((q) => new THREE.Vector2(q[0], q[1]))));
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.01, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 1 });
    g.translate(0, 0, -(d - 2 * b) / 2);
    const r = G._from(g, o.t ?? 0); delete r.g; return r;
  },
  cyl(r1, r2, h, seg = 10, o = {}) {
    const r = G._from(new THREE.CylinderGeometry(r1, r2, h, seg, 1), o.t ?? 0); r.n = Array.from(r.g.attributes.normal.array);
    const uv = r.g.attributes.uv; r.u = []; for (let i = 0; i < uv.count; i++) r.u.push(...cellUV(o.t ?? 0, clamp01(uv.getX(i)), clamp01(uv.getY(i)))); delete r.g; return r;
  },
  ball(r0, o = {}) {
    const r = G._from(new THREE.SphereGeometry(r0, 12, 8, 0, TAU, 0, o.half ? PI / 2 : PI), o.t ?? 0); r.n = Array.from(r.g.attributes.normal.array); delete r.g; return r;
  },
};

// ── 絞りや丸みのある形 ──
// 角を落とした断面を、下から上へつなぐ。rows = [高さ, 幅, 奥行き, {c:角の落とし x,z:ずれ f:前の幅 b:後ろの幅}]
Object.assign(G, {
  loft(rows, o = {}) {
    const p = [], u = [], e = [], tex = o.t ?? 0, bv = o.bev ?? 0.09, R = rows.map(([y, w, d, q = {}]) => ({ y, w, d, c: q.c ?? o.c ?? Math.min(w, d) * 0.16, x: q.x || 0, z: q.z || 0, f: q.f ?? o.f ?? 1, b: q.b ?? o.b ?? 1 }));
    if (bv) { const A = R[0], B = R[R.length - 1], cut = (r, dy) => ({ ...r, y: r.y + dy, w: Math.max(0.02, r.w - bv * 2), d: Math.max(0.02, r.d - bv * 2), c: Math.max(0.005, r.c - bv * 0.5) }); const a = cut(A, 0), b = cut(B, 0); A.y += Math.min(bv, (R[1].y - A.y) * 0.4); B.y -= Math.min(bv, (B.y - R[R.length - 2].y) * 0.4); R.unshift(a); R.push(b); }
    const ring8 = (r) => { const D = r.d / 2, F = (r.w / 2) * r.f, K = (r.w / 2) * r.b, c = Math.min(r.c, D * 0.95, F * 0.95, K * 0.95); return [[-F + c, D], [F - c, D], [F, D - c], [K, -D + c], [K - c, -D], [-K + c, -D], [-K, -D + c], [-F, D - c]].map(([x, z]) => [x + r.x, r.y, z + r.z]); };
    const V = R.map(ring8), y0 = R[0].y, yh = R[R.length - 1].y - y0 || 1, flat = cellUV(0, 0.5, 0.75), tri = (a, b, c, U, ed) => { for (const [v, q] of [[a, U[0]], [b, U[1]], [c, U[2]]]) { p.push(...v); u.push(...q); e.push(ed); } };
    for (let i = 0; i < V.length - 1; i++) for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8, a = V[i][j], b = V[i][k], c = V[i + 1][k], d = V[i + 1][j], end = bv && (i === 0 || i === V.length - 2), ch = j % 2 === 1, v0 = (a[1] - y0) / yh, v1 = (d[1] - y0) / yh, T = j === 4 ? o.tb ?? tex : j === 0 ? tex : o.ts ?? tex;
      const U = ch || end ? [flat, flat, flat, flat] : [cellUV(T, 0, v0), cellUV(T, 1, v0), cellUV(T, 1, v1), cellUV(T, 0, v1)], ed = end || ch && R[i].c < 0.2 ? 1 : 0; tri(a, b, c, [U[0], U[1], U[2]], ed); tri(a, c, d, [U[0], U[2], U[3]], ed);
    }
    for (const [L, up] of [[V[0], 0], [V[V.length - 1], 1]]) for (let j = 1; j < 7; j++) tri(L[0], up ? L[j] : L[j + 1], up ? L[j + 1] : L[j], [flat, flat, flat], 0);
    return { p, u, e };
  },
  // 格子の面。法線をならして、なめらかに見せる。pt(i,j) が点を返す
  grid(ni, nj, pt, o = {}) {
    const P = [], N = [], p = [], u = [], e = [], n = [], tex = o.t ?? 0; for (let i = 0; i <= ni; i++) { P.push([]); N.push([]); for (let j = 0; j <= nj; j++) { P[i].push(pt(i / ni, j / nj, i, j)); N[i].push([0, 0, 0]); } }
    const cr = (a, b, c) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], X = c[0] - a[0], Y = c[1] - a[1], Z = c[2] - a[2]; return [y * Z - z * Y, z * X - x * Z, x * Y - y * X]; }, T = [];
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) for (const t of [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]]) { const c = cr(...t.map(([a, b]) => P[a][b])); for (const [a, b] of t) for (let q = 0; q < 3; q++) N[a][b][q] += c[q]; T.push([t, c]); }
    if (o.ring) for (let j = 0; j <= nj; j++) { const a = N[0][j], b = N[ni][j], s = a.map((v, q) => v + b[q]); N[0][j] = s; N[ni][j] = s; }
    const un = (v) => { const L = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / L, v[1] / L, v[2] / L]; }, hard = o.hard ?? 0.62;
    for (const [t, c] of T) { const f = un(c); if (!c[0] && !c[1] && !c[2]) continue; for (const [a, b] of t) { const m = un(N[a][b]), ok = m[0] * f[0] + m[1] * f[1] + m[2] * f[2] > hard; p.push(...P[a][b]); n.push(...(ok ? m : f)); u.push(...cellUV(tex, a / ni, b / nj)); e.push(0); } }
    return { p, u, e, n };
  },
  join(...L) { const r = { p: [], u: [], e: [], n: [] }; for (const g of L) { r.p.push(...g.p); r.u.push(...g.u); r.e.push(...g.e); if (g.n) r.n.push(...g.n); else for (let i = 0; i < g.p.length; i += 9) { const a = V3(g.p[i], g.p[i + 1], g.p[i + 2]), b = V3(g.p[i + 3], g.p[i + 4], g.p[i + 5]).sub(a), c = V3(g.p[i + 6], g.p[i + 7], g.p[i + 8]).sub(a), n = b.cross(c).normalize(); for (let j = 0; j < 3; j++) r.n.push(n.x, n.y, n.z); } } return r; },
  // 丸みのある断面をつなぐ。rows = [高さ, 幅, 奥行き, xのずれ, zのずれ, 角ばり(2=円、4=四角に近い)]
  hull(rows, o = {}) {
    const n = o.n || 20, m = o.m || 3, R = [], K = 1; void K; // 段のあいだを滑らかに補う
    for (let i = 0; i < rows.length - 1; i++) { const A = rows[Math.max(0, i - 1)], B = rows[i], C = rows[i + 1], D = rows[Math.min(rows.length - 1, i + 2)]; for (let q = 0; q < m; q++) { const t = q / m; R.push([0, 1, 2, 3, 4, 5].map((k) => { const v = (r) => r[k] ?? (k === 5 ? o.p || 2.6 : 0), a = v(A), b = v(B), c = v(C), d = v(D); if (o.line) return lerp(b, c, t); const s = (x) => 0.5 * (2 * b + (c - a) * x + (2 * a - 5 * b + 4 * c - d) * x * x + (3 * b - a - 3 * c + d) * x * x * x); return k === 0 || k === 5 ? lerp(b, c, t) : Math.max(0.01, k < 3 ? s(t) : 1e3 + s(t)) - (k < 3 ? 0 : 1e3); })); } }
    { const L = rows[rows.length - 1]; R.push([0, 1, 2, 3, 4, 5].map((k) => L[k] ?? (k === 5 ? o.p || 2.6 : 0))); }
    const pt = (a, b, i, j) => { const r = R[j], t = -a * TAU, c = Math.cos(t), s = Math.sin(t), g = 2 / r[5]; return [Math.sign(c) * Math.abs(c) ** g * r[1] / 2 + r[3], r[0], Math.sign(s) * Math.abs(s) ** g * r[2] / 2 + r[4]]; };
    const S = G.grid(n, R.length - 1, pt, { t: o.t, ring: 1, hard: o.hard ?? 0.5 }), cap = { p: [], u: [], e: [] }, fl = cellUV(0, 0.5, 0.75); for (const j of [0, R.length - 1]) for (let i = 1; i < n - 1; i++) { const a = pt(0, 0, 0, j), b = pt(i / n, 0, 0, j), c = pt((i + 1) / n, 0, 0, j); for (const v of j ? [a, b, c] : [a, c, b]) { cap.p.push(...v); cap.u.push(...fl); cap.e.push(0); } } return G.join(S, cap);
  },
  // 反った板。rows = [高さ, 左端, 右端, ふくらみ, 前後のずれ]。前（+Z）へふくらむ
  curve(rows, o = {}) {
    const n = o.n || 8, th = o.th || 0.3, nj = rows.length - 1, at = (dz, k = 1) => (a, b, i, j) => { const r = rows[j], u = a * 2 - 1, m = (r[1] + r[2]) / 2, w = (r[2] - r[1]) / 2; return [m + u * w * k, r[0], (r[4] || 0) + (r[3] || 0) * (1 - Math.abs(u) ** (o.pw || 2)) + dz]; };
    const F = at(0), B = at(-th), S = G.grid(n, nj, F, { t: o.t, hard: o.hard ?? 0.55 }), Q = G.grid(n, nj, (a, b, i, j) => B(1 - a, b, n - i, j), { t: 0, hard: 0.55 }), E = { p: [], u: [], e: [] }, fl = cellUV(0, 0.5, 0.75), quad = (a, b, c, d) => { for (const v of [a, b, c, a, c, d]) { E.p.push(...v); E.u.push(...fl); E.e.push(0); } };
    for (let j = 0; j < nj; j++) { quad(F(1, 0, n, j), B(1, 0, n, j), B(1, 0, n, j + 1), F(1, 0, n, j + 1)); quad(B(0, 0, 0, j), F(0, 0, 0, j), F(0, 0, 0, j + 1), B(0, 0, 0, j + 1)); } for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; quad(F(a, 0, i, nj), F(b, 0, i, nj), B(b, 0, i, nj), B(a, 0, i, nj)); quad(B(a, 0, i, 0), B(b, 0, i, 0), F(b, 0, i, 0), F(a, 0, i, 0)); }
    return G.join(S, Q, E);
  },
  // ろくろ。prof = [半径, 高さ] を下から上へ
  lathe(prof, seg = 18, o = {}) {
    if (!o.open) { prof = [...prof]; if (prof[0][0] > 0.001) prof.unshift([0, prof[0][1]]); if (prof[prof.length - 1][0] > 0.001) prof.push([0, prof[prof.length - 1][1]]); }
    const p = [], u = [], e = [], n = [], tex = o.t ?? 0, L = prof.length - 1, y0 = prof[0][1], yh = prof[L][1] - y0 || 1; for (let j = 0; j < L; j++) { const [r0, a] = prof[j], [r1, b] = prof[j + 1], ny = r0 - r1, nr = b - a, q = hyp(ny, nr) || 1, T = Array.isArray(tex) ? tex[j] ?? 0 : tex; for (let i = 0; i < seg; i++) { const t0 = (i / seg) * TAU, t1 = ((i + 1) / seg) * TAU, v = (r, t, y, w, h) => { p.push(Math.sin(t) * r, y, Math.cos(t) * r); n.push((Math.sin(t) * nr) / q, ny / q, (Math.cos(t) * nr) / q); u.push(...cellUV(T, w, clamp01(h))); e.push(0); }; const h0 = (a - y0) / yh, h1 = (b - y0) / yh, w0 = i / seg, w1 = (i + 1) / seg; if (r0 > 1e-4) { v(r0, t0, a, w0, h0); v(r0, t1, a, w1, h0); v(r1, t1, b, w1, h1); } if (r1 > 1e-4) { v(r0, t0, a, w0, h0); v(r1, t1, b, w1, h1); v(r1, t0, b, w0, h1); } } } return { p, u, e, n };
  },
  // 点を通る管
  tube(P, r, o = {}) { const C = new THREE.CatmullRomCurve3(P.map((q) => V3(...q)), !!o.close, 'catmullrom', o.ten ?? 0.5), g = new THREE.TubeGeometry(C, o.n || P.length * 4, r, o.seg || 8, !!o.close), q = G._from(g, o.t ?? 0); q.n = Array.from(q.g.attributes.normal.array); delete q.g; return q; },
});

class MechKit {
  constructor() { this.bones = []; this.idx = {}; this.parts = []; }
  bone(name, parent, x, y, z) {
    const p = parent ? this.bones[this.idx[parent]] : null;
    this.idx[name] = this.bones.length;
    this.bones.push({ name, parent, x, y, z, wx: x + (p ? p.wx : 0), wy: y + (p ? p.wy : 0), wz: z + (p ? p.wz : 0) });
    return this;
  }
  // 部品を骨に取り付ける。m=true で左右反転
  add(bone, g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, m = false) {
    this.parts.push({ bone, g, color, mat: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z), m });
    return this;
  }
  // 噴射口（外側の筒＋光る内側）。向きは -Y
  nozzle(bone, r, x, y, z, rx = 0, rz = 0, c = 'f') {
    const e = new THREE.Euler(rx, 0, rz), o = V3(0, -r * 0.55, 0).applyEuler(e);
    this.add(bone, G.cyl(r * 0.72, r, r * 1.2, 10, { t: 11 }), c, x, y, z, rx, 0, rz);
    this.add(bone, G.cyl(r * 0.76, r * 0.76, r * 0.16, 10), 'h', x + o.x, y + o.y, z + o.z, rx, 0, rz);
    (this.nozzles = this.nozzles || []).push({ bone, x: x + o.x, y: y + o.y, z: z + o.z, dir: V3(0, -1, 0).applyEuler(e), r });
    return this;
  }
  build(pal) {
    if (pal.crown) crownOn(this, pal.crown);
    const P = [], N = [], U = [], C = [], GL = [], SI = [], SW = [], per = {}, PT = [], /* 印を貼れるか：0 貼れない、1 骨組み、2 塗装した面 */ area = { a: 0, s: 0, b: 0, c: 0 };
    const v = V3(), n = V3(), a = V3(), b = V3(), c = V3(), nm = new THREE.Matrix4();
    for (const part of this.parts) {
      const bi = this.idx[part.bone], bo = this.bones[bi], g = part.g, cnt = g.p.length / 3, q = [], nn = [];
      if (bi === undefined) throw new Error('bone? ' + part.bone);
      nm.extractRotation(part.mat);
      for (let i = 0; i < cnt; i++) {
        const k = part.m ? i - (i % 3) + [0, 2, 1][i % 3] : i;
        v.set(g.p[k * 3] * (part.m ? -1 : 1), g.p[k * 3 + 1], g.p[k * 3 + 2]).applyMatrix4(part.mat); q.push(v.x, v.y, v.z);
        if (g.n) { n.set(g.n[k * 3] * (part.m ? -1 : 1), g.n[k * 3 + 1], g.n[k * 3 + 2]).applyMatrix4(nm).normalize(); nn.push(n.x, n.y, n.z); }
      }
      if (!g.n) for (let i = 0; i < cnt; i += 3) {
        a.fromArray(q, i * 3); b.fromArray(q, i * 3 + 3).sub(a); c.fromArray(q, i * 3 + 6).sub(a); b.cross(c).normalize();
        for (let j = 0; j < 3; j++) nn.push(b.x, b.y, b.z);
      }
      for (let i = 0; i < cnt; i += 3) { const cx = Math.floor(((g.u[i * 2] + g.u[i * 2 + 2] + g.u[i * 2 + 4]) / 3) * 4) + (Math.floor((1 - (g.u[i * 2 + 1] + g.u[i * 2 + 3] + g.u[i * 2 + 5]) / 3) * 4) << 2); PT.push('ghwkOPCRLN'.includes(part.color) || [3, 6, 9, 10, 11].includes(cx) ? 0 : area[part.color] === undefined || cx === 5 ? 1 : 2); if (area[part.color] !== undefined && !/^gu[nl]_/.test(part.bone)) { a.fromArray(q, i * 3); b.fromArray(q, i * 3 + 3).sub(a); c.fromArray(q, i * 3 + 6).sub(a); area[part.color] += b.cross(c).length(); } }
      const base = col(pal[part.color] || '#ff00ff'), glow = 'ghwOPCRLN'.includes(part.color) ? 1 : 0;
      const L = per[part.bone] || (per[part.bone] = { p: [], n: [], u: [], c: [], g: [] });
      for (let i = 0; i < cnt; i++) {
        const k = part.m ? i - (i % 3) + [0, 2, 1][i % 3] : i, cc = base, gv = glow || (g.e[k] ? -1 : 0);
        P.push(q[i * 3] + bo.wx, q[i * 3 + 1] + bo.wy, q[i * 3 + 2] + bo.wz); N.push(nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2]);
        U.push(g.u[k * 2], g.u[k * 2 + 1]); C.push(cc.r, cc.g, cc.b); GL.push(gv); SI.push(bi, 0, 0, 0); SW.push(1, 0, 0, 0);
        L.p.push(q[i * 3], q[i * 3 + 1], q[i * 3 + 2]); L.n.push(nn[i * 3], nn[i * 3 + 1], nn[i * 3 + 2]); L.u.push(g.u[k * 2], g.u[k * 2 + 1]); L.c.push(cc.r, cc.g, cc.b); L.g.push(gv > 0 ? 0.15 : gv);
      }
    }
    const f32 = (arr, s) => new THREE.BufferAttribute(new Float32Array(arr), s), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', f32(P, 3)); geo.setAttribute('normal', f32(N, 3)); geo.setAttribute('uv', f32(U, 2)); geo.setAttribute('color', f32(C, 3));
    geo.setAttribute('aGlow', f32(GL, 1));
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(SI), 4)); geo.setAttribute('skinWeight', f32(SW, 4));
    const chunks = {};
    for (const k in per) { const L = per[k], h = new THREE.BufferGeometry(); h.setAttribute('position', f32(L.p, 3)); h.setAttribute('normal', f32(L.n, 3)); h.setAttribute('uv', f32(L.u, 2)); h.setAttribute('color', f32(L.c, 3)); h.setAttribute('aGlow', f32(L.g, 1)); h.computeBoundingSphere(); chunks[k] = h; }
    return { geo, chunks, muzzle: this.muzzle, mz: this.mz || {}, arms: this.arms || {}, o: this.o || {}, tips: this.tips || {}, arms2: this.arms2 || {}, bones: this.bones, idx: this.idx, nozzles: this.nozzles || [], tris: P.length / 9, pal, paint: new Uint8Array(PT), area, main: Object.keys(area).sort((x, y) => area[y] - area[x])[0] };
  }
}

// 使い込まれた金属の装甲（光る部分・塗装はげ・被弾フラッシュつき）
const rimColor = { value: col('#bcd8ff') };
function armorMaterial() {
  const t = armorMaps(), m = new THREE.MeshStandardMaterial({ vertexColors: true, map: t.map, normalMap: t.normalMap, roughnessMap: t.orm, metalnessMap: t.orm, roughness: 1, metalness: 1, envMapIntensity: 1.0 });
  m.normalScale.set(0.75, 0.75);
  m.userData.u = { uFlash: { value: 0 }, uGlow: { value: 2.2 }, uTint: { value: col('#000000') }, uRim: rimColor, uGrain: { value: grain() }, uBurn: { value: 0 }, uCloak: { value: 0 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow; varying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow; vOP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; varying vec3 vOP; uniform float uFlash, uGlow, uBurn, uCloak; uniform vec3 uTint, uRim; uniform sampler2D uGrain; float gGrime, gWear;' + STYLE_HEAD)
      .replace('#include <color_fragment>', `#include <color_fragment>${STYLE_COLOR}
        { float g1 = texture2D(uGrain, vOP.xy * .11 + vOP.z * .07).b, g2 = texture2D(uGrain, vOP.zy * .33 + vOP.x * .21).b;
          gGrime = smoothstep(.42, .8, g1 * .65 + g2 * .35 + uBurn * .4); gWear = max(0., -vGlow) * smoothstep(.40, .55, g2) + smoothstep(.80, .87, g2) * .5; gWear = clamp(gWear, 0., 1.);
          #ifdef STYLE
          gGrime = min(1.5, gGrime * uFin.x + max(0., uFin.x - 1.) * .3 * g2); gWear = min(1., gWear * uFin.x);
          #endif
         
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.42, .37, .33), min(.85, gGrime * .55)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .41, .39), gWear * .8); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.025), uBurn * .8); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + gGrime * .22 - gWear * .28, .12, 1.);\n#ifdef STYLE\nroughnessFactor = clamp(roughnessFactor + uFin.y, .08, 1.);\n#endif')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = clamp(metalnessFactor + gWear * .6 - gGrime * .15, 0., 1.);\n#ifdef STYLE\nmetalnessFactor = clamp(metalnessFactor + uFin.z, 0., 1.);\n#endif')
      .replace('#include <opaque_fragment>', `
        float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.5);
        outgoingLight += uRim * rim * 0.22 + uTint * rim * rim * 1.5;
        #ifdef STYLE
        if (uFin.w > 0. && uFin.w < 1.5) { float fr = 1. - max(dot(normalize(vViewPosition), normal), 0.); outgoingLight = mix(outgoingLight, outgoingLight.brg * 1.15 + vec3(.02, 0., .05), smoothstep(.12, .62, fr)) + uFin.w * vec3(.05, .16, .13) * pow(fr, 2.); }
        else if (uFin.w > 1.5) { float fr = 1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), lum = dot(outgoingLight, vec3(.3, .55, .15));
          if (uFin.w < 2.5) { float a = vOP.y * .32 + sin(vOP.x * .38 + uSt * .5) * 1.1 + sin(vOP.z * .3 - uSt * .4) * .8 + uSt * .6 + fr * 2.; float k = .5 + .5 * sin(a); vec3 c = mix(vec3(.12, .95, .6), vec3(.55, .25, 1.), k); outgoingLight = mix(outgoingLight, lum * c * 2.1 + c * .07, .3 + .35 * smoothstep(.2, 1., .5 + .5 * sin(a * .5 + 1.))) + c * fr * fr * .22; }
          else if (uFin.w < 3.5) { float n = texture2D(uGrain, vOP.xy * .05 + vOP.z * .041).b, m = texture2D(uGrain, vOP.zy * .12 + vOP.x * .09).b, e = abs(n * .72 + m * .28 - .5), c = 1. - smoothstep(.002, .011, e); outgoingLight = outgoingLight * vec3(.36, .33, .33) + (vec3(1., .24, .03) * c + vec3(.35, .05, .0) * (1. - smoothstep(.008, .04, e))) * (.8 + .25 * sin(uSt * 2. + vOP.y * .6)); }
          else if (uFin.w < 4.5) { float n = texture2D(uGrain, vOP.xy * .07 + vOP.z * .05).b, c = 1. - smoothstep(.0, .03, abs(n - .52)); outgoingLight = mix(outgoingLight, lum * vec3(.72, .98, 1.15) + vec3(.05, .1, .14), .62) + vec3(.42, .62, .7) * (fr * fr * .7 + c * .22); }
          else { vec3 g = vOP * 5.5, c = floor(g); float h = h21(c.xy + c.z * 17.), j = h21(c.zy + c.x * 7. + 4.), d = length(fract(g) - .5), a = pow(.5 + .5 * sin(uSt * (1. + j * 1.6) + h * 40. + fr * 9.), 14.); outgoingLight += step(.72, h) * (1. - smoothstep(.1, .42, d)) * (a * 1.1 + .07) * mix(vec3(1., .86, .6), vec3(.7, .88, 1.), j); } }
        #endif
        outgoingLight *= min(1., 1.25 / max(1e-3, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b))));
        outgoingLight = mix(outgoingLight, vColor.rgb * uGlow, max(0., vGlow));
        outgoingLight = mix(outgoingLight, vec3(1.45, 1.25, 1.0), uFlash * .6);
        if (uCloak > 0.) { if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < uCloak * .86) discard; outgoingLight += uRim * rim * 1.6 * uCloak; }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'armor';
  return m;
}
