// 音のすべて。曲は読みこみ中にまとめて作り、効果音は計算で波形を作る
import { SONGS, JINGLES } from "./songs.js";
import { clamp, damp } from "./util.js";

const SR = 32000;
const TAU = Math.PI * 2;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
let seed = 1;
const nz = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed / 2147483647) * 2 - 1;
};
// 波形を1サンプルずつ作る
function wave(dur, f, { fade = 0.01 } = {}) {
  const n = Math.floor(dur * SR), a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = f(i / SR, i);
  const m = Math.min(n, Math.floor(fade * SR));
  for (let i = 0; i < m; i++) a[n - 1 - i] *= i / m;
  return a;
}
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
const lp = (k) => {
  let y = 0;
  return (x, kk = k) => (y += (x - y) * kk);
};
const hp = (k) => {
  const f = lp(k);
  return (x) => x - f(x);
};
// 共鳴フィルター
function reso() {
  let l = 0, b = 0;
  return (x, freq, q) => {
    const f = 2 * Math.sin((Math.PI * Math.min(freq, SR * 0.22)) / SR);
    l += f * b;
    const h = x - l - q * b;
    b += f * h;
    return { l, b, h };
  };
}
const sq = (p) => (p % 1 < 0.5 ? 1 : -1);
const sw = (p) => 2 * (p % 1) - 1;
const tri = (p) => 1 - 4 * Math.abs((p % 1) - 0.5);
const sin = (p) => Math.sin(p * TAU);
// 弦をはじいた音
function pluck(f, dur, bright, damping, bachi = 0) {
  const N = Math.max(2, Math.round(SR / f)), b = new Float32Array(N), l = lp(bright);
  for (let i = 0; i < N; i++) b[i] = l(nz());
  let j = 0, last = 0;
  const noise = lp(0.5);
  return wave(dur, (t) => {
    const x = b[j], k = (j + 1) % N;
    b[j] = (x * 0.5 + b[k] * 0.5) * damping;
    j = k;
    const y = x * 0.85 + (x - last) * 0.6;
    last = x;
    return y + (bachi && t < 0.03 ? noise(nz()) * bachi * (1 - t / 0.03) : 0);
  }, { fade: 0.05 });
}

// 発振器の音を計算で作る。types: [種類, 倍率, ずれ（セント）, 大きさ]
const SINE = Float32Array.from({ length: 2049 }, (_, i) => Math.sin((i / 2048) * TAU));
function tone(n, d, o) {
  const f = mtof(n), a = o.a ?? 0.01, r = o.r ?? 0.06, end = Math.max(d, a + 0.01);
  const len = Math.ceil((end + r + 0.02) * SR), y = new Float32Array(len), K = 32, nb = Math.ceil(len / K), pm = new Float32Array(nb);
  for (let b = 0; b < nb; b++) {
    const t = (b * K) / SR, bt = o.bt ?? 0.05;
    let c = 0;
    if (o.vib && d > 0.18 && t > 0.12) c += o.vib * Math.min(1, (t - 0.12) / 0.2) * Math.sin(t * TAU * (o.vr ?? 5.6));
    if (o.bend && t < bt) c += o.bend * 100 * (1 - t / bt);
    pm[b] = c ? Math.pow(2, c / 1200) : 1;
  }
  for (const [type, mul, det, vol] of o.w) {
    const inc0 = (f * mul * Math.pow(2, det / 1200)) / SR;
    if (inc0 > 0.42) continue;
    let p = 0, i = 0;
    for (let b = 0; b < nb; b++) {
      const inc = inc0 * pm[b], e = Math.min(len, i + K);
      if (type === "sine") for (; i < e; i++) {
        const q = p * 2048, j = q | 0;
        y[i] += (SINE[j] + (SINE[j + 1] - SINE[j]) * (q - j)) * vol;
        if ((p += inc) >= 1) p -= 1;
      }
      else if (type === "triangle") for (; i < e; i++) {
        y[i] += (p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4) * vol;
        if ((p += inc) >= 1) p -= 1;
      }
      else {
        // 角をなめらかにして、耳ざわりな折り返しの音をへらす
        const saw = type === "sawtooth";
        for (; i < e; i++) {
          let v = saw ? 2 * p - 1 : p < 0.5 ? 1 : -1, t = 0;
          if (p < inc) t = p / inc, t = t + t - t * t - 1;
          else if (p > 1 - inc) t = (p - 1) / inc, t = t * t + t + t + 1;
          v += saw ? -t : t;
          if (!saw) {
            let q = p + 0.5;
            if (q >= 1) q -= 1;
            if (q < inc) q /= inc, v -= q + q - q * q - 1;
            else if (q > 1 - inc) q = (q - 1) / inc, v -= q * q + q + q + 1;
          }
          y[i] += v * vol;
          if ((p += inc) >= 1) p -= 1;
        }
      }
    }
  }
  if (o.fc) {
    const top = Math.min(SR * 0.45, o.fc), k = Math.pow(10, -(o.q ?? 1) / 20), fd = o.fd ?? 0.08, fa = o.fa ?? 0;
    let c1 = 0, c2 = 0, i = 0;
    for (let b = 0; b < nb; b++) {
      const t = (b * K) / SR, fr = o.fe ? top + top * (o.fe - 1) * Math.exp(-Math.max(0, t - fa) / fd) : top;
      const g = Math.tan((Math.PI * Math.min(fr, SR * 0.45)) / SR), a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2, e = Math.min(len, i + K);
      for (; i < e; i++) {
        const v3 = y[i] - c2, v1 = a1 * c1 + a2 * v3, v2 = c2 + a2 * c1 + a3 * v3;
        c1 = 2 * v1 - c1;
        c2 = 2 * v2 - c2;
        y[i] = v2;
      }
    }
  }
  const na = Math.max(1, Math.round(a * SR)), ne = Math.round(end * SR), rk = Math.exp(-3 / (r * SR)), su = o.sus ?? 0, dk = o.dec ? Math.exp(-1 / (o.dec * SR)) : 1;
  let g = 0;
  for (let i = 0; i < len; i++) {
    if (i < na) g = i / na;
    else if (i < ne) g = o.dec ? su + (g - su) * dk : 1;
    else g *= rk;
    y[i] *= g;
  }
  for (let i = 0, m = Math.min(len, 160); i < m; i++) y[len - 1 - i] *= i / m;
  return y;
}
// 部屋のひびき。x に響きの元、戻り値は左右
function reverb(x, out, k) {
  for (const [c, sp] of [[0, 0], [1, 17]]) {
    const D = [811, 863, 927, 984].map((v) => new Float32Array(v + sp)), A = [403, 163].map((v) => new Float32Array(v + sp)), y = out[c];
    const [d0, d1, d2, d3] = D, [a0, a1] = A;
    let j0 = 0, j1 = 0, j2 = 0, j3 = 0, f0 = 0, f1 = 0, f2 = 0, f3 = 0, i0 = 0, i1 = 0;
    for (let i = 0; i < x.length; i++) {
      const s = x[i];
      let q = d0[j0], w = q;
      f0 = q * 0.72 + f0 * 0.28;
      d0[j0] = s + f0 * 0.8;
      if (++j0 === d0.length) j0 = 0;
      q = d1[j1], w += q;
      f1 = q * 0.72 + f1 * 0.28;
      d1[j1] = s + f1 * 0.8;
      if (++j1 === d1.length) j1 = 0;
      q = d2[j2], w += q;
      f2 = q * 0.72 + f2 * 0.28;
      d2[j2] = s + f2 * 0.8;
      if (++j2 === d2.length) j2 = 0;
      q = d3[j3], w += q;
      f3 = q * 0.72 + f3 * 0.28;
      d3[j3] = s + f3 * 0.8;
      if (++j3 === d3.length) j3 = 0;
      q = a0[i0];
      let z = q - w * 0.5;
      a0[i0] = w + z * 0.5;
      if (++i0 === a0.length) i0 = 0;
      q = a1[i1];
      const u = q - z * 0.5;
      a1[i1] = z + u * 0.5;
      if (++i1 === a1.length) i1 = 0;
      y[i] += u * k;
    }
  }
}

