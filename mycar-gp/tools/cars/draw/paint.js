// オリジナルの車の絵を描く道具。寸法はすべてメートル
//   横の絵: x = 前のはしからの長さ、y = 地面からの高さ   前と後ろの絵: x = 中心からの長さ   上の絵: x = 前からの長さ、y = 中心からの長さ
import { DESIGNS } from "./designs.js";
export const PX = 262, FP = PX * 1.12, STEP = 0.0125, PAD = 6, K = 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hexs = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
export const mix = (a, b, t) => hexs(rgb(a).map((v, i) => lerp(v, rgb(b)[i], t)));
export const sh = (c, k) => (k > 0 ? mix(c, "#ffffff", k) : mix(c, "#000000", -k));
const W_ = (a) => `rgba(255,255,255,${a})`, B_ = (a) => `rgba(0,0,0,${a})`;
export function pchip(pts) {
  const n = pts.length, x = pts.map((p) => p[0]), y = pts.map((p) => p[1]), d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const a = 2 * (x[i + 1] - x[i]) + (x[i] - x[i - 1]), b = x[i + 1] - x[i] + 2 * (x[i] - x[i - 1]); m[i] = (a + b) / (a / d[i - 1] + b / d[i]); }
  return (t) => {
    if (t <= x[0]) return y[0];
    if (t >= x[n - 1]) return y[n - 1];
    let i = 0; while (t > x[i + 1]) i++;
    const h = x[i + 1] - x[i], s = (t - x[i]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * y[i] + (s3 - 2 * s2 + s) * h * m[i] + (3 * s2 - 2 * s3) * y[i + 1] + (s3 - s2) * h * m[i + 1];
  };
}
// 数字から、上の線と幅の線を作る
export function shape(c) {
  const [k0, k1, k2, k3] = c.k, [y0, y1, y2, y3] = c.y, [px, H] = c.pk, [nx, yn] = c.n, top = [], p = c.np ?? 1.9;
  for (const s of [0, 0.03, 0.08, 0.16, 0.3, 0.5, 0.75, 1]) top.push([lerp(nx, k0, s), yn + (y0 - yn) * (1 - Math.pow(1 - s, p))]);
  for (const s of [0.33, 0.67]) top.push([lerp(k0, k1, s), lerp(y0, y1, s) + (c.wb_ ?? 0.014) * Math.sin(Math.PI * s)]);
  top.push([k1, y1], [(k1 + px) / 2, y1 + (H - y1) * 0.77], [px, H], [(px + k2) / 2, y2 + (H - y2) * 0.77], [k2, y2]);
  for (const s of [0.33, 0.67]) top.push([lerp(k2, k3, s), lerp(y2, y3, s) + (c.rb ?? 0.02) * Math.sin(Math.PI * s)]);
  top.push([k3, y3], ...(c.tp ?? [[(k3 + c.e[0]) / 2, (y3 + c.e[1]) / 2]]), c.e);
  const T = pchip(top), by = Math.max(y0, y3) + (c.by ?? 0.02), xr = Math.max(c.rw + 0.05, c.bw - (c.th ?? 0.56) * (H - 0.09 - by)), w = pchip([[0, c.hw - 0.1], [0.12, c.hw - 0.045], [0.28, c.hw - 0.006], [0.45, c.hw], [0.6, c.hw - 0.006], [by - 0.07, lerp(c.bw, c.hw, 0.55)], [by + 0.02, c.bw], [lerp(by, H - 0.09, 0.55), lerp(c.bw, xr, 0.5)], [H - 0.09, xr], [H - 0.05, xr - 0.045], [H - 0.02, xr - 0.15], [H, xr - 0.36]]);
  return { top, T, W: w, H: Math.max(...top.map((q) => q[1])), by };
}
const arc2 = (a) => a;
class Pen {
  constructor(w, h, tf, half) {
    this.cv = document.createElement("canvas"); this.cv.width = w * K; this.cv.height = h * K; this.w = w; this.h = h;
    const g = (this.g = this.cv.getContext("2d")); g.setTransform(tf[0] * K, 0, 0, tf[1] * K, tf[2] * K, tf[3] * K); g.lineJoin = g.lineCap = "round"; this.s = Math.abs(tf[0]) * K; this.half = half;
  }
  // 角の丸い多角形 [x,y,r]
  poly(p, close = true, R = 0.012) {
    const a = new Path2D(), n = p.length;
    if (!close) { a.moveTo(p[0][0], p[0][1]); for (let i = 1; i < n - 1; i++) a.arcTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i][2] ?? R); a.lineTo(p[n - 1][0], p[n - 1][1]); return a; }
    const m = (q, r) => [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2], s = m(p[n - 1], p[0]); a.moveTo(...s);
    for (let i = 0; i < n; i++) { const q = p[i], r = p[(i + 1) % n], e = m(q, r); a.arcTo(q[0], q[1], e[0], e[1], q[2] ?? R); a.lineTo(...e); }
    a.closePath(); return a;
  }
  // なめらかな線
  curve(p, close = false) {
    const a = new Path2D(), n = p.length, at = (i) => (close ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]); a.moveTo(...p[0]);
    for (let i = 0; i < (close ? n : n - 1); i++) { const [q, r, s, t] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; a.bezierCurveTo(r[0] + (s[0] - q[0]) / 6, r[1] + (s[1] - q[1]) / 6, s[0] - (t[0] - r[0]) / 6, s[1] - (t[1] - r[1]) / 6, s[0], s[1]); }
    if (close) a.closePath(); return a;
  }
  path(p, o = {}) { return p instanceof Path2D ? p : o.smooth ? this.curve(p, o.close ?? true) : this.poly(p, o.close ?? true, o.r); }
  circ(x, y, r, ry = r) { const a = new Path2D(); a.ellipse(x, y, r, ry, 0, 0, 7); a.bb = [x - r, y - ry, x + r, y + ry]; return a; }
  fill(p, c, a = 1) { const g = this.g; g.save(); g.globalAlpha *= a; g.fillStyle = c; g.fill(p instanceof Path2D ? p : this.path(p)); g.restore(); return this; }
  line(p, c, w = 0.006, a = 1) { const g = this.g; g.save(); g.globalAlpha *= a; g.strokeStyle = c; g.lineWidth = w; g.stroke(p instanceof Path2D ? p : this.path(p, { close: false })); g.restore(); return this; }
  soft(m, fn, op) { const g = this.g; g.save(); g.filter = `blur(${m * this.s}px)`; if (op) g.globalCompositeOperation = op; fn(this); g.restore(); return this; }
  clip(p, fn) { const g = this.g; g.save(); g.clip(p instanceof Path2D ? p : this.path(p)); fn(this); g.restore(); return this; }
  lg(x0, y0, x1, y1, st) { const q = this.g.createLinearGradient(x0, y0, x1, y1); st.forEach(([t, c]) => q.addColorStop(t, c)); return q; }
  rg(x, y, r, st) { const q = this.g.createRadialGradient(x, y, 0, x, y, r); st.forEach(([t, c]) => q.addColorStop(t, c)); return q; }
  // 左右に同じものを描く
  m(fn) { fn(this); const g = this.g; g.save(); g.scale(-1, 1); fn(this); g.restore(); return this; }
  all(c) { const g = this.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = c; g.fillRect(0, 0, this.cv.width, this.cv.height); g.restore(); }
  bb(p) { if (p.bb) return p.bb; const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }

  // ---- 車の部品 ----
  // 面の折れ目。上が明るく、下が暗い
  crease(p, { w = 0.03, hi = 0.3, lo = 0.3, smooth = true, fl = 1 } = {}) {
    const g = this.g, n = 28, q = [], m = p.length, at = (i) => p[clamp(i, 0, m - 1)];
    for (let i = 0; i <= n; i++) { const f = (i / n) * (m - 1), k = Math.min(m - 2, Math.floor(f)), t = f - k, [A, B, C, D] = [at(k - 1), at(k), at(k + 1), at(k + 2)]; q.push([0, 1].map((d) => (smooth ? 0.5 * (2 * B[d] + (C[d] - A[d]) * t + (2 * A[d] - 5 * B[d] + 4 * C[d] - D[d]) * t * t + (3 * B[d] - A[d] - 3 * C[d] + D[d]) * t * t * t) : lerp(B[d], C[d], t)))); }
    this.soft(w * 0.35, () => { g.lineCap = "butt"; for (const [dy, c, lw, al] of [[0.42, "#ffffff", 0.8, hi], [-0.42, "#000000", 0.9, lo]]) { g.save(); g.translate(0, w * dy * fl); for (let i = 0; i < n; i++) { const e = Math.sin((Math.PI * (i + 0.5)) / n); g.globalAlpha = al * Math.pow(e, 0.8); g.strokeStyle = c; g.lineWidth = w * lw; g.beginPath(); g.moveTo(...q[i]); g.lineTo(...q[i + 1]); g.stroke(); } g.restore(); } });
    return this;
  }
  cut(p, { w = 0.0062, smooth = false, a = 0.85 } = {}) { const q = p instanceof Path2D ? p : smooth ? this.curve(p) : this.poly(p, false, 0.04), g = this.g; g.save(); g.translate(0.004, -0.003); this.line(q, "#fff", w * 0.8, 0.16); g.restore(); this.line(q, "#050506", w, a); return this; }
  // 空気の入り口など、暗い穴
  hole(p, { pat = "mesh", rim = null, step = 0.032, smooth = false, inter = 0, r, col = "#4a4f55", ao = 0.4, rw = 0.012, bg = "#0a0b0c" } = {}) {
    const a = this.path(p, { smooth, r }), g = this.g, [x0, y0, x1, y1] = this.bb(p);
    if (ao) this.soft(0.022, () => this.line(a, "#000", 0.035, ao));
    this.fill(a, this.lg(0, y1, 0, y0, [[0, "#030304"], [0.5, bg], [1, sh(bg, 0.08)]]));
    this.clip(a, () => {
      if (inter) { // 奥の冷却器
        const iy0 = lerp(y0, y1, 0.1), iy1 = lerp(y0, y1, 0.86); g.fillStyle = this.lg(0, iy1, 0, iy0, [[0, "#3f444a"], [0.5, "#8b9198"], [1, "#4a4f55"]]); g.fillRect(-inter, iy0, inter * 2, iy1 - iy0);
        for (let y = iy0; y < iy1; y += 0.02) { g.fillStyle = B_(0.55); g.fillRect(-inter, y, inter * 2, 0.008); }
      }
      g.lineCap = "butt"; const t = step * 0.24, cl = col;
      if (pat === "mesh") for (let x = x0 - (y1 - y0); x < x1 + (y1 - y0); x += step) { this.line([[x, y0], [x + (y1 - y0), y1]], cl, t, 0.62); this.line([[x, y1], [x + (y1 - y0), y0]], cl, t, 0.62); }
      if (pat === "hex") { const s = step * 0.6, dx = s * 1.732; for (let j = 0, y = y0 - s; y < y1 + s; y += s * 1.5, j++) for (let x = x0 - dx + (j % 2) * dx * 0.5; x < x1 + dx; x += dx) { const q = new Path2D(); for (let i = 0; i <= 6; i++) { const an = Math.PI / 6 + (i * Math.PI) / 3; q[i ? "lineTo" : "moveTo"](x + Math.cos(an) * s * 0.86, y + Math.sin(an) * s * 0.86); } this.line(q, cl, t * 0.8, 0.75); } }
      if (pat === "scale") { const s = step; for (let j = 0, y = y1 + s; y > y0 - s; y -= s * 0.62, j++) for (let x = x0 - s + (j % 2) * s * 0.5; x < x1 + s; x += s) { const q = new Path2D(); q.arc(x, y, s * 0.52, Math.PI, 0); this.fill(q, this.lg(0, y - s * 0.5, 0, y, [[0, sh(cl, 0.15)], [1, "#0b0c0e"]]), 0.8); } }
      if (pat === "h") for (let y = y0 + step * 0.5; y < y1; y += step) { g.fillStyle = this.lg(0, y + step * 0.22, 0, y - step * 0.22, [[0, sh(cl, 0.25)], [1, sh(cl, -0.5)]]); g.fillRect(x0, y - step * 0.2, x1 - x0, step * 0.4); }
      if (pat === "v") for (let x = (Math.ceil(x0 / step) + 0.5) * step; x < x1; x += step) { g.fillStyle = this.lg(x - step * 0.2, 0, x + step * 0.2, 0, [[0, sh(cl, -0.4)], [0.5, sh(cl, 0.35)], [1, sh(cl, -0.5)]]); g.fillRect(x - step * 0.2, y0, step * 0.4, y1 - y0); }
      this.soft(0.02, () => { g.save(); g.translate(0, -0.012); this.line(a, "#000", 0.045, 0.85); g.restore(); });
    });
    if (rim) this.line(a, rim === "chrome" ? this.lg(0, y1, 0, y0, [[0, "#f4f7f9"], [0.5, "#8d959c"], [1, "#d5dade"]]) : rim === "body" ? sh(this.c.col, 0.18) : rim === "black" ? "#17181b" : rim, rw);
    return this;
  }
  // 前のライト
  lamp(p, { smooth = false, r, base = "#22272d", led = [], proj = [], lw = 0.012, lc = "#ffffff", bright = 0, rim = "#0a0b0c", amber = null, bars = 0 } = {}) {
    const a = this.path(p, { smooth, r }), g = this.g, [x0, y0, x1, y1] = this.bb(p);
    this.soft(0.012, () => this.line(a, "#000", 0.02, 0.4));
    this.fill(a, this.lg(x0, y1, x1, y0, [[0, sh(base, 0.3 + bright)], [0.45, sh(base, bright)], [1, sh(base, 0.16 + bright)]]));
    this.clip(a, () => {
      if (bars) for (let y = y0; y < y1; y += bars) this.line([[x0, y], [x1, y]], "#fff", bars * 0.2, 0.18);
      if (amber) this.fill(this.path(amber), this.lg(0, y1, 0, y0, [[0, "#ffb347"], [1, "#c96a08"]]), 0.92);
      for (const [x, y, q] of proj) {
        this.fill(this.circ(x, y, q * 1.28), "#0b0d10"); this.line(this.circ(x, y, q * 1.16), this.lg(x, y + q, x, y - q, [[0, "#ffffff"], [0.5, "#7e8890"], [1, "#e8edf0"]]), q * 0.2);
        this.fill(this.circ(x, y, q * 0.98), this.rg(x - q * 0.25, y + q * 0.3, q * 1.2, [[0, "#ffffff"], [0.35, "#cfdbe4"], [0.7, "#6d7b88"], [1, "#2b343d"]]));
        this.fill(this.circ(x - q * 0.3, y + q * 0.38, q * 0.24), "#fff", 0.95);
      }
      for (const l of led) { const q = this.curve(l); this.soft(0.012, () => this.line(q, lc, lw * 2.2, 0.5)); this.line(q, lc, lw); }
      g.fillStyle = this.lg(0, y1, 0, y0, [[0, W_(0.34)], [0.42, W_(0.05)], [1, W_(0)]]); g.fill(a);
    });
    this.line(a, rim, 0.007); return this;
  }
  // 後ろのライト
  tail(p, { smooth = false, r, base = "#7c0a10", led = [], ring = [], lw = 0.014, bars = 0, vbars = 0, smoke = 0, white = null, amber = null, rim = "#0a0506" } = {}) {
    const a = this.path(p, { smooth, r }), g = this.g, [x0, y0, x1, y1] = this.bb(p), bc = smoke ? mix(base, "#0c0506", smoke) : base;
    this.soft(0.012, () => this.line(a, "#000", 0.02, 0.4));
    this.fill(a, this.lg(0, y1, 0, y0, [[0, sh(bc, 0.14)], [0.5, bc], [1, sh(bc, -0.35)]]));
    this.clip(a, () => {
      if (bars) for (let y = y0 + bars / 2; y < y1; y += bars) this.line([[x0, y], [x1, y]], "#ff3a30", bars * 0.34, 0.75);
      if (vbars) for (let x = x0 + vbars / 2; x < x1; x += vbars) this.line([[x, y0], [x, y1]], "#ff3a30", vbars * 0.36, 0.75);
      if (white) this.fill(this.path(white), this.lg(0, y1, 0, y0, [[0, "#f2f4f5"], [1, "#a9b0b5"]]), 0.92);
      if (amber) this.fill(this.path(amber), this.lg(0, y1, 0, y0, [[0, "#ffab3d"], [1, "#b85c06"]]), 0.92);
      for (const [x, y, q, w = 0.34] of ring) { this.fill(this.circ(x, y, q), this.rg(x, y, q, [[0, "#ff5a48"], [0.55, "#c81218"], [1, "#6d060b"]])); this.line(this.circ(x, y, q * 0.8), "#ff4338", q * w * 0.7); this.line(this.circ(x, y, q * 1.02), "#1a0506", q * 0.1); this.fill(this.circ(x, y, q * 0.3), "#8d0a10"); }
      for (const l of led) { const q = this.curve(l); this.soft(0.014, () => this.line(q, "#ff2a22", lw * 2.6, 0.65)); this.line(q, "#ff5a4c", lw); }
      g.fillStyle = this.lg(0, y1, 0, y0, [[0, W_(0.24)], [0.4, W_(0.03)], [1, W_(0)]]); g.fill(a);
    });
    this.line(a, rim, 0.007); return this;
  }
  // 車のしるし。どの車も同じ、角の丸いひし形
  badge(x, y, rx, _ry, col = "#23262a") { const q = (k) => this.poly([[x - rx * 0.8 * k, y], [x, y - rx * k], [x + rx * 0.8 * k, y], [x, y + rx * k]], true, rx * 0.16); this.fill(q(1), this.lg(0, y + rx, 0, y - rx, [[0, "#eef1f3"], [1, "#7f878d"]])); this.fill(q(0.7), this.lg(0, y + rx, 0, y - rx, [[0, sh(col, 0.2)], [1, sh(col, -0.3)]])); return this; }
  plate(x, y, no) {
    this.fill(this.poly([[x - 0.168, y - 0.084], [x + 0.168, y - 0.084], [x + 0.168, y + 0.084], [x - 0.168, y + 0.084]], true, 0.012), "#e9ebe6"); const g = this.g;
    this.line(this.poly([[x - 0.156, y - 0.073], [x + 0.156, y - 0.073], [x + 0.156, y + 0.073], [x - 0.156, y + 0.073]], true, 0.01), "#2a6b3f", 0.004);
    g.save(); g.translate(x, y - 0.045); g.scale(1, -1); g.fillStyle = "#1f5c36"; g.font = '0.125px "MG Num", sans-serif'; g.textAlign = "center"; g.fillText(no, 0, 0); g.restore(); return this;
  }
  exhaust(x, y, r, n = 1, gap = 2.3) { if (this.c.pipes) return this; for (let i = 0; i < n; i++) { const q = x + i * r * gap; this.fill(this.circ(q, y, r), this.lg(0, y + r, 0, y - r, [[0, "#f1f4f6"], [0.5, "#777e84"], [1, "#d7dcdf"]])); this.fill(this.circ(q, y, r * 0.78), "#050506"); } return this; }
  diffuser(w, y0, y1, n = 4, col = "#141518") { this.fill(this.poly([[-w, y1], [w, y1], [w * 0.86, y0], [-w * 0.86, y0]], true, 0.02), this.lg(0, y1, 0, y0, [[0, sh(col, 0.12)], [1, "#060607"]])); for (let i = 0; i < n; i++) { const x = lerp(-w * 0.66, w * 0.66, n === 1 ? 0.5 : i / (n - 1)); this.line([[x, y1 - 0.015], [x * 0.97, y0]], "#2c2f33", 0.014); this.line([[x + 0.009, y1 - 0.015], [x * 0.97 + 0.009, y0]], "#000", 0.008); } return this; }
  handle(x, y, w = 0.17, col) { const c = col ?? sh(this.c.col, 0.12); this.soft(0.008, () => this.fill(this.circ(x, y - 0.004, w * 0.42, 0.034), "#000", 0.5)); this.fill(this.poly([[x - w / 2, y - 0.012], [x + w / 2, y - 0.012], [x + w / 2, y + 0.016], [x - w / 2, y + 0.016]], true, 0.012), this.lg(0, y + 0.016, 0, y - 0.012, [[0, sh(c, 0.35)], [1, sh(c, -0.25)]])); return this; }
  // 細い羽根がならぶ通気口
  louver(p, n, { dir = "x", col = "#000", lite = 0.2 } = {}) {
    const a = this.path(p), [x0, y0, x1, y1] = this.bb(p); this.soft(0.01, () => this.line(a, "#000", 0.018, 0.35)); this.fill(a, "#0b0c0d");
    this.clip(a, () => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, w = (dir === "x" ? x1 - x0 : y1 - y0) / n; const L = dir === "x" ? [[lerp(x0, x1, t), y0], [lerp(x0, x1, t), y1]] : [[x0, lerp(y0, y1, t)], [x1, lerp(y0, y1, t)]]; this.line(L, sh(col, 0.12), w * 0.55); const d = w * 0.2; this.line(L.map(([x, y]) => (dir === "x" ? [x - d, y] : [x, y + d])), "#fff", w * 0.1, lite); } });
    return this;
  }
}

