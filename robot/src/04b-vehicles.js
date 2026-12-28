// ───────── 乗れる機体：動き方も武器も1台ごとに違う ─────────
// hp=耐久, walk/boost=速さ, r/h=大きさ, turn=旋回, cam=[カメラの距離, 高さ], eye=照準の高さ
const VEH = {
  ace: { cls: 'S', type: '歩行機', note: '光の剣で3段まで斬れる。何でもこなす', blade: true, ult: '一閃', K: { hp: 1000, walk: 25, boost: 66, r: 4.2, h: 16, turn: 7, poise: 130, scale: 1, cam: [35, 15.5], eye: 11 }, bar: [3, 3, 3] },
  tank: { cls: 'S', fk: 0.92, name: 'サンドレイ', en: 'SANDRAY', type: 'ホバー戦車', note: '武器は4つ。走りながら別の向きを撃てる', build: buildTank, ult: '全門斉射', gun: true, K: { hp: 1380, walk: 29, boost: 60, r: 5.6, h: 8.6, turn: 3.6, poise: 230, scale: 1.2, cam: [34, 13], eye: 6.4, turret: true, hover: true }, bar: [4, 3, 4] },
  jet: { cls: 'S', fk: 1.1, name: 'ヴェスパー', en: 'VESPER', type: '戦闘機', note: 'ずっと空を飛ぶ。武器は2つ、装甲はうすい', build: buildJet, ult: '流星突撃', K: { hp: 740, walk: 48, boost: 110, r: 4.6, h: 8, turn: 6, poise: 110, scale: 1.1, cam: [37, 13], eye: 5, fly: true }, bar: [2, 5, 3] },
  spider: { cls: 'S', name: 'アラクネ', en: 'ARACHNE', type: '六脚機', note: '建物や岩の壁を登れる。敵を止める武器が多い', build: buildSpider, ult: '全門斉射', gun: true, K: { hp: 1080, walk: 31, boost: 62, r: 5.6, h: 11.5, turn: 6, poise: 190, scale: 1, cam: [37, 15.5], eye: 10.4, climb: true }, bar: [3, 3, 4] },
  wheel: { cls: 'S', fk: 1.15, name: 'ロンド', en: 'RONDO', type: '一輪機', note: '武器は2つ。近くを駆け抜けて戦う', build: buildWheel, ult: '流星突撃', K: { hp: 800, walk: 47, boost: 118, r: 4.4, h: 12, turn: 9, poise: 120, scale: 1.08, cam: [34, 14.5], eye: 6.6 }, bar: [2, 5, 3] },
  titan: { cls: 'S', fk: 0.8, name: 'ドルメン', en: 'DOLMEN', type: '重砲撃機', note: '武器を5つとも積んで歩く。火力は高いが、足は遅い', build: buildTitan, ult: '全門斉射', gun: true, K: { hp: 1850, walk: 13, boost: 33, r: 6.2, h: 19, turn: 4.2, poise: 420, scale: 1.16, cam: [42, 19], eye: 13.5, heavy: true, both: true }, bar: [5, 1, 5] },
};
const vehName = (side, v) => VEH[v].name || SIDE[side].ace;
const vehEn = (side, v) => VEH[v].en || SIDE[side].aceEn;
const FLAT = PI / 2; // 板を水平に寝かせる角度（形のYが前を向く）

