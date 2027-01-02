// ───────── 共通の小道具 ─────────
const TAU = Math.PI * 2;
const PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeIn = (t) => Math.pow(clamp01(t), 3);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
const turnTo = (a, b, max) => a + clamp(angDiff(a, b), -max, max);
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const randS = (a) => (Math.random() * 2 - 1) * a;
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const col = (h) => new THREE.Color(h);
const hyp = Math.hypot;
const $ = (id) => document.getElementById(id);

// 毎回同じ地形になるように、種つきの乱数を使う
function seeded(seed) {
  let s = seed >>> 0;
  const f = (a = 1, b) => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return b === undefined ? r * a : a + r * (b - a);
  };
  f.pick = (arr) => arr[(f() * arr.length) | 0];
  return f;
}

// なめらかな2次元ノイズ
const noise2 = (() => {
  const h = (x, y) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const u = smooth(x - xi), v = smooth(y - yi);
    return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
  };
})();
const fbm = (x, y, o = 4) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; } return s; };

function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}
function canvasTex(w, h, draw, o = {}) {
  const t = new THREE.CanvasTexture(makeCanvas(w, h, draw));
  t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = o.aniso || 4;
  return t;
}

const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

// ───────── セーブ（この端末のブラウザに保存。使えないときも動く） ─────────
const SAVE_KEY = 'arkaion-save-v1', VEH_OK = { republic: ['u1', 'u2', 'u3', 'u4', 'u5', 'u16', 'u19', 'u21', 'u25', 'u26', 'u29', 'u30', 'u34', 'u35', 'u39', 'u40', 'u44', 'u46', 'u47'], empire: ['u6', 'u7', 'u8', 'u9', 'u10', 'u17', 'u20', 'u22', 'u23', 'u24', 'u28', 'u31', 'u32', 'u33', 'u36', 'u37', 'u41', 'u42', 'u45'] }; for (const k in VEH_OK) VEH_OK[k].push('u0', 'u11', 'u12', 'u13', 'u14', 'u15', 'u18', 'u27', 'u38', 'u43', 'x01', 'x02', 'x03', 'ace', 'tank', 'jet', 'spider', 'wheel', 'titan');
const save = {
  side: 'republic', cleared: { republic: 0, empire: 0 }, money: 0, alka: null, deco: [], best: {}, survival: 0, mech: 0, own: null, mini: {}, prep: {}, dv: 0, id: '', lord: [], gifts: [], tally: {}, day: { d: '', c: {}, got: [] }, ach: [], giants: [],
  // 機体は陣営ごと、部品と塗装は機体ごとに覚える
  vehs: { republic: 'u0', empire: 'u0' }, kits: {}, paints: {},
  // see と fit は、買う前に見ているだけの機体と部品（記録には残さない。04i-shop.js）
  see: null, fit: null,
  get veh() { return this.see && this.see.side === this.side ? this.see.v : this.vehs[this.side]; }, set veh(v) { this.fit = null; if (shop.has(v)) { this.see = null; this.vehs[this.side] = v; } else this.see = { side: this.side, v }; },
  get paint() { return this.paints[this.veh] || 0; }, set paint(v) { this.paints[this.veh] = v; },
  get kit() { const v = this.veh; if (this.fit && this.fit.v === v) return this.fit.kit; return this.kits[v] || (this.kits[v] = fixKit()); },
  // 見た目（色、模様、仕上げ）と調整は機体ごと、印は全部の機体で同じ。sets は保存した組み合わせ
  looks: {}, tunes: {}, mark: { ...MARK0 }, sets: Array(SLOTS).fill(null),
  get look() { const v = this.veh; return this.looks[v] || (this.looks[v] = fixLook()); },
  get tune() { const v = this.veh; return this.tunes[v] || (this.tunes[v] = fixTune()); },
  up: { armor: 0, gen: 0, fire: 0, blade: 0 },
  // crew：陣営で最後に選んだパイロットと、「陣営-機体」ごとに決めたパイロット。train：パイロットごとの養成の段
  crew: { republic: 1, empire: 8 }, train: {},
  opt: { bgm: 7, se: 8, voice: 8, sens: 5, quality: 'auto', invertY: false, shake: true, rumble: true, level: 1, aim: true, auto: false, lefty: false, bsize: 10, bup: 0 },
  // 対戦の設定（side、veh、set は、0 が1P、1 が2Pか1台目のCPU、2 と 3 がほかのCPU）。pair：2Pは敵か味方か、hc：ハンデ
  vs: { two: false, net: false, form: '1v1', pair: 'foe', hc: true, side: ['republic', 'empire', 'empire', 'republic', 'empire', 'republic'], veh: ['u1', 'u10', 'u6', 'u3', 'u9', 'u5'], stage: '', need: 2, time: 90, lv: 1, ck: 0, dev: ['', ''], set: ['', '', '', '', '', ''], plt: ['', '', '', '', '', ''] },
  // got：クラウドから届いた記録。なければ、この端末の記録を読む
  load(got) {
    try {
      let d = got || JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); const H = !got && /^#save=([\w-]+)$/.exec(location.hash); if (!got) this.had = !!d;
      // ほかのページから、記録を持ってきたとき。ここでまだ遊んでいなければ使う
      if (H) { history.replaceState(null, '', location.pathname + location.search); if (!d || !d.money && !d.survival && !Object.values(d.cleared || {}).some(Boolean)) { d = this.unpack(H[1]) || d; this.moved = !!d; } }
      if (!d) return;
      for (const k of ['money', 'survival']) if (typeof d[k] === 'number') this[k] = d[k];
      for (const k of ['side']) if (typeof d[k] === 'string') this[k] = d[k];
      // 担当の整備士、ミニゲーム、実績、贈り物などは、確かめてから丸ごと戻す
      { const q = this.clean(d); if (q) for (const k of ['alka', 'deco', 'mech', 'own', 'mini', 'prep', 'id', 'lord', 'gifts', 'tally', 'day', 'ach', 'giants', 'dv']) this[k] = q[k]; }
      Object.assign(this.cleared, d.cleared); Object.assign(this.best, d.best); Object.assign(this.up, d.up); Object.assign(this.opt, d.opt); for (const k of ['vehs', 'kits', 'paints']) if (d[k] && typeof d[k] === 'object') Object.assign(this[k], d[k]); for (const v in this.kits) this.kits[v] = fixKit(this.kits[v], v);
      if (d.crew && typeof d.crew === 'object') for (const k in d.crew) if (/^(republic|empire)(-\w{2,6})?$/.test(k)) this.crew[k] = whole(d.crew[k], 1, 15); if (d.train && typeof d.train === 'object') for (let p = 1; p < 16; p++) if (Array.isArray(d.train[p])) this.train[p] = [0, 1, 2, 3, 4, 5].map((i) => whole(d.train[p][i], 0, 5));
      for (const k of ['looks', 'tunes']) if (d[k] && typeof d[k] === 'object') for (const v in d[k]) this[k][v] = (k === 'looks' ? fixLook : fixTune)(d[k][v]); this.mark = fixMark(d.mark);
      if (Array.isArray(d.sets)) this.sets = Array.from({ length: clamp(d.sets.length, SLOTS, 16) }, (_, i) => { const q = d.sets[i]; return q && typeof q.veh === 'string' && typeof q.side === 'string' ? { side: q.side, veh: q.veh, paint: whole(q.paint, 0, 99), kit: fixKit(q.kit, q.veh), look: fixLook(q.look), tune: fixTune(q.tune) } : null; });
      if (d.vs && typeof d.vs === 'object') for (const k in this.vs) { const a = this.vs[k], b = d.vs[k]; if (Array.isArray(a)) { if (Array.isArray(b)) this.vs[k] = a.map((q, i) => (typeof b[i] === 'string' ? b[i] : q)); } else if (typeof b === typeof a) this.vs[k] = b; }
    } catch (e) { /* 保存が読めない環境では初期値のまま遊べる */ }
  },
  // 記録をアドレスに入れられる文字にする、戻す
  pack() { try { this.store(); return btoa(String.fromCharCode(...new TextEncoder().encode(localStorage.getItem(SAVE_KEY) || ''))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); } catch (e) { return ''; } },
  unpack(t) { try { return this.clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))))); } catch (e) { return null; } },
  // 外から届いた記録を確かめる
  clean(d) {
    try {
      const ids = (a) => (Array.isArray(a) ? a.filter((v) => /^[a-z0-9_]{1,16}$/.test(v)).slice(0, 60) : []), str1 = (v) => (/^[\d-]{0,10}$/.test(v) ? v : ''), str = (a, r) => (Array.isArray(a) ? [0, 1, 2, 3, 4, 5].map((i) => (r.test(a[i]) ? String(a[i]) : '')) : undefined), o = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), n = (v, a, b) => (Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v))) : a), sides = ['republic', 'empire']; if (!d || typeof d !== 'object') return null;
      // アドレスはだれでも書けるので、使える形のものだけを通す
      const veh = (s, v) => VEH_OK[s].includes(v), pickN = (src, base, a, b) => Object.fromEntries(Object.keys(base).filter((k) => Number.isFinite(o(src)[k])).map((k) => [k, n(src[k], a, b)])), own = (m, f) => Object.fromEntries(Object.entries(o(m)).filter(([k]) => veh('republic', k) || veh('empire', k)).map(([k, v]) => [k, f(v)])), V = o(d.vs), set = (a, f) => (Array.isArray(a) ? a.map(f) : undefined);
      const pickB = (v, m) => Object.fromEntries(Object.entries(o(v)).filter(([k, q]) => /^(memo|weld|wire|range|jet|drone|bolt|cool|stack|wave)$/.test(k) && Number.isFinite(q)).map(([k, q]) => [k, n(q, 0, m)]));
      return { side: sides.includes(d.side) ? d.side : 'republic', cleared: pickN(d.cleared, this.cleared, 0, 20), best: Object.fromEntries(Object.entries(o(d.best)).filter(([k, v]) => /^(republic|empire)(1?[0-9])$/.test(k) && ['S', 'A', 'B', 'C'].includes(v))), money: n(d.money, 0, 9999999), alka: Number.isFinite(d.alka) ? n(d.alka, 0, 99999) : null, deco: Array.isArray(d.deco) ? [...new Set(d.deco.filter((v) => /^[pfk]\d{1,2}$/.test(v)))].slice(0, 60) : [], survival: n(d.survival, 0, 999), mech: n(d.mech, 0, 9), own: Array.isArray(d.own) ? d.own.filter((v) => /^[a-z0-9]{2,6}$/.test(v)).slice(0, 1200) : null, mini: pickB(d.mini, 100), prep: pickB(d.prep, 3), id: /^[2-9A-HJ-NP-Z]{8}$/.test(d.id) ? d.id : '', lord: ids(d.lord).filter((k) => ['u15', 'u27', 'u38', 'u43', 'x01', 'x02', 'x03', 'p15'].includes(k)), gifts: Array.isArray(d.gifts) ? d.gifts.filter((v) => /^[2-9A-HJ-NP-Z]{10}$/.test(v)).slice(-300) : [], tally: Object.fromEntries(Object.entries(o(d.tally)).filter(([k, v]) => /^[a-z]{1,8}$/.test(k) && Number.isFinite(v)).map(([k, v]) => [k, n(v, 0, 1e9)])), day: { d: str1(o(d.day).d), c: Object.fromEntries(Object.entries(o(o(d.day).c)).filter(([k, v]) => /^[a-z]{1,8}$/.test(k) && Number.isFinite(v)).map(([k, v]) => [k, n(v, 0, 1e9)])), got: ids(o(d.day).got) }, ach: ids(d.ach), dv: n(d.dv, 0, 2), giants: ids(d.giants), vehs: Object.fromEntries(sides.filter((s) => veh(s, o(d.vehs)[s])).map((s) => [s, d.vehs[s]])), kits: own(d.kits, (v) => o(v)), paints: own(d.paints, (v) => n(v, 0, 99)), looks: own(d.looks, (v) => o(v)), tunes: own(d.tunes, (v) => v), mark: o(d.mark), sets: set(d.sets, (q) => (q && sides.includes(q.side) && veh(q.side, q.veh) ? q : null)), up: pickN(d.up, this.up, 0, 5), crew: o(d.crew), train: o(d.train), opt: { ...pickN(d.opt, { bgm: 0, se: 0, voice: 0, sens: 0 }, 0, 10), ...pickN(d.opt, { level: 0 }, 0, 2), ...pickN(d.opt, { bsize: 0 }, 8, 14), ...pickN(d.opt, { bup: 0 }, 0, 10), ...Object.fromEntries(['invertY', 'shake', 'rumble', 'aim', 'auto', 'lefty'].filter((k) => typeof o(d.opt)[k] === 'boolean').map((k) => [k, d.opt[k]])) },
        vs: { stage: /^\w{0,12}$/.test(V.stage) ? V.stage : '', need: V.need, time: V.time, lv: V.lv, ck: V.ck === 1 ? 1 : 0, hc: V.hc, pair: V.pair, set: str(V.set, /^\d{0,2}$/), plt: str(V.plt, /^\d{0,2}$/), form: ['1v1', '1v1v1', '1v1v1v1', '2v1', '1v2', '2v2', '3v3'].includes(V.form) ? V.form : '1v1', side: [0, 1, 2, 3, 4, 5].map((i) => (sides.includes(o(V.side)[i] ?? (V.side || [])[i]) ? V.side[i] : this.vs.side[i])), veh: [0, 1, 2, 3, 4, 5].map((i) => { const s = sides.includes((V.side || [])[i]) ? V.side[i] : this.vs.side[i], v = (V.veh || [])[i]; return veh(s, v) ? v : s === this.vs.side[i] ? this.vs.veh[i] : VEH_OK[s][0]; }) } };
    } catch (e) { return null; }
  },
  // 初めの値に戻す
  reset() { Object.assign(this, JSON.parse(this.zero)); },
  store() {
    try {
      const { side, cleared, money, alka, deco, best, survival, mech, own, mini, prep, id, lord, gifts, tally, day, ach, giants, dv, vehs, kits, paints, looks, tunes, mark, sets, up, crew, train, opt, vs } = this;
      localStorage.setItem(SAVE_KEY, JSON.stringify({ side, cleared, money, alka, deco, best, survival, mech, own, mini, prep, id, lord, gifts, tally, day, ach, giants, dv, vehs, kits, paints, looks, tunes, mark, sets, up, crew, train, opt, vs })); if (this.hook) this.hook();
    } catch (e) { /* 保存できない環境では何もしない */ }
  },
};
{ const { side, cleared, money, alka, deco, best, survival, mech, own, mini, prep, id, lord, gifts, tally, day, ach, giants, dv, vehs, kits, paints, looks, tunes, mark, sets, up, crew, train, opt, vs } = save; save.zero = JSON.stringify({ side, cleared, money, alka, deco, best, survival, mech, own, mini, prep, id, lord, gifts, tally, day, ach, giants, dv, vehs, kits, paints, looks, tunes, mark, sets, up, crew, train, opt, vs }); }
save.load(); if (save.moved) save.store();
