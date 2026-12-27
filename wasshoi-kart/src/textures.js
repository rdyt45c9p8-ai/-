// すべての模様をその場で描いて作る（画像ファイルは使わない）
import * as THREE from "three";
import { makeRng, clamp, lerp, TAU } from "./util.js";

let maxAniso = 4;
export const setAniso = (v) => (maxAniso = v);

export function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: false })];
}
export function tex(c, { repeat = true, srgb = true, mip = true, aniso = maxAniso } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (!mip) {
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
  }
  return t;
}
const memoStore = new Map();
const memo = (k, f) => {
  if (!memoStore.has(k)) memoStore.set(k, f());
  return memoStore.get(k);
};

// くり返しても継ぎ目の出ないノイズ
function tileNoise(size, cells, seed) {
  const r = makeRng(seed);
  const g = new Float32Array(cells * cells);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cells, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty);
    const r0 = (y0 % cells) * cells, r1 = ((y0 + 1) % cells) * cells;
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx);
      const a = x0 % cells, b = (x0 + 1) % cells;
      out[y * size + x] = lerp(lerp(g[r0 + a], g[r0 + b], sx), lerp(g[r1 + a], g[r1 + b], sx), sy);
    }
  }
  return out;
}
function tileFbm(size, cells, oct, seed) {
  const out = new Float32Array(size * size);
  let a = 1, n = 0;
  for (let o = 0; o < oct; o++) {
    const l = tileNoise(size, cells, seed + o * 17);
    for (let i = 0; i < out.length; i++) out[i] += l[i] * a;
    n += a;
    a *= 0.55;
    cells *= 2;
    if (cells > size) break;
  }
  for (let i = 0; i < out.length; i++) out[i] /= n;
  return out;
}

