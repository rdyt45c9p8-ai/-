// ───────── 王冠軍と、作戦で使う車や設備 ─────────
SIDE.crown = { name: '王冠軍', short: '王冠', beam: '#ffb224', blade: '#ffc23c', ui: '#c89a3c', foe: 'republic', ace: '王冠機', aceEn: 'CROWN', names: { grunt: 'ポーン', elite: 'ナイト', heavy: 'ルーク', flyer: 'ビショップ', turret: '王冠砲台', boss: '移動要塞クイーン' } };
const crownPal = (a, s, o = {}) => ({ ...P5(a, s, '#a67c36', '#d6b06a', '#141518', '#505358', '#ffbe3a', '#ffca5a'), ...o });
// crown = 王冠の飾り [付ける骨, 高さ, 前後, 半径, とがりの長さ]
FOE_PAL.crown = { grunt: crownPal('#292b30', '#3d4046'), elite: crownPal('#33312e', '#5a5040', { crown: ['head', 0.9, -0.2, 0.72, 1.5] }), heavy: crownPal('#232529', '#3a3d42', { crown: ['head', 0.9, -0.3, 0.9, 1.5] }), flyer: crownPal('#292b30', '#4a463e'), turret: crownPal('#2b2d32', '#44474d'), boss: crownPal('#25272b', '#43464c', { crown: ['head', 6.6, -1.2, 3.6, 7] }) };
function crownOn(k, [b, y, z, r, L]) { if (k.idx[b] === undefined) return; k.add(b, G.cyl(r, r * 0.92, L * 0.24, 14, { t: 7 }), 'b', 0, y, z); for (let i = 0; i < 7; i++) { const a = i * TAU / 7; k.add(b, G.box(r * 0.5, L, r * 0.24, { tx: 0.08, tz: 0.4, c: 0.03 }), 'b', Math.sin(a) * r * 1.02, y + L * 0.5, Math.cos(a) * r * 1.02 + z, 0.2, a, 0).add(b, G.ball(r * 0.13), 'g', Math.sin(a) * r * 1.16, y + L * 1.02, Math.cos(a) * r * 1.16 + z); } }
// 王冠軍が拾って使っている機体の色
const crownLook = (c = {}, o = {}) => fixLook({ c: { a: '#25272b', s: '#3d4046', b: '#a67c36', c: '#d6b06a', f: '#4a4d52', g: '#ffbe3a', w: '#ffae2a', ...c }, ...o });
const CROWN_LOOK = crownLook(), SHADOW_LOOK = crownLook({ a: '#15161a', s: '#1f2126', b: '#7a5c2a', g: '#ffe08a' }, { f: 3 });
// 頭のない物。prop=歩いたり撃ったりしない、boom=爆発の大きさ、lure=敵から見た狙いやすさ（小さいほど狙われる）
Object.assign(KIND, {
  truck: { hp: 2400, walk: 13, boost: 13, r: 6, h: 11, turn: 1.5, poise: 1e9, scale: 1.3, score: 900, prop: 1, boom: 2 },
  base: { hp: 4200, walk: 0, boost: 0, r: 13, h: 27, turn: 0, poise: 1e9, scale: 1, score: 0, prop: 1, fixed: true, boom: 3.4 },
  ship: { hp: 5200, walk: 0, boost: 0, r: 17, h: 43, turn: 0, poise: 1e9, scale: 1, score: 0, prop: 1, fixed: true, boom: 4 },
  tower: { hp: 1500, walk: 0, boost: 0, r: 6, h: 36, turn: 0, poise: 1e9, scale: 1, score: 600, prop: 1, fixed: true, boom: 2.4 },
  bomber: { hp: 300, walk: 24, boost: 24, r: 7.5, h: 7, turn: 2.4, poise: 1e9, scale: 1.25, score: 240, prop: 1, fly: true, boom: 1.7 },
});
Object.assign(FOE_BUILD, {
  // 六輪の輸送車
  truck(pal) {
    const k = new MechKit(); k.o = { anim: 'still' }; k.bone('hips', null, 0, 3.1, 0).bone('chest', 'hips', 0, 1.0, -1.9).bone('head', 'hips', 0, 0.9, 5.7); [[1, 5.4], [-1, 5.4], [1, -0.6], [-1, -0.6], [1, -5.2], [-1, -5.2]].forEach(([s, z], i) => k.bone('w' + i, 'hips', 3.2 * s, -1.2, z));
    k.add('hips', G.box(4.4, 1.3, 15.6, { c: 0.3, t: 4 }), 'f', 0, 0, 0).add('hips', G.box(7.4, 0.5, 14.6, { c: 0.16, t: 7 }), 'b', 0, 0.86, -0.3);
    k.add('head', G.box(6.0, 3.6, 4.4, { tx: 0.84, tz: 0.76, sz: -0.5, fx: 0.9, c: 0.5, t: 2 }), 'a', 0, 1.9, 0).add('head', G.box(4.7, 1.0, 0.4, { c: 0.1, t: 10 }), 'k', 0, 2.5, 1.94, -0.24).add('head', G.box(5.4, 0.8, 0.5, { t: 5 }), 'c', 0, 0.2, 2.3); for (const s of [-1, 1]) k.add('head', G.box(1.1, 0.4, 0.3), 'g', 2.0 * s, 0.9, 2.3).add('head', G.cyl(0.06, 0.08, 4, 6), 'f', 2.4 * s, 5.0, -1.4);
    k.add('chest', G.box(7.0, 5.4, 10.4, { tx: 0.88, c: 0.7, t: 1 }), 'a', 0, 3.1, -0.4).add('chest', G.box(7.2, 0.7, 10.6, { c: 0.2, t: 7 }), 'b', 0, 1.5, -0.4).add('chest', G.box(4.2, 0.5, 8.0, { t: 9 }), 'd', 0, 5.9, -0.4); for (const z of [-3.6, 0, 3.4]) k.add('chest', G.box(7.3, 5.5, 0.6, { tx: 0.88, c: 0.2, t: 3 }), 's', 0, 3.2, z - 0.4); for (const s of [-1, 1]) k.add('chest', G.box(0.14, 0.3, 8.4), 'g', 3.4 * s, 4.0, -0.4).add('chest', G.box(0.2, 1.8, 3.0, { t: 6 }), 's', 3.45 * s, 2.7, 1.2);
    for (let i = 0; i < 6; i++) { const s = i % 2 ? -1 : 1; k.add('w' + i, G.cyl(1.75, 1.75, 1.7, 20, { t: 11 }), 'd', 0, 0, 0, 0, 0, PI / 2).add('w' + i, G.cyl(0.9, 0.9, 1.9, 8, { t: 3 }), 'c', 0, 0, 0, 0, 0, PI / 2); void s; } k.muzzle = [0, 0, 0]; if (!k.idx.rifle) k.bone('rifle', 'chest', 0, 6, 0); return k.build(pal);
  },
  // 発電所・動力炉
  base(pal) {
    const k = new MechKit(); k.o = { anim: 'still' }; k.bone('hips', null, 0, 0, 0).bone('spin', 'hips', 0, 15, 0).bone('rifle', 'hips', 0, 20, 0);
    k.add('hips', G.cyl(13.4, 14.6, 3.4, 24, { t: 8 }), 'b', 0, 1.7, 0).add('hips', G.cyl(10.4, 12.4, 4.2, 24, { t: 4 }), 'f', 0, 5.4, 0).add('hips', G.cyl(4.0, 4.0, 15, 20), 'g', 0, 14, 0).add('hips', G.cyl(8.2, 6.0, 4.6, 24, { t: 2 }), 'a', 0, 23.4, 0).add('hips', G.cyl(5.0, 8.2, 2.4, 24, { t: 1 }), 's', 0, 26.8, 0).add('hips', G.cyl(0.2, 0.4, 12, 8), 'f', 0, 33, 0);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; k.add('hips', G.box(3.4, 17.6, 4.8, { tz: 0.5, sz: -5.2, c: 0.5, t: 1 }), 'a', Math.sin(a) * 9.4, 13, Math.cos(a) * 9.4, 0, a, 0).add('hips', G.box(1.3, 11, 0.5, { t: 5 }), 'c', Math.sin(a) * 11.6, 9.8, Math.cos(a) * 11.6, -0.26, a, 0); if (i % 2) k.add('hips', G.cyl(1.5, 1.9, 9, 14, { t: 8 }), 's', Math.sin(a + 0.5) * 11.8, 7.8, Math.cos(a + 0.5) * 11.8).add('hips', G.cyl(1.7, 1.7, 0.8, 14, { t: 11 }), 'd', Math.sin(a + 0.5) * 11.8, 12.4, Math.cos(a + 0.5) * 11.8); }
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; k.add('spin', G.box(2.7, 1.5, 1.0, { c: 0.2, t: 3 }), i % 3 ? 'd' : 'c', Math.sin(a) * 5.4, 0, Math.cos(a) * 5.4, 0, a, 0); } return k.build(pal);
  },
  // 港に浮かぶ旗艦
  ship(pal) {
    const k = new MechKit(); k.o = { anim: 'still' }; k.bone('hips', null, 0, 28, 0).bone('spin', 'hips', 0, 15.6, -15).bone('rifle', 'hips', 0, 6, 10);
    k.add('hips', G.box(17, 10, 58, { bx: 0.6, fx: 0.42, fy: 0.5, c: 1.6, t: 2 }), 'a', 0, 0, 0).add('hips', G.box(18, 2.0, 40, { fx: 0.7, c: 0.5, t: 7 }), 'b', 0, 1.0, -6).add('hips', G.box(9, 4, 44, { fx: 0.5, c: 0.8, t: 4 }), 'f', 0, -5.6, -4).add('hips', G.box(10, 4.4, 30, { tx: 0.8, tz: 0.86, fx: 0.6, c: 0.9, t: 1 }), 's', 0, 6.4, -9).add('hips', G.box(7.4, 6.4, 9, { tx: 0.7, tz: 0.7, fx: 0.8, c: 0.8, t: 2 }), 'a', 0, 11.2, -14).add('hips', G.box(6.2, 0.9, 0.6, { t: 0 }), 'g', 0, 12.4, -9.9).add('hips', G.box(15, 8, 4, { t: 9, c: 0.6 }), 'd', 0, 0, -29);
    for (const s of [-1, 1]) { k.add('hips', G.box(6, 5.4, 32, { fx: 0.5, fy: 0.6, c: 1, t: 1 }), 'a', 12.4 * s, -1, -10).add('hips', G.box(5, 1.4, 12, { c: 0.4, t: 5 }), 'c', 12.4 * s, 2.0, -8).add('hips', G.box(0.3, 0.6, 30), 'g', 8.2 * s, -1.6, 2).nozzle('hips', 2.6, 12.4 * s, -1, -27, PI / 2).nozzle('hips', 3.0, 4.2 * s, 0, -31.6, PI / 2); for (const z of [2, 11]) k.add('hips', G.box(3.2, 1.7, 3.6, { fx: 0.7, c: 0.3, t: 1 }), 's', 4.4 * s, 6.2 - (z - 2) * 0.1, z).add('hips', G.cyl(0.3, 0.34, 6, 10, { t: 11 }), 'f', 4.4 * s, 6.5 - (z - 2) * 0.1, z + 4, PI / 2); }
    k.add('spin', G.box(7, 1.6, 0.6, { t: 3 }), 'd', 0, 0, 0).add('spin', G.cyl(0.3, 0.4, 2.4, 8), 'f', 0, -1.2, 0).add('hips', G.cyl(0.16, 0.3, 11, 8), 'f', 2.0, 19, -17); return k.build(pal);
  },
  // 盾の塔
  tower(pal) {
    const k = new MechKit(); k.o = { anim: 'still' }; k.bone('hips', null, 0, 0, 0).bone('spin', 'hips', 0, 30, 0).bone('rifle', 'hips', 0, 30, 0);
    k.add('hips', G.cyl(6.4, 8.0, 3, 8, { t: 8 }), 'b', 0, 1.5, 0).add('hips', G.box(7, 13, 7, { tx: 0.7, tz: 0.7, c: 0.7, t: 2 }), 'a', 0, 8.8, 0).add('hips', G.box(5.2, 1.2, 5.2, { c: 0.3, t: 5 }), 'c', 0, 15.4, 0).add('hips', G.box(4.4, 11, 4.4, { tx: 0.6, tz: 0.6, c: 0.5, t: 1 }), 'a', 0, 21, 0).add('hips', G.ball(2.7), 'g', 0, 30, 0); for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.add('hips', G.box(0.7, 15, 0.3), 'g', Math.sin(a) * 3.0, 9.8, Math.cos(a) * 3.0, -0.08, a, 0).add('hips', G.box(1.4, 9, 1.8, { tx: 0.2, tz: 0.4, sz: -0.6, c: 0.2, t: 7 }), 'b', Math.sin(a + PI / 4) * 3.0, 28.6, Math.cos(a + PI / 4) * 3.0, 0.16, a + PI / 4, 0); }
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10; k.add('spin', G.box(2.0, 0.8, 0.8, { c: 0.16, t: 3 }), i % 2 ? 'b' : 'd', Math.sin(a) * 5.0, 0, Math.cos(a) * 5.0, 0, a, 0); } return k.build(pal);
  },
  // 爆撃機
  bomber(pal) {
    const k = new MechKit(); k.o = { anim: 'still' }; k.bone('hips', null, 0, 3, 0).bone('chest', 'hips', 0, 0, 0).bone('rifle', 'hips', 0, -1, 0);
    k.add('hips', G.box(3.4, 2.4, 13, { fx: 0.5, fy: 0.5, c: 0.6, t: 2 }), 'a', 0, 0, 0.6).add('hips', G.box(1.7, 0.5, 1.8, { fx: 0.6, c: 0.1, t: 10 }), 'k', 0, 1.0, 4.4, 0.2).add('hips', G.box(2.2, 0.8, 6, { c: 0.2, t: 5 }), 'c', 0, -1.4, -0.6);
    for (const s of [-1, 1]) { k.add('hips', G.plate([[0, 5.4], [2.2, 4.0], [9.6, -2.6], [9.8, -4.8], [5.4, -3.2], [0, -5.0]], 0.9, { c: 0.26, t: 1 }), 'a', 1.2 * s, 0, 0, PI / 2, 0, -0.06 * s, s < 0).add('hips', G.plate([[0, 2.0], [6.4, -2.6], [6.6, -3.8], [0, -2.4]], 0.3, { c: 0.08, t: 7 }), 'b', 1.6 * s, 0.56, 0, PI / 2, 0, -0.06 * s, s < 0).add('hips', G.box(0.4, 0.3, 2.4), 'g', 10.4 * s, 0.6, -3.6).add('hips', G.cyl(1.1, 1.3, 5.4, 14, { t: 11 }), 'd', 3.8 * s, -0.7, -2.0, PI / 2).nozzle('hips', 1.0, 3.8 * s, -0.7, -5.0, PI / 2); } return k.build(pal);
  },
  // 通信の中継局（飾り）
  relay(pal) {
    const k = new MechKit(); k.o = { anim: 'still' }; k.bone('hips', null, 0, 0, 0).bone('spin', 'hips', 0, 17, 0);
    k.add('hips', G.cyl(3.4, 4.4, 1.8, 10, { t: 8 }), 'b', 0, 0.9, 0).add('hips', G.box(2.4, 12, 2.4, { tx: 0.5, tz: 0.5, c: 0.3, t: 4 }), 'f', 0, 7.6, 0).add('hips', G.box(3.2, 2.2, 3.2, { c: 0.3, t: 9 }), 'a', 0, 14.2, 0); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; k.add('hips', G.box(0.8, 7, 1.4, { tz: 0.4, sz: -2, c: 0.2, t: 1 }), 'a', Math.sin(a) * 2.6, 4, Math.cos(a) * 2.6, 0, a, 0).add('spin', G.cyl(2.6, 0.7, 1.0, 16, { t: 3 }), 's', Math.sin(a) * 2.4, 0, Math.cos(a) * 2.4, PI / 2 - 0.3, a, 0).add('spin', G.ball(0.4), 'g', Math.sin(a) * 3.6, 0.4, Math.cos(a) * 3.6); } return k.build(pal);
  },
  // 記録装置（飾り）
  cache(pal) { const k = new MechKit(); k.o = { anim: 'still' }; k.bone('hips', null, 0, 0, 0).bone('spin', 'hips', 0, 4.6, 0); k.add('spin', G.box(3.4, 3.4, 3.4, { c: 0.5, t: 9 }), 'd', 0, 0, 0, 0.5, 0, 0.6).add('spin', G.box(3.7, 0.7, 3.7, { c: 0.2, t: 5 }), 'c', 0, 0, 0, 0.5, 0, 0.6).add('spin', G.box(0.7, 3.7, 3.7, { c: 0.2 }), 'g', 0, 0, 0, 0.5, 0, 0.6); return k.build(pal); },
});
ANIM.still = (R, dt) => { R.stepped = 0; R.t += dt; if (R.has('spin')) R.bone('spin').rotation.y += dt * 0.7; };
// 車や設備の動き
Mech.prototype.animProp = function (dt) {
  const R = this.rig, g = R.group, S = game.stage, p = this.pos; ANIM.still(R, dt); const h = R.bone('hips');
  if (this.kind === 'truck') { const v = hyp(this.vel.x, this.vel.z), s = Math.sin(this.yaw), c = Math.cos(this.yaw), f = S.h(p.x + s * 7, p.z + c * 7), b = S.h(p.x - s * 7, p.z - c * 7), l = S.h(p.x + c * 4, p.z - s * 4), r = S.h(p.x - c * 4, p.z + s * 4); h.rotation.x = damp(h.rotation.x, Math.atan2(b - f, 14), 5, dt); h.rotation.z = damp(h.rotation.z, Math.atan2(l - r, 8), 5, dt); h.position.y = 3.1 + Math.sin(this.t * 11) * 0.05 * Math.min(1, v / 5); this.roll = (this.roll || 0) + (v * dt) / (1.75 * this.K.scale); for (let i = 0; i < 6; i++) { const w = R.bone('w' + i); w.rotation.x = this.roll; } if (v > 3 && Math.random() < dt * 14) fx.add({ x: p.x - s * 9 + randS(3), y: p.y + 1, z: p.z - c * 9 + randS(3), vx: -s * 5, vz: -c * 5, vy: rand(2, 5), life: rand(0.7, 1.2), s0: 3, s1: rand(7, 11), cell: 2, c: fx.dustC, a: 0.4, add: 0, spin: randS(1), ease: 1 }); }
  else if (this.kind === 'ship') { h.position.y = 28 + Math.sin(this.t * 0.6) * 0.7; h.rotation.z = Math.sin(this.t * 0.42) * 0.012; }
  else if (this.kind === 'bomber') { h.rotation.z = damp(h.rotation.z, clamp((this.brain && this.brain.bank || 0) * -0.9, -0.7, 0.7), 4, dt); h.rotation.x = Math.sin(this.t * 1.3) * 0.03; }
  g.updateMatrixWorld(true); const bc = this.beamC, cc = this.center;
  if (this.kind === 'bomber' || this.kind === 'ship') for (const n of this.model.nozzles) { const b = R.bone(n.bone); _v0.set(n.x, n.y, n.z).applyMatrix4(b.matrixWorld); _v1.copy(n.dir).transformDirection(b.matrixWorld); const L = n.r * this.K.scale * (this.kind === 'ship' ? 3 : 8) * rand(0.85, 1.15), w = n.r * 2.6 * this.K.scale; fx.quad(_v0.x + _v1.x * L * 0.42, _v0.y + _v1.y * L * 0.42, _v0.z + _v1.z * L * 0.42, L, w, 5, bc.r * 1.7 + 0.35, bc.g * 1.7 + 0.35, bc.b * 1.7 + 0.35, 0.9, 1, 1, -_v1.x, -_v1.y, -_v1.z); }
  if (this.kind === 'tower') { const s = 13 + Math.sin(this.t * 4) * 1.4; R.worldOf('spin', 0, 0, 0, _v0); fx.quad(_v0.x, _v0.y, _v0.z, s, s, 0, bc.r * 1.6, bc.g * 1.6, bc.b * 1.6, 0.8, 1); }
  if (this.kind === 'base') { const s = 20 + Math.sin(this.t * 2.4) * 2; fx.quad(p.x, p.y + 14, p.z, s, s * 1.2, 0, bc.r, bc.g, bc.b, 0.4, 1); }
  const k = this.hp / this.maxHp; if (this.alive && k < 0.55 && Math.random() < dt * (k < 0.28 ? 16 : 6)) { const q = this.K.r; fx.add({ x: cc.x + randS(q * 0.7), y: cc.y + randS(q * 0.4), z: cc.z + randS(q * 0.7), vy: rand(9, 16), vx: rand(1, 5), life: rand(1.2, 2.2), s0: 4, s1: rand(12, 19), cell: 2, c: C_SOOT, a: 0.6, add: 0, spin: randS(1) }); if (k < 0.28 && Math.random() < 0.5) fx.add({ x: cc.x + randS(q * 0.6), y: cc.y + randS(q * 0.3), z: cc.z + randS(q * 0.6), vy: 11, life: 0.5, s0: 5, s1: 2, cell: 0, c: C_FIRE, k: 1.7 }); }
};
// 決まった道を走る車。pace() が速さ（0〜1）を返す
class Driver {
  constructor(m, way, pace) { this.m = m; this.way = way; this.i = 0; this.cd = 0; this.q = null; this.pace = pace; this.done = false; this.at = [0]; for (let i = 1; i < way.length; i++) this.at.push(this.at[i - 1] + hyp(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z)); this.len = this.at[way.length - 1]; }
  get left() { const w = this.way[this.i]; return w ? this.len - this.at[this.i] + hyp(w.x - this.m.pos.x, w.z - this.m.pos.z) : 0; } get u() { return 1 - clamp01(this.left / this.len); }
  update(dt) {
    const m = this.m, c = m.ctrl, w = this.way[this.i]; m.resetCtrl(); if (!m.alive) return; if (!w) { this.done = true; return; } const dx = w.x - m.pos.x, dz = w.z - m.pos.z, d = hyp(dx, dz); if (d < (this.i < this.way.length - 1 ? 9 : 4)) { this.i++; return; }
    const v = clamp01(this.pace(dt)); if (v < 0.02) return; const y = Math.atan2(dx, dz), off = Math.abs(angDiff(m.yaw, y)), k = Math.max(0.11, v * (off > 0.9 ? 0.45 : 1)); c.mx = (dx / d) * k; c.mz = (dz / d) * k;
  }
}
// 目標の真上で爆弾を落とし、通りすぎてからまた戻ってくる
class Bomber {
  constructor(m, T, alt) { this.m = m; this.T = T; this.alt = alt; this.h = m.yaw; this.cd = 0; this.q = null; this.out = 0; this.n = 0; this.bt = 0; this.bank = 0; this.fell = 0; }
  update(dt) {
    const m = this.m, c = m.ctrl, T = this.T; m.resetCtrl(); if (!m.alive || m.state !== 'move') return; m.wantAlt = this.alt; const dx = T.pos.x - m.pos.x, dz = T.pos.z - m.pos.z, d = hyp(dx, dz); let w = Math.atan2(dx, dz); if (this.out > 0) { this.out -= dt; w = this.h; if (hyp(m.pos.x, m.pos.z) > game.stage.R - 40) this.out = 0; }
    const t = angDiff(this.h, w), s = clamp(t, -0.95 * dt, 0.95 * dt); this.h += s; this.bank = damp(this.bank, dt ? s / dt : 0, 3, dt); m.yaw = this.h; c.mx = Math.sin(this.h); c.mz = Math.cos(this.h);
    if (!this.out && d < 20 && T.alive && this.n === 0) { this.n = 4; this.bt = 0; this.fell++; } if (this.out < 0) this.out = 0;
    if (this.n > 0 && (this.bt -= dt) <= 0) { this.bt = 0.16; this.n--; const p = V3(m.pos.x + randS(3), m.pos.y - 1, m.pos.z + randS(3)); shots.add({ p, d: V3(c.mx * 0.3, -1, c.mz * 0.3).normalize(), spd: 74, dmg: 95 * m.dmgMul, splash: 9, st: 60, src: m, c: m.beamC, w: 1.7, len: 5, r: 2, life: 3 }); audio.sfx('bazooka', p, 0.6); if (!this.n) this.out = 5.5; }
  }
}
