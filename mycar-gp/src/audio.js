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

};
const DV = { k: 0.92, s: 0.62, h: 0.3, o: 0.3, p: 0.6, j: 0.5, z: 0.55 };
const PAN = { h: 0.25, o: 0.25, j: -0.35 };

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
    reed: (t, d, n, o, k) => osc(t, d * 0.92, n, o, { w: [["square", 1, 0, 1], ["triangle", 2, 4, 0.3]], v: 0.15 * k, a: 0.025, fc: 1900, q: 0.8, vib: 15, r: 0.07 }),
    strings: (t, d, n, o, k) => osc(t, d, n, o, { w: [["sawtooth", 1, -9, 1], ["sawtooth", 1, 9, 1], ["sawtooth", 2, 3, 0.2]], v: 0.1 * k, a: 0.07, fc: 2700, q: 0.7, vib: 10, r: 0.22 }),
    bell: (t, d, n, o, k) => {
      osc(t, 0.05, n, o, { w: [["sine", 1, 0, 1], ["sine", 2, 4, 0.36], ["sine", 3.98, 0, 0.17], ["sine", 6.7, 0, 0.07]], v: 0.25 * k, a: 0.003, dec: 0.5, r: 1.7 });
    },
    marimba: (t, d, n, o, k) => {
      osc(t, 0.03, n, o, { w: [["sine", 1, 0, 1], ["sine", 3.93, 0, 0.26], ["triangle", 1, 0, 0.2]], v: 0.36 * k, a: 0.003, dec: 0.2, r: 0.5 });
    },
  };
  const OUT = {};
  const inst = (name, slot) => (OUT[name + slot] ??= bus(slot ? 0.62 : 1, slot ? 0.32 : -0.06, name === "bell" ? 0.4 : name === "flute" ? 0.3 : 0.16));
  const at = (st) => {
    const sw2 = song.swing ?? 0;
    const f = Math.floor(st), odd = f % 4 === 2 || f % 4 === 3 ? 1 : 0;
    return (st + (sw2 && odd ? sw2 * 4 * 0.5 : 0)) * six;
  };
  const drums = (map, bar, vol = 1) => {
    for (const k in map) {
      const p = map[k];
      for (let i = 0; i < 16; i++) if (p[i % p.length] === "x") shot(memo("d" + k, DR[k]), at(bar * 16 + i), (OUT["d" + k] ??= bus(DV[k], PAN[k] ?? 0, k === "s" || k === "p" ? 0.16 : 0.05)), vol * (i % 4 === 0 ? 1 : 0.76 + 0.12 * ((i * 7) % 3)));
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
      const plk = (x) => (x === "bell" || x === "marimba" ? 1 : 0);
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
        drums(last ? { ...song.dr, s: "" } : song.dr, bar);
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
const beep = (f, dur, vol = 0.3, at = 0) => (t) => (t < at || t > at + dur ? 0 : (sin((t - at) * f) + 0.18 * sin((t - at) * f * 2) + 0.08 * sin((t - at) * f * 3)) * vol * Math.min(1, (t - at) * 260, (at + dur - t) * 160));
const bells = (list, gap, dur, vol = 0.24) => wave(gap * list.length + dur, (t) => {
  let x = 0;
  list.forEach((n, i) => {
    const u = t - i * gap;
    if (u < 0) return;
    const f = mtof(n), e = Math.exp(-u / (dur * 0.3)) * Math.min(1, u * 300);
    x += (sin(u * f) + sin(u * f * 2) * 0.3 + sin(u * f * 3.01) * 0.12) * e;
  });
  return x * vol;
});
const SFX = {
  // ウインカーのリレーの音、キーレスの音
  move: () => { const r = reso(); return wave(0.05, (t) => (r(nz(), 2600, 0.22).b * Math.exp(-t * 170) + sin(t * 420) * Math.exp(-t * 130) * 0.5) * 0.75); },
  ok: () => { const a = beep(1660, 0.055, 0.2), b = beep(1660, 0.055, 0.2, 0.09); return wave(0.18, (t) => a(t) + b(t)); },
  back: () => { const a = beep(1108, 0.09, 0.2); return wave(0.13, (t) => a(t)); },
  pick: () => { const r = reso(), l = lp(0.18); let p = 0; return wave(0.34, (t) => ((p += (62 + 70 * Math.exp(-t * 60)) / SR), sin(p) * Math.exp(-t * 22) * 0.8 + l(nz()) * Math.exp(-t * 46) * 0.9 + r(nz(), 1900, 0.3).b * Math.exp(-t * 90) * 0.4)); },
  // スタートのランプ
  lamp: () => { const a = beep(784, 0.2, 0.34); return wave(0.24, a); },
  go: () => { const a = beep(1568, 0.9, 0.34); return wave(0.95, (t) => a(t) * (1 - t * 0.35)); },
  shift: () => { const r = reso(), l = lp(0.2); let p = 0; return wave(0.12, (t) => ((p += (110 + 120 * Math.exp(-t * 90)) / SR), sin(p) * Math.exp(-t * 60) * 0.5 + r(nz(), 1500, 0.35).b * Math.exp(-t * 90) * 0.5 + l(nz()) * Math.exp(-t * 50) * 0.4)); },
  pop: () => { const l = lp(0.35); let p = 0; return wave(0.2, (t) => ((p += (90 + 160 * Math.exp(-t * 70)) / SR), sin(p) * Math.exp(-t * 34) * 0.8 + l(nz()) * Math.exp(-t * 42) * 1.1)); },
  // 車どうし、壁、大きな衝突
  bump: () => { const l = lp(0.16), r = reso(); let p = 0; return wave(0.3, (t) => ((p += (74 + 90 * Math.exp(-t * 60)) / SR), sin(p) * Math.exp(-t * 20) * 0.85 + l(nz()) * Math.exp(-t * 30) * 1.2 + r(nz(), 1150, 0.16).b * Math.exp(-t * 40) * 0.35)); },
  wall: () => { const l = lp(0.24), r = reso(), q = reso(); let p = 0; return wave(0.5, (t) => ((p += (58 + 100 * Math.exp(-t * 40)) / SR), sin(p) * Math.exp(-t * 15) * 0.8 + l(nz()) * Math.exp(-t * 16) * 1.0 + r(nz(), 640, 0.08).b * Math.exp(-t * 14) * 0.3 + q(nz(), 2300, 0.12).b * Math.exp(-t * 20) * 0.25)); },
  crash: () => { const l = lp(0.3), r = reso(), q = reso(); let p = 0; return wave(1.1, (t) => { p += (42 + 110 * Math.exp(-t * 24)) / SR; const g = nz() > 0.985 ? 1 : 0; return sin(p) * Math.exp(-t * 7) * 0.9 + l(nz()) * Math.exp(-t * 7) * 1.1 + r(nz(), 520, 0.07).b * Math.exp(-t * 6) * 0.3 + q(g * nz() * 9, 3600, 0.1).b * Math.exp(-t * 3.2) * 0.5; }); },
  lap: () => bells([76, 83], 0.09, 0.6, 0.2),
  best: () => bells([76, 80, 83, 88], 0.08, 0.8, 0.2),
  pass: () => { const r = reso(), l = lp(0.5); return wave(0.75, (t) => { const u = t / 0.75, e = Math.exp(-Math.pow((u - 0.42) / 0.2, 2)); return (l(r(nz(), 1500 - 900 * u, 0.6).b) * 1.1 + sw(t * (210 - 90 * u)) * 0.1) * e; }); },
  start: () => { const r = reso(), l = lp(0.3); let p = 0; return wave(1.25, (t) => { const crank = t < 0.55, f = crank ? 9 + t * 5 : 0; p += (crank ? 70 + 26 * Math.sin(t * TAU * f) : 46 + 90 * Math.exp(-(t - 0.55) * 4)) / SR; const e = crank ? Math.min(1, t * 20) * 0.5 : Math.exp(-(t - 0.55) * 3.2); return l(sw(p) * 0.6 + sq(p * 0.5) * 0.4) * e * 0.8 + r(nz(), crank ? 1500 : 500, 0.3).b * e * (crank ? 0.35 * (0.6 + 0.4 * Math.sin(t * TAU * f)) : 0.4); }); },
  warn: () => { const a = beep(988, 0.07, 0.16), b = beep(988, 0.07, 0.16, 0.12); return wave(0.22, (t) => a(t) + b(t)); },
  wrong: () => { const a = beep(440, 0.16, 0.22), b = beep(370, 0.2, 0.22, 0.2); return wave(0.44, (t) => a(t) + b(t)); },
  // 観客の歓声
  cheer: () => { const R = Array.from({ length: 5 }, reso), h = [620, 900, 1250, 1800, 2700]; return wave(3.2, (t) => { const n = nz(), e = Math.min(1, t * 2.4) * Math.exp(-Math.max(0, t - 0.7) * 0.9); let x = 0; for (let i = 0; i < 5; i++) x += R[i](n, h[i] * (1 + 0.05 * Math.sin(t * (3 + i) + i)), 0.5).b * [1, 0.9, 0.7, 0.4, 0.2][i]; return x * e * 0.34 * (0.85 + 0.15 * Math.sin(t * 23)); }, { fade: 0.3 }); },
};
const VOL = { move: 0.5, bump: 0.7, wall: 0.75, crash: 0.8, cheer: 0.7, pass: 0.5, shift: 0.35, pop: 0.5 };

// ---- エンジンの音 ----
// 1回の爆発を1つの粒として並べ、回転数に合わせて速さを変えて鳴らす
const REF = 3000, CYC = 32;
const ENG = {
  // o: 点火の間かく（1サイクルを1とした位置）、a: 気筒ごとの強さ、f: 排気管のひびき、n: ざらつき、sub: 低い音
  i4: { o: [0, 0.25, 0.5, 0.75], a: [1, 0.86, 0.95, 0.82], f: [300, 720], tau: 0.0042, n: 0.22, sub: 0.18, eq: [[190, 5], [860, 6], [2300, 3]], vol: 0.86 },
  v6: { o: [0, 0.172, 0.333, 0.505, 0.667, 0.838], a: [1, 0.8, 0.94, 0.78, 0.98, 0.84], f: [250, 610], tau: 0.0046, n: 0.17, sub: 0.24, eq: [[160, 5], [620, 6], [1700, 3]], vol: 0.88 },
  v8: { o: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875], a: [1, 0.62, 0.9, 0.74, 0.68, 0.96, 0.6, 0.86], f: [210, 540], tau: 0.0048, n: 0.16, sub: 0.34, eq: [[110, 6], [420, 5], [1500, 4]], vol: 0.92 },
  i6: { o: [0, 0.1667, 0.3333, 0.5, 0.6667, 0.8333], a: [1, 0.93, 0.97, 0.92, 0.98, 0.94], f: [270, 760], tau: 0.0042, n: 0.16, sub: 0.2, eq: [[170, 5], [760, 7], [2100, 4]], vol: 0.86 },
  i4t: { o: [0, 0.25, 0.5, 0.75], a: [1, 0.8, 0.96, 0.78], f: [230, 620], tau: 0.005, n: 0.3, sub: 0.3, eq: [[140, 6], [640, 6], [2700, 4]], vol: 0.88 },
  f4: { o: [0, 0.19, 0.5, 0.69], a: [1, 0.55, 0.92, 0.6], f: [190, 520], tau: 0.0056, n: 0.24, sub: 0.42, eq: [[115, 7], [480, 6], [1700, 3]], vol: 0.92 },
  f6: { o: [0, 0.1667, 0.3333, 0.5, 0.6667, 0.8333], a: [1, 0.7, 0.9, 0.74, 0.96, 0.68], f: [320, 980], tau: 0.0036, n: 0.24, sub: 0.2, eq: [[210, 5], [980, 7], [2800, 5]], vol: 0.84 },
  rotary: { o: [0, 0.1667, 0.3333, 0.5, 0.6667, 0.8333], a: [1, 0.97, 1, 0.96, 0.99, 0.97], f: [420, 1250], tau: 0.003, n: 0.34, sub: 0.1, eq: [[260, 4], [1250, 8], [3300, 6]], vol: 0.8 },
  v8s: { o: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875], a: [1, 0.94, 0.98, 0.92, 0.97, 0.95, 0.99, 0.93], f: [330, 1050], tau: 0.0032, n: 0.18, sub: 0.14, eq: [[220, 4], [1050, 7], [3000, 5]], vol: 0.82 },
  v10: { o: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9], a: [1, 0.84, 0.96, 0.8, 0.98, 0.86, 0.94, 0.82, 0.97, 0.85], f: [300, 1150], tau: 0.003, n: 0.2, sub: 0.16, eq: [[200, 5], [1150, 7], [3200, 5]], vol: 0.82 },
  w16: { o: [0, 0.0625, 0.125, 0.1875, 0.25, 0.3125, 0.375, 0.4375, 0.5, 0.5625, 0.625, 0.6875, 0.75, 0.8125, 0.875, 0.9375], a: [1, 0.6, 0.85, 0.7, 0.95, 0.6, 0.88, 0.66, 0.98, 0.62, 0.84, 0.72, 0.93, 0.6, 0.86, 0.68], f: [170, 460], tau: 0.005, n: 0.22, sub: 0.45, eq: [[95, 7], [440, 6], [1500, 4]], vol: 0.94 },
  v8old: { o: [0, 0.118, 0.25, 0.383, 0.5, 0.612, 0.75, 0.89], a: [1, 0.42, 0.95, 0.6, 0.5, 1, 0.38, 0.88], f: [150, 400], tau: 0.0066, n: 0.2, sub: 0.55, eq: [[85, 7], [300, 5], [1100, 3]], vol: 1 },
  diesel: { o: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875], a: [1, 0.86, 0.96, 0.84, 0.94, 0.88, 0.98, 0.82], f: [130, 1450], tau: 0.0052, n: 0.46, sub: 0.4, eq: [[95, 6], [1300, 6], [2900, 4]], vol: 0.92 },
};
function engineWave(type) {
  const per = SR / (REF / 120), N = Math.round(per * CYC), a = new Float32Array(N);
  if (type === "ev") {
    // モーター：高い澄んだ音と、うなり
    const base = 26;
    for (const [m, v] of [[6, 0.5], [12, 0.34], [18, 0.12], [36, 0.12], [48, 0.07]]) {
      const cyc = Math.round((base * m * N) / SR);
      for (let i = 0; i < N; i++) a[i] += Math.sin((i / N) * TAU * cyc + 0.7 * Math.sin((i / N) * TAU * 7)) * v;
    }
    return a;
  }
  const E = ENG[type], len = Math.round(SR * E.tau * 7);
  for (let c = 0; c < CYC; c++) E.o.forEach((o, k) => {
    const st = Math.round((c + o) * per + nz() * per * 0.0035), g = E.a[k] * (1 + nz() * 0.09);
    const l = lp(0.55);
    for (let j = 0; j < len; j++) {
      const t = j / SR, e = Math.exp(-t / E.tau) * Math.min(1, j / 5);
      const x = (Math.sin(TAU * E.f[0] * t) + 0.5 * Math.sin(TAU * E.f[1] * t + 0.6) + l(nz()) * E.n * 2.2 * Math.exp(-t / (E.tau * 0.6))) * e + E.sub * Math.sin(TAU * 62 * t) * Math.exp(-t / (E.tau * 2.4)) * Math.min(1, j / 30);
      a[(((st + j) % N) + N) % N] += x * g;
    }
  });
  let m = 0;
  for (const x of a) m = Math.max(m, Math.abs(x));
  for (let i = 0; i < N; i++) a[i] /= m;
  return a;
}
// つなぎ目のない雑音
function loopNoise(dur, f) {
  const n = Math.floor(dur * SR), k = Math.floor(SR * 0.15), a = new Float32Array(n + k);
  for (let i = 0; i < n + k; i++) a[i] = f(i / SR);
  for (let i = 0; i < k; i++) a[i] = a[i] * (i / k) + a[n + i] * (1 - i / k);
  return a.subarray(0, n);
}