// 地面の細かい模様（掛け算用、平均0.5）
export const detailTex = (kind) =>
  memo("dt" + kind, () => {
    const S = 256;
    const [c, g] = canvas(S, S);
    const im = g.createImageData(S, S);
    const a = tileFbm(S, 8, 5, 11 + kind.length);
    const b = tileFbm(S, kind === "asphalt" ? 84 : 32, 3, 91 + kind.length * 3);
    const conf = {
      grass: [0.62, 0.55, [1.02, 1.06, 0.9]],
      sand: [0.3, 0.24, [1.03, 1.0, 0.95]],
      rock: [0.8, 0.5, [1, 1, 1]],
      snow: [0.2, 0.1, [0.98, 1, 1.05]],
      dirt: [0.6, 0.5, [1.04, 1, 0.94]],
      flat: [0.12, 0.08, [1, 1, 1]],
      asphalt: [0.1, 0.34, [1, 1, 1.01]],
    }[kind] ?? [0.5, 0.4, [1, 1, 1]];
    for (let i = 0; i < S * S; i++) {
      const v = 0.5 + (a[i] - 0.5) * conf[0] + (b[i] - 0.5) * conf[1];
      im.data[i * 4] = clamp(v * conf[2][0] * 255, 0, 255);
      im.data[i * 4 + 1] = clamp(v * conf[2][1] * 255, 0, 255);
      im.data[i * 4 + 2] = clamp(v * conf[2][2] * 255, 0, 255);
      im.data[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    if (kind === "grass") {
      // 草の筆あと
      const r = makeRng(5);
      g.lineCap = "round";
      for (let i = 0; i < 900; i++) {
        const x = r() * S, y = r() * S, l = 4 + r() * 8;
        g.strokeStyle = r() < 0.5 ? "rgba(255,255,220,.13)" : "rgba(20,60,20,.13)";
        g.lineWidth = 1 + r();
        for (const ox of [0, S, -S]) for (const oy of [0, S, -S]) {
          if (x + ox < -10 || x + ox > S + 10 || y + oy < -10 || y + oy > S + 10) continue;
          g.beginPath();
          g.moveTo(x + ox, y + oy);
          g.lineTo(x + ox + (r() - 0.5) * 3, y + oy - l);
          g.stroke();
        }
      }
    }
    return tex(c, { srgb: false });
  });

function noiseOver(g, w, h, amt, seed, cells = 16) {
  const S = 256;
  const n = tileFbm(S, cells, 5, seed);
  const im = g.getImageData(0, 0, w, h);
  const d = im.data;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = 1 + (n[(y % S) * S + (x % S)] - 0.5) * amt;
      const i = (y * w + x) * 4;
      d[i] *= v;
      d[i + 1] *= v;
      d[i + 2] *= v;
    }
  g.putImageData(im, 0, 0);
}
const css = (h) => "#" + new THREE.Color(h).getHexString();
const rgba = (h, a) => {
  const c = new THREE.Color(h);
  const s = c.getHex();
  return `rgba(${(s >> 16) & 255},${(s >> 8) & 255},${s & 255},${a})`;
};

// 道路の模様。横0〜1が道幅、縦1回分が約20m
export function roadTex(kind, o = {}) {
  return memo("road" + kind + JSON.stringify(o), () => {
    const W = 512, H = 512;
    const [c, g] = canvas(W, H);
    const r = makeRng(77 + kind.length * 7);
    const R = roads[kind] ?? roads.asphalt;
    R(g, W, H, r, o);
    return tex(c);
  });
}
const roads = {
  asphalt(g, W, H, r, o) {
    g.fillStyle = css(o.base ?? 0x6b6f7d);
    g.fillRect(0, 0, W, H);
    noiseOver(g, W, H, 0.12, 3, 24);
    // 小石のつぶ
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.09)";
      const s = 1 + r() * 1.6;
      g.fillRect(r() * W, r() * H, s, s);
    }
    // タイヤのあと
    const gr = g.createLinearGradient(0, 0, W, 0);
    for (const [p, a] of [[0, 0.0], [0.2, 0.0], [0.3, 0.13], [0.4, 0.03], [0.5, 0], [0.6, 0.03], [0.7, 0.13], [0.8, 0], [1, 0]]) gr.addColorStop(p, `rgba(10,10,25,${a})`);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    lines(g, W, H, o);
  },
  // 板張り（横向きの板）
  wood(g, W, H, r, o) {
    const base = o.base ?? 0xb07b4a;
    const n = 14, ph = H / n;
    for (let i = 0; i < n; i++) {
      const c = new THREE.Color(base);
      const k = 0.82 + r() * 0.32;
      c.multiplyScalar(k);
      g.fillStyle = "#" + c.getHexString();
      g.fillRect(0, i * ph, W, ph);
      // 木目
      for (let j = 0; j < 14; j++) {
        g.strokeStyle = `rgba(60,28,10,${0.06 + r() * 0.12})`;
        g.lineWidth = 0.8 + r() * 1.4;
        const y = i * ph + r() * ph;
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= W; x += 32) g.lineTo(x, clamp(y + Math.sin(x * 0.02 + j) * 2.2, i * ph + 1, i * ph + ph - 2));
        g.stroke();
      }
      g.fillStyle = "rgba(30,12,4,.55)";
      g.fillRect(0, i * ph, W, 3);
      g.fillStyle = "rgba(255,235,200,.20)";
      g.fillRect(0, i * ph + 3, W, 2);
      // 釘
      for (const x of [0.06, 0.34, 0.66, 0.94]) {
        g.fillStyle = "rgba(40,24,18,.7)";
        g.beginPath();
        g.arc(x * W, i * ph + ph / 2, 3.2, 0, TAU);
        g.fill();
      }
    }
    if (o.lines) lines(g, W, H, o);
  },
  // 石だたみ
  stone(g, W, H, r, o) {
    const base = o.base ?? 0x9a93a0;
    g.fillStyle = css(o.gap ?? 0x4d4757);
    g.fillRect(0, 0, W, H);
    const rows = 12, rh = H / rows;
    for (let i = 0; i < rows; i++) {
      const n = 8, off = i % 2 ? 0.5 : 0;
      for (let j = -1; j < n; j++) {
        const w = W / n;
        const x = (j + off) * w, y = i * rh;
        const c = new THREE.Color(base).multiplyScalar(0.78 + ((Math.sin(i * 12.9 + ((j + n) % n) * 78.2) * 43758.5) % 1) * 0.0 + r() * 0.36);
        g.fillStyle = "#" + c.getHexString();
        rr(g, x + 3, y + 3, w - 6, rh - 6, 9);
        g.fill();
        g.strokeStyle = "rgba(255,255,255,.16)";
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(x + 10, y + 5);
        g.lineTo(x + w - 10, y + 5);
        g.stroke();
      }
    }
    noiseOver(g, W, H, 0.3, 9, 16);
    if (o.lines) lines(g, W, H, o);
  },
  // 土の道
  dirt(g, W, H, r, o) {
    g.fillStyle = css(o.base ?? 0xb98a55);
    g.fillRect(0, 0, W, H);
    noiseOver(g, W, H, 0.55, 21, 12);
    const gr = g.createLinearGradient(0, 0, W, 0);
    for (const [p, a] of [[0, 0.0], [0.18, 0.02], [0.3, 0.2], [0.42, 0.02], [0.58, 0.02], [0.7, 0.2], [0.82, 0.02], [1, 0]]) gr.addColorStop(p, `rgba(70,38,12,${a})`);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(255,240,210,.32)" : "rgba(70,40,18,.3)";
      g.beginPath();
      g.ellipse(r() * W, r() * H, 1.5 + r() * 4, 1 + r() * 2.6, r() * 3, 0, TAU);
      g.fill();
    }
  },
  // 砂の近道
  sand(g, W, H, r, o) {
    g.fillStyle = css(o.base ?? 0xe6c98c);
    g.fillRect(0, 0, W, H);
    noiseOver(g, W, H, 0.4, 25, 14);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = i % 2 ? "rgba(255,250,225,.35)" : "rgba(140,96,40,.22)";
      g.lineWidth = 4 + r() * 5;
      const y = r() * H, p = r() * 6;
      g.beginPath();
      for (let x = 0; x <= W; x += 16) x ? g.lineTo(x, y + Math.sin(x * 0.03 + p) * 8) : g.moveTo(x, y + Math.sin(p) * 8);
      g.stroke();
    }
  },
  grass(g, W, H, r, o) {
    g.fillStyle = css(o.base ?? 0x7fb84a);
    g.fillRect(0, 0, W, H);
    noiseOver(g, W, H, 0.5, 27, 14);
    const gr = g.createLinearGradient(0, 0, W, 0);
    for (const [p, a] of [[0, 0], [0.2, 0.05], [0.32, 0.4], [0.42, 0.08], [0.58, 0.08], [0.68, 0.4], [0.8, 0.05], [1, 0]]) gr.addColorStop(p, `rgba(150,105,52,${a})`);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
  },
  // 氷
  ice(g, W, H, r, o) {
    const gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, "#d9f4ff");
    gr.addColorStop(0.5, "#8fd3f4");
    gr.addColorStop(1, "#d9f4ff");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    noiseOver(g, W, H, 0.22, 33, 8);
    for (let i = 0; i < 16; i++) {
      let x = r() * W, y = r() * H, a = r() * TAU;
      g.strokeStyle = `rgba(255,255,255,${0.35 + r() * 0.45})`;
      g.lineWidth = 1 + r() * 2.2;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) {
        a += (r() - 0.5) * 1.2;
        x += Math.cos(a) * 20;
        y += Math.sin(a) * 20;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    for (let i = 0; i < 60; i++) {
      g.fillStyle = "rgba(255,255,255,.28)";
      g.beginPath();
      g.arc(r() * W, r() * H, 1 + r() * 4, 0, TAU);
      g.fill();
    }
    // 道の端が分かるように、青と白の線
    for (const s of [0, 1]) {
      const x = (v) => (s ? W - v : v);
      for (const [a, b, c] of [[0, 0.05, "#f6fcff"], [0.014, 0.034, "#2c86d6"]]) {
        g.fillStyle = c;
        g.fillRect(Math.min(x(a * W), x(b * W)), 0, (b - a) * W, H);
      }
    }
  },
  // 雪の道
  snow(g, W, H, r) {
    g.fillStyle = "#e9f3fb";
    g.fillRect(0, 0, W, H);
    noiseOver(g, W, H, 0.12, 41, 12);
    const gr = g.createLinearGradient(0, 0, W, 0);
    for (const [p, a] of [[0, 0], [0.2, 0.03], [0.3, 0.3], [0.4, 0.05], [0.6, 0.05], [0.7, 0.3], [0.8, 0.03], [1, 0]]) gr.addColorStop(p, `rgba(120,160,205,${a})`);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = "rgba(140,175,215,.25)";
      g.fillRect((r() < 0.5 ? 0.27 : 0.67) * W + r() * 34, r() * H, 18, 5);
    }
  },
  // 畳と板の間
  tatami(g, W, H, r) {
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        const X = (x * W) / 2, Y = (y * H) / 2;
        g.fillStyle = (x + y) % 2 ? "#a9ad62" : "#b6b86c";
        g.fillRect(X, Y, W / 2, H / 2);
        g.strokeStyle = "rgba(80,86,34,.22)";
        g.lineWidth = 1.4;
        const vert = (x + y) % 2;
        for (let i = 0; i < W / 2; i += 5) {
          g.beginPath();
          if (vert) {
            g.moveTo(X + i, Y);
            g.lineTo(X + i, Y + H / 2);
          } else {
            g.moveTo(X, Y + i);
            g.lineTo(X + W / 2, Y + i);
          }
          g.stroke();
        }
        // へり
        g.fillStyle = "#243f63";
        if (vert) {
          g.fillRect(X, Y, 17, H / 2);
          g.fillRect(X + W / 2 - 17, Y, 17, H / 2);
        } else {
          g.fillRect(X, Y, W / 2, 17);
          g.fillRect(X, Y + H / 2 - 17, W / 2, 17);
        }
        g.fillStyle = "#e0b64a";
        for (let i = 8; i < W / 2; i += 26) {
          for (const e of [6, W / 2 - 11]) {
            if (vert) g.fillRect(X + e, Y + i, 5, 9);
            else g.fillRect(X + i, Y + e, 9, 5);
          }
        }
      }
    noiseOver(g, W, H, 0.22, 55, 16);
  },
  // 城の板の間（縦長の板）
  floor(g, W, H, r, o) {
    const n = 8, pw = W / n;
    for (let i = 0; i < n; i++) {
      let y = -r() * H * 0.5;
      const c = new THREE.Color(o.base ?? 0x7c4a2a).multiplyScalar(0.8 + r() * 0.4);
      g.fillStyle = "#" + c.getHexString();
      g.fillRect(i * pw, 0, pw, H);
      for (let j = 0; j < 9; j++) {
        g.strokeStyle = `rgba(30,12,4,${0.08 + r() * 0.12})`;
        g.lineWidth = 1 + r() * 1.5;
        const x = i * pw + r() * pw;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, H);
        g.stroke();
      }
      g.fillStyle = "rgba(20,8,2,.65)";
      g.fillRect(i * pw, 0, 3, H);
      g.fillStyle = "rgba(255,220,170,.16)";
      g.fillRect(i * pw + 3, 0, 2, H);
      y = r() * H;
      g.fillStyle = "rgba(20,8,2,.6)";
      g.fillRect(i * pw, y, pw, 3);
    }
  },
  // 海の底の砂と貝
  shell(g, W, H, r, o) {
    g.fillStyle = css(o.base ?? 0xe8d6a8);
    g.fillRect(0, 0, W, H);
    noiseOver(g, W, H, 0.2, 63, 10);
    // さざ波もよう
    for (let y = 0; y < 16; y++) {
      g.strokeStyle = y % 2 ? "rgba(255,255,255,.30)" : "rgba(150,110,60,.20)";
      g.lineWidth = 5;
      g.beginPath();
      for (let x = 0; x <= W; x += 8) {
        const yy = (y + 0.5) * (H / 16) + Math.sin((x / W) * TAU * 3 + y * 0.0) * 7;
        x ? g.lineTo(x, yy) : g.moveTo(x, yy);
      }
      g.stroke();
    }
    const cols = ["#ff9fb0", "#ffd0a0", "#ffffff", "#c6a4ff", "#8fe3df"];
    for (let i = 0; i < 26; i++) {
      const x = 20 + r() * (W - 40), y = 20 + r() * (H - 40), s = 5 + r() * 7;
      g.fillStyle = r.pick(cols);
      g.beginPath();
      g.arc(x, y, s, Math.PI, 0);
      g.lineTo(x, y + s * 0.8);
      g.closePath();
      g.fill();
    }
  },
  // 雲の上の道（半分すけた光の帯）
  cloud(g, W, H, r) {
    const gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, "#f3d9ff");
    gr.addColorStop(0.25, "#c9d8ff");
    gr.addColorStop(0.5, "#b4e6ff");
    gr.addColorStop(0.75, "#c9d8ff");
    gr.addColorStop(1, "#f3d9ff");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
    noiseOver(g, W, H, 0.12, 71, 8);
    // 青海波
    const R = W / 8;
    g.lineWidth = 3;
    for (let row = 0; row < 18; row++)
      for (let k = -1; k < 9; k++) {
        const x = (k + (row % 2) * 0.5) * R, y = (row * R) / 2;
        for (const q of [0.48, 0.34, 0.2]) {
          g.strokeStyle = `rgba(255,255,255,${0.62 - q * 0.6})`;
          g.beginPath();
          g.arc(x, y, R * q, Math.PI, 0);
          g.stroke();
        }
      }
  },
  // 土手や農道のアスファルト（白線なし）
  farm(g, W, H, r, o) {
    roads.asphalt(g, W, H, r, { base: 0x8a8578, noline: true });
    for (let i = 0; i < 40; i++) {
      g.fillStyle = "rgba(120,140,70,.25)";
      g.beginPath();
      g.ellipse(r() < 0.5 ? r() * 40 : W - r() * 40, r() * H, 6 + r() * 14, 8 + r() * 18, 0, 0, TAU);
      g.fill();
    }
  },
};
function lines(g, W, H, o) {
  if (o.noline) return;
  const side = o.side ?? "rgba(255,255,255,.92)";
  g.fillStyle = side;
  g.fillRect(12, 0, 9, H);
  g.fillRect(W - 21, 0, 9, H);
  if (o.center !== null) {
    g.fillStyle = o.center ?? "rgba(255,255,255,.82)";
    g.fillRect(W / 2 - 5, H * 0.1, 10, H * 0.3);
    g.fillRect(W / 2 - 5, H * 0.6, 10, H * 0.3);
  }
  // かすれ
  const r = makeRng(9);
  g.fillStyle = o.scuff ?? "rgba(100,104,118,.55)";
  for (let i = 0; i < 160; i++) {
    const x = r.pick([12, W - 21, W / 2 - 5]) + r() * 9;
    g.fillRect(x, r() * H, 1 + r() * 3, 1 + r() * 5);
  }
}