const DR = {
  k: () => { let p = 0; return wave(0.28, (t) => ((p += (44 + 150 * Math.exp(-t * 42)) / SR), sin(p) * Math.exp(-t * 11) * 1.05 + (t < 0.004 ? nz() * 0.4 : 0))); },
  s: () => { let p = 0; const h = hp(0.25); return wave(0.22, (t) => ((p += (185 + 60 * Math.exp(-t * 50)) / SR), sin(p) * Math.exp(-t * 24) * 0.55 + h(nz()) * Math.exp(-t * 17) * 0.75)); },
  h: () => { const h = hp(0.72); return wave(0.05, (t) => h(nz()) * Math.exp(-t * 85) * 0.5); },
  o: () => { const h = hp(0.66); return wave(0.24, (t) => h(nz()) * Math.exp(-t * 15) * 0.42); },
  p: () => { const r = reso(); return wave(0.24, (t) => r(nz(), 1500, 0.55).b * (t < 0.03 ? (Math.floor(t * 100) % 1.0 === 0 ? 1 : 1) * Math.abs(Math.sin(t * 320)) : Math.exp(-(t - 0.03) * 17)) * 1.2); },
  j: () => { const h = hp(0.8); return wave(0.07, (t) => h(nz()) * (t < 0.012 ? t / 0.012 : Math.exp(-(t - 0.012) * 60)) * 0.24); },
  z: () => { const h = hp(0.5); return wave(1.5, (t) => (h(nz()) * 0.5 + sin(t * 3271 + sin(t * 1873)) * 0.08) * Math.exp(-t * 3) * 0.6); },
  // 大太鼓、締太鼓、鉦、拍子木
  t: () => { let p = 0; const l = lp(0.16); return wave(0.55, (t) => ((p += (74 + 62 * Math.exp(-t * 26)) / SR), sin(p) * Math.exp(-t * 7.5) * 0.95 + sin(p * 1.59) * Math.exp(-t * 15) * 0.32 + l(nz()) * Math.exp(-t * 55) * 1.1)); },
  m: () => { let p = 0; const r = reso(); return wave(0.16, (t) => ((p += (372 + 90 * Math.exp(-t * 60)) / SR), sin(p) * Math.exp(-t * 34) * 0.55 + r(nz(), 2300, 0.5).b * Math.exp(-t * 60) * 0.65)); },
  c: () => wave(0.2, (t) => (sin(t * 2110) * 0.5 + sin(t * 3180) * 0.42 + sin(t * 4720) * 0.3 + sin(t * 5930) * 0.22) * Math.exp(-t * 24) * 0.42),
  w: () => wave(0.1, (t) => (sin(t * 1780) + sin(t * 2660) * 0.7) * Math.exp(-t * 62) * 0.75),
  // かけ声
  y: () => { const a = reso(), b = reso(), c = reso(); return wave(0.3, (t) => {
    let x = 0;
    for (let v = 0; v < 5; v++) x += sw(t * (196 + v * 27 + 40 * Math.sin(Math.min(1, t * 8) * 1.6)) + v * 0.31);
    x = x * 0.2 + nz() * 0.18;
    const k = Math.min(1, t * 6), e = env(t, 0.02, 0.11);
    return (a(x, 520 + 60 * k, 0.24).b * 1.0 + b(x, 1500 + 420 * k, 0.2).b * 0.62 + c(x, 2700, 0.25).b * 0.25) * e * 0.8;
  }); },
};
const DV = { k: 0.92, s: 0.62, h: 0.3, o: 0.3, p: 0.6, j: 0.5, z: 0.55, t: 0.85, m: 0.5, c: 0.28, w: 0.6, y: 0.62 };
const PAN = { h: 0.25, o: 0.25, m: -0.3, c: 0.4, j: -0.35, w: 0.3, y: -0.15 };

