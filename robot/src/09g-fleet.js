// ───────── 空母、隊長機、艦載機の武器と、メガビーム ─────────
Object.assign(WPN, {
  ggr: { name: '艦首レールガン', s: 'レールガン', note: '艦首の4門から続けて撃つ。敵も壁も貫く', k: 'grail', ammo: 3, rt: 2.6, cd: 1.2, dmg: 240, st: 120, sfx: 'rail', kick: 3, rng: [20, 320], ai: 2 },
  gtu: { name: '全周砲塔', s: '砲塔', note: '7基の砲塔が、どの向きの敵にも撃ち続ける', k: 'gun', all: 1, ammo: 60, rt: 0.14, cd: 0.19, spd: 380, dmg: 9, st: 5, w: 0.9, len: 11, spread: 0.016, turn: 0.5, sfx: 'pew', auto: 1, free: 1, rng: [0, 210], ai: 2 },
  gac: { name: '艦載機発艦', s: '発艦', note: '6機が甲板を走って飛び立ち、20秒戦ってから帰る。12機まで同時に飛ぶ', k: 'drone', dr: WING_DR, N: 6, max: 12, dT: 20, ammo: 2, rt: 11, cd: 1.2, dmg: 28, free: 1, rng: [0, 300], ai: 2 },
  gme: { name: '艦首メガ砲', s: 'メガ砲', note: '1秒ためて、すべてを貫く極太のビームを撃つ', k: 'cannon', ammo: 1, rt: 12, cd: 0.6, wind: 0.95, spd: 430, dmg: 620, st: 300, w: 9, len: 80, splash: 14, free: 1, rng: [35, 240], ai: 1 },
  gvm: { name: '垂直発射ミサイル', s: 'ミサイル', note: '甲板から16発を打ち上げ、別々の敵を追う', k: 'missile', n: 16, gap: 0.06, ammo: 1, rt: 7, cd: 0.8, dmg: 48, splash: 8, free: 1, rng: [25, 240], ai: 1.4 },
  lga: { name: '重ガトリング', s: 'ガトリング', note: '機首の2門から、重い弾をまとめて浴びせる', k: 'gun', all: 1, ammo: 100, rt: 0.07, cd: 0.07, spd: 400, dmg: 13, st: 8, w: 0.9, len: 11, spread: 0.014, turn: 0.55, sfx: 'gat', shell: 1, auto: 1, rng: [0, 190], ai: 2 },
  lms: { name: '空対空ミサイル4発', s: 'ミサイル', note: '4発が別々の敵を、強く曲がって追う', k: 'missile', n: 4, gap: 0.09, ammo: 2, rt: 4.2, cd: 0.7, dmg: 110, turn: 5, v1: 210, splash: 9, free: 1, rng: [25, 230], ai: 1.6 },
  lst: { name: 'ステルス迷彩', s: '迷彩', note: '7秒のあいだ姿を消す。敵に狙われなくなる', k: 'camo', T: 7, ammo: 1, rt: 15, cd: 0.6, dmg: 0, free: 1, rng: [0, 260], ai: 0.7 },
  lbm: { name: '誘導爆弾', s: '爆弾', note: '2発の重い爆弾を落とす。大きく爆発する', k: 'lob', n: 2, gap: 0.16, T: 0.95, sp: 5, drop: 1, ammo: 2, rt: 4, cd: 0.8, dmg: 260, st: 130, splash: 22, free: 1, sfx: 'thump', rng: [0, 95], ai: 1.3 },
  lbe: { name: '機首レーザー', s: 'レーザー', note: '押している間、焼き切る光を当て続ける', k: 'beam', ammo: 70, rt: 0.08, cd: 0.1, dmg: 30, st: 8, auto: 1, free: 1, rng: [0, 170], ai: 1.5 },
  fva: { name: 'バルカン砲', s: 'バルカン', note: '機首から細かい弾を、とても速く撃つ', k: 'gun', all: 1, ammo: 120, rt: 0.05, cd: 0.055, spd: 420, dmg: 7.5, st: 4, w: 0.6, len: 9, spread: 0.014, turn: 0.55, sfx: 'gat', shell: 1, auto: 1, rng: [0, 180], ai: 2 },
  fms: { name: '空対空ミサイル2発', s: 'ミサイル', note: '2発が別々の敵を追う', k: 'missile', n: 2, gap: 0.1, ammo: 3, rt: 3, cd: 0.5, dmg: 96, turn: 5.2, v1: 210, splash: 8, free: 1, rng: [25, 220], ai: 1.5 },
  fro: { name: 'ロケット弾', s: 'ロケット', note: '6発をまっすぐ撃ちこむ', k: 'gun', burst: 6, gap: 0.06, ammo: 2, rt: 4, cd: 0.8, spd: 210, dmg: 44, st: 26, w: 1.4, len: 6, spread: 0.03, splash: 8, sfx: 'missile', rkt: 1, rng: [20, 140], ai: 1.3 },
  fbo: { name: '通常爆弾', s: '爆弾', note: '4発を続けて落とす', k: 'lob', n: 4, gap: 0.12, T: 0.95, sp: 7, drop: 1, ammo: 2, rt: 4, cd: 0.7, dmg: 105, st: 80, splash: 17, free: 1, sfx: 'thump', rng: [0, 90], ai: 1.3 },
  ffl: { name: 'チャフ', s: 'チャフ', note: '近くの弾を消し、4秒のあいだミサイルをそらす', k: 'chaff', T: 4, ammo: 1, rt: 11, cd: 0.5, dmg: 0, free: 1, rng: [0, 260], ai: 0.7 },
});
Object.assign(ARMS, { x01: ['ggr', 'gtu', 'gac', 'gme', 'gvm'], x02: ['fva', 'fms', 'fro', 'fbo', 'ffl'], x03: ['lga', 'lms', 'lst', 'lbm', 'lbe'] });
// 艦首の4門を、外側から順に撃つ
FIRE.grail = (m, W, A) => [0, 3, 1, 2].forEach((i, n) => game.later(n * 0.09, () => m.alive && FIRE.rail(m, W, { id: A.id, i })));
Object.assign(Mech.prototype, {
  // 部品を付けない機体の、迷彩とチャフの時間
  tickSoft(dt) {
    if (this.veh === 'x01') this.rig.out = this.drones ? this.drones.filter((d) => !d.perm && d.K.home).length : 0;
    for (const k of ['ecmT', 'camoT']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt); this.hidden = this.alive && this.state !== 'drop' && this.state !== 'ult' && this.camoT > 0;
    if (this.hidden !== !!this.wasH) { this.wasH = this.hidden; if (this.player) { audio.sfx(this.hidden ? 'swap' : 'zap', this.center, 0.6); this.hud.tag(this.hidden ? '姿を隠している' : ''); } }
  },
  // 空母の必殺技：艦首から極太のビームを出し続け、ゆっくり敵を追う
  ultMega(dt) {
    this.vel.set(0, 0, 0); this.inv = 0.3; const T = this.mt && this.mt.alive ? this.mt : null, c = this.beamC; mount(this, 'gme'); const a = this.muz.clone();
    if (this.ultS === 0) { const u = clamp01(this.st / 0.9); fx.quad(a.x, a.y, a.z, 8 + u * 26, 8 + u * 26, 0, c.r * 2, c.g * 2, c.b * 2, 1, 1); fx.quad(a.x, a.y, a.z, 4 + u * 9, 4 + u * 9, 1, 3, 3, 3, 1, 1); for (let i = 0; i < 2; i++) fx.arc(a, _v0.copy(a).add(_v1.set(randS(16), randS(12), randS(16))), c, 3, 4); if (this.st > 0.9) { this.ultS = 4; this.st = 0; this.ui = 0; this.mgD = V3().subVectors(T ? T.pos : this.aim, a).normalize(); audio.sfx('bigbeam', this.center, 2); audio.sfx('thunder', this.center); } return null; }
    const D = this.mgD, k = clamp01(this.st * 6) * clamp01((2.5 - this.st) * 4), w = (9 + Math.sin(this.st * 60) * 0.8) * k; if (T) { _v1.subVectors(T.pos, a).normalize(); D.lerp(_v1, 1 - Math.exp(-2.6 * dt)).normalize(); this.yaw = turnTo(this.yaw, Math.atan2(D.x, D.z), 0.8 * dt); }
    const S = game.stage, b = a.clone(); let L = 0; for (; L < 420; L += 6) { b.copy(a).addScaledVector(D, L); if (b.y < S.h(b.x, b.z)) break; } beamLine(a, b, c, w); beamLine(a, b, C_WHITE, w * 0.45); fx.quad(a.x, a.y, a.z, w * 4, w * 4, 4, 3, 3, 3, 1, 1); fx.quad(b.x, b.y, b.z, w * rand(5, 7), w * rand(5, 7), 0, c.r * 2.4, c.g * 2.4, c.b * 2.4, 1, 1); this.recoil = 1; if (this.player) game.shake(0.5);
    while (this.ui < 20 && this.st > this.ui * 0.115) {
      this.ui++; S.blast(b, 20, 200); fx.boom(b.clone().add(_v0.set(randS(9), rand(4), randS(9))), 1, { nochunk: true }); if (this.ui % 4 === 1) audio.sfx('boom', b, 1);
      for (const e of game.ents) { if (e.team === this.team || !e.alive || e.state === 'drop') continue; let hit = null, s = 11; for (const p of e.parts) { if (!p.alive) continue; _v1.subVectors(p.pos, a); const t = clamp(_v1.dot(D), 0, L), d = _v1.addScaledVector(D, -t).length() - p.r; if (d < s) { s = d; hit = p; } } if (hit) { fx.sparks(hit.pos, 5, 36, c, 2.4); e.damage((this.vs ? 34 : 120) * this.dmgMul * this.fireMul, { src: this, from: a, part: hit, type: 'beam', st: 40, ult: true }); } }
    }
    if (this.st > 2.5) { this.awake = 0.01; this.set('move'); this.inv = 0.6; } return null;
  },
});
