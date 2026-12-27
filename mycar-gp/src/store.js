// 記録と設定。保存できない環境でも遊べるようにする
const KEY = "mycar-gp-v1";
const DEF = {
  set: { bgm: 0.6, se: 0.85, quality: "auto", easy: true, manual: false, line: true, shake: true, view: 0 },
  last: { cars: ["akatsuki", "ruribi"], level: 1, course: "shiokaze", mirror: false, laps: 0 },
  best: {}, // `${course}|${mirror}` → { lap, time, car }
  ghost: {}, // コース → { lap, car, data, dt }
  cup: {}, // 強さ → いちばん良かった順位（0が1位）
  wins: {}, // コース → 強さごとの最高順位
  seen: false,
};
const clone = (o) => JSON.parse(JSON.stringify(o));
let mem = null;
export const store = {
  get d() {
    if (mem) return mem;
    let s = null;
    try {
      s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    } catch {}
    mem = clone(DEF);
    if (s) for (const k in mem) if (s[k] !== undefined) mem[k] = typeof mem[k] === "object" && mem[k] ? { ...mem[k], ...s[k] } : s[k];
    return mem;
  },
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(mem));
      return true;
    } catch {
      return false;
    }
  },
  wipe() {
    const { set, last } = this.d;
    mem = clone(DEF);
    Object.assign(mem, { set, last, seen: true });
    this.save();
  },
};
// 走った線を小さくまとめる（差分にして16ビットで保存）。1こまは4つの数
export function packGhost(a) {
  const b = new Int16Array(a.length);
  for (let i = 0; i < a.length; i++) b[i] = i < 4 ? a[i] : a[i] - a[i - 4];
  const u = new Uint8Array(b.buffer);
  let s = "";
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
}
export function unpackGhost(s) {
  const t = atob(s), u = new Uint8Array(t.length);
  for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i);
  const b = new Int16Array(u.buffer), o = new Int32Array(b.length);
  for (let i = 0; i < b.length; i++) o[i] = i < 4 ? b[i] : ((o[i - 4] + b[i]) << 16) >> 16;
  return o;
}