export function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// 縁石のしましま
export const curbTex = (a, b) =>
  memo(`curb${a}${b}`, () => {
    const [c, g] = canvas(32, 128);
    g.fillStyle = css(a);
    g.fillRect(0, 0, 32, 128);
    g.fillStyle = css(b);
    g.fillRect(0, 0, 32, 64);
    g.fillStyle = "rgba(0,0,0,.18)";
    g.fillRect(0, 0, 32, 2);
    g.fillRect(0, 64, 32, 2);
    return tex(c);
  });

// 粒子のシート（4×4）
export const P = {
  soft: 0, spark: 1, puff: 2, ring: 3, flame: 4, petal: 5, snow: 6, bubble: 7,
  candy: 8, drop: 9, star: 10, line: 11, leaf: 12, square: 13, note: 14, flash: 15,
};
export const particleTex = () =>
  memo("ptex", () => {
    const S = 128, N = 4;
    const [c, g] = canvas(S * N, S * N);
    const cell = (i, f) => {
      g.save();
      g.beginPath();
      g.rect((i % N) * S, Math.floor(i / N) * S, S, S);
      g.clip();
      g.translate((i % N) * S + S / 2, Math.floor(i / N) * S + S / 2);
      f();
      g.restore();
    };
    const rad = (r0, r1, stops) => {
      const gr = g.createRadialGradient(0, 0, r0, 0, 0, r1);
      for (const [p, a] of stops) gr.addColorStop(p, `rgba(255,255,255,${a})`);
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, r1, 0, TAU);
      g.fill();
    };
    cell(P.soft, () => rad(0, 60, [[0, 1], [0.25, 0.75], [0.6, 0.2], [1, 0]]));
    cell(P.spark, () => {
      rad(0, 30, [[0, 1], [0.4, 0.7], [1, 0]]);
      g.fillStyle = "rgba(255,255,255,.95)";
      for (let k = 0; k < 4; k++) {
        g.rotate(TAU / 4);
        g.beginPath();
        g.moveTo(-6, 0);
        g.quadraticCurveTo(0, -6, 0, -58);
        g.quadraticCurveTo(0, -6, 6, 0);
        g.fill();
      }
    });
    cell(P.puff, () => {
      const r = makeRng(3);
      for (let i = 0; i < 16; i++) {
        const a = r() * TAU, d = r() * 26, R = 18 + r() * 14;
        g.save();
        g.translate(Math.cos(a) * d, Math.sin(a) * d);
        rad(0, R, [[0, 0.55], [0.7, 0.42], [1, 0]]);
        g.restore();
      }
    });
    cell(P.ring, () => {
      g.lineWidth = 9;
      g.strokeStyle = "#fff";
      g.beginPath();
      g.arc(0, 0, 50, 0, TAU);
      g.stroke();
      rad(38, 58, [[0, 0], [0.6, 0.35], [1, 0]]);
    });
    cell(P.flame, () => {
      const gr = g.createRadialGradient(0, 20, 2, 0, 8, 54);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.5, "rgba(255,255,255,.7)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(0, -56);
      g.bezierCurveTo(16, -26, 42, -2, 34, 28);
      g.bezierCurveTo(26, 58, -26, 58, -34, 28);
      g.bezierCurveTo(-42, -2, -16, -26, 0, -56);
      g.fill();
    });
    cell(P.petal, () => {
      g.fillStyle = "#fff";
      g.beginPath();
      g.moveTo(0, 46);
      g.bezierCurveTo(40, 16, 32, -30, 8, -46);
      g.lineTo(0, -34);
      g.lineTo(-8, -46);
      g.bezierCurveTo(-32, -30, -40, 16, 0, 46);
      g.fill();
    });
    cell(P.snow, () => {
      g.strokeStyle = "#fff";
      g.lineWidth = 7;
      g.lineCap = "round";
      for (let k = 0; k < 6; k++) {
        g.rotate(TAU / 6);
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -48);
        g.moveTo(0, -28);
        g.lineTo(12, -40);
        g.moveTo(0, -28);
        g.lineTo(-12, -40);
        g.stroke();
      }
    });
    cell(P.bubble, () => {
      rad(30, 52, [[0, 0.02], [0.75, 0.32], [0.92, 0.95], [1, 0]]);
      g.fillStyle = "rgba(255,255,255,.95)";
      g.beginPath();
      g.ellipse(-18, -20, 11, 7, -0.7, 0, TAU);
      g.fill();
    });
    cell(P.candy, () => {
      g.fillStyle = "#fff";
      g.beginPath();
      for (let k = 0; k <= 72; k++) {
        const a = (k / 72) * TAU, R = 40 + Math.cos(a * 9) * 9;
        g.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      }
      g.fill();
    });
    cell(P.drop, () => {
      g.fillStyle = "#fff";
      g.beginPath();
      g.moveTo(0, -50);
      g.bezierCurveTo(14, -18, 32, 4, 30, 22);
      g.arc(0, 20, 30, 0, Math.PI);
      g.bezierCurveTo(-32, 4, -14, -18, 0, -50);
      g.fill();
    });
    cell(P.star, () => {
      g.fillStyle = "#fff";
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * TAU - Math.PI / 2, R = k % 2 ? 24 : 52;
        g.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      }
      g.fill();
    });
    cell(P.line, () => {
      const gr = g.createLinearGradient(0, -60, 0, 60);
      gr.addColorStop(0, "rgba(255,255,255,0)");
      gr.addColorStop(0.5, "rgba(255,255,255,1)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(-5, -60, 10, 120);
    });
    cell(P.leaf, () => {
      // もみじ
      g.fillStyle = "#fff";
      g.beginPath();
      const tips = 7;
      for (let k = 0; k < tips; k++) {
        const a = -Math.PI / 2 + (k - 3) * 0.72;
        const R = [30, 42, 50, 54, 50, 42, 30][k];
        const b = a - 0.36, d = a + 0.36;
        g.lineTo(Math.cos(b) * 16, Math.sin(b) * 16);
        g.lineTo(Math.cos(a - 0.12) * R * 0.66, Math.sin(a - 0.12) * R * 0.66);
        g.lineTo(Math.cos(a) * R, Math.sin(a) * R);
        g.lineTo(Math.cos(a + 0.12) * R * 0.66, Math.sin(a + 0.12) * R * 0.66);
        if (k === tips - 1) g.lineTo(Math.cos(d) * 16, Math.sin(d) * 16);
      }
      g.closePath();
      g.fill();
      g.fillRect(-3, 8, 6, 46);
    });
    cell(P.square, () => {
      g.fillStyle = "#fff";
      g.fillRect(-40, -26, 80, 52);
    });
    cell(P.note, () => {
      g.fillStyle = "#fff";
      g.beginPath();
      g.ellipse(-14, 34, 18, 13, -0.4, 0, TAU);
      g.fill();
      g.fillRect(-1, -46, 7, 80);
      g.beginPath();
      g.moveTo(3, -46);
      g.quadraticCurveTo(38, -34, 26, 2);
      g.quadraticCurveTo(26, -18, 3, -22);
      g.fill();
    });
    cell(P.flash, () => {
      rad(0, 34, [[0, 1], [0.5, 0.8], [1, 0]]);
      g.fillStyle = "rgba(255,255,255,.9)";
      const r = makeRng(8);
      for (let k = 0; k < 14; k++) {
        g.save();
        g.rotate((k / 14) * TAU + r() * 0.2);
        g.beginPath();
        g.moveTo(-4, -12);
        g.lineTo(0, -34 - r() * 28);
        g.lineTo(4, -12);
        g.fill();
        g.restore();
      }
    });
    return tex(c, { repeat: false, aniso: 1 });
  });