// ---- 絵を1まいずつ描く ----
function side(c, S) {
  const h = Math.ceil((S.H + 0.06) * PX), w = Math.ceil(c.L * PX) + 2 * PAD, p = new Pen(w, h, [PX, -PX, PAD, h - 1]), g = p.g, { T } = S; p.c = c; p.S = S;
  const [xf, xr] = c.ax, [rf, rr] = c.r, belt = (x) => lerp(S.belt[0], S.belt[1], clamp((x - c.k[0]) / (c.k[3] - c.k[0]), 0, 1)); p.belt = belt;
  p.all(c.col); c.paint?.(p, "side");
  // 光と影
  const sho = []; for (let x = 0; x <= c.L; x += 0.1) sho.push([x, Math.min(T(x) - 0.05, belt(x) - 0.035)]);
  g.fillStyle = p.lg(0, S.H, 0, 0.12, [[0, W_(0.12)], [0.3, W_(0.1)], [0.48, W_(0)], [0.62, B_(0.12)], [0.76, W_(0.03)], [0.9, B_(0.22)], [1, B_(0.5)]]); g.fillRect(-1, 0, c.L + 2, S.H + 0.2);
  p.soft(0.03, () => { p.line(p.curve(sho), "#fff", 0.075, 0.3); p.line(p.curve(sho.map(([x, y]) => [x, y - 0.13])), "#000", 0.09, 0.14); });
  p.soft(0.05, () => { g.fillStyle = p.lg(0, 0, 0.5, 0, [[0, B_(0.3)], [1, B_(0)]]); g.fillRect(-0.1, 0, 0.6, S.H); g.fillStyle = p.lg(c.L, 0, c.L - 0.45, 0, [[0, B_(0.32)], [1, B_(0)]]); g.fillRect(c.L - 0.45, 0, 0.6, S.H); });
  // タイヤのまわり
  for (const [x, r, f] of [[xf, rf, c.fl?.[0] ?? 0.02], [xr, rr, c.fl?.[1] ?? 0.02]]) { const R = r * 1.115; p.soft(0.028, () => { const a = new Path2D(); a.arc(x, r, R + 0.06, 0.25, Math.PI - 0.25); p.line(a, "#fff", 0.05, 0.16 + f * 3.2); const b = new Path2D(); b.arc(x, r, R + 0.15, 0.4, Math.PI - 0.4); p.line(b, "#000", 0.05, 0.1 + f * 1.6); }); }
  // 下の黒いところ
  const sy = c.sill ?? 0.21; p.fill([[-0.1, 0], [c.L + 0.1, 0], [c.L + 0.1, sy + 0.03], [xr + rr, sy + 0.03], [xr - rr, sy], [xf + rf, sy], [xf - rf, sy + 0.02], [-0.1, sy + 0.02]], p.lg(0, sy + 0.03, 0, 0.1, [[0, "#1d1f22"], [1, "#08090a"]]), c.sillA ?? 1); p.line([[xf + rf, sy + 0.002], [xr - rr, sy + 0.002]], "#fff", 0.005, 0.22);
  c.side?.(p);
  // ドアのすきま
  for (const q of c.cuts ?? []) p.cut(q.map((a) => a.length > 2 ? a : a), {});
  for (const [x, y, w] of c.hnd ?? []) p.handle(x, y, w, c.hcol);
  // 窓
  const win = c.win, pts = [], off = win.off ?? 0.062, up = (x) => { const s = (T(x + 0.02) - T(x - 0.02)) / 0.04; return T(x) - off * Math.sqrt(1 + s * s) - 0.012; };
  let x0 = c.k[0]; while (up(x0) < belt(x0) + 0.012 && x0 < c.k[2]) x0 += 0.01;
  for (let x = x0; x <= win.x1 + 1e-6; x += 0.03) pts.push([x, up(x)]);
  const low = []; for (let x = win.x2; x >= x0; x -= 0.1) low.push([x, belt(x)]);
  const a = new Path2D(p.poly([[x0 - 0.03, belt(x0)], ...pts, ...(win.pts ?? []), ...low], true, 0.02));
  const fr = c.trim ?? "#0c0d0f"; p.soft(0.012, () => p.line(a, "#000", 0.02, 0.4)); p.line(a, fr === "chrome" ? "#c9cfd3" : fr, 0.03); p.fill(a, "#0b0d0f");
  p.clip(a, () => {
    g.fillStyle = p.lg(0, S.H, 0, S.by, [[0, "#20272d"], [0.55, "#3b464e"], [1, "#59666f"]]); g.fillRect(0, S.by - 0.2, c.L, 1);
    // 座席とハンドル
    const sx = (c.seat ?? lerp(c.k[1], c.k[2], 0.42)), by = belt(sx);
    for (const x of [sx, ...(c.seat2 ? [c.seat2] : [])]) { p.fill([[x - 0.05, by - 0.1], [x + 0.18, by - 0.1], [x + 0.25, by + 0.1, 0.03], [x + 0.2, by + 0.16, 0.04], [x + 0.07, by + 0.14, 0.05]], "#0d0f11", 0.86); p.fill([[x + 0.09, by + 0.14], [x + 0.2, by + 0.14], [x + 0.22, by + 0.25, 0.04], [x + 0.13, by + 0.26, 0.04]], "#0d0f11", 0.86); }
    p.line([[sx - 0.52, by - 0.02], [sx - 0.44, by + 0.1]], "#0d0f11", 0.02, 0.8);
    p.soft(0.02, () => { for (const [x, w] of [[lerp(x0, win.x2, 0.3), 0.1], [lerp(x0, win.x2, 0.62), 0.16]]) p.fill([[x, by - 0.2], [x + w, by - 0.2], [x + w + 0.32, S.H], [x + 0.32, S.H]], "#cfe0ea", 0.13); });
    for (const [b0, b1, bw = 0.05] of win.b ?? []) p.fill([[b0 - bw / 2, S.by - 0.2], [b0 + bw / 2, S.by - 0.2], [b1 + bw / 2, S.H], [b1 - bw / 2, S.H]], fr === "chrome" ? "#15171a" : fr);
  });
  p.line(p.curve(low.map(([x, y]) => [x, y - 0.014])), fr === "chrome" ? "#d8dde0" : "#08090a", 0.012);
  for (const [x, r] of [[xf, rf], [xr, rr]]) { const R = r * 1.115; p.fill(p.circ(x, r, R - 0.002), "#060607"); const q = new Path2D(); q.arc(x, r, R + 0.004, 0, Math.PI); p.line(q, "#fff", 0.006, 0.2); }
  c.side2?.(p); return p.cv;
}
function face(c, S, rear) {
  const h = Math.round(FP * S.H) + 2, w = Math.round(2 * S.XM * FP), p = new Pen(w, h, [FP, -FP, w / 2, h - 1]), g = p.g, { T, W } = S, yk = rear ? [Math.max(T(c.k[3]), c.e[1] + 0.045, ...(c.tp ?? []).map((q) => q[1] + 0.03)), T(c.k[2])] : [T(c.k[0]), T(c.k[1])], yn = rear ? c.e[1] : c.n[1]; p.c = c; p.S = S;
  p.all(c.col); c.paint?.(p, rear ? "rear" : "front");
  g.fillStyle = p.lg(0, S.H, 0, 0.1, [[0, W_(0.1)], [1 - yn / S.H - 0.02, W_(0.2)], [1 - yn / S.H + 0.05, W_(0.12)], [0.72, B_(0.08)], [0.86, B_(0.2)], [1, B_(0.45)]].map(([t, q]) => [clamp(t, 0, 1), q]).sort((a, b) => a[0] - b[0])); g.fillRect(-2, -0.1, 4, 3);
  p.m(() => { g.fillStyle = p.lg(c.hw + 0.02, 0, c.hw - 0.3, 0, [[0, B_(0.34)], [0.5, B_(0.1)], [1, B_(0)]]); g.fillRect(c.hw - 0.3, 0, 0.6, 3); });
  // ガラス
  const xb = W(yk[0]) - 0.07, xt = W(yk[1] - 0.04) - 0.075, gl = p.poly([[-xb, yk[0] - 0.05, 0.05], [-xb * 0.5, yk[0] - 0.014, 0.4], [xb * 0.5, yk[0] - 0.014, 0.4], [xb, yk[0] - 0.05, 0.05], [xt, yk[1] - 0.052, 0.07], [xt * 0.5, yk[1] - 0.016, 0.4], [-xt * 0.5, yk[1] - 0.016, 0.4], [-xt, yk[1] - 0.052, 0.07]], true, 0.05);
  p.line(gl, "#0a0b0d", 0.035); p.fill(gl, "#0a0c0e");
  p.clip(gl, () => {
    g.fillStyle = p.lg(0, yk[1], 0, yk[0], [[0, "#171c21"], [0.25, "#36414a"], [0.8, "#64727c"], [1, "#2a3138"]]); g.fillRect(-2, yk[0] - 0.1, 4, 1);
    const hh = yk[1] - yk[0]; p.m(() => { p.fill([[0.2, yk[0] - 0.05], [0.54, yk[0] - 0.05], [0.5, yk[0] + hh * 0.5, 0.05], [0.24, yk[0] + hh * 0.5, 0.05]], "#101316", 0.8); p.fill([[0.29, yk[0] + hh * 0.45], [0.45, yk[0] + hh * 0.45], [0.44, yk[0] + hh * 0.76, 0.03], [0.3, yk[0] + hh * 0.76, 0.03]], "#101316", 0.8); });
    p.fill([[-0.1, yk[1] - 0.11], [0.1, yk[1] - 0.11], [0.11, yk[1] - 0.065], [-0.11, yk[1] - 0.065]], "#0c0e10", 0.9);
    p.soft(0.02, () => { p.fill([[-0.62, yk[0]], [-0.4, yk[0]], [-0.12, yk[1]], [-0.3, yk[1]]], "#dcebf4", 0.15); p.fill([[-0.3, yk[0]], [-0.24, yk[0]], [0.02, yk[1]], [-0.05, yk[1]]], "#dcebf4", 0.12); });
  });
  if (!rear) { p.line([[-0.42, yk[0] - 0.02], [0.1, yk[0] + 0.005]], "#070808", 0.012); p.line([[0.02, yk[0] - 0.015], [0.5, yk[0] - 0.012]], "#070808", 0.012); }
  (rear ? c.back : c.front)?.(p);
  // いちばん下
  const lo = rear ? c.r[1] * 0.0 + 0.16 : 0.13; g.fillStyle = "#08090a"; g.fillRect(-2, -0.1, 4, lo + 0.1);
  return p.cv;
}
function topv(c, S) {
  const w = Math.ceil(c.L * PX) + 2 * PAD, h = 200, sy = h / S.XM, p = new Pen(w, h, [PX, sy, PAD, 0]), g = p.g, [k0, k1, k2, k3] = c.k; p.c = c; p.S = S;
  p.all(c.col); c.paint?.(p, "top");
  g.fillStyle = p.lg(0, 0, 0, c.hw, [[0, W_(0.05)], [0.6, W_(0.02)], [0.82, W_(0.12)], [1, B_(0.12)]]); g.fillRect(-1, 0, 9, 3);
  if (!c.nohood) { const hw = S.W(S.T(k0)) * 0.9; p.cut([[c.n[0] + 0.03, hw * (c.hoodw ?? 0.74)], [k0 - 0.01, hw * 0.94]], { w: 0.007 }); }
  p.fill([[k0 - 0.035, 0], [k0 + 0.3, 0], [k0 + 0.3, 2], [k0 - 0.0, 2], [k0 - 0.01, S.W(S.T(k0)) * 0.86]], "#0b0c0d");
  if (c.kd !== 0 && c.e[0] - k3 > 0.22) { const hw = S.W(S.T(k3)) * 0.86; p.cut([[k3 + 0.02, hw], [c.e[0] - 0.02, hw * 0.96]], { w: 0.006 }); p.cut([[k3 + 0.012, 0], [k3 + 0.012, hw]], { w: 0.008 }); }
  c.up?.(p); return p.cv;
}
export function wheel(o, size = 184) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size * K; const g = cv.getContext("2d"), q = (size * K) / 2; g.setTransform(q, 0, 0, q, q, q); g.lineJoin = "round";
  const { n = 5, t = "spoke", col = "#c9ced2", lip = col, cal = "#b3171c", hub = col, w = 0.12 } = o, C = (r, c, lw) => { g.beginPath(); g.arc(0, 0, r, 0, 7); if (lw) { g.strokeStyle = c; g.lineWidth = lw; g.stroke(); } else { g.fillStyle = c; g.fill(); } };
  const rg = (r0, r1, st) => { const a = g.createRadialGradient(0, 0, r0, 0, 0, r1); st.forEach(([k, c]) => a.addColorStop(k, c)); return a; };
  g.fillStyle = "#08090a"; g.fillRect(-1, -1, 2, 2); C(0.93, rg(0.55, 0.93, [[0, "#070708"], [0.75, "#17191b"], [1, "#2c2f32"]]));
  C(0.66, rg(0.2, 0.66, [[0, "#34373a"], [0.5, "#6a6f73"], [0.94, "#53575b"], [1, "#2b2d30"]])); for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283, r = 0.42 + (i % 3) * 0.07; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 0.011, 0, 7); g.fillStyle = "#1b1d1f"; g.fill(); }
  g.beginPath(); g.arc(0, 0, 0.56, -0.62, 0.62); g.strokeStyle = cal; g.lineWidth = 0.24; g.stroke();
  const spoke = (a, w0, w1, r0 = 0.12, r1 = 0.92, bend = 0) => {
    g.save(); g.rotate(a); const path = () => { g.beginPath(); g.moveTo(r0, -w0); g.quadraticCurveTo((r0 + r1) / 2, -(w0 + w1) * 0.42 + bend, r1, -w1 + bend * 1.6); g.lineTo(r1, w1 + bend * 1.6); g.quadraticCurveTo((r0 + r1) / 2, (w0 + w1) * 0.42 + bend, r0, w0); g.closePath(); };
    g.save(); g.translate(0.012, 0.022); path(); g.fillStyle = "rgba(0,0,0,.55)"; g.fill(); g.restore();
    path(); const l = g.createLinearGradient(r0, 0, r1, 0); l.addColorStop(0, sh(col, -0.18)); l.addColorStop(0.35, sh(col, 0.12)); l.addColorStop(1, sh(col, -0.06)); g.fillStyle = l; g.fill(); g.strokeStyle = sh(col, -0.55); g.lineWidth = 0.012; g.stroke();
    g.beginPath(); g.moveTo(r0 + 0.06, -w0 * 0.45); g.quadraticCurveTo((r0 + r1) / 2, -(w0 + w1) * 0.18 + bend, r1 - 0.03, -w1 * 0.45 + bend * 1.6); g.strokeStyle = sh(col, 0.5); g.lineWidth = 0.016; g.globalAlpha = 0.7; g.stroke(); g.restore();
  };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    if (t === "spoke") spoke(a, w * 1.05, w * 0.8);
    if (t === "blade") spoke(a, w * 0.7, w * 1.35, 0.12, 0.92, 0.12);
    if (t === "twin") { spoke(a - 0.13, w * 0.42, w * 0.38, 0.16); spoke(a + 0.13, w * 0.42, w * 0.38, 0.16); }
    if (t === "y") { spoke(a, w * 0.7, w * 0.55, 0.12, 0.56); g.save(); g.rotate(a); g.translate(0.5, 0); spoke(-0.42, w * 0.5, w * 0.42, 0, 0.47); spoke(0.42, w * 0.5, w * 0.42, 0, 0.47); g.restore(); }
    if (t === "mesh") { spoke(a - 0.1, w * 0.34, w * 0.26, 0.14, 0.92, 0.1); spoke(a + 0.1, w * 0.34, w * 0.26, 0.14, 0.92, -0.1); }
  }
  C(0.945, sh(lip, -0.55), 0.085); C(0.945, rg(0.9, 0.99, [[0, sh(lip, -0.3)], [0.45, sh(lip, 0.45)], [1, sh(lip, -0.15)]]), 0.062);
  C(0.2, sh(hub, -0.5)); C(0.185, rg(0, 0.19, [[0, sh(hub, 0.15)], [1, sh(hub, -0.2)]])); 
  if (o.lock) { C(0.13, "#1b1d20"); C(0.1, o.lock); C(0.045, "#0c0d0e"); } else { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + 0.3; g.beginPath(); g.arc(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.02, 0, 7); g.fillStyle = "#15171a"; g.fill(); } C(0.075, "#1d2023"); C(0.075, sh(hub, 0.3), 0.012); }
  return cv;
}
// 1台ぶんの絵と数字
export function draw(id) {
  const n = DESIGNS.findIndex((d) => d.id === id), c = { fl: [0.03, 0.05], ...DESIGNS[n] }, S = shape(c), { L } = c; c.no = String(24 + n);
  const fl = c.fl, hwm = c.hw + Math.max(...fl);
  S.XM = hwm + 0.03 * S.H; S.belt = c.belt ?? [S.T(c.k[0]) + 0.005, S.T(c.k[3]) + 0.03];
  const parts = [["side", side(c, S)], ["front", face(c, S, false)], ["rear", face(c, S, true)], ["top", topv(c, S)], ["wheelF", wheel(c.wh)], ["wheelR", wheel(c.wh2 ?? c.wh)]].map(([k, v]) => { const o = document.createElement("canvas"); o.width = v.width / K; o.height = v.height / K; const g = o.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(v, 0, 0, o.width, o.height); return [k, o]; }), P = Object.fromEntries(parts);
  const fw = P.front.width, AW = Math.ceil(Math.max(P.side.width, fw * 2 + 8) / 8) * 8, R = {}, y1 = P.side.height + 4, y2 = y1 + P.front.height + 4, y3 = y2 + P.top.height + 4, AH = Math.ceil((y3 + 184) / 8) * 8;
  const at = document.createElement("canvas"); at.width = AW; at.height = AH; const g = at.getContext("2d"); g.fillStyle = c.col; g.fillRect(0, 0, AW, AH);
  const put = (k, x, y) => { g.drawImage(P[k], x, y); R[k] = [x, y, P[k].width, P[k].height]; };
  put("side", 0, 0); put("front", 0, y1); put("rear", fw + 8, y1); put("top", 0, y2); put("wheelF", 0, y3); put("wheelR", 188, y3);
  const r4 = (v) => +v.toFixed(4), H = S.H, u = (q) => q.map(([x, y]) => [r4(x / L), r4(y / L)]), W = []; for (let i = 0; i <= 80; i++) W.push(r4(S.W(i * STEP * H) / H));
  const mw = 0.19, m0 = c.k[0] + (c.mirx ?? 0.34), mb = S.by + 0.01, me = c.mirc ?? "body";
  const j = { id, name: c.name, kind: c.kind_ ?? "coupe", L, top: u(S.top), front: u([S.top[0], ...c.f]), rear: u([c.e, ...c.t]), keys: c.k.map((v) => r4(v / L)), wheel: [c.ax[0] / L, c.ax[1] / L, c.r[0] / L, c.rim / L].map(r4), wheelR: r4(c.r[1] / L), bottom: (c.bot ?? [0.15, 0.14, 0.19]).map((v) => r4(v / L)),
    mir: [r4(m0 / L), r4(mb / L), r4((m0 + 0.19) / L), r4((mb + 0.15) / L), r4((S.W(mb + 0.07) + 0.02) / H), r4((S.W(mb + 0.07) + 0.02 + mw) / H), "pod", me], nose: c.nose ?? [0.5, 0.26, 0.1], tail: c.tl ?? [0.36, 0.2, 0.07], tuck: c.tuck ?? 0.045, hump: c.hump ?? [0.02, 0.03], flare: fl, track: r4((c.hw + Math.min(...fl) - 0.03) / H), lamps: [c.lf, c.lr].map((q) => q.map((v) => r4(v / H))), n: 24 + n, H: r4(H), roofq: 1, W, step: STEP, size: [AW, AH], rects: R, pad: PAD, S: r4(PX * L), SF: r4(FP * H), XM: r4(S.XM), hood: c.xcol ?? c.col, roofc: c.xcol ?? c.col, tailc: c.xcol ?? c.col, gain: c.gain, wing: c.wing, scoop: c.scoop, pipes: c.pipes, lip: c.lip, side: c.fins };
  return { url: at.toDataURL("image/png"), json: JSON.parse(JSON.stringify(j)) };
}
// タイヤの切り抜きが、ボンネットより高くならないか調べる
window.room = () => DESIGNS.map((c) => { const S = shape(c); return [c.id, ...c.ax.map((x, i) => +(S.T(x) - c.r[i] * 2.115).toFixed(3))]; });
window.draw = draw; window.ids = DESIGNS.map((d) => d.id);