const CH = { "": [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10] };
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function chord(s) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(s);
  return { root: (NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + 12) % 12, iv: CH[m[3]] ?? CH[""] };
}
const SC = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10] };
function melody(txt, key, scale) {
  const out = [];
  let len = 4, pos = 0;
  for (const tk of txt.replace(/\|/g, " ").trim().split(/\s+/)) {
    const m = /^([#b]?)([1-7]|-)([',]*)(?::(\d+))?$/.exec(tk);
    if (!m) throw new Error("note " + tk);
    if (m[4]) len = +m[4];
    if (m[2] !== "-") {
      let n = key + SC[scale][+m[2] - 1] + (m[1] === "#" ? 1 : m[1] === "b" ? -1 : 0);
      for (const c of m[3]) n += c === "'" ? 12 : -12;
      out.push([pos, n, len]);
    }
    pos += len;
  }
  out.len = pos;
  return out;
}

// 曲を1つの音声にする
async function render(id, song, jingle = false) {
  const six = 60 / song.bpm / 4;
  const bars = jingle ? song.ch.split(" ").length : song.form.length * 8;
  const T = bars * 16 * six, tail = jingle ? 1.6 : 2.2;
  const N = Math.ceil((T + tail) * SR), L = new Float32Array(N), R = new Float32Array(N), S = new Float32Array(N);
  // 画面が止まらないように、少しずつ計算する
  let tick = performance.now();
  const rest = async () => {
    if (performance.now() - tick < 10) return;
    await new Promise((q) => setTimeout(q));
    tick = performance.now();
  };
  const bus = (vol, pan = 0, send = 0.12) => {
    const q = ((pan + 1) * Math.PI) / 4;
    return { l: vol * Math.cos(q), r: vol * Math.sin(q), s: vol * send };
  };
  const cache = new Map();
  const memo = (k, f) => {
    if (!cache.has(k)) cache.set(k, f());
    return cache.get(k);
  };
  const shot = (b, t, out, vol = 1, rate = 1) => {
    const i0 = Math.round(t * SR), n = Math.min(Math.floor(b.length / rate) - 1, N - i0), l = out.l * vol, r = out.r * vol, s2 = out.s * vol;
    for (let i = 0; i < n; i++) {
      let x;
      if (rate === 1) x = b[i];
      else {
        const p = i * rate, j = p | 0;
        x = b[j] + (b[j + 1] - b[j]) * (p - j);
      }
      L[i0 + i] += x * l;
      R[i0 + i] += x * r;
      S[i0 + i] += x * s2;
    }
  };
  const osc = (t, d, n, out, { v = 0.3, ...o }) => shot(memo(n + "|" + Math.round(d * 1000) + "|" + JSON.stringify(o), () => tone(n, d, o)), t, out, v);
  const breath = memo("breath", () => { const r = reso(); return wave(1.2, (t) => r(nz(), 2600, 0.5).b * Math.min(1, t * 30) * Math.exp(-t * 2.2)); });
  const INST = {
    brass: (t, d, n, o, k) => osc(t, d * 0.86, n, o, { w: [["sawtooth", 1, -6, 1], ["sawtooth", 1, 7, 0.8], ["square", 0.5, 0, 0.25]], v: 0.17 * k, a: 0.018, fc: 2300, fe: 0.4, fa: 0.0, fd: 0.035, q: 1.2, vib: 12, r: 0.07 }),
    lead: (t, d, n, o, k) => osc(t, d * 0.92, n, o, { w: [["square", 1, -5, 0.8], ["sawtooth", 1, 6, 0.7]], v: 0.15 * k, a: 0.008, fc: 3200, fe: 1.7, fd: 0.09, q: 1.6, vib: 16, r: 0.08 }),
    flute: (t, d, n, o, k) => {
      osc(t, d * 0.94, n, o, { w: [["sine", 1, 0, 1], ["triangle", 1, 3, 0.42], ["sine", 2, 0, 0.26], ["sine", 3, 0, 0.09]], v: 0.27 * k, a: 0.026, vib: 24, vr: 5.9, bend: d > 0.12 ? -0.9 : 0, bt: 0.045, r: 0.08 });
      shot(breath, t, o, 0.055 * k, 1 + (n - 72) * 0.012);
    },
    whistle: (t, d, n, o, k) => {
      osc(t, d * 0.94, n + 12, o, { w: [["sine", 1, 0, 1], ["sine", 2, 0, 0.05]], v: 0.23 * k, a: 0.03, vib: 28, vr: 6.1, bend: -1.4, bt: 0.06, r: 0.07 });
      shot(breath, t, o, 0.03 * k, 1.5);
    },
    reed: (t, d, n, o, k) => osc(t, d * 0.92, n, o, { w: [["square", 1, 0, 1], ["triangle", 2, 4, 0.3]], v: 0.15 * k, a: 0.025, fc: 1900, q: 0.8, vib: 15, r: 0.07 }),
    strings: (t, d, n, o, k) => osc(t, d, n, o, { w: [["sawtooth", 1, -9, 1], ["sawtooth", 1, 9, 1], ["sawtooth", 2, 3, 0.2]], v: 0.1 * k, a: 0.07, fc: 2700, q: 0.7, vib: 10, r: 0.22 }),
    bell: (t, d, n, o, k) => {
      osc(t, 0.05, n, o, { w: [["sine", 1, 0, 1], ["sine", 2, 4, 0.36], ["sine", 3.98, 0, 0.17], ["sine", 6.7, 0, 0.07]], v: 0.25 * k, a: 0.003, dec: 0.5, r: 1.7 });
    },
    marimba: (t, d, n, o, k) => {
      osc(t, 0.03, n, o, { w: [["sine", 1, 0, 1], ["sine", 3.93, 0, 0.26], ["triangle", 1, 0, 0.2]], v: 0.36 * k, a: 0.003, dec: 0.2, r: 0.5 });
    },
    koto: (t, d, n, o, k) => {
      shot(memo("koto" + n, () => pluck(mtof(n), 1.4, 0.55, 0.9965)), t, o, 0.52 * k);
      if (d > 0.42) shot(memo("koto" + (n + 12), () => pluck(mtof(n + 12), 1.4, 0.55, 0.9965)), t + 0.02, o, 0.16 * k);
    },
    shami: (t, d, n, o, k) => {
      const b = memo("sh" + n, () => pluck(mtof(n), 0.62, 0.8, 0.985, 0.9));
      shot(b, t, o, 0.62 * k);
      if (d > 0.3) shot(b, t + d * 0.5, o, 0.3 * k);
    },
  };
  const OUT = {};
  const inst = (name, slot) => (OUT[name + slot] ??= bus(slot ? 0.62 : 1, slot ? 0.32 : -0.06, name === "bell" ? 0.4 : name === "flute" || name === "whistle" ? 0.3 : 0.16));
  const at = (st) => {
    const sw2 = song.swing ?? 0;
    const f = Math.floor(st), odd = f % 4 === 2 || f % 4 === 3 ? 1 : 0;
    return (st + (sw2 && odd ? sw2 * 4 * 0.5 : 0)) * six;
  };
  const drums = (map, bar, vol = 1) => {
    for (const k in map) {
      const p = map[k];
      for (let i = 0; i < 16; i++) if (p[i % p.length] === "x") shot(memo("d" + k, DR[k]), at(bar * 16 + i), (OUT["d" + k] ??= bus(DV[k], PAN[k] ?? 0, k === "t" || k === "y" || k === "s" ? 0.16 : 0.05)), vol * (i % 4 === 0 ? 1 : 0.76 + 0.12 * ((i * 7) % 3)));
    }
  };
  if (jingle) {
    for (const [p, n, l] of melody(song.mel, song.key, song.scale)) {
      INST[song.inst](p * six, l * six, n, inst(song.inst, 0), 1.25);
      if (l >= 4) INST.strings(p * six, l * six, n - 12, inst("strings", 1), 1);
    }
    song.ch.split(" ").forEach((c, b) => {
      drums(song.dr, b);
      const q = chord(c);
      q.iv.forEach((v) => osc(b * 16 * six, 14 * six, 48 + q.root + v, inst("strings", 1), { w: [["sawtooth", 1, -8, 1], ["sawtooth", 1, 8, 1]], v: 0.06, a: 0.02, fc: 1800, r: 0.4 }));
    });
  } else {
    const bB = bus(0.95, 0, 0.02), cB = bus(0.9, 0.28, 0.12), cL = bus(0.8, -0.34, 0.16), pB = bus(0.75, 0, 0.3);
    for (const [s, [sec, l1, l2]] of song.form.entries()) {
      const b0 = s * 8;
      const [ch, mel] = song[sec];
      const M = melody(mel, song.key + (song.up ?? 0) + (song.low ?? 0), song.scale);
      const plk = (x) => (x === "bell" || x === "marimba" || x === "koto" || x === "shami" ? 1 : 0);
      for (const [p, n, l] of M) {
        const t = at(b0 * 16 + p), d = l * six;
        await rest();
        INST[l1](t, d, n + (l1 === "brass" || l1 === "reed" ? 0 : 0), inst(l1, 0), 1);
        // 2つ目の楽器は、上か下で重ねる
        if (l2) INST[l2](t, d, n + (plk(l2) ? 12 : n > 74 ? -12 : 0) - (l2 === "strings" ? 12 : 0) + (l2 === "strings" && n < 70 ? 12 : 0), inst(l2, 1), plk(l2) ? 0.8 : 0.9);
      }
      const list = ch.split(" ");
      for (let b = 0; b < 8; b++) {
        const pair = list[b].split("/").map(chord), bar = b0 + b;
        const cat = (i) => pair[pair.length > 1 && i >= 8 ? 1 : 0];
        const last = b === 7;
        drums(last ? { ...song.dr, s: "", m: "" } : song.dr, bar);
        if (b === 0) shot(memo("dz", DR.z), at(bar * 16), (OUT.dz ??= bus(DV.z, -0.2, 0.1)), s ? 0.8 : 0.5);
        if (last && song.fill) {
          const [k, p] = song.fill.split(":");
          drums({ [k]: p }, bar, 0.9);
        }
        // ベース
        for (let i = 0; i < 16; i++) {
          const c = song.bass[i];
          if (c === ".") continue;
          const q = cat(i);
          let n = 36 + q.root;
          if (n > 45) n -= 12;
          if (c === "5") n += q.iv[2];
          if (c === "o") n += 12;
          let l = 1;
          while (i + l < 16 && song.bass[i + l] === ".") l++;
          const t = at(bar * 16 + i), d = Math.min(l, 4) * six * 0.9, K = song.bassK;
          if (K === "pick") osc(t, d, n, bB, { w: [["sawtooth", 1, 0, 0.7], ["triangle", 1, 0, 1]], v: 0.36, a: 0.004, fc: 900, fe: 2.2, fd: 0.05, q: 1.5, dec: 0.4, sus: 0.4, r: 0.04 });
          else if (K === "slap") osc(t, d * 0.8, n, bB, { w: [["square", 1, 0, 0.6], ["sawtooth", 1, 4, 0.7], ["sine", 1, 0, 0.7]], v: 0.32, a: 0.003, fc: 620, fe: 6, fd: 0.045, q: 4, dec: 0.22, sus: 0.3, r: 0.03 });
          else if (K === "tuba") osc(t, d, n, bB, { w: [["triangle", 1, 0, 1], ["sawtooth", 1, 0, 0.25]], v: 0.42, a: 0.015, fc: 700, q: 0.8, dec: 0.5, sus: 0.5, r: 0.06 });
          else if (K === "sub") osc(t, d, n, bB, { w: [["sine", 1, 0, 1], ["triangle", 1, 0, 0.5], ["sine", 2, 0, 0.12]], v: 0.42, a: 0.008, r: 0.06 });
          else osc(t, d * 0.8, n, bB, { w: [["sawtooth", 1, 0, 1], ["square", 0.5, 0, 0.5]], v: 0.27, a: 0.003, fc: 480, fe: 4.5, fd: 0.07, q: 6, dec: 0.3, sus: 0.4, r: 0.03 });
        }
        comping(song.comp, { bar, cat, at, six, cB, cL, pB, osc, shot, memo, s });
        await rest();
      }
    }
  }
  cache.clear();
  await rest();
  reverb(S, [L, R], 0.05);
  await rest();
  // 大きい所をおさえて、粒をそろえる
  let e = 0;
  const ka = 1 - Math.exp(-16 / (0.004 * SR)), kr = 1 - Math.exp(-16 / (0.16 * SR));
  let g0 = 1;
  for (let i = 0; i < N; i += 16) {
    let m = 0;
    const q = Math.min(N, i + 16);
    for (let j = i; j < q; j++) m = Math.max(m, Math.abs(L[j]), Math.abs(R[j]));
    m *= 0.62;
    e += (m - e) * (m > e ? ka : kr);
    const g1 = e > 0.178 ? Math.pow(e / 0.178, 1 / 3.2 - 1) : 1;
    for (let j = i; j < q; j++) {
      const g = g0 + ((g1 - g0) * (j - i)) / 16;
      L[j] *= g;
      R[j] *= g;
    }
    g0 = g1;
  }
  await rest();
  // 音の大きさをそろえる
  let pk = 0, sum = 0;
  for (let i = 0; i < L.length; i += 4) {
    const a = Math.abs(L[i]);
    pk = Math.max(pk, a, Math.abs(R[i]));
    sum += L[i] * L[i];
  }
  const rms = Math.sqrt(sum / (L.length / 4)), g = Math.min(2.4 / (pk || 1), (0.165 * (song.vol ?? 1)) / (rms || 1));
  const nT = Math.floor(T * SR), nE = N;
  for (const c of [L, R]) {
    for (let i = 0; i < c.length; i++) c[i] *= g;
    // 終わりの余韻に曲の頭を重ねて、つなぎ目なしでくり返す
    if (!jingle) for (let i = 0; i < nE - nT; i++) c[nT + i] += c[i];
    // 飛び出た所だけ、やわらかく丸める
    for (let i = 0; i < c.length; i++) {
      const x = c[i], a = Math.abs(x);
      if (a > 0.68) c[i] = Math.sign(x) * (0.68 + 0.28 * Math.tanh((a - 0.68) / 0.28));
    }
  }
  const out = new AudioBuffer({ length: N, numberOfChannels: 2, sampleRate: SR });
  out.copyToChannel(L, 0);
  out.copyToChannel(R, 1);
  return { buf: out, loopStart: (nE - nT) / SR, loopEnd: nE / SR };
}
// 伴奏の型
function comping(kind, X) {
  const { bar, cat, at, six, cB, cL, pB, osc, shot, memo, s } = X;
  const voice = (q, lo) => q.iv.map((v) => {
    let n = q.root + v;
    while (n < lo) n += 12;
    return n;
  });
  const B = bar * 16;
  const pad = (v = 0.05, fc = 1500) => {
    for (const [i, l] of cat(0) === cat(8) ? [[0, 16]] : [[0, 8], [8, 8]]) for (const n of voice(cat(i), 55)) osc(at(B + i), l * six, n, pB, { w: [["sawtooth", 1, -8, 1], ["sawtooth", 1, 8, 1]], v, a: 0.05, fc, q: 0.6, r: 0.25 });
  };
  const gtr = (n, dur, br, dm) => memo(`g${n}|${dur}|${dm}`, () => pluck(mtof(n), dur, br, dm, 0.12));
  if (kind === "ska") {
    for (const i of [2, 6, 10, 14]) {
      for (const n of voice(cat(i), 60)) {
        shot(gtr(n, 0.13, 0.7, 0.96), at(B + i), cB, 0.3);
        osc(at(B + i), six * 1.1, n, cL, { w: [["square", 1, 0, 0.5], ["sine", 2, 0, 0.7]], v: 0.055, a: 0.004, fc: 2600, r: 0.03 });
      }
    }
    if (s >= 2) pad(0.028, 1300);
  } else if (kind === "strum") {
    for (const [i, k] of [[0, 0.8], [4, 0.55], [6, 0.45], [8, 0.7], [12, 0.55], [14, 0.5]]) voice(cat(i), 55).forEach((n, j) => shot(gtr(n, 0.7, 0.5, 0.993), at(B + i) + j * 0.012, i % 8 ? cB : cL, 0.26 * k));
    if (s >= 1) pad(0.026, 1100);
  } else if (kind === "funk") {
    for (const i of [2, 3, 6, 10, 11, 13]) for (const n of voice(cat(i), 60)) shot(gtr(n, 0.08, 0.85, 0.93), at(B + i), cB, 0.24);
    pad(0.034, 1000);
  } else if (kind === "chug") {
    for (let i = 0; i < 16; i += 2) {
      const v = voice(cat(i), 57), n = v[(i / 2) % v.length];
      shot(gtr(n + 12, 0.3, 0.7, 0.98), at(B + i), i % 4 ? cB : cL, 0.34);
    }
    if (s >= 1) pad(0.026, 1500);
  } else if (kind === "arp") {
    for (let i = 0; i < 16; i++) {
      const v = voice(cat(i), 69), n = v[[0, 1, 2, 1, 0, 2, 1, 2][i % 8] % v.length] + (i % 8 > 4 ? 12 : 0);
      osc(at(B + i), 0.03, n, i % 2 ? cB : cL, { w: [["sine", 1, 0, 1], ["sine", 3, 0, 0.18]], v: 0.075, a: 0.003, dec: 0.14, r: 0.4 });
    }
    pad(0.044, 1700);
  } else if (kind === "house") {
    for (const i of [0, 3, 6, 10, 13]) for (const n of voice(cat(i), 57)) osc(at(B + i), six * 1.3, n, cB, { w: [["sawtooth", 1, -5, 0.8], ["square", 1, 5, 0.4]], v: 0.055, a: 0.005, fc: 1500, fe: 1.9, fd: 0.06, q: 1.4, r: 0.12 });
    for (let i = 0; i < 16; i += 2) {
      const v = voice(cat(i), 72);
      osc(at(B + i), 0.02, v[(i / 2) % v.length], cL, { w: [["sine", 1, 0, 1], ["sine", 2, 0, 0.2]], v: 0.055, a: 0.003, dec: 0.2, r: 0.5 });
    }
    pad(0.03, 1200);
  } else if (kind === "power") {
    for (const [i, l] of [[0, 3], [3, 3], [6, 2], [8, 3], [11, 3], [14, 2]]) {
      const q = cat(i);
      let n = 48 + q.root;
      if (n > 57) n -= 12;
      for (const [m, bus] of [[0, cL], [7, cB], [12, cL]]) osc(at(B + i), l * six * 0.8, n + m, bus, { w: [["sawtooth", 1, -11, 1], ["square", 1, 9, 0.6]], v: 0.082, a: 0.004, fc: 2100, fe: 1.5, fd: 0.08, q: 1, r: 0.04 });
    }
    if (s >= 2) pad(0.028, 1700);
  } else if (kind === "trance") {
    for (let i = 0; i < 16; i++) {
      if (i % 4 === 0) continue;
      const v = voice(cat(i), 62);
      for (const n of i % 4 === 2 ? v : [v[i % v.length]]) osc(at(B + i), six * 0.75, n, i % 2 ? cB : cL, { w: [["sawtooth", 1, -12, 1], ["sawtooth", 1, 12, 1]], v: 0.055, a: 0.004, fc: 3000, fe: 1.4, fd: 0.06, q: 1, r: 0.08 });
    }
    pad(0.034, 1500);
  }
}

// ---- 効果音の波形 ----
const chime = (list, gap, dur, vol = 0.3, type = "bell") => wave(gap * list.length + dur, (t) => {
  let x = 0;
  list.forEach((n, i) => {
    const u = t - i * gap;
    if (u < 0) return;
    const f = mtof(n), e = Math.exp(-u / (dur * 0.3)) * Math.min(1, u * 400);
    x += type === "sq" ? (sq(u * f) * 0.35 + sin(u * f) * 0.4) * e : (sin(u * f) + sin(u * f * 2.01) * 0.35 + sin(u * f * 3.98) * 0.13) * e;
  });
  return x * vol;
});
const SFX = {
  move: () => wave(0.05, (t) => sin(t * 880) * Math.exp(-t * 70) * 0.4),
  ok: () => { const w = DR.w(); return wave(0.22, (t, i) => (w[i] ?? 0) * 0.8 + sin(t * 1175) * Math.exp(-t * 26) * 0.24); },
  back: () => wave(0.16, (t) => (sin(t * (520 - t * 1200)) + sin(t * 1040) * 0.2) * Math.exp(-t * 24) * 0.45),
  pick: () => { const m = DR.m(); return wave(0.26, (t, i) => (m[i] ?? 0) * 0.7 + (sin(t * 784) + sin(t * 1175)) * Math.exp(-t * 18) * 0.2); },
  don: () => { const a = DR.t(), h = DR.w(); return wave(0.8, (t, i) => (a[i] ?? 0) * 0.95 + (h[i] ?? 0) * 0.45 + (i > 4600 ? (h[i - 4600] ?? 0) * 0.5 : 0)); },
  cloth: () => { const r = reso(); return wave(0.42, (t) => r(nz(), 500 + 1700 * Math.sin(Math.min(1, t / 0.42) * Math.PI), 0.7).b * Math.sin(Math.min(1, t / 0.42) * Math.PI) * 0.5); },
  count: () => { const a = DR.t(); return wave(0.6, (t, i) => (a[i] ?? 0) * 0.85 + sin(t * 587) * Math.exp(-t * 9) * 0.26); },
  go: () => { const a = DR.t(), b = DR.c(), y = DR.y(); return wave(1.0, (t, i) => (a[i] ?? 0) * 0.8 + (a[i - 3000] ?? 0) * 0.5 + (b[i] ?? 0) + (y[i - 800] ?? 0) * 0.8 + (sin(t * 1175) + sin(t * 1480) + sin(t * 1760)) * Math.exp(-t * 5) * 0.13); },
  stall: () => wave(0.55, (t) => (sw(t * (90 - t * 60)) * 0.4 + nz() * 0.25) * (Math.sin(t * 60) > -0.2 ? 1 : 0.1) * Math.exp(-t * 4) * 0.7),
  hop: () => { let p = 0; return wave(0.12, (t) => ((p += (300 + 2600 * t) / SR), tri(p) * Math.exp(-t * 20) * 0.5)); },
  drift0: () => { const r = reso(); return wave(0.22, (t) => r(nz(), 2100, 0.35).b * Math.exp(-t * 14) * 0.55); },
  charge: () => wave(0.3, (t) => (sin(t * 1318) + sin(t * 1976) * 0.7 + sin(t * 2637) * 0.35) * Math.exp(-t * 13) * 0.3),
  boost: () => { const r = reso(); let p = 0; return wave(0.62, (t) => ((p += (90 + 240 * Math.min(1, t * 5)) / SR), r(nz(), 480 + 2600 * Math.exp(-t * 5) , 0.55).b * env(t, 0.02, 0.2) * 1.0 + sw(p) * env(t, 0.02, 0.13) * 0.24)); },
  pad: () => { const r = reso(); let p = 0; return wave(0.6, (t) => ((p += (330 + 900 * t) / SR), r(nz(), 900 + 3200 * t, 0.5).b * env(t, 0.015, 0.2) * 0.8 + sq(p) * env(t, 0.01, 0.12) * 0.15)); },
  rocket: () => { const r = reso(); let p = 0; return wave(1.0, (t) => ((p += (70 + 420 * Math.min(1, t * 2.4)) / SR), r(nz(), 420 + 3400 * Math.min(1, t * 2), 0.45).b * env(t, 0.02, 0.36) * 1.0 + sw(p) * env(t, 0.03, 0.3) * 0.26)); },
  chili: () => { const r = reso(); let p = 0; return wave(0.95, (t) => ((p += (150 + 520 * Math.min(1, t * 3)) / SR), r(nz(), 640 + 2400 * Math.exp(-t * 3) + 300 * Math.sin(t * 90), 0.4).b * env(t, 0.015, 0.34) * 1.15 + sw(p) * env(t, 0.02, 0.2) * 0.22)); },
  land: () => { const l = lp(0.12); let p = 0; return wave(0.2, (t) => ((p += (70 + 90 * Math.exp(-t * 40)) / SR), sin(p) * Math.exp(-t * 22) * 0.75 + l(nz()) * Math.exp(-t * 28) * 0.8)); },
  jump: () => { let p = 0; return wave(0.34, (t) => ((p += (260 + 1500 * t) / SR), (tri(p) * 0.6 + sin(p * 2) * 0.2) * Math.exp(-t * 7) * 0.5)); },
  trick: () => chime([79, 83, 86, 91], 0.045, 0.3, 0.2),
  umbrella: () => { const r = reso(); return wave(0.5, (t) => r(nz(), 700 + 1500 * Math.exp(-t * 16), 0.5).b * (t < 0.05 ? t * 20 : Math.exp(-(t - 0.05) * 9)) * 0.9 + sin(t * (520 + 700 * t)) * Math.exp(-t * 6) * 0.16); },
  wall: () => { const l = lp(0.3); return wave(0.24, (t) => l(nz()) * Math.exp(-t * 24) * 1.1 + (sin(t * 310) + sin(t * 487) * 0.6) * Math.exp(-t * 26) * 0.35); },
  bump: () => { const l = lp(0.2); let p = 0; return wave(0.18, (t) => ((p += (150 + 160 * Math.exp(-t * 60)) / SR), sin(p) * Math.exp(-t * 24) * 0.7 + l(nz()) * Math.exp(-t * 50) * 0.7)); },
  crash: () => { const l = lp(0.35); let p = 0; return wave(0.6, (t) => ((p += (60 + 120 * Math.exp(-t * 20)) / SR), l(nz()) * Math.exp(-t * 9) * 1.0 + sin(p) * Math.exp(-t * 9) * 0.7 + sin(t * 1490) * Math.exp(-t * 14) * 0.14)); },
  hit: () => { let p = 0; const l = lp(0.35); return wave(0.8, (t) => ((p += (760 * Math.exp(-t * 2.6) * (1 + 0.16 * Math.sin(t * 62))) / SR), (sq(p) * 0.22 + sin(p) * 0.35) * Math.exp(-t * 3.2) * 0.8 + l(nz()) * Math.exp(-t * 26) * 0.9)); },
  stuck: () => { let p = 0; const r = reso(); return wave(0.55, (t) => ((p += (210 - 220 * t + 40 * Math.sin(t * 46)) / SR), sin(p) * Math.exp(-t * 5) * 0.5 + r(nz(), 620 + 420 * Math.sin(t * 34), 0.2).b * Math.exp(-t * 7) * 0.6)); },
  pop: () => { let p = 0; return wave(0.16, (t) => ((p += (420 + 5200 * t) / SR), sin(p) * Math.exp(-t * 26) * 0.6 + nz() * Math.exp(-t * 110) * 0.4)); },
  bubble: () => wave(0.62, (t) => { const u = t % 0.12, k = Math.floor(t / 0.12); return sin(u * (420 + k * 130 + 1900 * u)) * Math.exp(-u * 26) * Math.exp(-t * 1.6) * 0.5; }),
  fall: () => { let p = 0; return wave(0.95, (t) => ((p += (920 * Math.exp(-t * 1.7) + 24 * Math.sin(t * 40)) / SR), (sin(p) * 0.6 + tri(p * 2) * 0.12) * env(t, 0.02, 0.5) * 0.5)); },
  candy: () => chime([88, 93], 0.05, 0.22, 0.2),
  capsule: () => { const m = DR.w(); return wave(0.36, (t, i) => (m[i] ?? 0) * 0.5 + (m[i - 1300] ?? 0) * 0.4 + (sin(t * 1568) + sin(t * 2093)) * Math.exp(-t * 13) * 0.16); },
  roulette: () => { const m = DR.m(), w = DR.w(); const a = new Float32Array(SR * 2); let t = 0, g = 0.075, k = 0; while (t < 1.95) { const b = k % 2 ? m : w; const o = Math.floor(t * SR); for (let i = 0; i < b.length && o + i < a.length; i++) a[o + i] += b[i] * 0.32; t += g; g *= 1.05; k++; } return a; },
  gotitem: () => chime([76, 81, 88], 0.06, 0.34, 0.22),
  throw: () => { const r = reso(); return wave(0.32, (t) => r(nz(), 500 + 2400 * Math.sin(Math.min(1, t * 3.4) * Math.PI), 0.4).b * Math.sin(Math.min(1, t / 0.32) * Math.PI) * 0.9); },
  drop: () => { let p = 0; return wave(0.24, (t) => ((p += (520 - 1300 * t) / SR), sin(p) * Math.exp(-t * 13) * 0.5)); },
  nezumi: () => { const r = reso(); return wave(0.7, (t) => r(nz(), 3200 + 1100 * Math.sin(t * 70), 0.3).b * env(t, 0.03, 0.34) * 0.7 + sin(t * (1500 + 500 * Math.sin(t * 34))) * env(t, 0.02, 0.2) * 0.14); },
  fizz: () => { const r = reso(); return wave(0.18, (t) => r(nz(), 3600, 0.35).b * Math.sin((t / 0.18) * Math.PI) * 0.42); },
  smoke: () => { const l = lp(0.09); let p = 0; return wave(0.8, (t) => ((p += (90 * Math.exp(-t * 6) + 40) / SR), l(nz()) * env(t, 0.03, 0.3) * 1.8 + sin(p) * Math.exp(-t * 9) * 0.5)); },
  taiko: () => { const a = DR.t(), m = DR.y(); return wave(1.3, (t, i) => (a[i] ?? 0) + (a[i - 4200] ?? 0) * 0.9 + (a[i - 8000] ?? 0) * 1.1 + (m[i - 7600] ?? 0) * 0.7); },
  daruma: () => { const a = DR.t(); return wave(1.0, (t, i) => (a[i] ?? 0) * 0.7 + (sin(t * 523) + sin(t * 659) + sin(t * 784) + sin(t * 1047) * 0.8) * env(t, 0.05, 0.36) * 0.16 + sw(t * 131) * env(t, 0.03, 0.3) * 0.12); },
  launch: () => { const r = reso(); let p = 0; return wave(1.1, (t) => ((p += (300 + 1500 * t) / SR), r(nz(), 700 + 2600 * t, 0.4).b * env(t, 0.03, 0.4) * 0.8 + sin(p) * env(t, 0.05, 0.4) * 0.22)); },
  whistle: () => { let p = 0; return wave(1.2, (t) => ((p += (2300 - 1400 * t + 60 * Math.sin(t * 50)) / SR), sin(p) * Math.min(1, t * 6) * (t > 1.1 ? 0.3 : 1) * 0.3)); },
  bang: () => { const l = lp(0.22); let p = 0; return wave(0.8, (t) => ((p += (52 + 130 * Math.exp(-t * 26)) / SR), sin(p) * Math.exp(-t * 7) * 0.9 + l(nz()) * Math.exp(-t * 11) * 1.0 + (t > 0.12 ? nz() * (Math.sin(t * 900) > 0.8 ? 1 : 0) * Math.exp(-t * 5) * 0.25 : 0))); },
  bigbang: () => { const l = lp(0.16); let p = 0; return wave(1.8, (t) => ((p += (36 + 130 * Math.exp(-t * 16)) / SR), sin(p) * Math.exp(-t * 3) * 1.1 + l(nz()) * Math.exp(-t * 4) * 1.5 + (t > 0.2 ? nz() * (Math.sin(t * 1300) > 0.86 ? 1 : 0) * Math.exp(-t * 2.4) * 0.34 : 0))); },
  dragon: () => { let p = 0; const r = reso(), q = reso(); return wave(1.5, (t) => { p += (76 + 60 * Math.sin(Math.min(1, t * 1.4) * Math.PI)) / SR; const x = sw(p) * 0.6 + sw(p * 1.013) * 0.6 + nz() * 0.35; return (r(x, 420 + 700 * Math.sin(Math.min(1, t * 1.1) * Math.PI), 0.25).b + q(x, 1500, 0.3).b * 0.5) * env(t, 0.1, 0.55) * 0.6; }); },
  neko: () => { let p = 0; const r = reso(); return wave(0.75, (t) => { const u = Math.min(1, t / 0.6); p += (560 + 320 * Math.sin(u * Math.PI * 0.8)) / SR; return r(sw(p) * 0.6 + sq(p) * 0.2, 900 + 1500 * Math.sin(u * Math.PI), 0.25).b * env(t, 0.05, 0.25) * 0.55 + (t > 0.3 ? sin(t * 2093) * Math.exp(-(t - 0.3) * 9) * 0.16 : 0); }); },
  bounce: () => { let p = 0; return wave(0.2, (t) => ((p += (240 + 200 * Math.exp(-t * 40)) / SR), sin(p) * Math.exp(-t * 20) * 0.7)); },
  splat: () => { const r = reso(); let p = 0; return wave(0.34, (t) => ((p += (170 * Math.exp(-t * 10) + 50) / SR), r(nz(), 1300 * Math.exp(-t * 9) + 260, 0.35).b * Math.exp(-t * 11) * 1.1 + sin(p) * Math.exp(-t * 16) * 0.5)); },
  alert: () => wave(0.6, (t) => sq(t * (Math.floor(t * 8) % 2 ? 988 : 784)) * 0.16 * (t % 0.125 < 0.1 ? 1 : 0.2)),
  bell: () => wave(0.3, (t) => (sin(t * 705) + sin(t * 1410) * 0.5 + sin(t * 2230) * 0.3) * Math.exp(-t * 11) * 0.42),
  horn: () => { const l = lp(0.3); return wave(0.9, (t) => l(sq(t * 311) + sq(t * 370) * 0.9 + sq(t * 466) * 0.7) * env(t, 0.03, 0.6) * 0.3); },
  thunder: () => { const l = lp(0.25); let p = 0; return wave(1.5, (t) => ((p += (44 + 90 * Math.exp(-t * 14)) / SR), l(nz()) * (Math.exp(-t * 16) * 2 + Math.exp(-t * 3) * 0.9 * (0.6 + 0.4 * Math.sin(t * 37 + Math.sin(t * 11) * 3))) + sin(p) * Math.exp(-t * 4) * 0.7)); },
  lap: () => chime([79, 84, 88, 91], 0.075, 0.5, 0.22),
  fanfare: () => chime([72, 76, 79, 84, 79, 84, 88], 0.09, 0.9, 0.22, "sq"),
};
const VOL = { hit: 0.8, wall: 0.7, candy: 0.55, roulette: 0.7, boost: 0.75, hop: 0.5 };

export class Sound {
  constructor(set) {
    this.v = { bgm: set.bgm, se: set.se };
    this.ac = null;
    this.b = new Map();
    this.songs = new Map();
    this.want = null;
    this.eng = [];
    this.cool = new Map();
  }
  unlock() {
    if (!this.ac) {
      const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AC) return;
      try {
        this.ac = new AC({ latencyHint: "interactive" });
      } catch {
        return;
      }
      const ac = this.ac;
      this.out = ac.createGain();
      const lim = ac.createDynamicsCompressor();
      lim.threshold.value = -7;
      lim.ratio.value = 10;
      lim.attack.value = 0.002;
      lim.release.value = 0.12;
      this.out.connect(lim).connect(ac.destination);
      this.mG = ac.createGain();
      this.mD = ac.createBiquadFilter();
      this.mD.type = "lowpass";
      this.mD.frequency.value = 18000;
      this.sG = ac.createGain();
      this.eG = ac.createGain();
      this.mG.connect(this.mD).connect(this.out);
      this.sG.connect(this.out);
      this.eG.connect(this.out);
      this.volume(this.v.bgm, this.v.se);
      // 効果音は少しずつ作っておく
      const names = Object.keys(SFX);
      const next = () => {
        const n = names.shift();
        if (!n) return;
        this.get(n);
        setTimeout(next, 12);
      };
      setTimeout(next, 60);
      this.prepare("menu");
      for (const j in JINGLES) this.jingleBuf(j);
      if (this.want) this.music(...this.want);
    }
    if (this.ac.state === "suspended" && !this.asleep) this.ac.resume().catch(() => {});
  }
  sleep(on) {
    this.asleep = on;
    if (!this.ac) return;
    (on ? this.ac.suspend() : this.ac.resume()).catch(() => {});
  }
  volume(b, s) {
    this.v = { bgm: b, se: s };
    if (!this.ac) return;
    const t = this.ac.currentTime;
    this.mG.gain.setTargetAtTime(b * b * 0.85, t, 0.03);
    this.sG.gain.setTargetAtTime(s * s * 1.0, t, 0.03);
    this.eG.gain.setTargetAtTime(s * s * 0.8, t, 0.03);
  }
  duck(on) {
    if (!this.ac) return;
    const t = this.ac.currentTime;
    this.mD.frequency.setTargetAtTime(on ? 520 : 18000, t, 0.08);
    this.eG.gain.setTargetAtTime(on ? 0 : this.v.se ** 2 * 0.8, t, 0.05);
  }
  get(n) {
    if (!this.b.has(n)) {
      const a = SFX[n]?.();
      if (!a) return null;
      const b = this.ac.createBuffer(1, a.length, SR);
      b.copyToChannel(a, 0);
      this.b.set(n, b);
    }
    return this.b.get(n);
  }
  play(n, { vol = 1, rate = 1, pan = 0 } = {}) {
    const ac = this.ac;
    if (!ac || ac.state !== "running") return;
    const now = ac.currentTime;
    if (now - (this.cool.get(n) ?? -1) < 0.03) return;
    this.cool.set(n, now);
    const b = this.get(n);
    if (!b) return;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.value = vol * (VOL[n] ?? 0.85);
    s.connect(g);
    if (pan && ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = pan;
      g.connect(p).connect(this.sG);
    } else g.connect(this.sG);
    s.start();
  }
  // 曲の用意（読みこみ中に作る）
  prepare(id) {
    if (!SONGS[id]) return null;
    if (!this.songs.has(id)) {
      // メニューの曲のほかは2つまで覚えておく
      const keep = [...this.songs.keys()].filter((k) => !["menu", "result"].includes(k));
      if (keep.length > 1 && !["menu", "result", "podium"].includes(id)) this.songs.delete(keep[0]);
      this.songs.set(id, render(id, SONGS[id]).catch(() => null));
    }
    return this.songs.get(id);
  }
  jingleBuf(j) {
    this.jb ??= {};
    return (this.jb[j] ??= render(j, JINGLES[j], true).catch(() => null));
  }
  async music(id, o = {}) {
    this.want = [id, o];
    if (!this.ac) return;
    if (this.cur?.id === id) return;
    this.stop(0.35, true);
    const tk = (this.tk = (this.tk ?? 0) + 1);
    const q = await this.prepare(id);
    if (!q || tk !== this.tk) return;
    const ac = this.ac, s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = q.buf;
    s.loop = true;
    s.loopStart = q.loopStart;
    s.loopEnd = q.loopEnd;
    g.gain.value = 0;
    g.gain.setTargetAtTime(1, ac.currentTime, 0.05);
    s.connect(g).connect(this.mG);
    s.start(ac.currentTime + 0.05);
    this.cur = { id, s, g };
  }
  rate(r) {
    if (this.cur && this.ac) this.cur.s.playbackRate.setTargetAtTime(r, this.ac.currentTime + 1.2, 0.25);
  }
  stop(f = 0.3, keep = false) {
    if (!keep) {
      this.want = null;
      this.tk = (this.tk ?? 0) + 1;
    }
    if (!this.cur || !this.ac) return;
    const { s, g } = this.cur, t = this.ac.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setTargetAtTime(0, t, f / 3);
    s.stop(t + f * 2);
    this.cur = null;
  }
  async jingle(j) {
    if (!this.ac) return;
    const q = await this.jingleBuf(j);
    if (!q) return;
    const ac = this.ac, s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = q.buf;
    g.gain.value = 1.15;
    s.connect(g).connect(this.mG);
    s.start();
    if (this.cur && j === "final") {
      const d = (q.loopEnd ?? 1) - 1.4;
      this.cur.g.gain.setTargetAtTime(0.12, t, 0.05);
      this.cur.g.gain.setTargetAtTime(1, t + d, 0.2);
    }
  }
  // ---- 走っている間の音 ----
  makeEngine() {
    const ac = this.ac, o = {};
    o.g = ac.createGain();
    o.g.gain.value = 0;
    o.f = ac.createBiquadFilter();
    o.f.type = "lowpass";
    o.f.Q.value = 2.2;
    o.a = ac.createOscillator();
    o.a.type = "sawtooth";
    o.b = ac.createOscillator();
    o.b.type = "square";
    o.l = ac.createOscillator();
    o.l.type = "triangle";
    const gb = ac.createGain();
    gb.gain.value = 0.5;
    o.a.connect(o.f);
    o.b.connect(gb).connect(o.f);
    o.l.connect(o.f);
    o.f.connect(o.g).connect(this.eG);
    for (const x of [o.a, o.b, o.l]) x.start();
    // すべる音と風
    const n = ac.createBufferSource();
    n.buffer = this.noise ??= (() => {
      const b = ac.createBuffer(1, SR * 2, SR);
      b.copyToChannel(wave(2, () => nz(), { fade: 0 }), 0);
      return b;
    })();
    n.loop = true;
    o.nf = ac.createBiquadFilter();
    o.nf.type = "bandpass";
    o.nf.Q.value = 2.4;
    o.ng = ac.createGain();
    o.ng.gain.value = 0;
    o.wf = ac.createBiquadFilter();
    o.wf.type = "bandpass";
    o.wf.Q.value = 0.6;
    o.wg = ac.createGain();
    o.wg.gain.value = 0;
    n.connect(o.nf).connect(o.ng).connect(this.eG);
    n.connect(o.wf).connect(o.wg).connect(this.eG);
    n.start();
    o.src = [o.a, o.b, o.l, n];
    o.p = 60;
    return o;
  }
  engine(i, r, dt, n) {
    if (!this.ac || this.ac.state !== "running") return;
    const e = (this.eng[i] ??= this.makeEngine()), k = r.kart, t = this.ac.currentTime;
    const sp = clamp(Math.abs(k.v) / k.c.v, 0, 1.5);
    // 変速しながら上がっていく
    const gear = sp < 0.34 ? sp / 0.34 : sp < 0.68 ? 0.42 + ((sp - 0.34) / 0.34) * 0.58 : 0.5 + clamp((sp - 0.68) / 0.6, 0, 1) * 0.6;
    let f = 52 + gear * 82 + (k.boostT > 0 ? 26 : 0) + (k.grounded ? 0 : 14) + (r.rev ?? 0) * 60 * (sp < 0.05 ? 1 : 0);
    f *= 1.1 - 0.05 * (k.stats.weight - 3) * 0.6;
    e.p = damp(e.p, f, 9, dt);
    const vol = k.rescueT > 0 || k.dragon > 0 ? 0 : (0.085 + 0.05 * sp + (r.rev ?? 0) * 0.03) * (n > 1 ? 0.7 : 1) * (r.finished ? 0.5 : 1);
    const S = (p, v, c = 0.03) => p.setTargetAtTime(v, t, c);
    S(e.a.frequency, e.p);
    S(e.b.frequency, e.p * 0.5);
    S(e.l.frequency, e.p * 1.5);
    S(e.f.frequency, 330 + sp * 900 + (k.boostT > 0 ? 900 : 0));
    S(e.g.gain, vol, 0.05);
    const sk = k.drifting && k.grounded ? 0.16 : k.offroad ? 0.1 * sp : k.spinT > 0 ? 0.14 : 0;
    S(e.nf.frequency, k.offroad ? 420 : 1500 + k.level * 420 + Math.sin(t * 31) * 90);
    S(e.ng.gain, sk, 0.04);
    S(e.wf.frequency, 500 + sp * 900);
    S(e.wg.gain, clamp(sp - 0.5, 0, 1) * 0.055 + (k.gliding ? 0.09 : 0) + (k.boostT > 0 ? 0.05 : 0), 0.08);
  }
  // 近くを走る相手のエンジン
  others(R, dt) {
    if (!this.ac || this.ac.state !== "running" || !R.humans.length) return;
    const e = (this.eng[2] ??= this.makeEngine()), me = R.humans[0].kart, t = this.ac.currentTime;
    let best = null, bd = 34;
    for (const r of R.racers) {
      if (r.human >= 0) continue;
      const d = Math.hypot(r.kart.x - me.x, r.kart.z - me.z);
      if (d < bd) {
        bd = d;
        best = r.kart;
      }
    }
    const S = (p, v, c = 0.06) => p.setTargetAtTime(v, t, c);
    if (!best) return S(e.g.gain, 0);
    const app = clamp((me.v - best.v) / 30, -0.2, 0.2);
    e.p = damp(e.p, 74 + clamp(best.v / best.c.v, 0, 1.3) * 62, 6, dt);
    const f = e.p * (1 + app * 0.4);
    S(e.a.frequency, f);
    S(e.b.frequency, f * 0.5);
    S(e.l.frequency, f * 1.5);
    S(e.f.frequency, 620);
    S(e.g.gain, 0.1 * (1 - bd / 34) ** 2);
  }
  engineOff() {
    if (!this.ac) return;
    for (const e of this.eng) if (e) {
      const t = this.ac.currentTime;
      for (const g of [e.g, e.ng, e.wg]) {
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(0, t, 0.08);
      }
      for (const s of e.src) s.stop(t + 0.6);
    }
    this.eng = [];
  }
}
export const _test = { render, SFX, DR, SONGS, JINGLES, melody, chord };