// ── ホバー戦車 サンドレイ：エイのように平たい車体に、全周砲塔 ──
function buildTank(pal) {
  const k = new MechKit(); k.o = { anim: 'tank' };
  k.bone('hips', null, 0, 3.0, 0).bone('chest', 'hips', 0, 1.25, -0.7).bone('rifle', 'chest', 0, 1.15, 2.1).bone('pack', 'chest', 0, 1.6, -2.7).bone('head', 'chest', -1.35, 2.3, -0.4);
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([x, z], i) => k.bone('pad' + i, 'hips', 4.1 * x, -0.55, 3.7 * z));
  // 車体
  k.add('hips', G.box(5.4, 1.7, 11.2, { bx: 0.8, tx: 0.84, fx: 0.66, fy: 0.5, sy: -0.35, c: 0.34, t: 2 }), 'a', 0, 0, 0.2).add('hips', G.box(3.4, 0.7, 5.2, { tx: 0.8, fx: 0.7, fy: 0.6, c: 0.16, t: 1 }), 'b', 0, 0.86, 3.0, 0.1).add('hips', G.box(4.2, 1.0, 9.6, { t: 4 }), 'f', 0, -0.9, 0);
  k.add('hips', G.box(1.7, 0.5, 1.5, { fx: 0.7, fy: 0.5, c: 0.1, t: 10, tt: 10 }), 'k', 0, 1.05, 4.6, 0.14).add('hips', G.box(3.6, 1.3, 1.2, { t: 3 }), 'd', 0, 0.1, -5.5);
  for (const s of [-1, 1]) {
    // ひれのような側面装甲
    k.add('hips', G.plate([[0, 5.8], [1.6, 5.0], [4.0, 1.0], [4.5, -2.4], [3.4, -5.4], [1.4, -6.0], [0, -5.4]], 0.62, { c: 0.2, t: 1 }), 'a', 2.1 * s, 0.35, 0, FLAT + 0.0, 0.0, -0.16 * s, s < 0).add('hips', G.plate([[0, 4.2], [1.0, 3.6], [2.6, 0.6], [2.9, -1.8], [2.2, -3.8], [0, -4.2]], 0.3, { c: 0.08, t: 7 }), 'b', 2.9 * s, 0.66, -0.2, FLAT, 0, -0.16 * s, s < 0);
    k.add('hips', G.box(0.12, 0.12, 3.4, { c: 0.02 }), 'g', 5.9 * s, -0.12, -1.6, 0, 0.14 * s).add('hips', G.box(0.9, 0.8, 2.2, { t: 3 }), 'd', 2.0 * s, 0.7, -3.9).nozzle('hips', 0.78, 1.25 * s, 0.1, -6.0, PI / 2 - 0.06);
    // 火炎放射器と燃料筒
    k.add('hips', G.cyl(0.34, 0.42, 1.9, 12, { t: 11 }), 'f', 1.9 * s, -0.42, 5.8, PI / 2).add('hips', G.cyl(0.5, 0.42, 0.6, 12, { t: 3 }), 'd', 1.9 * s, -0.42, 6.9, PI / 2).add('hips', G.cyl(0.5, 0.5, 2.6, 14, { t: 8 }), 'c', 2.75 * s, 0.98, -3.0, PI / 2);
  }
  for (let i = 0; i < 4; i++) { const b = 'pad' + i; k.add(b, G.cyl(1.55, 1.75, 0.8, 22, { t: 11 }), 'd', 0, 0, 0).add(b, G.cyl(1.1, 1.3, 0.5, 18, { t: 3 }), 'f', 0, 0.6, 0).nozzle(b, 1.35, 0, -0.35, 0); }
  // 後ろの地雷だな
  for (let i = 0; i < 4; i++) k.add('hips', G.cyl(0.62, 0.7, 0.3, 16, { t: 11 }), i % 2 ? 'c' : 'd', (i - 1.5) * 1.05, 1.0, -5.1, -0.5).add('hips', G.cyl(0.16, 0.16, 0.36, 8), 'g', (i - 1.5) * 1.05, 1.06, -5.13, -0.5);
  // 砲塔
  k.add('chest', G.cyl(2.3, 2.5, 0.6, 26, { t: 11 }), 'd', 0, -0.1, 0).add('chest', G.box(4.9, 1.9, 5.6, { tx: 0.7, bx: 0.86, fx: 0.62, fy: 0.72, bz: 0.92, c: 0.36, t: 2 }), 'a', 0, 1.1, -0.1).add('chest', G.box(2.4, 0.4, 2.8, { tx: 0.8, tz: 0.8, t: 1 }), 'b', 0, 2.15, -0.5).add('chest', G.box(2.2, 1.4, 1.0, { fx: 0.8, c: 0.2, t: 0 }), 'd', 0, 1.1, 2.5);
  for (const s of [-1, 1]) { k.add('chest', G.box(0.7, 1.1, 3.6, { fx: 0.7, tz: 0.8, c: 0.14, t: 5 }), 'c', 2.35 * s, 1.0, -0.6, 0, 0, 0.18 * s); for (let i = 0; i < 3; i++) k.add('chest', G.cyl(0.17, 0.17, 0.8, 8, { t: 11 }), 'f', (2.0 + i * 0.05) * s, 1.7, 1.2 - i * 0.44, -0.9, 0.4 * s); }
  k.add('head', G.cyl(0.52, 0.6, 0.5, 14, { t: 11 }), 'd', 0, 0.1, 0).add('head', G.box(0.8, 0.6, 1.0, { fx: 0.7, c: 0.1, t: 0 }), 'a', 0, 0.6, 0).add('head', G.cyl(0.2, 0.2, 0.1, 12), 'g', 0, 0.62, 0.52, PI / 2).add('head', G.cyl(0.04, 0.05, 3.2, 6), 'f', -0.5, 1.7, -0.8, -0.18);
  // 主砲と、となりに付く機関砲
  k.add('rifle', G.box(1.7, 1.25, 1.9, { fx: 0.6, fy: 0.7, c: 0.2, t: 1 }), 'a', 0, 0, 0.7).add('rifle', G.cyl(0.46, 0.54, 3.4, 18, { t: 8 }), 'a', 0, 0, 3.0, PI / 2).add('rifle', G.cyl(0.36, 0.42, 4.6, 16, { t: 11 }), 'f', 0, 0, 6.6, PI / 2).add('rifle', G.box(1.15, 0.8, 1.3, { t: 3, c: 0.12 }), 'd', 0, 0, 9.0).add('rifle', G.cyl(0.58, 0.58, 0.5, 16), 'b', 0, 0, 4.9, PI / 2);
  k.add('rifle', G.box(0.8, 0.8, 2.2, { t: 4 }), 'd', 1.25, -0.05, 0.9); for (let i = 0; i < 4; i++) k.add('rifle', G.cyl(0.1, 0.1, 2.6, 8), 'f', 1.25 + Math.cos(i * FLAT) * 0.2, -0.05 + Math.sin(i * FLAT) * 0.2, 3.0, PI / 2);
  // 三連迫撃砲
  k.add('pack', G.box(3.2, 1.2, 1.8, { t: 4, c: 0.14 }), 'd', 0, -0.3, -0.3); for (const x of [-1, 0, 1]) k.add('pack', G.cyl(0.46, 0.5, 2.7, 14, { t: 8 }), 'b', x * 1.06, 0.9, -0.1, -0.5).add('pack', G.cyl(0.36, 0.36, 0.2, 14), 'd', x * 1.06, 2.12, -0.76, -0.5);
  k.mz = { shell: [['rifle', 0, 0, 9.9]], coax: [['rifle', 1.25, -0.05, 4.6]], mortar: [-1, 0, 1].map((x) => ['pack', x * 1.06, 2.4, -0.9]), flame: [['hips', 1.9, -0.42, 7.4], ['hips', -1.9, -0.42, 7.4]], mine: [['hips', 0, 1.6, -5.2]] };
  return k.build(pal);
}

