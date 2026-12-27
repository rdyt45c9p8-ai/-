// 記録と設定。保存できない環境でも遊べるようにする
const KEY = "wasshoi-kart-v1";
const DEF = {
  set: { bgm: 0.7, se: 0.85, quality: "auto", easy: null, autoAcc: null, assist: null, shake: true, swap: false },
  last: { chars: ["kohaku", "mike"], karts: ["hayate", "korori"], cls: 1, mirror: false, course: "harbor", cup: "hanabi" },
  gp: {}, // `${cup}|${cls}|${mirror}` → 順位（0が1位）
  best: {}, // `${course}|${cls}` → { time, lap, char, kart }
  ghost: {}, // コース → { time, char, kart, data }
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
    const keep = this.d.set;
    mem = clone(DEF);
    mem.set = keep;
    this.save();
  },
};
// 走った線を小さくまとめる（差分にして16ビットで保存）
export function packGhost(a) {
  const b = new Int16Array(a.length + 4);
  for (let i = 0; i < a.length; i++) b[i] = i < 4 ? a[i] : a[i] - a[i - 4];
  const u = new Uint8Array(b.buffer, 0, a.length * 2);
  let s = "";
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
}
export function unpackGhost(s) {
  const t = atob(s), u = new Uint8Array(t.length + (t.length % 2));
  for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i);
  const b = new Int16Array(u.buffer), o = new Array(b.length);
  for (let i = 0; i < b.length; i++) o[i] = i < 4 ? b[i] : o[i - 4] + b[i];
  return o;
}
