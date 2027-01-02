// ───────── 印と番号の絵、機体への貼りつけ、模様と仕上げ ─────────
const ringP = (n, f) => { let s = ''; for (let i = 0; i < n; i++) { const [x, y] = f(i); s += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } return s + 'Z'; };
const pol = (a, r, x = 50, y = 50) => [x + Math.sin(a) * r, y - Math.cos(a) * r], disk = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
// 100×100 の枠に描いた印（重なった所は抜ける）
const oval = (a, rx, ry) => ringP(44, (i) => { const t = (i * TAU) / 44, x = Math.cos(t) * rx, y = Math.sin(t) * ry; return [50 + x * Math.cos(a) - y * Math.sin(a), 50 + x * Math.sin(a) + y * Math.cos(a)]; });
const GLYPH = [
  ringP(10, (i) => pol((i * TAU) / 10, i % 2 ? 19 : 48, 50, 53)),
  'M60 2L18 56L45 56L34 98L82 38L55 38Z',
  'M8 22L92 22L84 40L68 88L57 42L43 42L32 88L16 40Z',
  'M4 32C40 28 70 14 98 10C92 32 80 43 66 47L85 48C77 62 64 66 52 66L69 69C58 84 36 88 23 77C12 67 8 48 4 32Z',
  'M8 24L30 50L50 12L70 50L92 24L84 72L16 72ZM17 78L83 78L83 88L17 88Z',
  'M54 2C60 24 86 36 86 64C86 86 69 98 50 98C31 98 14 85 14 62C14 46 25 38 29 24C37 32 39 40 38 48C51 38 56 20 54 2ZM50 90C40 90 34 82 34 72C34 62 46 58 50 46C56 58 66 62 66 74C66 84 60 90 50 90Z',
  ringP(32, (i) => pol(((i - 0.5 + (i % 4 < 2 ? 0.12 : -0.12)) * TAU) / 32, i % 4 === 1 || i % 4 === 2 ? 48 : 36)) + disk(50, 50, 16),
  'M50 0L58 14L58 62L78 62L78 72L56 72L56 88L62 99L38 99L44 88L44 72L22 72L22 62L42 62L42 14Z',
  'M2 50C22 18 78 18 98 50C78 82 22 82 2 50Z' + disk(50, 50, 22) + disk(50, 50, 11),
  'M12 6L36 26C45 23 55 23 64 26L88 6L90 52C90 78 71 94 50 94C29 94 10 78 10 52ZM24 48L42 56L26 62ZM76 48L58 56L74 62ZM44 72L56 72L50 79Z',
  'M8 2L34 26L50 20L66 26L92 2L90 44L79 62L61 76L50 98L39 76L21 62L10 44ZM22 42L43 53L29 57ZM78 42L57 53L71 57Z',
  [0, 1, 2, 3, 4, 5].map((i) => { const a = (i * TAU) / 6, r = (x, y) => { const c = Math.cos(a), s = Math.sin(a); return (50 + x * c - y * s).toFixed(1) + ' ' + (50 + x * s + y * c).toFixed(1); }; return `M${r(-3.4, -7)}L${r(-3.4, -22)}L${r(-14, -32)}L${r(-9.5, -37)}L${r(-3.4, -31)}L${r(-3.4, -48)}L${r(3.4, -48)}L${r(3.4, -31)}L${r(9.5, -37)}L${r(14, -32)}L${r(3.4, -22)}L${r(3.4, -7)}Z`; }).join(''),
  'M64 5A46 46 0 1 0 95 66A37 37 0 1 1 64 5Z',
  disk(50, 50, 40) + disk(50, 50, 29) + disk(50, 50, 9) + 'M46 0L54 0L54 18L46 18ZM46 82L54 82L54 100L46 100ZM0 46L18 46L18 54L0 54ZM82 46L100 46L100 54L82 54Z',
  'M50 94C8 62 2 42 7 27C14 7 41 6 50 28C59 6 86 7 93 27C98 42 92 62 50 94Z',
  'M50 3C23 3 8 21 8 44C8 59 16 67 25 72L27 95L73 95L75 72C84 67 92 59 92 44C92 21 77 3 50 3Z' + disk(31, 46, 11) + disk(69, 46, 11) + 'M50 56L56 68L44 68ZM39 78L44 78L44 95L39 95ZM56 78L61 78L61 95L56 95Z',
  'M50 4L94 92L50 68L6 92Z',
  [0, 1, 2, 3, 4, 5].map((i) => { const [x, y] = pol((i * TAU) / 6, 30); return disk(+x.toFixed(1), +y.toFixed(1), 14.6); }).join('') + disk(50, 50, 12),
  ringP(6, (i) => pol((i * TAU) / 6, 49)) + ringP(6, (i) => pol((i * TAU) / 6, 40)) + 'M50 18L70 57L50 82L30 57ZM50 36L42 56L50 67L58 56Z',
  disk(50, 50, 27) + oval(-0.35, 50, 17) + oval(-0.35, 42, 10),
  'M50 2C66 16 70 36 68 58L82 74L82 88L64 78L36 78L18 88L18 74L32 58C30 36 34 16 50 2Z' + disk(50, 38, 9) + 'M42 82L58 82L50 99Z',
  [0, 1, 2].map((i) => oval((i * PI) / 3 + PI / 2, 49, 18) + oval((i * PI) / 3 + PI / 2, 44, 13)).join('') + disk(50, 50, 8),
  disk(50, 14, 12) + disk(50, 14, 5) + 'M45 26L55 26L55 36L72 36L72 45L55 45L55 83C68 81 78 73 81 62L73 64L86 46L96 66L89 63C86 82 70 95 50 98C30 95 14 82 11 63L4 66L14 46L27 64L19 62C22 73 32 81 45 83L45 45L28 45L28 36L45 36Z',
  'M3 3L17 7L68 62L76 54L82 60L72 72L92 92L86 98L66 78L55 88L49 82L58 73L7 17ZM97 3L83 7L55 37L62 46L93 17ZM38 55L46 64L42 73L51 82L45 88L34 78L14 98L8 92L28 72L18 60L24 54L32 62Z',
];
const PLATE = ['', disk(50, 50, 49), 'M4 4L96 4L96 96L4 96Z', 'M6 4L94 4L94 52C94 76 74 90 50 99C26 90 6 76 6 52Z', ringP(6, (i) => pol((i * TAU) / 6, 50)), 'M50 0L100 50L50 100L0 50Z'];
const dots = (d) => { const o = []; for (const c of d) { const v = parseInt(c, 16); o.push((v >> 3) & 1, (v >> 2) & 1, (v >> 1) & 1, v & 1); } return o; }, undots = (o) => { let s = ''; for (let i = 0; i < o.length; i += 4) s += ((o[i] << 3) | (o[i + 1] << 2) | (o[i + 2] << 1) | o[i + 3]).toString(16); return s; };
// 印を s×s の大きさで描く
function drawMark(g, m, s, back = true) {
  g.save(); g.scale(s / 100, s / 100); if (back && m.k) { g.fillStyle = m.kc; g.fill(new Path2D(PLATE[m.k])); const q = [1, 0.66, 0.78, 0.62, 0.66, 0.56][m.k]; g.translate(50, m.k === 3 ? 46 : 50); g.scale(q, q); g.translate(-50, -50); }
  g.fillStyle = m.c; if (m.i === OWN) { const D = dots(m.d), w = 100 / DOT; D.forEach((v, i) => { if (v) g.fillRect((i % DOT) * w, Math.floor(i / DOT) * w, w + 0.4, w + 0.4); }); } else if (m.i) g.fill(new Path2D(GLYPH[m.i - 1]), 'evenodd'); g.restore();
}
const markIcon = (m, s = 64, back = true) => { const c = makeCanvas(s, s, (g) => { g.translate(s * 0.03, s * 0.03); drawMark(g, m, s * 0.94, back); }); c.className = 'mk'; return c; };
// 左半分に印、右半分に番号を描いた1枚の絵。使い終わったものから捨てる
const markDraw = (g, m, S) => { g.save(); g.translate(S * 0.04, S * 0.04); drawMark(g, m, S * 0.92); g.restore(); if (m.n >= 0) { const x = String(m.n); g.font = `900 ${x.length > 1 ? 236 : 262}px "Big Shoulders Stencil","Arial Narrow",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (m.k) { g.strokeStyle = m.kc; g.lineWidth = 26; g.strokeText(x, S * 1.5, S * 0.53, S * 0.86); } g.fillStyle = m.c; g.fillText(x, S * 1.5, S * 0.53, S * 0.86); } };
const markTexs = new Map();
// 番号の書体があとから届いたら、描き直す
const redoMarks = () => { for (const t of markTexs.values()) { const g = t.image.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, t.image.width, t.image.height); markDraw(g, t.userData.m, t.userData.S); t.needsUpdate = true; } };
if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', redoMarks);
function markTex(m) {
  const id = JSON.stringify(m), old = markTexs.get(id); if (old) return old; const S = 256;
  const t = new THREE.CanvasTexture(makeCanvas(S * 2, S, (g) => markDraw(g, m, S)));
  t.userData.m = JSON.parse(id); t.userData.S = S;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (markTexs.size > 5) { const [k, q] = markTexs.entries().next().value; markTexs.delete(k); q.dispose(); } markTexs.set(id, t); return t;
}
// 印を貼れる平らな場所を探す。横、後ろ、前から見た奥行きの地図を作り、いちばんよい四角を選ぶ
const NOMARK = /^(gun_|gul_|rifle|saber|shield|hatch|core)/;
function markSpots(m) {
  if (m.spots) return m.spots; const P = m.geo.attributes.position.array, B = m.geo.attributes.skinIndex.array, T = m.paint, N = 110, skip = m.bones.map((b) => NOMARK.test(b.name)), n = T.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let t = 0; t < n; t++) if (!skip[B[t * 12]]) for (let i = 0; i < 9; i++) { const v = P[t * 9 + i], k = i % 3; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  const H = hi[1] - lo[1], out = [], D = new Float32Array(N * N), F = new Uint8Array(N * N);
  for (const [ax, sg, kind] of [[0, 1, 'side'], [0, -1, 'side'], [2, -1, 'back'], [2, 1, 'front']]) {
    const ux = ax ? 0 : 2, us = ax ? sg : -sg, u0 = us > 0 ? lo[ux] : -hi[ux], W = Math.max(hi[ux] - lo[ux], H), c = W / (N - 1); D.fill(-1e9); F.fill(0);
    for (let t = 0; t < n; t++) {
      if (skip[B[t * 12]]) continue; const q = [0, 1, 2].map((j) => { const i = t * 9 + j * 3; return [(P[i + ux] * us - u0) / c, (P[i + 1] - lo[1]) / c, P[i + ax] * sg]; }), [a, b, d] = q, A = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); if (Math.abs(A) < 1e-6) continue;
      const x1 = Math.min(N - 1, Math.floor(Math.max(a[0], b[0], d[0]))), y1 = Math.min(N - 1, Math.floor(Math.max(a[1], b[1], d[1])));
      for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1]))); y <= y1; y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0]))); x <= x1; x++) { const w1 = ((x - a[0]) * (d[1] - a[1]) - (y - a[1]) * (d[0] - a[0])) / A, w2 = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / A; if (w1 < -1e-4 || w2 < -1e-4 || w1 + w2 > 1.0001) continue; const z = a[2] + (b[2] - a[2]) * w1 + (d[2] - a[2]) * w2, k = y * N + x; if (z > D[k]) { D[k] = z; F[k] = T[t]; } }
    }
    let best = null, bs = -1e9; const mid = -u0 / c;
    for (const need of kind === 'side' ? [2, 1] : [1]) if (!best) for (const f of [0.28, 0.24, 0.2, 0.165, 0.135, 0.11, 0.09, 0.07]) {
      const k = Math.max(3, Math.round((H * f) / c)), tol = H * f * 0.16;
      for (let y = Math.round(N * 0.12 * (H / W)); y + k < N; y++) for (let x = 0; x + k < N; x++) {
        const z = D[(y + (k >> 1)) * N + x + (k >> 1)]; if (z < -1e8) continue; let bad = 0; const lim = k * k * 0.05; for (let j = 0; j <= k && bad <= lim; j++) for (let i = 0; i <= k; i++) { const q = (y + j) * N + x + i; if (F[q] < need || Math.abs(D[q] - z) > tol) if (++bad > lim) break; } if (bad > lim) continue;
        const v = ((y + k / 2) * c) / H, u = (x + k / 2 - mid) * c / H, s = kind === 'side' ? f * 5 + (z / H) * 2.2 + Math.min(v, 0.8) * 1.5 - bad / lim * 0.1 : f * 7 + Math.min(v, 0.75) * 1.2 - Math.abs(u) * 2.4 + (z / H) * 0.6 + (F[(y + (k >> 1)) * N + x + (k >> 1)] === 2 ? 0.12 : 0) - bad / lim * 0.1; if (s > bs) { bs = s; best = { ax, sg, u: (x + k / 2) * c + u0, v: (y + k / 2) * c + lo[1], h: (k * c) / 2, d: z * sg, tol: tol * 1.6 }; }
      }
    }
    out.push(best);
  }
  return (m.spots = { side: [out[0], out[1]], back: out[2], front: out[3], lo: lo[1], H });
}
// 装甲の材質に、模様・仕上げ・印を加える。どれも選んでいなければ何もしない
function dress(mat, model, look, mark) {
  const l = look || LOOK0, m = mark && (mark.i || mark.n >= 0) ? mark : null; if (!l.p && !l.f && !m) return; mat.defines = { ...mat.defines, STYLE: '' }; const u = mat.userData.u, F = FINISH[l.f], S = markSpots(model), z4 = () => new THREE.Vector4(), pal = model.pal;
  u.uSt = STYLE_T; u.uFin = { value: new THREE.Vector4(F[2], F[3], F[4], F[5]) }; u.uMain = { value: col(pal[model.main]) }; u.uPatC = { value: col(l.pc || pal[model.main === 'b' ? 'a' : 'b']) }; u.uPat = { value: new THREE.Vector4(l.p, [0.62, 1, 1.6][l.ps], 24 / S.H, S.lo) }; u.uMark = { value: m ? markTex(m) : null }; u.uMkA = { value: [z4(), z4(), z4(), z4()] }; u.uMkB = { value: [z4(), z4(), z4(), z4()] }; if (!m) return;
  // 肩：左に印、右に番号。背中：番号（なければ印）。胸：印。片方しかなければ、それをどこにも貼る
  const E = m.i ? 0 : 1, Q = m.n >= 0 ? 1 : 0, L = []; if (m.at !== 2) L.push([S.side[0], E], [S.side[1], Q]); if (m.at !== 1) L.push([S.back, Q]); if (!m.at) L.push([S.front, E]);
  L.forEach(([p, c], i) => { if (!p) return; u.uMkA.value[i].set(p.u, p.v, p.h, p.d); u.uMkB.value[i].set(p.ax ? 1 : 0, p.sg, c, p.tol); });
}
// 動く仕上げの時計
const STYLE_T = { get value() { return (performance.now() / 1000) % 628.3185; }, set value(v) { void v; } };
const STYLE_HEAD = `
#ifdef STYLE
uniform vec4 uFin, uPat, uMkA[4], uMkB[4]; uniform float uSt; uniform vec3 uMain, uPatC; uniform sampler2D uMark;
float hexLine(vec2 p) { vec2 s = vec2(1., 1.7320508), a = mod(p, s) - s * .5, b = mod(p - s * .5, s) - s * .5, g = dot(a, a) < dot(b, b) ? a : b; g = abs(g); return .5 - max(dot(g, s * .5), g.x); }
float h21(vec2 p) { vec3 a = fract(vec3(p.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
float pattern(vec3 p, vec2 q, float w) {
  float t = uPat.x; if (t < 1.5) { float n = textureLod(uGrain, p.xy * .034 + p.z * .021, 0.).b; return smoothstep(.40, .43, n) * (1. - .45 * smoothstep(.60, .63, n)); }
  if (t < 2.5) { vec3 k = floor(p * 1.5) / 1.5; float n = textureLod(uGrain, k.xy * .043 + k.z * .027, 0.).b; return step(.40, n) * (1. - .45 * step(.60, n)); }
  if (t < 3.5) { float f = abs(fract(p.y * .42) - .5); return 1. - smoothstep(.17 - w * .42, .17 + w * .42, f); }
  if (t < 4.5) { float f = abs(fract((q.x + q.y) * .3) - .5); return 1. - smoothstep(.25 - w * .4, .25 + w * .4, f); }
  if (t < 5.5) return smoothstep(-w, w, p.x);
  if (t < 6.5) return 1. - smoothstep(.12, .80, p.y * uPat.y / 24.);
  if (t < 7.5) { float h = hexLine(q * .62); return 1. - smoothstep(.055, .055 + w * .9 + .01, h); }
  if (t < 8.5) { float z = abs(fract(q.x * .3) - .5) * 2., f = abs(fract(q.y * .26 + z * .5) - .5); return 1. - smoothstep(.13 - w * .3, .13 + w * .3, f); }
  if (t < 9.5) { vec2 g = q * .62, c = floor(g), f = fract(g) - .5; float h = h21(c), a = h < .36 ? abs(f.y) : h < .72 ? abs(f.x) : h < .86 ? min(f.x > 0. ? abs(f.y) : 9., f.y > 0. ? abs(f.x) : 9.) : min(f.x < 0. ? abs(f.y) : 9., f.y < 0. ? abs(f.x) : 9.); if (h > .72) a = min(a, max(0., length(f) - .14)); return 1. - smoothstep(.07, .08 + w * .7, a); }
  if (t < 10.5) { vec2 g = q * .8, c = floor(g), f = fract(g) - .5 - (vec2(h21(c + 3.), h21(c + 9.)) - .5) * .5; float h = h21(c), r = .05 + .16 * h * h * h; f = abs(f); return step(.28, h) * (1. - smoothstep(r, r + w + .02, h > .86 ? (f.x + f.y) * .55 + sqrt(f.x * f.y) * 1.6 : length(f))); }
  if (t < 11.5) { vec2 g = q * .6; float y = g.y * 2., r = floor(y); vec2 f = vec2(fract(g.x + .5 * mod(r, 2.)) - .5, (1. - fract(y)) * .5); float d = length(f); return 1. - smoothstep(.045, .055 + w * .8, abs(d - .47)); }
  float f = abs(fract(q.y * .3 + sin(q.x * .8) * .17) - .5); return 1. - smoothstep(.2 - w * .36, .2 + w * .36, f);
}
#endif`;
const STYLE_COLOR = `
#ifdef STYLE
  { vec3 dx = dFdx(vOP), dy = dFdy(vOP), fn = abs(cross(dx, dy)); float fw = length(dx) + length(dy);
    if (uPat.x > .5 && vGlow < .5) { vec3 dm = abs(vColor.rgb - uMain); if (max(dm.r, max(dm.g, dm.b)) < .003) { float k = uPat.z / uPat.y; vec3 p = vec3(vOP.x, vOP.y - uPat.w, vOP.z) * k; vec2 q = fn.x > fn.z && fn.x > fn.y ? p.zy : fn.z > fn.y ? p.xy : p.xz; diffuseColor.rgb = sampledDiffuseColor.rgb * mix(vColor.rgb, uPatC, pattern(p, q, fw * k)); } }
    if (vGlow < .5) for (int i = 0; i < 4; i++) { vec4 A = uMkA[i], B = uMkB[i]; if (A.z <= 0.) continue; vec2 q = (B.x < .5 ? vec2(-vOP.z * B.y, vOP.y) : vec2(vOP.x * B.y, vOP.y)) - A.xy; float d = B.x < .5 ? vOP.x : vOP.z; if (max(abs(q.x), abs(q.y)) > A.z || abs(d - A.w) > B.w) continue;
      vec2 t = q / (2. * A.z) + .5; vec4 mk = textureLod(uMark, vec2((t.x * .98 + .01 + B.z) * .5, t.y), max(0., log2(256. * fw * .5 / (2. * A.z)))); diffuseColor.rgb = mix(diffuseColor.rgb, sampledDiffuseColor.rgb * mk.rgb / max(mk.a, .01), mk.a); } }
#endif`;