export const FONT_D = '"WK Display","Dela Gothic One","Hiragino Kaku Gothic StdN","Hiragino Sans","Noto Sans JP",sans-serif';
export const FONT_B = '"WK Body","M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif';

// 文字の入った看板、のぼり、横断幕
export function signTex(text, { w = 512, h = 128, bg = "#e5352b", fg = "#ffffff", stroke = null, vertical = false, border = null, size = null, pattern = null, pc = "rgba(255,255,255,.16)" } = {}) {
  return memo("sign" + text + [w, h, bg, fg, stroke, vertical, border, size, pattern, pc].join(), () => {
    const [c, g] = canvas(w, h);
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    if (pattern) drawPattern(g, w, h, pattern, pc);
    if (border) {
      g.strokeStyle = border;
      g.lineWidth = Math.min(w, h) * 0.08;
      g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
    }
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const chars = Array.from(text);
    const fit = vertical ? Math.min(w * 0.78, (h * 0.92) / chars.length) : Math.min(h * 0.72, (w * 0.92) / chars.length);
    const s = size ?? fit;
    g.font = `${s}px ${FONT_D}`;
    g.lineJoin = "round";
    const put = (t, x, y) => {
      if (stroke) {
        g.strokeStyle = stroke;
        g.lineWidth = s * 0.18;
        g.strokeText(t, x, y);
      }
      g.fillText(t, x, y);
    };
    if (vertical) chars.forEach((ch, i) => put(ch === "ー" ? "｜" : ch, w / 2, h / 2 + (i - (chars.length - 1) / 2) * s * 1.02 + s * 0.04));
    else put(text, w / 2, h / 2 + s * 0.05);
    return tex(c, { repeat: false });
  });
}

