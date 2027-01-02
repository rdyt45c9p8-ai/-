// ───────── 管理者だけの特別なキャラ3体：空母ギガキャリア、隊長機、艦載機 ─────────
// 形は 04p-fleet-data.js の点から組み立てる。色の文字：a 主、b 副、c 差し色、d 金属、e 白い印、f 船体、h 窓の明かり、v 赤い印、x 黒、y ガラス、g 光
const FLEET_PAL = {
  carrier: { a: '#747b82', b: '#525a62', c: '#c4603c', d: '#3a4046', e: '#cfd4d6', f: '#40474e', g: '#6fd0ff', h: '#ffbe4a', v: '#4b5157', x: '#1f2327', y: '#f0bd3c', w: '#6fd0ff', k: '#2a3a46', m: '#b9bdc2', s: '#525a62' },
  leader: { a: '#61666b', b: '#57524a', c: '#a9d8b8', d: '#46423d', e: '#d6d9d9', f: '#474c50', g: '#55eef5', h: '#55eef5', v: '#ff4a3a', x: '#1a1c20', y: '#1f6674', w: '#55eef5', k: '#1d4a55', m: '#b9bdc2', s: '#57524a' },
  fighter: { a: '#868d94', b: '#5f666d', c: '#d8d65a', d: '#343a40', e: '#d5d9db', f: '#42484f', g: '#62bcff', h: '#62bcff', v: '#e0473a', x: '#20252a', y: '#333d47', w: '#62bcff', k: '#2a3a46', m: '#b9bdc2', s: '#5f666d' },
};
// 色の文字ごとの、表面の模様（armorMaps の番号）
const FLEET_TEX = { a: 2, b: 1, c: 0, d: 8, e: 0, f: 4, g: 0, h: 0, v: 0, x: 0, y: 0 };
const fleetPts = (n) => { const F = FLEET[n]; if (!F.P) { const b = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); F.P = new Int16Array(b(F.d).buffer); F.N = new Int8Array(b(F.n).buffer); F.d = F.n = ''; } return F; };
// 1つの部品を、MechKit に足せる形にする。模様は、面の向きごとに正面から当てる（1ます＝T）
const fleetGeo = (F, at, n, tex, T) => {
  const p = new Array(n * 3), m = new Array(n * 3), u = new Array(n * 2), e = new Array(n).fill(0); for (let i = 0; i < n * 3; i++) { p[i] = F.P[at * 3 + i] / 400; m[i] = F.N[at * 3 + i] / 127; }
  for (let i = 0; i < n; i += 3) {
    const k = i * 3, ax = Math.abs(p[k + 4] - p[k + 1]), q = [0, 1, 2].map((j) => Math.abs(m[k + j])), A = q[0] > q[1] && q[0] > q[2] ? [2, 1] : q[1] > q[2] ? [0, 2] : [0, 1]; void ax;
    const a = [0, 1, 2].map((j) => [p[k + j * 3 + A[0]] / T, p[k + j * 3 + A[1]] / T]), x0 = Math.min(a[0][0], a[1][0], a[2][0]), y0 = Math.min(a[0][1], a[1][1], a[2][1]), w = Math.max(a[0][0], a[1][0], a[2][0]) - x0, h = Math.max(a[0][1], a[1][1], a[2][1]) - y0;
    // ますに入る面は続きの模様、はみ出す大きな面は縮めて当てる
    const fit = (lo, sz) => { const f = Math.floor(lo); return sz > 1 ? [lo, 1 / sz] : lo + sz - f > 1 ? [lo + sz - 1, 1] : [f, 1]; }, X = fit(x0, w), Y = fit(y0, h); a.forEach(([x, y], j) => { const c = cellUV(tex, clamp01((x - X[0]) * X[1]), clamp01((y - Y[0]) * Y[1])); u[(i + j) * 2] = c[0]; u[(i + j) * 2 + 1] = c[1]; });
  }
  return { p, u, e, n: m };
};
// 形を骨に付ける。o.only=使う色だけ、o.into=全部を1つの骨へ（s=大きさ、x,y,z=場所、ang=動く所の角度）
function fleetAdd(k, n, o = {}) {
  const F = fleetPts(n); let at = 0; const T = n === 'carrier' ? 7 : 5;
  for (const [b, c, N] of F.idx) {
    const from = at; at += N; if (o.only && !o.only.includes(c)) continue; const g = fleetGeo(F, from, N, FLEET_TEX[c], T);
    if (!o.into) { k.add(b, g, c); continue; }
    const B = F.bones[b] || [0, 0, 0], A = F.ang[b], r = A ? A[1] * (o.ang || 0) : 0, s = o.s || 1, M = new THREE.Matrix4().makeTranslation(o.x || 0, o.y || 0, o.z || 0).multiply(new THREE.Matrix4().makeScale(s, s, s)).multiply(new THREE.Matrix4().makeTranslation(...B)).multiply(A && A[0] === 'y' ? new THREE.Matrix4().makeRotationY(r) : new THREE.Matrix4()); k.add(o.into, g, c); k.parts[k.parts.length - 1].mat = M;
  }
}
// 噴射口の場所だけを教える（形はもう付いている）
const fleetJet = (k, b, r, x, y, z, d = [0, 0, -1]) => (k.nozzles = k.nozzles || []).push({ bone: b, x, y, z, dir: V3(...d), r });
// 選んだ塗装を重ねる。はじめの色は、もとの絵の色
const fleetPal = (n, p) => (p && p.fleet !== n ? { ...FLEET_PAL[n], ...Object.fromEntries(['a', 'b', 'c', 'g', 'name'].filter((q) => p[q]).map((q) => [q, q === 'b' ? p.s || p.b : p[q]])), s: p.s || p.b || FLEET_PAL[n].s, f: p.f || FLEET_PAL[n].f, d: p.d && p.fleet ? p.d : FLEET_PAL[n].d } : { ...FLEET_PAL[n], ...p });
// 甲板に止まっている艦載機の場所（空母のもとの3Dモデルと同じ12か所。先頭から順に飛び立つ）
const PARK = [[3.173, -0.046], [2.1, -0.046], [3.173, 1.598], [2.1, 1.598], [3.173, 3.196], [2.1, 3.196], [-3.584, 1.689], [-3.584, 3.287], [0.457, 7.852], [-0.913, 7.852], [0.457, 9.496], [-0.913, 9.496]], PK = 2.5, PKX = (x) => -(x - 0.163) * PK;
function buildCarrier(pal) {
  const k = new MechKit(), F = fleetPts('carrier'), H = 11.6; k.o = { anim: 'carrier' }; k.bone('hips', null, 0, H, 0).bone('chest', 'hips', 0, 2, 4).bone('rifle', 'hips', 0, -3.95, 26);
  for (const b in F.bones) { const B = F.bones[b], i = b.slice(2); if (b.startsWith('tg')) k.bone(b, 't' + i, 0, 0, 0); else k.bone(b, 'hips', ...B); }
  PARK.forEach(([x, z], i) => k.bone('ac' + i, 'hips', PKX(x), -1.013 * PK, -z * PK)); k.bone('ac12', 'hips', PKX(2.191), -1.022 * PK, -6.072 * PK);
  fleetAdd(k, 'carrier'); PARK.forEach((_, i) => fleetAdd(k, 'fighter', { into: 'ac' + i, s: 0.47 * PK / 6.2, only: 'abcfy', ang: 1 })); fleetAdd(k, 'leader', { into: 'ac12', s: 0.47 * PK / 6.4, only: 'abdfyv' });
  for (const x of [-1.095, 0, 1.095]) fleetJet(k, 'hips', 0.95, -x * PK, -2.04 * PK, -10.25 * PK); for (const s of [1, -1]) { fleetJet(k, 'hips', 1.3, 3.835 * s * PK, -2.5 * PK, -9.15 * PK); for (const x of [3.577, 4.143]) fleetJet(k, 'hips', 0.75, (x - 0.163 + 0.163) * s * PK, -1.15 * PK, -10.15 * PK); }
  const bow = [[0.686, -1.55], [0.228, -1.66], [-0.228, -1.66], [-0.686, -1.55]].map(([x, y]) => ['hips', x * PK, y * PK, 26.4]), tur = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) { const s = i === 6 ? 1 : i < 2 ? 0.9 : 0.8; tur.push(['tg' + i, (j ? 0.2 : -0.2) * s, 0, (i === 6 ? 1.16 : i < 2 ? 1.01 : 0.82) * PK]); }
  k.mz = { ggr: bow, gtu: tur, gac: [['hips', -5.4, -1.6, 22], ['hips', 5.4, -1.6, 12]], gme: [['hips', 0, -4.05, 27]], gvm: Array.from({ length: 8 }, (_, i) => ['hips', (i % 2 ? 5.1 : 6.3), -1.6, 6 + (i >> 1) * 1.7]) }; return k.build(fleetPal('carrier', pal));
}
function buildLeader(pal) {
  const k = new MechKit(), F = fleetPts('leader'); k.o = { anim: 'wing', vtol: true, ang: F.ang }; k.bone('hips', null, 0, 4.4, 0).bone('chest', 'hips', 0, 0, 0); for (const b in F.bones) k.bone(b, 'hips', ...F.bones[b]); fleetAdd(k, 'leader');
  fleetJet(k, 'p3', 0.95, 0, 0, -2.5); k.mz = { lga: [['hips', 0.9, -0.9, 7.2], ['hips', -0.9, -0.9, 7.2]], lms: [['hips', 2.9, -1.5, 0.5], ['hips', -2.9, -1.5, 0.5], ['hips', 4.3, -1.4, -0.4], ['hips', -4.3, -1.4, -0.4]], lst: [['hips', 0, 1, 0]], lbm: [['hips', 0.8, -2, 0.4], ['hips', -0.8, -2, 0.4]], lbe: [['hips', 0, -1.3, 7.4]] }; return k.build(fleetPal('leader', pal));
}
function buildFighter(pal) {
  const k = new MechKit(), F = fleetPts('fighter'); k.o = { anim: 'wing', ang: F.ang }; k.bone('hips', null, 0, 4.2, 0).bone('chest', 'hips', 0, 0, 0); for (const b in F.bones) k.bone(b, 'hips', ...F.bones[b]); fleetAdd(k, 'fighter');
  for (const s of [1, -1]) fleetJet(k, 'hips', 0.8, 1.88 * s, -1.33, -10.3); k.mz = { fva: [['hips', 0.55, -0.9, 7.4], ['hips', -0.55, -0.9, 7.4]], fms: [['hips', 2.6, -1.9, 0.5], ['hips', -2.6, -1.9, 0.5]], fro: [['hips', 1.7, -2, 1.5], ['hips', -1.7, -2, 1.5]], fbo: [['hips', 0, -2, 0]], ffl: [['hips', 0, 0, -9]] }; return k.build(fleetPal('fighter', pal));
}
{
  const P = (n, name, o) => ({ ...FLEET_PAL[n], fleet: n, name, ...o });
  Object.assign(VEH, {
    x01: { cls: 'H', name: 'ギガキャリア', en: 'GIGA-CARRIER', type: '飛行空母', note: '空を飛ぶ巨大な旗艦。7基の砲塔で全方向を撃ち、甲板から艦載機を飛ばす。とても硬いが、足は遅い', build: buildCarrier, ult: 'メガビーム', gun: true, w: '#6fd0ff', bw: 1, pals: [P('carrier', '旗艦の鉄色'), P('carrier', '夜の艦隊', { a: '#343b45', b: '#252b33', c: '#d7a13a', f: '#1d2228' }), P('carrier', '氷の海', { a: '#a9b6bf', b: '#6f808c', c: '#2f6fa8', f: '#4b5964' })], K: { hp: 6800, walk: 19, boost: 40, dash: 88, r: 14, h: 23, turn: 1.9, poise: 1400, scale: 1, cam: [84, 31], eye: 12, fly: true, turret: true, heavy: true, mega: true, alt: 32, boom: 5 }, bar: [5, 1, 5] },
    x02: { cls: 'L', name: '艦載機スカイレイド', en: 'SKYRAID', type: '艦載戦闘機', note: '空母から飛び立つ可変翼の戦闘機。加速すると翼をたたみ、とても速く飛ぶ', build: buildFighter, ult: '流星突撃', w: '#62bcff', pals: [P('fighter', '艦隊の灰色'), P('fighter', '夜間迎撃', { a: '#3a4250', b: '#2a303a', c: '#62bcff', f: '#22272e' }), P('fighter', '砂漠の迷い鳥', { a: '#b39a72', b: '#8a7350', c: '#c9482c', f: '#5d4f3a' })], K: { hp: 1700, walk: 56, boost: 138, dash: 190, r: 4.8, h: 7.6, turn: 7, poise: 140, scale: 1, cam: [38, 13], eye: 4.6, fly: true, sweep: true }, bar: [3, 5, 3] },
    x03: { cls: 'M', name: '隊長機ゴーストリード', en: 'GHOST LEAD', type: '垂直離着陸機', note: '艦載機をまとめる隊長の機体。止まると背中のふたが開いて空中に浮き、ステルス迷彩で姿を消せる', build: buildLeader, ult: '一斉攻撃', gun: true, w: '#55eef5', pals: [P('leader', '隊長の黒鉄'), P('leader', '白い幽霊', { a: '#c3c8cb', b: '#8a9094', c: '#e0473a', f: '#565b5f' }), P('leader', '緋の隊長', { a: '#7a2226', b: '#48181b', c: '#f0c24a', f: '#2c1618' })], K: { hp: 2900, walk: 50, boost: 112, dash: 165, r: 5.2, h: 8, turn: 6.4, poise: 260, scale: 1, cam: [40, 14], eye: 5, fly: true }, bar: [4, 5, 4] },
  });
  Object.assign(TRIG0, { x01: [0, 1, 2], x02: [0, 1, 2], x03: [0, 1, 2] }); Object.assign(GUN0, { x01: [0, 1, 2], x02: [0, 1, 4], x03: [0, 1, 2] });
}
// 空母から飛び立つ艦載機。甲板に止まっている機体と同じ形
DRONE.x02 = (k, b) => fleetAdd(k, 'fighter', { into: b, only: 'abcfxyvg', ang: 0.6 }); DRONE_R.x02 = []; DPAL.x02 = FLEET_PAL.fighter;
const WING_DR = { id: 'x02', n: '艦載機', f: 'jet', num: 6, home: 1, dmg: 15, cd: 0.1, st: 6, c: '#8fd4ff', v: 92, s: 0.3, rm: 2.6, rd: 62 };
