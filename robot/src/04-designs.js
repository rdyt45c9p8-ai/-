// ───────── 機体デザイン（すべてオリジナル） ─────────
// 陣営。色・ビーム・名前をここで決める
const SIDE = {
  republic: { name: '共和国軍', short: '共和国', beam: '#3aa8ff', blade: '#3f9bff', ui: '#2f7bff', foe: 'empire', ace: 'アルカリオン', aceEn: 'ALKALION',
    names: { grunt: 'セントリー', elite: '近衛セントリー', heavy: 'ブルワーク', flyer: 'スワロー', turret: '防衛砲台', boss: '移動要塞アトラス' } },
  empire: { name: '帝国軍', short: '帝国', beam: '#ff3b2e', blade: '#ff2f3c', ui: '#e0212f', foe: 'republic', ace: 'ノクス', aceEn: 'NOX',
    names: { grunt: 'ガルム', elite: '親衛ガルム', heavy: 'バスティオン', flyer: 'レイヴン', turret: '要塞砲台', boss: '機動要塞テュポーン' } },
};
const paint = (name, a, s, b, c, d, f, g, h) => ({ name, a, s, b, c, d, f, g, h, k: '#2a3a46', m: '#c9ccd0' });
const lockPaint = (lock, ...a) => ({ ...paint(...a), lock });
const PAINTS = {
  republic: [
    paint('ボーンホワイト', '#c9c7be', '#a5a49c', '#2f5272', '#b8622a', '#26292d', '#5c5f62', '#8fe6ff', '#9fdcff'),
    paint('デザートタン', '#b39a72', '#8f7b5c', '#5a3a26', '#c9782c', '#2b2723', '#625c54', '#ffd890', '#ffc27a'),
    paint('ディープシー', '#33506a', '#6c8496', '#c2c6c4', '#d08a2e', '#1b2229', '#525b63', '#9ff0ff', '#a8e6ff'),
    paint('フォレスト', '#59664a', '#7e8a6c', '#2e3628', '#c98a2c', '#22261f', '#5b5f55', '#c8ffb0', '#d8ffb8'),
    paint('レスキュー', '#c65a22', '#d8d4ca', '#34373b', '#e8e2d2', '#25272a', '#5f6164', '#a8f0ff', '#b8ecff'),
    lockPaint('a_kill100', '勝利の金', '#c9a13c', '#e6c97a', '#2a2418', '#fff1c0', '#1d1a14', '#6a5c38', '#ffe89a', '#ffd76a'),
    lockPaint('a_win30', '彗星の藍', '#1f2d63', '#4660b0', '#d8dcef', '#6fd6ff', '#111528', '#3d466e', '#9fe8ff', '#b6f0ff'),
    lockPaint('a_giant', '巨星の紅', '#8f1420', '#c4404a', '#f0d08a', '#ffae3c', '#1a0a0c', '#5a3034', '#ffc060', '#ff9040'),
  ],
  empire: [
    paint('オブシディアン', '#2b2d31', '#4a4d52', '#6d1319', '#8c8f94', '#131417', '#55585d', '#ff3a24', '#ff6a3a'),
    paint('ブラッドアイアン', '#6b1a1e', '#8c4a48', '#1c1d20', '#b59a5a', '#151618', '#525459', '#ffb04a', '#ff9a4a'),
    paint('アッシュグレー', '#70747a', '#9a9da2', '#2b2e33', '#a8301e', '#1d1f22', '#5c5f64', '#ff5a30', '#ff8a4a'),
    paint('ボーンガード', '#b9b3a4', '#8f8a7e', '#1f2023', '#7a1a1c', '#17181a', '#5a5a5c', '#ff3a24', '#ff7a4a'),
    paint('ヴォイドパープル', '#332a44', '#5a4f70', '#15121c', '#a08a4a', '#100e15', '#504c5a', '#d08aff', '#c79aff'),
    lockPaint('a_kill100', '勝利の金', '#c9a13c', '#e6c97a', '#2a2418', '#fff1c0', '#1d1a14', '#6a5c38', '#ffe89a', '#ffd76a'),
    lockPaint('a_win30', '彗星の藍', '#1f2d63', '#4660b0', '#d8dcef', '#6fd6ff', '#111528', '#3d466e', '#9fe8ff', '#b6f0ff'),
    lockPaint('a_giant', '巨星の紅', '#8f1420', '#c4404a', '#f0d08a', '#ffae3c', '#1a0a0c', '#5a3034', '#ffc060', '#ff9040'),
  ],
};
const P5 = (a, s, b, c, d, f, g, h) => paint('', a, s, b, c, d, f, g, h);
const FOE_PAL = {
  empire: {
    grunt: P5('#474a4f', '#6b6e73', '#25272b', '#8a1c1c', '#17181b', '#54575c', '#ff4428', '#ff7a4a'), elite: P5('#6b1c1f', '#8f4a48', '#1e1f23', '#b89a56', '#141518', '#54565b', '#ffb84a', '#ff8a4a'),
    heavy: P5('#3a3d42', '#5f6267', '#212327', '#8a1c1c', '#141518', '#505358', '#ff4428', '#ff7a4a'), flyer: P5('#33363c', '#55585e', '#701a1c', '#8a8c90', '#131417', '#4d5055', '#ff4428', '#ff7a4a'),
    turret: P5('#4d5055', '#74777c', '#2a2c30', '#8a1c1c', '#191a1d', '#55585d', '#ff4428', '#ff7a4a'), boss: P5('#3a3d43', '#5f6369', '#5e1518', '#8a8d92', '#151619', '#4d5055', '#ff4a28', '#ff7a3a'),
  },
  republic: {
    grunt: P5('#b7b4a8', '#8d8b82', '#35566f', '#b8662c', '#26292c', '#5c5e60', '#9fe8ff', '#a8e0ff'), elite: P5('#34536c', '#7f919e', '#c4c3ba', '#d09030', '#1d2429', '#555d63', '#ffe2a0', '#a8e0ff'),
    heavy: P5('#a19f94', '#c4c2b8', '#3b566a', '#b8662c', '#25282b', '#5a5c5e', '#9fe8ff', '#a8e0ff'), flyer: P5('#bebcb2', '#96948b', '#a8521f', '#35566f', '#26292c', '#5c5e60', '#9fe8ff', '#a8e0ff'),
    turret: P5('#a5a398', '#c4c2b8', '#3b566a', '#b8662c', '#25282b', '#5a5c5e', '#9fe8ff', '#a8e0ff'), boss: P5('#b2b0a6', '#8b8a82', '#2f5068', '#b8662c', '#24272a', '#595b5d', '#9fe8ff', '#a8e0ff'),
  },
};