// 和柄
export function drawPattern(g, w, h, kind, color, s = 32) {
  g.save();
  g.fillStyle = g.strokeStyle = color;
  if (kind === "check") {
    for (let y = 0; y * s < h; y++) for (let x = 0; x * s < w; x++) if ((x + y) % 2) g.fillRect(x * s, y * s, s, s);
  } else if (kind === "wave") {
    g.lineWidth = Math.max(1.5, s * 0.07);
    for (let row = 0; row * s * 0.5 < h + s; row++)
      for (let k = -1; k * s < w + s; k++) {
        const x = (k + (row % 2) * 0.5) * s, y = row * s * 0.5;
        for (const q of [0.48, 0.32, 0.16]) {
          g.beginPath();
          g.arc(x, y, s * q, Math.PI, 0);
          g.stroke();
        }
      }
  } else if (kind === "stripe") {
    for (let x = 0; x < w; x += s) g.fillRect(x, 0, s / 2, h);
  } else if (kind === "asanoha") {
    g.lineWidth = Math.max(1.2, s * 0.05);
    const a = s, hh = a * 0.866;
    for (let row = -1; row * hh < h + hh; row++)
      for (let k = -1; k * a < w + a; k++) {
        const x = k * a + (row % 2 ? a / 2 : 0), y = row * hh;
        for (const [dx, dy] of [[a, 0], [a / 2, hh], [-a / 2, hh]]) {
          const mx = x + dx / 2, my = y + dy / 2;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + dx, y + dy);
          g.stroke();
          void mx;
          void my;
        }
        for (const up of [1, -1]) {
          const cx = x + a / 2, cy = y + (up * hh) / 3;
          g.beginPath();
          g.moveTo(cx, cy);
          g.lineTo(x, y);
          g.moveTo(cx, cy);
          g.lineTo(x + a, y);
          g.moveTo(cx, cy);
          g.lineTo(x + a / 2, y + up * hh);
          g.stroke();
        }
      }
  } else if (kind === "dots") {
    for (let y = 0; y * s < h + s; y++)
      for (let x = 0; x * s < w + s; x++) {
        g.beginPath();
        g.arc(x * s + (y % 2 ? s / 2 : 0), y * s, s * 0.2, 0, TAU);
        g.fill();
      }
  }
  g.restore();
}

export const patternTex = (kind, bg, fg, s = 32, size = 256) =>
  memo(`pat${kind}${bg}${fg}${s}${size}`, () => {
    const [c, g] = canvas(size, size);
    g.fillStyle = css(bg);
    g.fillRect(0, 0, size, size);
    drawPattern(g, size, size, kind, rgba(fg, 1), s);
    return tex(c);
  });

// ぼんやりした丸（影や光だまり用）
export const softTex = () =>
  memo("soft", () => {
    const [c, g] = canvas(128, 128);
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.45, "rgba(255,255,255,.62)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return tex(c, { repeat: false, aniso: 1 });
  });

// 夜の窓あかり
export const windowTex = (seed = 1, lit = 0.6) =>
  memo("win" + seed + lit, () => {
    const [c, g] = canvas(128, 256);
    const r = makeRng(seed);
    g.fillStyle = "#1a1a34";
    g.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 4; x++) {
        g.fillStyle = r() < lit ? r.pick(["#ffd98a", "#ffc061", "#fff0c4", "#a7e0ff"]) : "#262a4e";
        g.fillRect(x * 32 + 6, y * 32 + 7, 20, 18);
      }
    return tex(c);
  });