// ── 戦闘機 ヴェスパー：前へ反った翼と、向きの変わる噴射口 ──
function buildJet(pal) {
  const k = new MechKit(); k.o = { anim: 'jet' };
  k.bone('hips', null, 0, 4.2, 0).bone('chest', 'hips', 0, 0, 0).bone('ball', 'hips', 0, -1.3, 1.8);
  for (const [n, s] of SIDES) k.bone('wing' + n, 'hips', 1.5 * s, 0.25, -1.4).bone('eng' + n, 'hips', 1.35 * s, 0.1, -5.0).bone('can' + n, 'hips', 1.0 * s, 0.3, 4.2);
  k.add('hips', G.box(2.5, 1.7, 8.4, { fx: 0.72, fy: 0.8, tx: 0.72, bx: 0.8, c: 0.34, t: 2 }), 'a', 0, 0.1, -1.0).add('hips', G.box(1.75, 1.32, 4.6, { fx: 0.62, fy: 0.66, sy: -0.2, tx: 0.7, c: 0.26, t: 1 }), 'a', 0, 0, 5.1).add('hips', G.box(1.06, 0.84, 3.6, { fx: 0.16, fy: 0.2, sy: -0.28, c: 0.16, t: 0 }), 'b', 0, -0.2, 8.8).add('hips', G.cyl(0.05, 0.07, 1.8, 6), 'f', 0, -0.36, 11.1, PI / 2);
  k.add('hips', G.box(1.1, 0.95, 3.6, { fx: 0.36, fy: 0.24, sy: -0.6, tx: 0.55, tz: 0.8, c: 0.18, t: 10, tt: 10 }), 'k', 0, 0.86, 4.5).add('hips', G.box(0.8, 0.7, 4.4, { fx: 0.9, tz: 0.8, tx: 0.6, c: 0.14, t: 3 }), 'd', 0, 1.05, 0.2).add('hips', G.box(1.9, 0.7, 6.2, { t: 4 }), 'f', 0, -0.9, -0.6);
  // 背中の電磁パルス発振器
  k.add('chest', G.cyl(0.92, 1.0, 0.36, 20, { t: 11 }), 'd', 0, 1.36, -1.6).add('chest', G.cyl(0.66, 0.66, 0.42, 18), 'g', 0, 1.38, -1.6).add('chest', G.cyl(0.4, 0.46, 0.6, 14), 'f', 0, 1.42, -1.6);
  for (const [n, s] of SIDES) {
    // 空気取り入れ口と機関
    k.add('hips', G.box(1.3, 1.35, 5.4, { fx: 0.86, tx: 0.8, c: 0.22, t: 1 }), 'a', 1.55 * s, 0, 0.1).add('hips', G.box(0.95, 1.0, 0.3, { t: 3 }), 'd', 1.62 * s, 0, 2.84).add('hips', G.box(0.1, 0.9, 2.6, { t: 7 }), 'b', 2.24 * s, 0.05, 0.2);
    k.add('eng' + n, G.cyl(0.98, 0.98, 1.0, 20, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2).add('eng' + n, G.box(1.7, 1.2, 2.0, { fx: 1.1, bz: 0.9, c: 0.2, t: 8 }), 'a', 0, 0, -1.0).nozzle('eng' + n, 0.82, 0, 0, -2.5, PI / 2);
    // 前進翼
    k.add('wing' + n, G.plate([[0, 2.4], [2.6, 2.9], [7.6, 6.2], [8.4, 6.0], [8.0, 3.8], [3.4, -1.4], [0, -2.4]], 0.34, { c: 0.1, t: 2 }), 'a', 0, 0, 0, FLAT, 0, 0.05 * s, s < 0).add('wing' + n, G.plate([[4.8, 3.6], [7.5, 5.8], [7.9, 5.5], [7.6, 4.0], [5.2, 1.4]], 0.44, { c: 0.05, t: 7 }), 'b', 0, 0, 0, FLAT, 0, 0.05 * s, s < 0).add('wing' + n, G.box(0.16, 0.2, 1.5, { c: 0.04 }), 'g', 8.2 * s, 0.4, 5.0);
    // 翼の付け根の連装レーザー
    k.add('wing' + n, G.box(0.9, 0.7, 2.6, { fx: 0.7, c: 0.12, t: 4 }), 'd', 1.8 * s, -0.4, 2.2); for (const q of [-0.2, 0.2]) k.add('wing' + n, G.cyl(0.1, 0.13, 3.4, 8, { t: 11 }), 'f', (1.8 + q) * s, -0.4, 4.8, PI / 2);
    // 翼の下の追尾ミサイル
    for (const x of [3.7, 5.3]) k.add('wing' + n, G.box(0.2, 0.5, 1.2, { t: 0 }), 'd', x * s, -0.25, x * 0.4 - 0.2).add('wing' + n, G.cyl(0.26, 0.26, 3.2, 12, { t: 7 }), 'm', x * s, -0.66, x * 0.4, PI / 2).add('wing' + n, G.cyl(0.04, 0.26, 0.7, 12), 'c', x * s, -0.66, x * 0.4 + 1.95, PI / 2).add('wing' + n, G.box(1.1, 0.06, 0.6), 'd', x * s, -0.66, x * 0.4 - 1.3);
    k.add('can' + n, G.plate([[0, 0.9], [2.6, 0.2], [2.7, -0.4], [0, -0.9]], 0.18, { c: 0.05, t: 0 }), 'b', 0, 0, 0, FLAT, 0, 0.06 * s, s < 0);
    // 斜めの尾翼
    k.add('hips', G.plate([[1.5, 0], [-0.4, 3.4], [-1.7, 3.6], [-1.6, 0]], 0.2, { c: 0.06, t: 1 }), 'a', 1.5 * s, 0.6, -4.2, 0, -PI / 2, 0).add('hips', G.plate([[0.0, 2.4], [-0.5, 3.45], [-1.66, 3.6], [-1.6, 2.4]], 0.26, { c: 0.05 }), 'b', 1.5 * s, 0.6, -4.2, 0, -PI / 2, 0);
  }
  // 腹のビーム砲と爆弾倉
  k.add('ball', G.ball(0.86, { t: 11 }), 'd', 0, 0, 0).add('ball', G.cyl(0.3, 0.4, 1.7, 14, { t: 11 }), 'f', 0, -0.1, 1.2, PI / 2).add('ball', G.cyl(0.22, 0.22, 0.14, 12), 'g', 0, -0.1, 2.1, PI / 2);
  for (let i = 0; i < 3; i++) k.add('hips', G.cyl(0.36, 0.36, 1.5, 12, { t: 5 }), 'c', (i - 1) * 0.8, -1.35, -1.4, PI / 2);
  k.mz = { twin: [['wingL', 1.8, -0.4, 6.6], ['wingR', -1.8, -0.4, 6.6]], hunter: [['wingL', 3.7, -0.9, 3], ['wingR', -3.7, -0.9, 3]], bomb: [['hips', 0, -2, -1.4]], beam: [['ball', 0, -0.1, 2.3]], emp: [['hips', 0, 0, 10]] };
  return k.build(pal);
}

// ── 六脚機 アラクネ：壁にも足をかけて登る狙撃機 ──
const LEG6 = [[1, 2.5], [-1, 2.5], [1, 0], [-1, 0], [1, -2.5], [-1, -2.5]], SPL1 = 6.2, SPL2 = 10.2;
function buildSpider(pal) {
  const k = new MechKit(); k.o = { anim: 'spider' };
  k.bone('hips', null, 0, 7.4, 0).bone('chest', 'hips', 0, 1.1, 1.2).bone('rifle', 'chest', 0, 2.0, -1.0).bone('pack', 'hips', 0, 0.8, -2.9);
  LEG6.forEach(([s, z], i) => k.bone('hipJ' + i, 'hips', 1.9 * s, 0, z).bone('leg' + i, 'hipJ' + i, 0, 0, 0).bone('knee' + i, 'leg' + i, 0, 0, SPL1).bone('toe' + i, 'knee' + i, 0, 0, SPL2));
  k.add('hips', G.box(3.6, 1.7, 7.2, { bx: 0.7, tx: 0.86, fx: 0.8, c: 0.36, t: 4 }), 'f', 0, 0, 0).add('hips', G.box(3.2, 0.9, 6.0, { tx: 0.8, tz: 0.86, c: 0.22, t: 2 }), 'a', 0, 0.95, 0).add('hips', G.cyl(1.5, 1.6, 0.7, 20, { t: 11 }), 'd', 0, 1.2, 1.0);
  LEG6.forEach(([s, z], i) => {
    k.add('hipJ' + i, G.cyl(0.92, 0.92, 1.7, 16, { t: 11 }), 'd', 0, 0, 0).add('leg' + i, G.box(0.8, 0.95, 5.6, { t: 4 }), 'f', 0, 0, 3.0).add('leg' + i, G.box(1.35, 0.95, 4.6, { fx: 0.72, tx: 0.7, c: 0.2, t: 2 }), 'a', 0, 0.52, 3.0); piston(k, 'leg' + i, 0, -0.75, 0.8, 0, -0.5, 5.6, 0.2);
    k.add('knee' + i, G.cyl(0.72, 0.72, 1.5, 16, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2).add('knee' + i, G.box(1.25, 1.3, 1.9, { fx: 0.7, tz: 0.6, c: 0.2, t: 1 }), 'b', 0, 0.5, 0.3).add('knee' + i, G.box(0.62, 0.7, 8.6, { fx: 0.5, fy: 0.5, t: 4 }), 'f', 0, 0, 4.8).add('knee' + i, G.box(1.0, 0.8, 6.2, { fx: 0.46, fy: 0.5, c: 0.16, t: 8 }), 'a', 0, 0.42, 4.6).add('knee' + i, G.box(0.08, 0.1, 2.6, { c: 0.02 }), 'g', 0.44 * s, 0.4, 3.6); piston(k, 'knee' + i, 0, -0.6, 0.6, 0, -0.3, 7.6, 0.18);
    k.add('toe' + i, G.cyl(0.05, 0.42, 1.8, 10, { t: 0 }), 'f', 0, 0, 0.5, PI / 2).add('toe' + i, G.cyl(0.46, 0.46, 0.8, 10, { t: 11 }), 'd', 0, 0, -0.2, 0, 0, PI / 2); void z;
  });
  // 頭部：8つの目を持つ旋回砲塔
  k.add('chest', G.box(3.3, 1.9, 4.4, { tx: 0.74, bx: 0.84, fx: 0.66, fy: 0.66, sy: -0.2, c: 0.32, t: 2 }), 'a', 0, 0.9, 0.2).add('chest', G.box(1.9, 0.7, 1.3, { fx: 0.76, fy: 0.6, c: 0.14, t: 0 }), 'd', 0, 0.62, 2.5);
  for (const [x, y, r] of [[0.34, 0.92, 0.26], [1.0, 0.84, 0.2], [0.72, 1.36, 0.15], [1.3, 1.24, 0.12]]) for (const s of [-1, 1]) k.add('chest', G.ball(r), 'g', x * s, y, 2.5 - (x - 0.3) * 0.5);
  // 顎の下の捕縛アンカー、わきのネット砲とクラスター砲
  k.add('chest', G.cyl(0.42, 0.5, 1.8, 14, { t: 11 }), 'f', 0, -0.2, 2.2, PI / 2).add('chest', G.cyl(0.06, 0.34, 1.0, 8), 'm', 0, -0.2, 3.5, PI / 2);
  for (const [n, s] of SIDES) { void n; k.add('chest', G.box(1.3, 1.3, 2.4, { c: 0.18, t: 1 }), s > 0 ? 'b' : 'c', 2.2 * s, 0.9, 0.1).add('chest', G.cyl(0.52, 0.52, 1.0, 16, { t: 11 }), 'd', 2.2 * s, 0.9, 1.6, PI / 2).add('chest', G.cyl(0.38, 0.38, 0.14, 14), s > 0 ? 'h' : 'd', 2.2 * s, 0.9, 2.12, PI / 2); }
  // 背中のレールガン：2本のレールの間が光る
  k.add('rifle', G.box(1.7, 1.3, 4.0, { fx: 0.8, c: 0.2, t: 4 }), 'd', 0, 0.3, -0.6).add('rifle', G.box(1.9, 0.8, 2.4, { tx: 0.8, c: 0.16, t: 1 }), 'a', 0, 1.0, -0.8); for (const s of [-1, 1]) k.add('rifle', G.box(0.36, 0.8, 9.4, { fy: 0.7, c: 0.08, t: 0 }), 'f', 0.5 * s, 0.3, 5.4).add('rifle', G.box(0.5, 1.0, 0.7, { t: 0 }), 'b', 0.52 * s, 0.3, 9.2); for (let i = 0; i < 4; i++) k.add('rifle', G.box(1.6, 1.1, 0.4, { t: 11 }), 'd', 0, 0.3, 2.2 + i * 1.7); k.add('rifle', G.box(0.16, 0.2, 8.4, { c: 0.02 }), 'g', 0, 0.3, 5.0);
  // 腹：自動砲台の格納庫
  k.add('pack', G.box(3.6, 2.6, 4.6, { tx: 0.62, tz: 0.7, bx: 0.7, bz: 0.6, fx: 1.0, c: 0.56, t: 1 }), 'a', 0, 0.5, -1.6, 0.16).add('pack', G.box(3.0, 0.4, 3.4, { tx: 0.8, t: 5 }), 'c', 0, 1.72, -1.7, 0.16).nozzle('pack', 0.7, 0.9, 0.1, -3.9, 1.2).nozzle('pack', 0.7, -0.9, 0.1, -3.9, 1.2);
  k.mz = { rail: [['rifle', 0, 0.3, 10.4]], anchor: [['chest', 0, -0.2, 4]], net: [['chest', 2.2, 0.9, 2.6]], cluster: [['chest', -2.2, 0.9, 2.6]], sentry: [['pack', 0, 2.4, -1.6]] };
  return k.build(pal);
}

// ── 一輪機 ロンド：大きな輪の中に、向きを変えられる操縦席が浮かぶ ──
function buildWheel(pal) {
  const k = new MechKit(), R = 5.7; k.o = { anim: 'wheel', R };
  k.bone('hips', null, 0, R, 0).bone('yoke', 'hips', 0, 0, 0).bone('wheel', 'yoke', 0, 0, 0).bone('chest', 'hips', 0, -0.3, 0); for (const [n, s] of SIDES) k.bone('arm' + n, 'chest', 2.2 * s, 0.5, 0.2);
  const N = 22; for (let i = 0; i < N; i++) { const a = (i * TAU) / N, y = Math.cos(a), z = Math.sin(a), w = (TAU * R) / N; k.add('wheel', G.box(2.5, 0.75, w * 0.8, { tx: 0.86, c: 0.12, t: 0 }), 'd', 0, y * (R - 0.36), z * (R - 0.36), a).add('wheel', G.box(1.5, 0.7, w * 1.04, { t: 4, c: 0.06 }), 'f', 0, y * (R - 0.95), z * (R - 0.95), a); for (const s of [-1, 1]) k.add('wheel', G.box(0.3, 1.15, w * 0.98, { t: i % 4 ? 0 : 7, c: 0.06 }), i % 4 ? 'a' : 'b', 1.02 * s, y * (R - 1.0), z * (R - 1.0), a); if (i % 2) k.add('wheel', G.box(1.0, 0.1, w * 0.7, { c: 0.02 }), 'g', 0, y * (R - 1.34), z * (R - 1.34), a); }
  // 操縦席
  k.add('chest', G.box(2.9, 2.7, 4.6, { tx: 0.66, bx: 0.7, fx: 0.7, fy: 0.62, tz: 0.76, bz: 0.8, c: 0.5, t: 2 }), 'a', 0, 0, 0).add('chest', G.box(1.7, 1.2, 1.9, { fx: 0.6, fy: 0.5, tx: 0.66, c: 0.22, t: 10, tt: 10 }), 'k', 0, 0.6, 1.5, 0.12).add('chest', G.box(1.2, 0.5, 1.0, { fx: 0.7, t: 3 }), 'd', 0, -0.7, 2.0).add('chest', G.box(1.1, 0.12, 0.16, { c: 0.02 }), 'g', 0, -0.25, 2.42).add('chest', G.cyl(1.0, 1.0, 3.6, 20, { t: 11 }), 'd', 0, 0, -0.5, 0, 0, PI / 2).nozzle('chest', 0.72, 0.62, -0.2, -2.5, PI / 2).nozzle('chest', 0.72, -0.62, -0.2, -2.5, PI / 2);
  for (const [n, s] of SIDES) {
    k.add('arm' + n, G.cyl(0.6, 0.6, 1.1, 16, { t: 11 }), 'f', 0, 0, 0, 0, 0, PI / 2).add('arm' + n, G.box(1.1, 1.0, 2.7, { fx: 0.76, fy: 0.8, c: 0.18, t: 1 }), 'a', 0.6 * s, 0, 0.5); for (const q of [-0.22, 0.22]) k.add('arm' + n, G.cyl(0.13, 0.15, 2.6, 8, { t: 11 }), 'f', (0.6 + q) * s, -0.1, 2.8, PI / 2);
    // 円盤カッターの射出口と、ロケットの束
    k.add('arm' + n, G.cyl(0.98, 0.98, 0.34, 24, { t: 11 }), 'd', 0.6 * s, 0.86, -0.2).add('arm' + n, G.cyl(0.8, 0.8, 0.42, 22), 'h', 0.6 * s, 0.86, -0.2).add('arm' + n, G.cyl(0.5, 0.5, 0.5, 16), 'b', 0.6 * s, 0.86, -0.2).add('arm' + n, G.box(1.2, 0.9, 1.7, { t: 4 }), 'd', 0.6 * s, -0.86, 0).add('arm' + n, G.box(1.1, 0.8, 0.14, { t: 9 }), 'f', 0.6 * s, -0.86, 0.9);
  }
  k.mz = { smg: [['armL', 0.6, -0.1, 4.3], ['armR', -0.6, -0.1, 4.3]], disc: [['armL', 0.6, 0.9, 1], ['armR', -0.6, 0.9, 1]], shock: [['chest', 0, 0, 0]], rocket: [['armL', 0.6, -0.86, 1.2], ['armR', -0.6, -0.86, 1.2]], trail: [['chest', 0, 0, 0]] };
  return k.build(pal);
}

// ── 重砲撃機 ドルメン：岩のような胴に、両腕の機関砲と大砲を積む ──
function buildTitan(pal) {
  const o = { ...WALK, hip: 10.4, hx: 2.5, hy: -0.3, th: 3.7, sh: 3.7, ank: 2.5, drop: 1.8, foot: -1.4, wy: 0.9, cy: 1.1, shx: 4.3, shy: 2.5, ux: 1.2, ua: 2.7, fa: 2.6, hy2: 3.4, hz: 2.2 }, k = new MechKit(); walkerBones(k, o); k.o.post = 'titan'; legs(k, o, 1.72);
  k.bone('cannon', 'pack', -2.5, 3.2, -0.2).bone('dish', 'pack', 2.6, 3.6, -0.4);
  k.add('hips', G.box(4.2, 2.0, 3.4, { t: 4 }), 'f', 0, 0, 0).add('hips', G.cyl(1.2, 1.2, 6.6, 18, { t: 11 }), 'd', 0, -0.3, 0, 0, 0, PI / 2).add('hips', G.box(2.8, 2.0, 1.4, { bx: 0.6, c: 0.24, t: 5 }), 'c', 0, -0.5, 1.9).add('waist', G.cyl(2.0, 2.3, 1.8, 22, { t: 11 }), 'f', 0, 0.2, 0);
  k.add('chest', G.box(7.4, 4.3, 5.4, { bx: 0.72, tx: 0.84, fx: 0.82, fy: 0.76, tz: 0.8, c: 0.62, t: 2 }), 'a', 0, 1.9, 0).add('chest', G.box(5.4, 1.1, 3.4, { tx: 0.8, tz: 0.8, c: 0.24, t: 1 }), 'b', 0, 4.1, -0.4).add('chest', G.box(6.2, 0.7, 4.6, { t: 7 }), 'b', 0, 0.35, 0.1);
  // 胸の重力弾の発射口
  k.add('chest', G.cyl(1.35, 1.55, 0.8, 26, { t: 11 }), 'd', 0, 1.5, 2.7, PI / 2).add('chest', G.cyl(1.0, 1.0, 0.3, 24), 'h', 0, 1.5, 3.02, PI / 2).add('chest', G.cyl(0.66, 0.5, 0.6, 18), 'd', 0, 1.5, 3.05, PI / 2); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; k.add('chest', G.box(0.34, 0.9, 0.7, { t: 0 }), 'f', Math.sin(a) * 1.35, 1.5 + Math.cos(a) * 1.35, 3.0, 0, 0, -a); }
  k.add('head', G.box(2.3, 1.1, 1.6, { fx: 0.76, tz: 0.7, c: 0.2, t: 0 }), 'a', 0, 0.3, -0.6).add('head', G.box(1.7, 0.18, 0.2, { c: 0.03 }), 'g', 0, 0.28, 0.22).add('head', G.box(0.7, 0.4, 0.9, { t: 3 }), 'd', 0, 0.95, -0.9);
  for (const [n, s] of SIDES) {
    // 肩のミサイル箱
    k.add('chest', G.cyl(1.2, 1.2, 1.3, 18, { t: 11 }), 'f', 3.8 * s, 2.5, 0, 0, 0, PI / 2).add('shoulder' + n, G.box(3.2, 3.0, 4.2, { tx: 0.84, bx: 0.9, c: 0.36, t: 1 }), 'a', 1.5 * s, 1.0, 0).add('shoulder' + n, G.box(2.7, 2.4, 0.3, { t: 9 }), 'f', 1.5 * s, 1.05, 2.1).add('shoulder' + n, G.box(0.34, 2.0, 3.2, { t: 5 }), 'c', 3.1 * s, 0.9, 0).add('shoulder' + n, G.box(2.4, 0.3, 3.0, { t: 7 }), 'b', 1.5 * s, 2.55, -0.1);
    k.add('arm' + n, G.box(1.7, 2.6, 1.8, { t: 4 }), 'f', 0, -1.2, 0); piston(k, 'arm' + n, 0.5 * s, -0.4, -1.0, 0.5 * s, -2.6, -0.9, 0.22);
    // 両腕の機関砲（片腕に4本ずつ）
    k.add('fore' + n, G.cyl(0.95, 0.95, 2.2, 18, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2).add('fore' + n, G.box(2.5, 3.2, 2.7, { tx: 0.8, tz: 0.8, c: 0.32, t: 2 }), 'a', 0, -1.6, 0).add('fore' + n, G.box(2.1, 0.6, 2.3, { t: 3 }), 'd', 0, -3.3, 0); for (const x of [-0.52, 0.52]) for (const z of [-0.52, 0.52]) k.add('fore' + n, G.cyl(0.26, 0.3, 3.2, 12, { t: 11 }), 'f', x, -4.9, z).add('fore' + n, G.cyl(0.36, 0.36, 0.4, 12), 'd', x, -6.3, z); k.add('fore' + n, G.cyl(1.0, 1.0, 1.3, 18, { t: 9 }), 'c', 1.5 * s, -1.1, -0.2, 0, 0, PI / 2);
    k.nozzle('pack', 1.0, 1.6 * s, -1.2, -1.6, 0.5);
  }
  k.add('pack', G.box(5.0, 3.6, 2.4, { t: 4, c: 0.3 }), 'd', 0, 0.6, -0.6).add('pack', G.box(2.6, 1.6, 1.0, { t: 3 }), 'f', 0, 0.4, -2.1);
  // 殲滅砲：ふだんは空へ向けてたたんである
  k.add('cannon', G.cyl(1.2, 1.2, 2.2, 20, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2).add('cannon', G.box(2.2, 2.2, 5.0, { fx: 0.8, c: 0.36, t: 2 }), 'a', 0, 0, 0.2).add('cannon', G.cyl(0.78, 0.95, 5.4, 22, { t: 11 }), 'f', 0, 0, 5.0, PI / 2); for (let i = 0; i < 3; i++) k.add('cannon', G.cyl(1.12, 1.12, 0.5, 22, { t: 0 }), i % 2 ? 'b' : 'd', 0, 0, 3.4 + i * 1.6, PI / 2); k.add('cannon', G.cyl(1.05, 1.25, 1.2, 22, { t: 3 }), 'd', 0, 0, 8.0, PI / 2).add('cannon', G.cyl(0.66, 0.66, 0.2, 20), 'h', 0, 0, 8.62, PI / 2);
  // 衛星砲の通信皿
  k.add('dish', G.cyl(0.3, 0.42, 1.8, 12, { t: 11 }), 'f', 0, -0.6, 0).add('dish', G.cyl(1.9, 0.6, 0.7, 24, { t: 0 }), 'a', 0, 0.8, 0.2, 0.5).add('dish', G.cyl(1.5, 0.4, 0.3, 24, { t: 11 }), 'd', 0, 1.02, 0.32, 0.5).add('dish', G.cyl(0.08, 0.08, 1.6, 6), 'm', 0, 1.6, 0.64, 0.5).add('dish', G.ball(0.2), 'g', 0, 2.3, 1.0);
  k.add('rifle', G.box(0.2, 0.2, 0.2), 'd', 0, 0, 0).add('saber', G.box(0.2, 0.2, 0.2), 'd', 0, 0, 0);
  k.mz = { quad: [['foreR', 0, -6.8, 0], ['foreL', 0, -6.8, 0]], hole: [['chest', 0, 1.5, 3.8]], orbit: [['dish', 0, 2.4, 1]], swarm: [['shoulderL', 1.5, 1.6, 2.4], ['shoulderR', -1.5, 1.6, 2.4]], mega: [['cannon', 0, 0, 9]] };
  return k.build(pal);
}

// ── 置いて使う道具（地雷・自動砲台） ──
function buildGadget(pal) {
  const k = new MechKit(); k.bone('mine', null, 0, 0, 0).bone('base', null, 0, 0, 0).bone('gun', null, 0, 0, 0);
  k.add('mine', G.cyl(1.3, 1.6, 0.6, 18, { t: 11 }), 'd', 0, 0.3, 0).add('mine', G.cyl(0.8, 1.1, 0.4, 16, { t: 5 }), 'c', 0, 0.72, 0).add('mine', G.cyl(0.3, 0.3, 0.3, 10), 'g', 0, 0.98, 0); for (let i = 0; i < 4; i++) k.add('mine', G.box(0.4, 0.3, 1.1, { fx: 0.5, t: 0 }), 'f', Math.sin(i * FLAT) * 1.6, 0.18, Math.cos(i * FLAT) * 1.6, 0, i * FLAT);
  k.add('base', G.cyl(1.0, 1.5, 1.0, 14, { t: 11 }), 'd', 0, 1.8, 0).add('base', G.cyl(0.5, 0.6, 1.6, 12, { t: 4 }), 'f', 0, 3.0, 0); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; k.add('base', G.box(0.6, 0.5, 3.2, { fx: 0.6, t: 1 }), 'a', Math.sin(a) * 1.8, 1.1, Math.cos(a) * 1.8, 0.42, a); }
  k.add('gun', G.box(2.0, 1.4, 2.8, { fx: 0.7, tx: 0.8, c: 0.24, t: 1 }), 'a', 0, 0, 0).add('gun', G.box(1.0, 0.16, 0.2), 'g', 0, 0.3, 1.4); for (const s of [-1, 1]) k.add('gun', G.cyl(0.18, 0.2, 2.8, 10, { t: 11 }), 'f', 0.5 * s, -0.2, 2.4, PI / 2).add('gun', G.box(0.5, 0.9, 1.8, { t: 5 }), 'c', 1.15 * s, 0, -0.3);
  return k.build(pal).chunks;
}
const gadget = (side, n) => getModel('gadget', side, () => buildGadget(PAINTS[side][0]))[n];