export class Sound {
  constructor(set) {
    this.v = { bgm: set.bgm, se: set.se };
    this.ac = null;
    this.b = new Map();
    this.songs = new Map();
    this.want = null;
    this.cool = new Map();
    this.vo = new Map();
    this.beds = [];
    this.dk = false;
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
      const ac = this.ac, lim = ac.createDynamicsCompressor();
      this.out = ac.createGain();
      lim.threshold.value = -8;
      lim.ratio.value = 9;
      lim.attack.value = 0.003;
      lim.release.value = 0.14;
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
      const names = Object.keys(SFX);
      const next = () => {
        const n = names.shift();
        if (!n) return;
        this.get(n);
        setTimeout(next, 16);
      };
      setTimeout(next, 80);
      if (this.want) this.music(this.want);
    }
    if (this.ac.state !== "running" && !this.asleep) this.ac.resume().catch(() => {});
  }
  get on() {
    return this.ac?.state === "running";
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
    this.mG.gain.setTargetAtTime(b * b * 1.35, t, 0.03);
    this.sG.gain.setTargetAtTime(s * s, t, 0.03);
    this.eG.gain.setTargetAtTime(this.dk ? 0 : s * s * 0.74, t, 0.03);
  }
  duck(on) {
    this.dk = on;
    if (!this.ac) return;
    const t = this.ac.currentTime;
    this.mD.frequency.setTargetAtTime(on ? 620 : 18000, t, 0.08);
    this.eG.gain.setTargetAtTime(on ? 0 : this.v.se ** 2 * 0.74, t, 0.05);
  }
  buf(key, f) {
    if (!this.b.has(key)) {
      const a = f(), b = this.ac.createBuffer(1, a.length, SR);
      b.copyToChannel(a, 0);
      this.b.set(key, b);
    }
    return this.b.get(key);
  }
  get(n) {
    return SFX[n] ? this.buf(n, SFX[n]) : null;
  }
  play(n, { vol = 1, rate = 1, pan = 0 } = {}) {
    const ac = this.ac;
    if (!this.on) return;
    const now = ac.currentTime;
    if (now - (this.cool.get(n) ?? -1) < (n === "bump" || n === "wall" ? 0.12 : 0.03)) return;
    this.cool.set(n, now);
    const b = this.get(n);
    if (!b) return;
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = b;
    s.playbackRate.value = rate;
    g.gain.value = vol * (VOL[n] ?? 0.85);
    s.connect(g);
    if (pan) {
      const p = ac.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      g.connect(p).connect(this.sG);
    } else g.connect(this.sG);
    s.start();
  }
  // 曲の用意（読みこみ中に作る）
  prepare(id) {
    if (!SONGS[id] || !this.ac) return null;
    if (!this.songs.has(id)) {
      const keep = [...this.songs.keys()].filter((k) => k !== "menu");
      if (keep.length > 1) this.songs.delete(keep[0]);
      this.songs.set(id, render(id, SONGS[id]).catch(() => null));
    }
    return this.songs.get(id);
  }
  jingleBuf(j) {
    this.jb ??= {};
    return (this.jb[j] ??= render(j, JINGLES[j], true).catch(() => null));
  }
  async music(id) {
    this.want = id;
    if (!this.ac || this.cur?.id === id) return;
    this.stop(0.35, true);
    const tk = (this.tk = (this.tk ?? 0) + 1), q = await this.prepare(id);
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
    if (!q || !this.on) return;
    const ac = this.ac, s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime;
    s.buffer = q.buf;
    s.connect(g).connect(this.mG);
    s.start();
    if (this.cur) {
      this.cur.g.gain.setTargetAtTime(0.1, t, 0.06);
      this.cur.g.gain.setTargetAtTime(1, t + Math.max(0.5, q.loopEnd - 1.6), 0.25);
    }
  }
  // ---- エンジン1つ ----
  voice(key, type) {
    const old = this.vo.get(key);
    if (old && old.type === type) return old;
    if (old) this.kill(key);
    const ac = this.ac, E = ENG[type], v = { type };
    v.s = ac.createBufferSource();
    v.s.buffer = this.buf("eng" + type, () => engineWave(type));
    v.s.loop = true;
    v.pre = ac.createGain();
    v.sh = ac.createWaveShaper();
    v.sh.curve = this.curve ??= Float32Array.from({ length: 513 }, (_, i) => Math.tanh(((i - 256) / 256) * 2.2) / Math.tanh(2.2));
    v.f = ac.createBiquadFilter();
    v.f.type = "lowpass";
    v.f.Q.value = 0.9;
    let n = v.s.connect(v.pre).connect(v.sh);
    for (const [f, g] of E?.eq ?? []) {
      const q = ac.createBiquadFilter();
      q.type = "peaking";
      q.frequency.value = f;
      q.gain.value = g;
      q.Q.value = 1.1;
      n = n.connect(q);
    }
    v.g = ac.createGain();
    v.g.gain.value = 0;
    v.p = ac.createStereoPanner();
    n.connect(v.f).connect(v.g).connect(v.p).connect(this.eG);
    v.s.start(0, Math.random());
    v.r = 0;
    v.th = 0;
    this.vo.set(key, v);
    return v;
  }
  kill(key) {
    const v = this.vo.get(key);
    if (!v) return;
    const t = this.ac.currentTime;
    v.g.gain.cancelScheduledValues(t);
    v.g.gain.setTargetAtTime(0, t, 0.05);
    v.s.stop(t + 0.4);
    this.vo.delete(key);
  }
  run(v, rpm, thr, vol, dt, { pan = 0, dop = 1, far = 0 } = {}) {
    const t = this.ac.currentTime, S = (p, x, c = 0.025) => p.setTargetAtTime(x, t, c), ev = v.type === "ev", k = ev ? 0.35 + rpm / 7000 : rpm / REF;
    v.th = damp(v.th, thr, thr > v.th ? 16 : 9, dt);
    S(v.s.playbackRate, clamp(k * dop, 0.12, 6), 0.018);
    S(v.pre.gain, ev ? 0.8 : 0.55 + v.th * 0.75);
    const rr = rpm / 7000;
    S(v.f.frequency, ev ? 5200 : (420 + 3800 * v.th * (0.35 + rr) + 2600 * rr * rr) * (1 - far * 0.6), 0.03);
    const L = ev ? clamp(rpm / 9000, 0, 1) * (0.05 + 0.1 * v.th) : (0.1 + 0.16 * v.th + 0.09 * rr) * ENG[v.type].vol;
    S(v.g.gain, L * vol, 0.03);
    S(v.p.pan, clamp(pan, -0.9, 0.9), 0.05);
  }
  // タイヤと風と路面の音
  bed(i) {
    if (this.beds[i]) return this.beds[i];
    const ac = this.ac, o = {}, mk = (name, buf, chain) => {
      const s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = buf;
      s.loop = true;
      g.gain.value = 0;
      let n = s;
      for (const [type, f, q] of chain) {
        const b = ac.createBiquadFilter();
        b.type = type;
        b.frequency.value = f;
        b.Q.value = q;
        n = n.connect(b);
        o[name + "F"] ??= b;
      }
      n.connect(g).connect(this.eG);
      s.start(0, Math.random());
      o[name] = g;
      (o.src ??= []).push(s);
      o[name + "S"] = s;
    };
    const white = this.buf("white", () => loopNoise(2, nz));
    const squeal = this.buf("squeal", () => {
      const R = [reso(), reso(), reso(), reso()];
      return loopNoise(2.4, (t) => {
        const n = nz(), w = 1 + 0.035 * Math.sin(t * 27) + 0.02 * Math.sin(t * 61);
        return (R[0](n, 860 * w, 0.045).b * 0.32 + R[1](n, 1130 * w, 0.04).b * 0.34 + R[2](n, 1490 * w, 0.05).b * 0.2 + R[3](n, 2350, 0.2).b * 0.16) * (0.75 + 0.25 * Math.sin(t * 43));
      });
    });
    mk("wind", white, [["bandpass", 700, 0.5]]);
    mk("road", white, [["lowpass", 260, 0.7]]);
    mk("rough", white, [["bandpass", 180, 0.9]]);
    mk("sq", squeal, [["highpass", 420, 0.5]]);
    mk("scr", white, [["bandpass", 1900, 1.4]]);
    return (this.beds[i] = o);
  }
  // 毎フレーム。views: 人の車（いなければカメラが追う車）
  cars(race, focus, dt, { solo = false, level = 1 } = {}) {
    if (!this.on) return;
    const t = this.ac.currentTime, live = new Set(), n = focus.length;
    focus.forEach((r, i) => {
      const c = r.car, v = this.voice("me" + i, c.t.eng), sp = Math.abs(c.u);
      live.add("me" + i);
      this.run(v, Math.max(c.rpm, c.t.idle * 0.9), c.cut > 0 ? 0 : c.thr, (n > 1 ? 0.72 : 1) * level, dt, { pan: n > 1 ? (i ? 0.45 : -0.45) : 0 });
      const b = this.bed(i), S = (g, x, k = 0.05) => g.gain.setTargetAtTime(x * level * (n > 1 ? 0.7 : 1), t, k), hard = c.q.surf === 0 || c.q.surf === 6, k = clamp(sp / 62, 0, 1.2);
      const sl = hard ? Math.max(clamp((c.slipR - 1.0) * 1.1, 0, 1), clamp((c.slipF - 1.05) * 1.2, 0, 1) * 0.85, c.spin * 0.8, c.hand && sp > 3 ? 0.85 : 0) * clamp(sp / 7, 0, 1) : 0;
      S(b.sq, sl * 0.42, 0.045);
      b.sqS.playbackRate.setTargetAtTime(0.82 + clamp(sp / 60, 0, 1) * 0.3 - clamp(c.slipR - 1.5, 0, 1) * 0.12, t, 0.06);
      S(b.wind, k * k * 0.16 * (1 - c.draft * 0.5), 0.1);
      b.windF.frequency.setTargetAtTime(420 + k * 900, t, 0.1);
      S(b.road, k * (hard ? 0.15 : 0.05), 0.08);
      S(b.rough, (hard ? (c.q.onCurb ? 0.3 : 0) : 0.34) * clamp(sp / 18, 0, 1), 0.05);
      b.roughF.frequency.setTargetAtTime(c.q.onCurb ? 70 + sp * 3 : 150 + sp * 4, t, 0.05);
      S(b.scr, clamp(c.scrape, 0, 1) * clamp(sp / 16, 0, 1) * 0.3, 0.03);
    });
    // まわりの車
    if (!solo) {
      const me = focus[0]?.car;
      if (me) {
        const near = race.racers.filter((r) => !focus.includes(r) && !r.ghost).map((r) => ({ r, d: Math.hypot(r.car.x - me.x, r.car.z - me.z) })).filter((q) => q.d < 90).sort((a, b) => a.d - b.d).slice(0, 3);
        for (const { r, d } of near) {
          const c = r.car, key = "o" + r.id, v = this.voice(key, c.t.eng), dx = c.x - me.x, dz = c.z - me.z, l = d || 1;
          live.add(key);
          const cl = -((c.vx - me.vx) * dx + (c.vz - me.vz) * dz) / l, sd = -(dx * Math.cos(me.yaw) - dz * Math.sin(me.yaw)) / l;
          this.run(v, Math.max(c.rpm, c.t.idle), c.cut > 0 ? 0 : c.thr, (0.85 * level * (n > 1 ? 0.6 : 1)) / (1 + (d / 8) ** 2), dt, { pan: sd * clamp(d / 5, 0, 0.8), dop: clamp(1 + cl / 340, 0.75, 1.3), far: clamp(d / 70, 0, 1) });
        }
      }
    }
    for (const k of [...this.vo.keys()]) if (!live.has(k)) this.kill(k);
  }
  // ガレージで、選んだ車のエンジンをふかす
  blip(type) {
    if (!this.on) return;
    const v = this.voice("garage", type);
    v.t = 0;
    this.gar = v;
  }
  garage(dt, idle, red) {
    const v = this.gar;
    if (!v || !this.on || this.vo.get("garage") !== v) return;
    v.t += dt;
    const e = v.t < 0.25 ? v.t / 0.25 : v.t < 0.8 ? Math.exp(-(v.t - 0.25) * 2.6) : v.t < 1.1 ? 0.24 + (v.t - 0.8) * 2 : Math.exp(-(v.t - 1.1) * 1.7) * 0.84;
    const rpm = idle + (red * 0.72 - idle) * e;
    this.run(v, v.type === "ev" ? 9000 * e : rpm, e > 0.4 ? 0.8 : 0.1, 0.85 * Math.exp(-Math.max(0, v.t - 1.8) * 1.1), dt);
    if (v.t > 6) this.kill("garage"), (this.gar = null);
  }
  engineOff() {
    if (!this.ac) return;
    for (const k of [...this.vo.keys()]) this.kill(k);
    const t = this.ac.currentTime;
    for (const b of this.beds) if (b) {
      for (const n of ["wind", "road", "rough", "sq", "scr"]) {
        b[n].gain.cancelScheduledValues(t);
        b[n].gain.setTargetAtTime(0, t, 0.06);
      }
      for (const s of b.src) s.stop(t + 0.5);
    }
    this.beds = [];
  }
}
export const _test = { render, SFX, DR, SONGS, JINGLES, engineWave, ENG };