// 骨の寸法。逆関節の脚は「かかとを高く上げた足」として組む
const WALK = { hip: 11.6, hx: 1.7, hy: -0.35, th: 4.3, sh: 4.35, ank: 2.6, drop: 2.5, foot: -1.7, wy: 0.7, cy: 0.9, shx: 2.6, shy: 1.6, ux: 0.9, ua: 2.5, fa: 2.4, hy2: 2.5, hz: 1.2 };
function walkerBones(k, o = WALK) {
  k.o = { drop: o.drop, foot: o.foot, ank: o.ank };
  k.bone('hips', null, 0, o.hip, 0).bone('waist', 'hips', 0, o.wy, 0).bone('chest', 'waist', 0, o.cy, 0).bone('head', 'chest', 0, o.hy2, o.hz).bone('pack', 'chest', 0, 1.6, -2.0);
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    k.bone('thigh' + n, 'hips', o.hx * s, o.hy, 0).bone('shin' + n, 'thigh' + n, 0, -o.th, 0).bone('foot' + n, 'shin' + n, 0, -o.sh, 0).bone('skirt' + n, 'hips', 0.95 * s, 0.5, 0.95);
    k.bone('shoulder' + n, 'chest', o.shx * s, o.shy, 0).bone('arm' + n, 'shoulder' + n, o.ux * s, -0.15, 0).bone('fore' + n, 'arm' + n, 0, -o.ua, 0).bone('hand' + n, 'fore' + n, 0, -o.fa, 0);
    k.bone('binder' + n, 'pack', 1.3 * s, 0.6, -0.4);
  }
  k.bone('rifle', 'foreR', 0, -1.2, 0).bone('saber', 'foreR', -0.95, -1.6, 0.3).bone('saberL', 'foreL', 0.95, -1.6, 0.3).bone('shield', 'foreL', 0.95, -1.5, 0);
}
const SIDES = [['L', 1], ['R', -1]];
// 油圧シリンダー（2点を結ぶ棒）
function piston(k, bone, x0, y0, z0, x1, y1, z1, r = 0.14) {
  const d = V3(x1 - x0, y1 - y0, z1 - z0), L = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q);
  k.add(bone, G.cyl(r, r, L * 0.62, 8, { t: 0 }), 'd', lerp(x0, x1, 0.31), lerp(y0, y1, 0.31), lerp(z0, z1, 0.31), e.x, e.y, e.z).add(bone, G.cyl(r * 0.55, r * 0.55, L, 8, { t: 0 }), 'm', (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, e.x, e.y, e.z);
}
// 逆関節の脚。w=太さ, style='blade' で刃のような脛
function legs(k, o, w = 1, style = '') {
  for (const [n, s] of SIDES) {
    k.add('thigh' + n, G.cyl(0.85 * w, 0.85 * w, 1.5 * w, 14, { t: 11 }), 'f', 0, 0, 0, 0, 0, PI / 2).add('thigh' + n, G.cyl(0.55 * w, 0.55 * w, 1.75 * w, 10), 'd', 0, 0, 0, 0, 0, PI / 2);
    k.add('thigh' + n, G.box(1.0 * w, o.th * 0.86, 1.1 * w, { t: 4 }), 'f', 0, -o.th * 0.5, -0.1);
    k.add('thigh' + n, G.box(1.5 * w, o.th * 0.74, 1.35 * w, { bx: 0.72, bz: 0.62, c: 0.2, t: 1 }), 'a', 0.14 * s, -o.th * 0.42, 0.34 * w).add('thigh' + n, G.box(0.36, o.th * 0.5, 1.1 * w, { bz: 0.5, t: 7 }), 'b', 0.88 * s * w, -o.th * 0.36, 0.2);
    piston(k, 'thigh' + n, -0.35 * s * w, -0.6, -0.75 * w, -0.35 * s * w, -o.th * 0.9, -0.5 * w); piston(k, 'thigh' + n, 0.35 * s * w, -0.6, -0.75 * w, 0.35 * s * w, -o.th * 0.9, -0.5 * w);
    k.add('shin' + n, G.cyl(0.62 * w, 0.62 * w, 1.5 * w, 14, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2).add('shin' + n, G.cyl(0.3 * w, 0.3 * w, 1.66 * w, 8), 'm', 0, 0, 0, 0, 0, PI / 2);
    k.add('shin' + n, G.box(0.8 * w, o.sh * 0.9, 0.85 * w, { t: 4 }), 'f', 0, -o.sh * 0.5, 0);
    if (style === 'blade') k.add('shin' + n, G.plate([[0.9, 0.9], [1.3, -0.6], [0.5, -o.sh * 0.95], [0.1, -o.sh * 0.95], [-0.1, -0.4]], 1.15 * w, { c: 0.16, t: 2 }), 'a', 0, 0, 0.1, 0, -PI / 2, 0).add('shin' + n, G.box(0.1, o.sh * 0.5, 0.12), 'g', 0.6 * w * s, -o.sh * 0.42, 0.5);
    else k.add('shin' + n, G.box(1.35 * w, o.sh * 0.72, 0.8 * w, { tx: 0.86, bx: 0.7, c: 0.18, t: 2 }), 'a', 0.05 * s, -o.sh * 0.46, 0.5 * w).add('shin' + n, G.box(1.15 * w, 1.0, 0.7 * w, { tx: 0.7, c: 0.16, t: 0 }), 'b', 0.05 * s, 0.35, 0.62 * w, -0.24);
    piston(k, 'shin' + n, 0, -0.7, -0.62 * w, 0, -o.sh * 0.92, -0.4 * w, 0.17); k.nozzle('shin' + n, 0.34 * w, 0, -o.sh * 0.42, -0.72 * w, -0.9);
    // 足首から先：前へ傾いた甲と、三本の爪
    const A = o.ank; k.add('foot' + n, G.cyl(0.55 * w, 0.55 * w, 1.25 * w, 12, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2);
    k.add('foot' + n, G.box(0.95 * w, A * 1.02, 0.95 * w, { bx: 1.15, c: 0.15, t: 8 }), 'a', 0, -A * 0.45, 0.62, -0.5).add('foot' + n, G.box(0.6 * w, A * 0.7, 0.4, { t: 11 }), 'f', 0, -A * 0.46, 0.02, -0.5);
    for (const q of [-1, 1]) k.add('foot' + n, G.box(0.78 * w, 0.62, 2.7 * w, { fy: 0.5, fx: 0.62, sy: -0.12, c: 0.12, t: 0 }), 'f', q * 0.52 * w, -A + 0.36, 2.2, 0, q * 0.2).add('foot' + n, G.box(0.6 * w, 0.4, 1.4 * w, { fy: 0.5, fx: 0.7, c: 0.1, t: 0 }), 'a', q * 0.5 * w, -A + 0.78, 1.8, 0.1, q * 0.2);
    k.add('foot' + n, G.box(0.7 * w, 0.55, 1.5 * w, { t: 0 }), 'f', 0, -A + 0.34, -0.05).add('foot' + n, G.box(1.5 * w, 0.8, 1.2 * w, { tx: 0.7, c: 0.14, t: 0 }), 'd', 0, -A + 0.5, 1.15);
  }
}
// 腕に持つ銃。種類ごとに骨を分け、選んだものだけを見せる
const ARM_GUN = {
  rifle(k, b) {
    k.add(b, G.box(0.9, 3.0, 1.2, { bz: 0.8, c: 0.14, t: 2 }), 'a', 0, -0.6, 0.25).add(b, G.box(1.0, 1.2, 0.9, { t: 3 }), 'd', 0, -0.4, 0.5).add(b, G.cyl(0.36, 0.44, 1.2, 12, { t: 11 }), 'd', 0, -2.4, 0.25);
    for (const x of [-0.24, 0.24]) k.add(b, G.box(0.2, 3.6, 0.42, { c: 0.05, t: 0 }), 'f', x, -4.0, 0.25); k.add(b, G.box(0.1, 3.2, 0.14, { c: 0.02 }), 'g', 0, -3.9, 0.25).add(b, G.box(0.72, 0.4, 0.66), 'd', 0, -5.7, 0.25); return [b, 0, -6.1, 0.25];
  },
  gat(k, b) {
    k.add(b, G.box(1.4, 2.3, 1.7, { c: 0.18, t: 4 }), 'd', 0, -0.4, 0.3).add(b, G.box(1.5, 1.2, 1.8, { c: 0.18, t: 5 }), 'a', 0, -0.9, 0.3); for (let i = 0; i < 6; i++) k.add(b, G.cyl(0.15, 0.15, 3.8, 8), 'f', Math.cos(i * TAU / 6) * 0.4, -3.4, 0.3 + Math.sin(i * TAU / 6) * 0.4);
    k.add(b, G.cyl(0.66, 0.66, 0.3, 14), 'd', 0, -4.6, 0.3).add(b, G.cyl(0.66, 0.66, 0.3, 14), 'd', 0, -3.0, 0.3).add(b, G.cyl(0.8, 0.8, 1.2, 14, { t: 9 }), 'f', -0.9, 0.1, 0.3, 0, 0, PI / 2); return [b, 0, -5.4, 0.3];
  },
  spread(k, b) {
    k.add(b, G.box(1.7, 2.4, 1.5, { bx: 1.1, c: 0.18, t: 2 }), 'a', 0, -0.6, 0.3).add(b, G.box(1.9, 0.7, 1.7, { t: 3 }), 'd', 0, -1.9, 0.3); for (const x of [-0.6, 0, 0.6]) for (const z of [0, 0.62]) k.add(b, G.cyl(0.24, 0.27, 2.3, 10, { t: 11 }), 'f', x, -3.2, z).add(b, G.cyl(0.17, 0.17, 0.1, 10), 'h', x, -4.36, z); k.add(b, G.box(0.4, 1.8, 0.5, { t: 5 }), 'c', 1.0, -0.8, 0.3); return [b, 0, -4.6, 0.3];
  },
  baz(k, b) {
    k.add(b, G.cyl(0.78, 0.78, 5.2, 16, { t: 8 }), 'a', 0, -1.2, 0.4).add(b, G.cyl(0.95, 0.85, 0.9, 16, { t: 11 }), 'd', 0, -4.0, 0.4).add(b, G.cyl(0.6, 0.6, 0.2, 16), 'd', 0, -4.5, 0.4).add(b, G.box(1.9, 1.5, 1.3, { t: 5 }), 'b', 0, -0.3, 0.5).add(b, G.cyl(0.82, 1.0, 0.8, 16), 'd', 0, 1.5, 0.4); return [b, 0, -4.8, 0.4];
  },
  charge(k, b) {
    k.add(b, G.box(1.0, 3.4, 1.4, { bz: 0.7, bx: 0.8, c: 0.16, t: 2 }), 'a', 0, -0.7, 0.2).add(b, G.cyl(0.62, 0.5, 1.3, 14, { t: 11 }), 'd', 0, -2.9, 0.2); for (let i = 0; i < 3; i++) { const q = i * TAU / 3; k.add(b, G.box(0.24, 4.2, 0.5, { bz: 0.5, c: 0.06, t: 0 }), 'f', Math.sin(q) * 0.5, -4.8, 0.2 + Math.cos(q) * 0.5, 0, q, 0); } k.add(b, G.cyl(0.18, 0.18, 3.4, 8), 'g', 0, -4.5, 0.2); return [b, 0, -7.0, 0.2];
  },
};
function armGuns(k, L) { k.mz = {}; k.arms = {}; for (const id of L) { const b = 'gun_' + id; k.bone(b, 'rifle', 0, 0, 0); k.arms[id] = b; k.mz[id] = [ARM_GUN[id](k, b)]; } }
function missilePods(k) { for (const [n, s] of SIDES) k.add('shoulder' + n, G.box(1.9, 1.3, 2.6, { c: 0.14, t: 1 }), 'a', 0.9 * s, 1.75, -0.3, -0.12).add('shoulder' + n, G.box(1.66, 1.1, 0.2, { t: 9 }), 'f', 0.9 * s, 1.9, 1.02, -0.12); k.mz.missile = [['shoulderL', 0.9, 2, 1.4], ['shoulderR', -0.9, 2, 1.4]]; }
function backCannons(k) { for (const [, s] of SIDES) k.add('pack', G.box(1.1, 1.3, 2.8, { c: 0.16, t: 2 }), 'a', 1.1 * s, 2.1, 0.2).add('pack', G.cyl(0.28, 0.36, 5.4, 12, { t: 11 }), 'f', 1.1 * s, 2.2, 3.8, PI / 2).add('pack', G.cyl(0.46, 0.46, 0.8, 12, { t: 3 }), 'd', 1.1 * s, 2.2, 6.3, PI / 2); k.mz.cannon = [['pack', 1.1, 2.2, 6.8], ['pack', -1.1, 2.2, 6.8]]; }
function droneRacks(k) { for (const [n, s] of SIDES) for (let i = 0; i < 2; i++) k.add('shoulder' + n, G.box(0.62, 0.56, 1.9, { fx: 0.4, fy: 0.5, c: 0.1, t: 0 }), 'd', (0.45 + i * 0.85) * s, 1.62 - i * 0.12, -0.1).add('shoulder' + n, G.box(0.18, 0.12, 0.5, { c: 0.02 }), 'g', (0.45 + i * 0.85) * s, 1.92 - i * 0.12, 0.3); k.mz.drone = [['shoulderL', 0.8, 2, 0], ['shoulderR', -0.8, 2, 0]]; }

// ── 共和国のエース機 アルカイオン：戦闘機の胴体に脚と砲をつけた機体 ──
function buildArkaion(pal) {
  const k = new MechKit(), o = WALK; walkerBones(k, o); legs(k, o, 1);
  k.add('hips', G.box(2.4, 1.3, 2.1, { t: 4 }), 'f', 0, 0, 0).add('hips', G.cyl(0.7, 0.7, 3.9, 14, { t: 11 }), 'd', 0, -0.35, 0, 0, 0, PI / 2).add('hips', G.box(1.5, 1.3, 2.4, { fx: 0.6, fy: 0.6, c: 0.16, t: 1 }), 'a', 0, -0.15, 0.6).add('waist', G.cyl(1.05, 1.2, 1.5, 16, { t: 11 }), 'f', 0, 0.2, 0);
  // 胴体：前に長い機首＋風防
  k.add('chest', G.box(3.4, 2.5, 4.2, { bx: 0.74, tx: 0.86, fx: 0.72, fy: 0.8, c: 0.3, t: 2 }), 'a', 0, 1.3, 0.1);
  k.add('chest', G.box(2.2, 1.5, 3.2, { fx: 0.42, fy: 0.36, sy: -0.55, tx: 0.8, c: 0.2, t: 1 }), 'a', 0, 1.1, 3.0).add('chest', G.box(1.36, 0.9, 2.6, { fx: 0.36, fy: 0.3, sy: -0.75, tx: 0.62, c: 0.14, t: 10, tt: 10 }), 'k', 0, 2.05, 2.3).add('chest', G.box(0.9, 0.5, 1.1, { fx: 0.6, t: 4 }), 'f', 0, 0.1, 3.6);
  for (const x of [-0.24, 0.24]) k.add('chest', G.cyl(0.13, 0.13, 0.3, 10), 'g', x, 0.12, 4.2, PI / 2);
  k.add('chest', G.box(0.5, 0.1, 2.6), 'b', 0, 2.62, -0.6).add('chest', G.box(2.2, 0.6, 2.4, { tz: 0.7, tx: 0.7, c: 0.14, t: 3 }), 'd', 0, 2.75, -0.9);
  for (const [n, s] of SIDES) {
    // 空気取り入れ口
    k.add('chest', G.box(1.15, 1.6, 2.8, { bx: 0.8, c: 0.16, t: 1 }), 'a', 1.75 * s, 1.35, 0.9).add('chest', G.box(0.85, 1.25, 0.3, { c: 0.04, t: 3 }), 'd', 1.75 * s, 1.35, 2.25).add('chest', G.box(0.12, 1.3, 1.8, { t: 7 }), 'b', 2.36 * s, 1.4, 0.7);
    // 肩：エンジンの覆い
    k.add('chest', G.cyl(0.8, 0.8, 1.0, 14, { t: 11 }), 'f', 2.35 * s, 1.6, 0, 0, 0, PI / 2);
    k.add('shoulder' + n, G.box(2.0, 1.9, 3.4, { tx: 0.8, fx: 0.8, fy: 0.7, sy: -0.2, c: 0.26, t: 1 }), 'a', 1.0 * s, 0.45, 0).add('shoulder' + n, G.box(0.3, 1.3, 2.4, { bz: 0.7, t: 6 }), 'a', 2.05 * s, 0.25, -0.1).add('shoulder' + n, G.box(0.16, 0.34, 2.2), 'b', 2.24 * s, 0.75, -0.1).add('shoulder' + n, G.box(1.3, 0.9, 0.2, { t: 3 }), 'd', 1.0 * s, 0.2, 1.62).nozzle('shoulder' + n, 0.42, 1.0 * s, 0.4, -1.75, -PI / 2 + 0.2);
    k.add('arm' + n, G.box(0.95, 2.3, 1.0, { t: 4 }), 'f', 0, -1.1, 0).add('arm' + n, G.box(1.05, 1.2, 1.2, { c: 0.16, t: 8 }), 'a', 0.08 * s, -1.0, 0); piston(k, 'arm' + n, 0, -0.4, -0.65, 0, -2.3, -0.6);
    k.add('fore' + n, G.cyl(0.56, 0.56, 1.3, 14, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2);
    // 背中：左右の主推進器
    k.add('binder' + n, G.cyl(0.95, 0.78, 3.4, 18, { t: 8 }), 'a', 0.55 * s, -0.4, -0.9, 0.5).add('binder' + n, G.cyl(1.02, 1.02, 0.4, 18), 'b', 0.55 * s, 0.75, -1.5 + 1.25, 0.5).add('binder' + n, G.cyl(0.7, 0.98, 0.7, 18, { t: 3 }), 'd', 0.55 * s, 1.3, 0.05, 0.5).nozzle('binder' + n, 0.86, 0.55 * s, -2.05, -1.8, 0.5);
    k.add('binder' + n, G.plate([[0, 0.8], [3.0, -0.5], [3.3, -1.5], [2.0, -1.5], [0, -0.9]], 0.2, { c: 0.05, t: 8 }), 'a', 1.2 * s, -0.4, -1.0, 0.5, 0.2 * s, 0, s < 0).add('binder' + n, G.box(0.14, 0.7, 0.22), 'g', 4.0 * s, -1.5, -1.6, 0.5, 0.2 * s);
  }
  // 右腕＝砲、左腕＝発生器つきの作業腕
  k.add('foreR', G.box(1.3, 1.9, 1.5, { tx: 0.8, c: 0.18, t: 2 }), 'a', 0, -1.0, 0);
  k.add('foreL', G.box(1.35, 2.5, 1.6, { tx: 0.76, tz: 0.8, c: 0.2, t: 2 }), 'a', 0, -1.35, 0).add('foreL', G.box(0.3, 1.9, 1.5, { t: 3 }), 'd', 0.78, -1.4, 0).add('foreL', G.box(0.1, 1.2, 0.3), 'g', 0.95, -1.4, 0);
  for (const q of [-1, 0, 1]) k.add('handL', G.box(0.34, 1.6, 0.44, { bx: 0.5, bz: 0.6, c: 0.07, t: 0 }), 'f', q * 0.42, -0.6, q ? 0.3 : -0.4, q ? -0.16 : 0.2, 0, q * 0.14);
  k.add('saber', G.box(0.4, 0.5, 1.5, { t: 11 }), 'd', 0, 0, 0);
  // 頭のかわりに、背中合わせの索敵装置
  k.add('head', G.box(1.2, 0.44, 1.2, { fx: 0.7, c: 0.1, t: 0 }), 'd', 0, 0.5, -1.9).add('head', G.box(0.86, 0.12, 0.16, { c: 0.02 }), 'g', 0, 0.52, -1.28).add('head', G.cyl(0.04, 0.05, 2.4, 6), 'f', 0.45, 1.6, -2.4, -0.2);
  k.add('pack', G.box(2.4, 2.4, 1.5, { t: 4 }), 'd', 0, 0, 0.1).add('pack', G.box(1.3, 1.7, 0.7, { c: 0.14, t: 3 }), 'f', 0, 0, -0.9);
  armGuns(k, ['rifle', 'gat', 'spread', 'baz']); missilePods(k); return k.build(pal);
}

// ── 帝国のエース機 ノクス：頭巾のような装甲から一本の赤い光がのぞく処刑機 ──
function buildNox(pal) {
  const o = { ...WALK, hip: 12.6, th: 4.7, sh: 4.9, ank: 2.7, drop: 2.3, foot: -1.6, hx: 1.5, shx: 2.3, cy: 1.1, hy2: 2.9, hz: 0.6, ua: 2.9, fa: 2.7 }, k = new MechKit(); walkerBones(k, o); legs(k, o, 0.9, 'blade');
  k.add('hips', G.box(2.0, 1.3, 1.8, { t: 4 }), 'f', 0, 0, 0).add('hips', G.cyl(0.6, 0.6, 3.3, 14, { t: 11 }), 'd', 0, -0.35, 0, 0, 0, PI / 2).add('hips', G.plate([[-0.8, 0.7], [0.8, 0.7], [0.5, -1.4], [0, -2.6], [-0.5, -1.4]], 0.5, { c: 0.12, t: 1 }), 'a', 0, -0.3, 1.0, -0.12).add('waist', G.cyl(0.85, 1.0, 1.9, 14, { t: 11 }), 'f', 0, 0.3, 0).add('waist', G.box(0.9, 1.5, 0.6, { bx: 0.6, t: 4 }), 'd', 0, 0.35, 0.8);
  // 胸：前後に薄く、縦に鋭い
  k.add('chest', G.box(3.2, 2.9, 2.9, { bx: 0.5, bz: 0.66, fx: 0.66, c: 0.26, t: 2 }), 'a', 0, 1.4, 0).add('chest', G.plate([[-1.0, 1.7], [1.0, 1.7], [0.72, -0.6], [0, -2.1], [-0.72, -0.6]], 0.7, { c: 0.18, t: 8 }), 'b', 0, 1.35, 1.45, -0.08).add('chest', G.box(0.12, 1.5, 0.14, { c: 0.02 }), 'g', 0, 1.5, 1.86, -0.08);
  // 頭巾
  k.add('head', G.box(1.7, 1.9, 2.4, { tx: 0.42, tz: 0.6, sz: -0.7, fx: 0.62, c: 0.2, t: 0 }), 'a', 0, 0.75, 0.1).add('head', G.plate([[-0.62, 0.2], [0, 1.55], [0.62, 0.2], [0.42, -0.9], [-0.42, -0.9]], 0.5, { c: 0.05, t: 0 }), 'd', 0, 0.45, 1.12, -0.16).add('head', G.box(0.13, 1.25, 0.16, { c: 0.02 }), 'g', 0, 0.62, 1.38, -0.16).add('head', G.box(0.62, 0.12, 0.16, { c: 0.02 }), 'g', 0, 0.78, 1.36, -0.16);
  for (const [n, s] of SIDES) {
    k.add('head', G.plate([[1.4, -1.2], [1.5, 0.3], [-0.4, 2.0], [-2.4, 1.6], [-1.4, -0.9]], 0.28, { c: 0.08, t: 0 }), 'a', 0.86 * s, 0.4, 0, 0, -PI / 2, 0);
    k.add('chest', G.cyl(0.66, 0.66, 0.9, 14, { t: 11 }), 'f', 1.95 * s, 1.6, 0, 0, 0, PI / 2).add('chest', G.box(0.8, 0.7, 0.5, { t: 3 }), 'd', 1.05 * s, 2.1, 1.25, -0.1, 0.35 * s);
    // 外套のように垂れる長い装甲板
    k.add('shoulder' + n, G.box(1.8, 1.2, 2.6, { tx: 0.7, tz: 0.7, c: 0.22, t: 1 }), 'a', 0.9 * s, 0.7, 0);
    k.add('shoulder' + n, G.plate([[-1.5, 1.0], [1.4, 1.2], [1.7, -1.2], [0.9, -4.8], [0.1, -6.2], [-0.7, -4.4], [-1.6, -1.4]], 0.34, { c: 0.1, t: 2 }), 'a', 1.95 * s, 0.3, -0.1, 0, PI / 2, 0.0).add('shoulder' + n, G.plate([[-0.2, 0.2], [0.35, 0.2], [0.5, -3.6], [0.12, -5.0], [-0.1, -3.6]], 0.2, { c: 0.04 }), 'b', 2.16 * s, 0.2, 0, 0, PI / 2, 0).add('shoulder' + n, G.box(0.08, 2.0, 0.1, { c: 0.02 }), 'g', 2.3 * s, -1.9, 0.9);
    k.nozzle('shoulder' + n, 0.4, 0.9 * s, 0.6, -1.5, -1.3);
    k.add('arm' + n, G.box(0.85, 2.8, 0.9, { t: 4 }), 'f', 0, -1.3, 0); piston(k, 'arm' + n, 0, -0.4, 0.6, 0, -2.7, 0.5);
    k.add('fore' + n, G.cyl(0.5, 0.5, 1.15, 14, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2);
    // 背中に並ぶ放熱板
    for (let i = 0; i < 3; i++) k.add('binder' + n, G.plate([[0, -1.6], [0.9, -1.0], [1.3, 1.8 - i * 0.4], [0.9, 4.6 - i * 1.1], [0.35, 2.0]], 0.18, { c: 0.05, t: 0 }), i === 1 ? 'b' : 'a', (0.0 + i * 0.75) * s, 0, -0.5, -0.32, -PI / 2, 0.0 + (0.12 + i * 0.16) * -s).add('binder' + n, G.box(0.06, 2.4 - i * 0.4, 0.1, { c: 0.01 }), 'h', (0.06 + i * 0.85) * s, 1.0 - i * 0.2, -1.85, -0.32, 0, (0.12 + i * 0.16) * -s);
    k.nozzle('binder' + n, 0.6, 0.6 * s, -1.6, -0.6, 0.4).nozzle('binder' + n, 0.4, -0.2 * s, -1.3, -0.7, 0.3);
  }
  k.add('foreR', G.box(1.2, 2.0, 1.4, { tx: 0.8, c: 0.16, t: 2 }), 'a', 0, -1.0, 0).add('foreL', G.box(1.1, 2.9, 1.4, { tx: 0.8, c: 0.18, t: 2 }), 'a', 0, -1.5, 0).add('foreL', G.box(0.2, 2.2, 0.9, { t: 3 }), 'd', 0.6, -1.5, 0);
  for (const q of [-1, 0, 1]) k.add('handL', G.box(0.26, 2.2, 0.34, { bx: 0.3, bz: 0.4, c: 0.06, t: 0 }), 'f', q * 0.38, -0.7, q ? 0.25 : -0.35, q ? -0.14 : 0.18, 0, q * 0.12);
  k.add('saber', G.box(0.4, 0.5, 1.5, { t: 11 }), 'd', 0, 0, 0).add('pack', G.box(1.9, 2.6, 1.3, { t: 4 }), 'd', 0, 0, 0.2);
  armGuns(k, ['charge']); backCannons(k); droneRacks(k); k.mz.wave = [['chest', 0, 1.4, 5]]; k.mz.chain = [['handL', 0, -1.8, 0.2]]; return k.build(pal);
}

// ── 量産機：帝国は装甲箱、共和国は丸窓の操縦席 ──
function buildGrunt(pal, elite, rep) {
  const o = { ...WALK, hip: 9.7, th: 3.5, sh: 3.5, ank: 2.2, drop: 2.0, foot: -1.4, shx: 2.5, shy: 1.3, hy2: 2.4, ua: 2.0, fa: 2.0 }, k = new MechKit(); walkerBones(k, o); legs(k, o, elite ? 1.05 : 0.95);
  k.add('hips', G.box(2.3, 1.2, 1.9, { t: 4 }), 'f', 0, 0, 0).add('hips', G.cyl(0.65, 0.65, 3.7, 14, { t: 11 }), 'd', 0, -0.35, 0, 0, 0, PI / 2).add('waist', G.cyl(1.0, 1.15, 1.4, 14, { t: 11 }), 'f', 0, 0.2, 0);
  if (rep) {
    k.add('chest', G.box(3.9, 2.9, 3.9, { bx: 0.72, tx: 0.72, fx: 0.76, fy: 0.76, c: 0.62, t: 1 }), 'a', 0, 1.4, 0.2).add('chest', G.cyl(1.0, 1.15, 0.5, 18, { t: 11 }), 'd', 0, 1.6, 2.1, PI / 2 - 0.1).add('chest', G.cyl(0.84, 0.84, 0.56, 18, { t: 10 }), 'k', 0, 1.6, 2.16, PI / 2 - 0.1).add('chest', G.box(1.2, 0.1, 0.16), 'g', 0, 2.75, 1.7).add('chest', G.box(4.0, 0.36, 2.4, { t: 7 }), 'b', 0, 1.0, -0.2).add('head', G.cyl(0.05, 0.06, 2.8, 6), 'f', 1.0, 1.4, -1.6, -0.15);
  } else {
    k.add('chest', G.box(4.2, 2.7, 3.6, { bx: 0.82, tx: 0.86, fy: 0.72, c: 0.24, t: 2 }), 'a', 0, 1.4, 0.1).add('chest', G.box(3.0, 1.0, 1.2, { fx: 0.8, fy: 0.5, c: 0.14, t: 1 }), 'b', 0, 2.05, 1.9, 0.22).add('chest', G.box(2.2, 0.24, 0.2, { c: 0.03 }), 'g', 0, 1.5, 2.06).add('chest', G.box(2.5, 0.8, 0.5, { t: 3 }), 'd', 0, 0.75, 1.85).add('head', G.box(1.5, 0.5, 1.4, { tz: 0.6, t: 0 }), 'd', 0, 0.5, -1.6);
  }
  if (elite) k.add('chest', G.box(1.0, 1.0, 2.6, { tz: 0.4, tx: 0.5, c: 0.14 }), 'c', 0, 3.1, -0.4).add('head', G.cyl(0.05, 0.06, 3.4, 6), 'f', -1.1, 1.6, -1.6, -0.2);
  for (const [n, s] of SIDES) {
    k.add('chest', G.cyl(0.7, 0.7, 0.9, 14, { t: 11 }), 'f', 2.25 * s, 1.3, 0, 0, 0, PI / 2).add('shoulder' + n, G.box(1.7, 1.7, 2.6, { tx: 0.8, c: rep ? 0.4 : 0.2, t: 1 }), 'a', 0.9 * s, 0.3, 0).add('shoulder' + n, G.box(0.2, 1.0, 1.9, { t: rep ? 7 : 5 }), rep ? 'b' : 'c', 1.8 * s, 0.3, 0);
    k.add('arm' + n, G.box(0.85, 2.0, 0.9, { t: 4 }), 'f', 0, -0.9, 0).add('fore' + n, G.cyl(0.5, 0.5, 1.2, 12, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2).add('fore' + n, G.box(1.3, 2.3, 1.5, { tx: 0.8, c: 0.18, t: 2 }), 'a', 0, -1.2, 0);
    k.add('pack', G.cyl(0.62, 0.62, 2.4, 14, { t: 8 }), 'b', 0.85 * s, 0.1, -0.5).nozzle('pack', 0.55, 0.85 * s, -1.4, -0.5, 0.2);
  }
  k.add('pack', G.box(2.0, 2.0, 1.2, { t: 4 }), 'd', 0, 0, 0.2);
  if (elite) k.add('shield', G.plate([[-1.3, 2.4], [1.3, 2.4], [1.6, 0.6], [1.1, -2.6], [-1.1, -2.6], [-1.6, 0.6]], 0.34, { c: 0.1, t: 2 }), 'a', 0.1, 0, 0, 0, PI / 2, 0).add('shield', G.box(0.12, 1.0, 2.0, { t: 5 }), 'c', 0.32, 1.2, 0); else k.add('handL', G.cyl(0.42, 0.42, 0.9, 12, { t: 9 }), 'd', 0, -0.3, 0);
  k.add('rifle', G.box(0.7, 1.4, 1.0, { t: 4 }), 'd', 0, -1.2, 0.1); for (const x of [-0.2, 0.2]) k.add('rifle', G.cyl(0.14, 0.17, 2.6, 8, { t: 11 }), 'f', x, -2.6, 0.15); k.muzzle = [0, -4.0, 0.15];
  k.add('saber', G.box(0.36, 0.44, 1.3), 'd', 0, 0, 0); return k.build(pal);
}

// ── 重装機：太い脚に砲塔を載せた歩く戦車 ──
function buildHeavy(pal, _e, rep) {
  const o = { ...WALK, hip: 9.4, hx: 2.2, th: 3.3, sh: 3.3, ank: 2.3, drop: 1.8, foot: -1.3, shx: 3.4, shy: 1.4, cy: 0.8, hy2: 2.6, ua: 2.0, fa: 2.2 }, k = new MechKit(); walkerBones(k, o); legs(k, o, 1.5);
  k.add('hips', G.box(3.4, 1.7, 2.8, { t: 4 }), 'f', 0, 0, 0).add('hips', G.box(2.2, 1.4, 1.4, { bx: 0.6, c: 0.16, t: 5 }), 'c', 0, -0.4, 1.6).add('waist', G.cyl(1.7, 1.9, 1.3, 18, { t: 11 }), 'f', 0, 0.2, 0);
  k.add('chest', G.box(5.6, 3.0, 5.0, { bx: 0.76, tx: 0.8, fx: 0.8, fy: 0.66, c: rep ? 0.6 : 0.34, t: 2 }), 'a', 0, 1.5, 0).add('chest', G.box(3.2, 1.2, 0.6, { t: 3 }), 'd', 0, 0.9, 2.5).add('chest', G.box(2.4, 0.9, 1.6, { fy: 0.5, fx: 0.7, c: 0.16, t: 10, tt: 10 }), 'k', 0, 2.3, 1.9, 0.1).add('chest', G.box(2.6, 0.12, 0.2), 'g', 0, 1.62, 2.56).add('chest', G.box(3.6, 0.7, 3.0, { tx: 0.8, tz: 0.8, t: 1 }), 'b', 0, 3.1, -0.6);
  for (const [n, s] of SIDES) {
    k.add('shoulder' + n, G.box(2.2, 2.2, 3.4, { tx: 0.8, c: 0.3, t: 1 }), 'a', 1.0 * s, 0.4, 0).add('shoulder' + n, G.box(0.3, 1.5, 2.6, { t: 5 }), 'c', 2.15 * s, 0.4, 0).add('arm' + n, G.box(1.3, 2.0, 1.4, { t: 4 }), 'f', 0, -0.9, 0).add('fore' + n, G.box(1.9, 2.8, 2.1, { tx: 0.8, c: 0.24, t: 2 }), 'a', 0, -1.3, 0).add('hand' + n, G.box(1.5, 0.7, 1.6, { t: 9 }), 'd', 0, -0.4, 0);
    k.add('pack', G.box(1.6, 2.0, 3.6, { c: 0.24, t: 8 }), 'b', 2.0 * s, 2.7, 0.8).add('pack', G.cyl(0.5, 0.64, 6.2, 14, { t: 11 }), 'f', 2.0 * s, 2.9, 5.0, PI / 2).add('pack', G.cyl(0.8, 0.8, 1.2, 14, { t: 3 }), 'd', 2.0 * s, 2.9, 7.9, PI / 2).nozzle('pack', 0.8, 1.3 * s, -1.2, -1.0, 0.35);
  }
  k.add('pack', G.box(3.6, 2.6, 1.6, { t: 4 }), 'd', 0, 0, -0.4).add('rifle', G.cyl(0.4, 0.4, 2.0, 12), 'f', 0, -2.8, 0); k.muzzle = [0, -3.8, 0]; k.add('saber', G.box(0.3, 0.3, 0.6), 'd', 0, 0, 0); return k.build(pal);
}

// ── 飛行機：機首・主翼・細い脚。人の形をしていない攻撃機 ──
function buildFlyer(pal, _e, rep) {
  const o = { ...WALK, hip: 9.6, hx: 1.2, th: 3.6, sh: 3.8, ank: 1.9, drop: 1.6, foot: -1.2, shx: 1.7, shy: 1.0, hy2: 2.0, ua: 1.6, fa: 1.8 }, k = new MechKit(); walkerBones(k, o); legs(k, o, 0.66, 'blade');
  k.add('hips', G.box(1.6, 1.0, 1.8, { t: 4 }), 'f', 0, 0, 0).add('waist', G.cyl(0.7, 0.8, 1.2, 12, { t: 11 }), 'f', 0, 0.2, 0);
  k.add('chest', G.box(2.4, 1.8, 5.6, { fx: 0.5, fy: 0.5, sy: -0.3, c: 0.26, t: 2 }), 'a', 0, 1.2, 0).add('chest', G.box(1.2, 0.9, 3.4, { fx: 0.24, fy: 0.3, sy: -0.3, c: 0.12, t: 1 }), 'a', 0, 0.86, 4.0).add('chest', G.box(0.96, 0.8, 2.6, { fx: 0.4, fy: 0.3, sy: -0.5, tx: 0.6, c: 0.12, t: 10, tt: 10 }), 'k', 0, 1.95, 1.7).add('chest', G.box(0.5, 0.12, 0.2), 'g', 0, 0.72, 5.6).add('chest', G.cyl(0.1, 0.12, 3.0, 8), 'f', 0.5, 0.2, 4.6, PI / 2).add('chest', G.cyl(0.1, 0.12, 3.0, 8), 'f', -0.5, 0.2, 4.6, PI / 2);
  for (const [n, s] of SIDES) {
    k.add('chest', G.box(1.0, 1.2, 3.0, { fx: 0.8, c: 0.16, t: 1 }), 'a', 1.5 * s, 1.1, -0.2).add('chest', G.box(0.74, 0.9, 0.2, { t: 3 }), 'd', 1.5 * s, 1.1, 1.3).add('shoulder' + n, G.box(1.0, 0.9, 1.6, { t: 4 }), 'f', 0.3 * s, 0, 0).add('arm' + n, G.box(0.6, 1.6, 0.7, { t: 4 }), 'f', 0, -0.7, 0).add('fore' + n, G.box(0.8, 2.2, 1.0, { tx: 0.8, c: 0.14, t: 8 }), 'a', 0, -1.0, 0);
    const w = rep ? [[0, 1.6], [3.2, 0.9], [8.0, -1.0], [8.2, -2.0], [3.0, -1.7], [0, -1.8]] : [[0, 1.8], [2.6, 1.6], [6.0, 4.2], [8.6, 5.4], [6.6, 1.2], [3.2, -1.6], [0, -1.8]];
    k.add('binder' + n, G.plate(w, 0.34, { c: 0.08, t: 1 }), 'a', -0.3 * s, -0.4, 1.0, PI / 2 - 0.1, 0, 0.1 * s, s < 0).add('binder' + n, G.plate(w.map(([x, y]) => [x * 0.3 + 3.4, y * 0.5 + 0.4]), 0.42, { c: 0.05 }), 'b', -0.3 * s, -0.4, 1.0, PI / 2 - 0.1, 0, 0.1 * s, s < 0).add('binder' + n, G.box(0.16, 0.2, 1.2), 'g', (rep ? 7.6 : 8.0) * s, rep ? 0.1 : 0.2, rep ? 0.2 : 5.2);
    k.add('binder' + n, G.cyl(0.82, 0.82, 3.2, 16, { t: 8 }), 'd', 0.5 * s, 0, -0.9, PI / 2 - 0.5).nozzle('binder' + n, 0.8, 0.5 * s, -0.95, -2.5, 1.05); k.add('binder' + n, G.plate([[0, 0], [1.4, 2.4], [0.4, 2.6], [-1.2, 0.2]], 0.18, { c: 0.05 }), 'a', 0.9 * s, 0.6, -1.6, 0, -PI / 2, -0.3 * s);
  }
  k.add('pack', G.box(1.8, 1.4, 1.4, { t: 4 }), 'd', 0, -0.2, 0.2).add('rifle', G.cyl(0.14, 0.16, 2.4, 8, { t: 11 }), 'f', 0, -1.6, 0.1); k.muzzle = [0, -3, 0.1]; k.add('saber', G.box(0.3, 0.3, 0.6), 'd', 0, 0, 0); return k.build(pal);
}

// ── 固定砲台 ──
function buildTurret(pal) {
  const k = new MechKit();
  k.bone('hips', null, 0, 0, 0).bone('chest', 'hips', 0, 11, 0).bone('head', 'chest', 0, 2.6, 0).bone('rifle', 'chest', 0, 2.6, 3);
  k.add('hips', G.cyl(5.2, 7.2, 3.2, 12, { t: 8 }), 'b', 0, 1.6, 0).add('hips', G.cyl(3.0, 4.4, 7.0, 12, { t: 4 }), 'f', 0, 6.2, 0).add('hips', G.cyl(4.4, 4.0, 1.4, 20, { t: 11 }), 'd', 0, 10.0, 0);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.add('hips', G.box(2.0, 8.0, 3.4, { tz: 0.4, sz: -1.6, c: 0.24, t: 1 }), 'a', Math.sin(a) * 5.0, 3.8, Math.cos(a) * 5.0, 0, a, 0); }
  k.add('chest', G.box(6.4, 4.0, 8.4, { tx: 0.78, fx: 0.7, fy: 0.6, c: 0.5, t: 2 }), 'a', 0, 2.2, -0.6).add('chest', G.box(4.0, 2.6, 1.0, { t: 3 }), 'd', 0, 2.3, -4.9).add('chest', G.box(2.2, 0.16, 0.3), 'g', 0, 3.5, 3.4).add('chest', G.box(3.0, 1.2, 3.0, { tz: 0.7, tx: 0.7, t: 1 }), 'b', 0, 4.5, -1.4).add('chest', G.cyl(0.08, 0.1, 5, 6), 'f', 1.6, 6.4, -2.4);
  for (const s of [-1, 1]) k.add('chest', G.box(0.9, 2.8, 5.6, { tz: 0.7, t: 5 }), 'c', 3.3 * s, 2.0, -0.8).add('rifle', G.cyl(0.52, 0.7, 11, 14, { t: 11 }), 'f', 1.35 * s, 0, 5, PI / 2).add('rifle', G.cyl(0.92, 0.92, 2.0, 14, { t: 3 }), 'd', 1.35 * s, 0, 10, PI / 2).add('rifle', G.box(2.0, 2.0, 3.2, { c: 0.2, t: 1 }), 'a', 1.35 * s, 0, 0.2);
  k.muzzle = [0, 0, 11.5]; return k.build(pal);
}

// ── 巨大兵器：四脚で歩く移動要塞。両わきに砲塔、中央に主砲 ──
function buildBoss(pal) {
  const k = new MechKit();
  k.bone('hips', null, 0, 24, 0).bone('chest', 'hips', 0, 5, 0).bone('head', 'chest', 0, 15, -3).bone('core', 'chest', 0, 6.5, 15.5).bone('hatchL', 'chest', 4.6, 6.5, 14.4).bone('hatchR', 'chest', -4.6, 6.5, 14.4);
  const LEG = [['0', 1, 1], ['1', -1, 1], ['2', 1, -1], ['3', -1, -1]];
  for (const [n, sx, sz] of LEG) k.bone('hipJ' + n, 'hips', 8.5 * sx, 0, 8 * sz).bone('leg' + n, 'hipJ' + n, 0, 0, 0).bone('knee' + n, 'leg' + n, 0, 0, 17).bone('toe' + n, 'knee' + n, 0, 0, 25);
  for (const [n, s] of SIDES) k.bone('shoulder' + n, 'chest', 13.5 * s, 9, 1).bone('arm' + n, 'shoulder' + n, 3.4 * s, 0, 0).bone('fore' + n, 'arm' + n, 0, -4, 0).bone('claw' + n, 'fore' + n, 0, -14, 0);
  k.add('hips', G.box(20, 6, 22, { tx: 0.9, tz: 0.9, bx: 0.66, bz: 0.7, c: 1.2, t: 4 }), 'f', 0, 0, 0).add('hips', G.cyl(8.5, 9, 3, 24, { t: 11 }), 'd', 0, 4, 0).add('hips', G.box(9, 4, 26, { c: 0.8, t: 3 }), 'd', 0, -1.4, 0).nozzle('hips', 2.6, 4.5, -3.4, -6, 0.1).nozzle('hips', 2.6, -4.5, -3.4, -6, 0.1);
  for (const [n] of LEG) {
    k.add('hipJ' + n, G.ball(3.8, { t: 11 }), 'd', 0, 0, 0).add('leg' + n, G.box(3.6, 4, 16, { t: 4 }), 'f', 0, 0, 8.5).add('leg' + n, G.box(5.6, 3.4, 12, { fx: 0.8, c: 0.7, t: 2 }), 'a', 0, 2.0, 8).add('leg' + n, G.box(3.0, 0.5, 9, { t: 7 }), 'b', 0, 3.9, 8); piston(k, 'leg' + n, 1.6, -2.2, 2, 1.0, -1.6, 15.5, 0.6); piston(k, 'leg' + n, -1.6, -2.2, 2, -1.0, -1.6, 15.5, 0.6);
    k.add('knee' + n, G.cyl(3.0, 3.0, 6.4, 20, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2).add('knee' + n, G.box(5.4, 5.0, 7, { fx: 0.7, tz: 0.7, c: 0.8, t: 1 }), 'a', 0, 2.6, 0.6).add('knee' + n, G.box(3.2, 3.6, 21, { fx: 0.7, fy: 0.7, t: 4 }), 'f', 0, 0, 12).add('knee' + n, G.box(4.8, 3.0, 15, { fx: 0.62, fy: 0.62, c: 0.6, t: 2 }), 'a', 0, 1.8, 12); piston(k, 'knee' + n, 0, -2.4, 2, 0, -1.6, 21, 0.7);
    k.add('toe' + n, G.cyl(2.0, 2.0, 4.4, 16, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2); for (const q of [-1, 1]) k.add('toe' + n, G.box(1.8, 2.6, 7, { fx: 0.4, fy: 0.3, c: 0.3, t: 0 }), 'f', q * 1.5, 0, 3.2, 0, q * 0.16);
  }
  // 船のような胴体
  k.add('chest', G.box(24, 11, 30, { bx: 0.76, tx: 0.7, fx: 0.62, fy: 0.72, c: 1.4, t: 2 }), 'a', 0, 6, 0).add('chest', G.box(15, 4, 20, { tx: 0.8, tz: 0.8, c: 0.9, t: 1 }), 'a', 0, 12.4, -4).add('chest', G.box(25, 1.4, 22, { t: 7 }), 'b', 0, 7.2, -3).add('chest', G.box(16, 7, 3, { t: 9, c: 0.4 }), 'd', 0, 7, -15).add('chest', G.box(9, 9, 3, { c: 0.8, t: 4 }), 'f', 0, 6.4, 13.8);
  for (let i = 0; i < 5; i++) k.add('chest', G.box(1.6, 1.0, 1.6, { t: 3 }), 'd', (i - 2) * 2.8, 14.8, -8).add('chest', G.box(24.4 - i, 0.24, 0.5, { c: 0.05 }), i % 2 ? 'g' : 'd', 0, 4.4 + i * 1.4, 6 - i * 3.2);
  for (const s of [-1, 1]) k.add('chest', G.box(4, 5, 12, { fx: 0.7, c: 0.6, t: 1 }), 'a', 9.5 * s, 11.4, -4).add('chest', G.box(2.4, 1.6, 0.6, { t: 9 }), 'f', 9.4 * s, 12, 2.2).nozzle('chest', 2.8, 6 * s, 4, -15.5, 1.3);
  k.add('core', G.ball(3.0), 'g', 0, 0, -0.6).add('core', G.cyl(4.2, 4.6, 3, 20, { t: 11 }), 'd', 0, 0, -1.8, PI / 2); for (let i = 0; i < 6; i++) k.add('core', G.box(0.9, 2.2, 3.4, { fy: 0.6, t: 0 }), 'f', Math.sin(i * TAU / 6) * 3.7, Math.cos(i * TAU / 6) * 3.7, 0.4, 0, 0, -i * TAU / 6);
  for (const [n, s] of SIDES) k.add('hatch' + n, G.box(5.0, 9.4, 1.8, { c: 0.6, t: 1 }), 'a', -2.4 * s, 0, 2.6).add('hatch' + n, G.box(1.0, 7, 2.1, { t: 5 }), 'c', -0.6 * s, 0, 2.6);
  // 艦橋
  k.add('head', G.box(8, 4.6, 9, { tx: 0.7, tz: 0.7, fx: 0.7, c: 0.7, t: 2 }), 'a', 0, 2.4, 0).add('head', G.box(6.0, 0.9, 1.4, { fx: 0.8, c: 0.16 }), 'g', 0, 3.0, 3.7).add('head', G.box(4.4, 3.4, 4.4, { tx: 0.7, tz: 0.7, c: 0.4, t: 1 }), 'b', 0, 6.0, -1.2).add('head', G.cyl(0.18, 0.3, 12, 8), 'f', 1.4, 12, -2).add('head', G.cyl(0.12, 0.2, 8, 8), 'f', -1.6, 10, -2.4).add('head', G.box(5, 0.5, 0.9), 'f', 0, 9.6, -2);
  for (const [n, s] of SIDES) {
    k.add('shoulder' + n, G.cyl(4.6, 4.6, 5.0, 20, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2).add('arm' + n, G.box(8, 9, 12, { tx: 0.8, tz: 0.8, c: 1, t: 1 }), 'a', 1.0 * s, 0.4, 0).add('arm' + n, G.box(1.0, 5, 9, { t: 5 }), 'c', 5.2 * s, 0.4, 0).add('arm' + n, G.box(5, 1.6, 6, { t: 9, c: 0.3 }), 'd', 1 * s, 5.2, 0);
    k.add('fore' + n, G.box(6.4, 9, 7, { bx: 0.8, bz: 0.8, c: 0.8, t: 2 }), 'a', 0.6 * s, -4.4, 0); for (const q of [-1, 1]) k.add('fore' + n, G.cyl(1.2, 1.0, 13, 16, { t: 11 }), 'f', 0.6 * s + q * 1.6, -13, 0); k.add('fore' + n, G.box(6.0, 1.6, 4.0, { t: 3 }), 'd', 0.6 * s, -11, 0).add('claw' + n, G.box(5.8, 2.6, 3.6, { c: 0.4, t: 3 }), 'd', 0.6 * s, -4.6, 0).add('claw' + n, G.cyl(0.8, 0.8, 0.4, 14), 'h', 0.6 * s - 1.6, -6, 0).add('claw' + n, G.cyl(0.8, 0.8, 0.4, 14), 'h', 0.6 * s + 1.6, -6, 0);
  }
  k.muzzle = [0, -6, 0]; return k.build(pal);
}

// 作った形は使い回す
const models = {};
function getModel(kind, key, fn) { const id = kind + ':' + key; return models[id] || (models[id] = fn()); }
const FOE_BUILD = { grunt: buildGrunt, elite: (p, _, r) => buildGrunt(p, true, r), heavy: buildHeavy, flyer: buildFlyer, turret: buildTurret, boss: buildBoss };
// 王冠軍は、いままで戦っていない側の形を黒と金に塗って使う
const foeModel = (kind, side) => { const cr = side === 'crown', rep = cr ? game.side !== 'empire' : side === 'republic', P = FOE_PAL[side]; return getModel(kind, side + (cr && rep ? 'R' : ''), () => FOE_BUILD[kind](P[kind] || { ...P.heavy, crown: null }, false, rep)); };
const ACE_BUILD = { republic: buildArkaion, empire: buildNox };
const aceModel = (side, paint = 0, v = 'ace') => getModel('ace', [side, paint, v].join(), () => (VEH[v].build || ACE_BUILD[side])(paintsOf(side, v)[paint] || paintsOf(side, v)[0], side));
