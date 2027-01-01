// ───────── 機体の共通処理：移動・射撃・格闘・被弾 ─────────
const KIND = {
  grunt: { hp: 250, walk: 15, boost: 40, r: 4, h: 14, turn: 3.2, poise: 60, scale: 1, score: 100 },
  elite: { hp: 420, walk: 20, boost: 56, r: 4.2, h: 15, turn: 4.6, poise: 100, scale: 1.06, score: 220 },
  heavy: { hp: 640, walk: 9, boost: 22, r: 5.6, h: 15, turn: 1.9, poise: 240, scale: 1.12, score: 260 },
  flyer: { hp: 230, walk: 40, boost: 70, r: 4.4, h: 12, turn: 3.6, poise: 45, scale: 1, score: 160, fly: true },
  turret: { hp: 720, walk: 0, boost: 0, r: 7, h: 17, turn: 1.1, poise: 1e9, scale: 1, score: 300, fixed: true },
};
const LEVEL = [{ name: 'やさしい', dmg: 0.5, hp: 0.85, atk: 0.7 }, { name: 'ふつう', dmg: 0.85, hp: 1, atk: 0.95 }, { name: 'むずかしい', dmg: 1.4, hp: 1.2, atk: 1.35 },
  // ここから下は、対戦のCPUだけ
  { name: 'めっちゃ強い', dmg: 1.8, hp: 1.3, atk: 1.9 }, { name: '最強', dmg: 2.2, hp: 1.6, atk: 2.6 }];

class Mech {
  constructor(kind, side, team, x, z, o = {}) {
    this.ace = kind === 'ace'; this.veh = o.veh || 'ace'; const K = (this.K = this.ace ? VEH[this.veh].K : KIND[kind]); this.kind = kind; this.side = side; this.team = team; this.player = !!o.player; this.net = !!o.net; this.wire = !!o.wire; if (this.net) this.N = { on: false, t: 0, k: -1, b: -1, rel: false, F: 0, yaw: 0, chg: 0, p: V3(), v: V3(), a: V3() }; this.sideD = 1; this.name = o.name || (this.ace ? vehName(side, this.veh) : SIDE[side].names[kind]);
    const S = SIDE[side], kit = (this.kit = o.kit || KIT0); this.man = this.ace && !!MODS[this.veh]; this.mod = tuned(this.ace ? modOf(this.veh, kit) : MOD0, o.tune); this.pl = this.ace && PILOT[o.pl] ? o.pl : 0; if (this.pl) this.mod = piloted(this.mod, this.pl, VEH[this.veh].cls, o.vs && this.pl === KING ? TR_KING : o.tr); const own = o.look && o.look.c.w; this.beamC = col(own || (this.man ? UNIT[this.veh].pal.w : S.beam)); this.podN = this.podX = this.man ? podsOf(this.veh) : 0; this.pod = this.podX ? MODS[this.veh].s[kit.s] : null; this.under = this.man ? MODS[this.veh].a[kit.a].u : null; this.podT = this.podG = 0; this.underT = 0; this.ecmT = 0; this.camoT = 0; this.markU = 0; this.lastShot = -9; this.hid = 0;
    this.model = this.ace ? vehModel(side, this.veh, o.paint || 0, kit, o.look) : foeModel(kind, side);
    this.rig = new Rig(this.model, K.scale, { blade: (this.ace ? VEH[this.veh].blade : kind === 'elite' || kind === 'grunt') ? own || S.blade : null, bladeLen: this.ace ? 12.5 : 9, look: o.look, mark: o.mark }); scene.add(this.rig.group);
    this.pos = V3(x, game.stage.h(x, z), z); this.vel = V3(); this.yaw = o.yaw || 0; this.ctrl = {}; this.resetCtrl();
    const L = LEVEL[game.lv], V = (this.vs = o.vs || null); this.dmgMul = V ? V.dmg : this.team === 0 ? (this.player ? 1 : 0.45) : L.dmg; const U = this.player && !V ? save.up : null;
    this.maxHp = Math.round((o.hp || K.hp) * (V ? V.hp : U ? 1 + U.armor * 0.12 : team === 1 ? L.hp : 1) * this.mod.hp); this.hp = this.maxHp; this.barMax = this.bar = this.maxHp * this.mod.barrier; this.maxEn = 100 * (U ? 1 + U.gen * 0.12 : 1) * this.mod.en; this.en = this.maxEn; this.fireMul = (U ? 1 + U.fire * 0.1 : 1) * (this.mod.fire || 1) * (this.ace && VEH[this.veh].fk || 1); this.bladeMul = (U ? 1 + U.blade * 0.12 : 1) * (this.mod.slash || 1);
    // 担当の整備士の効果。対戦では効かない
    this.pg = this.pr = this.ps = this.pl2 = this.pp = 1; this.pa = 0; if (U) { const k = save.mech; if (k === 0) this.pg = 1.25; else if (k === 4) this.ps = 1.1; else if (k === 5) this.pa = 3; else if (k === 6) this.bladeMul *= 1.25; else if (k === 7) this.pl2 = 1.18; else if (k === 8) this.pp = 1.35; else if (k === 9) void 0; else if (k === 1) { this.maxHp = Math.round(this.maxHp * 1.15); this.hp = this.maxHp; this.barMax = this.bar = this.maxHp * this.mod.barrier; } else if (k === 2) { this.pr = 1.25; this.maxEn *= 1.1; this.en = this.maxEn; } else this.dmgMul *= 1.12; if (!game.mission.train) prepped(this); }
    this.alive = true; this.state = 'move'; this.t = 0; this.st = 0; this.ground = true; this.inv = 0; this.poise = 0; this.flashV = 0; this.recoil = 0; this.landV = 0; this.jolt = 0; this.gauge = this.g0 || 0; this.awake = 0; this.enWait = 0; this.heat = false; this.fireCd = 0; this.ramCd = 0; this.burnT = 0; this.snare = 0; this.setupArms(); this.aimHold = 0; this.boosting = false; this.guard = false; this.gT = 9; this.combo = 0; this.hitSet = new Set(); this.drones = []; this.wantAlt = 27; this.climbT = 0; this.dashDir = V3();
    this.aim = V3(x, 10, z + 50); this.part = { owner: this, pos: V3(), r: K.r, main: true, alive: true }; this.parts = [this.part]; this.muz = V3(); this.syncPart(); this.ribbon = null; this.stun = 0;
    if (K.fixed) this.ob = game.stage.addOb({ x, z, y: this.pos.y, hw: K.prop ? K.r * 0.82 : 6, hd: K.prop ? K.r * 0.82 : 6, h: K.prop ? Math.min(26, K.h * 0.8) : 10, hp: 1e9, round: true });
  }
  resetCtrl() { const c = this.ctrl; c.mx = c.mz = 0; c.pod = c.podH = c.boost = c.dash = c.jump = c.fire = c.sub = c.melee = c.guard = c.awaken = false; }
  // 乗っている人の表示
  get hud() { return this.net ? NOHUD : this.seat ? this.seat.hud : hud; }
  get busy() { return this.state !== 'move'; }
  get center() { return this.part.pos; }
  syncPart() { this.part.pos.set(this.pos.x, this.pos.y + (this.state === 'down' ? 3 : this.K.h * 0.62), this.pos.z); }
  set(s) { this.state = s; this.st = 0; }

  // 弾の当たり
  hitTest(p, r) {
    if (!this.alive || this.state === 'drop') return null; const R = this.K.r * 1.12 + r, dx = p.x - this.pos.x, dz = p.z - this.pos.z; if (dx * dx + dz * dz > R * R) return null; const h = this.state === 'down' ? 5 : this.K.h + 1.5; return p.y > this.pos.y - r && p.y < this.pos.y + h + r ? this.part : null;
  }
  // 被弾。戻り値：実際に与えたダメージ
  damage(d, o = {}) {
    if (this.net) return this.netHit(d, o);
    if (!this.alive || this.state === 'drop' || this.state === 'ult') return 0;
    if (admin.god && admin.holds(this)) return 0;
    // 盾の塔に守られている間は、攻撃が通らない
    if (this.ward && this.ward()) { this.barV = 1; if (o.src && o.src.player && !(this.wdT > game.time)) { this.wdT = game.time + 0.8; game.pop('盾', this.center, '#ffd98a'); audio.sfx('guard', this.center, 0.7); } return 0; }
    if (this.inv > 0) { if (this.mod.evade && this.state === 'dash' && !(this.evU > this.t)) { this.evU = this.t + 1; this.en = Math.min(this.maxEn, this.en + this.mod.evade); } if (this.player && this.state === 'dash' && !this.evT) { this.evT = 0.5; this.hud.pop('回避', this.center, '#bfe6ff'); this.gain(4); } return 0; }
    const src = o.src, sm = src && src.mod; if (sm && sm.crit && o.type !== 'melee' && Math.random() < sm.crit) { d *= 2; o.crit = true; } if (o.mark || sm && sm.smark && o.type === 'shot') this.markU = game.time + (o.mark || 6); if (game.time < this.markU) d *= 1.3; if (o.type === 'blast') d *= this.mod.blast; if (sm && sm.hunt && this.hp < this.maxHp * 0.5) d *= sm.hunt; if (sm && sm.fury && src.hp < src.maxHp * 0.3) d *= 1 + sm.fury; const px = o.from ? o.from.x - this.pos.x : 0, pz = o.from ? o.from.z - this.pos.z : 1, front = o.from ? Math.abs(angDiff(this.yaw, Math.atan2(px, pz))) < 1.35 : false;
    if (front) d *= this.mod.front; if (this.guard && front && !o.pierce) {
      if (this.gT < Math.max(0.24, this.mod.jg)) { // ジャストガード
        audio.sfx('parry', this.center); fx.add({ x: this.center.x, y: this.center.y, z: this.center.z, life: 0.35, s0: 10, s1: 40, cell: 3, c: C_WHITE, k: 2, ease: 1 }); if (this.stat) this.stat.jg++; this.tell('J', o.type === 'melee' ? 1 : 0, src && src.no >= 0 ? src.no : -1); game.pop('ジャストガード', this.center, '#ffffff', 1.2); this.gain(12); if (this.mod.jgen) { this.en = this.maxEn; this.heat = false; } if (this.player) game.hitstop(0.09);
        if (o.type === 'melee' && src && src.alive) src.stagger(1.5, this.pos, 30); return -1;
      }
      d *= 0.15; this.en -= d * 0.35 * this.mod.guardC; audio.sfx('guard', this.center); this.shieldV = 1; o.st = 0; o.launch = 0; o.push = (o.push || 0) * 0.5; if (this.en <= 0) this.overheat();
    }
    d = Math.max(1, d); if (this.mod.thorn && o.type === 'melee' && src && src.alive && !o.thorn) { const s = src; game.later(0.02, () => s.alive && s.damage(this.mod.thorn * this.dmgMul, { src: this, from: this.pos, st: 60, type: 'melee', thorn: 1 })); }
    if (this.bar > 0) { const k = Math.min(this.bar, d); this.bar -= k; this.barV = 1; d = Math.max(0.5, d - k); if (this.bar <= 0) { audio.sfx('guard', this.center); fx.sparks(this.center, 26, 40, this.beamC, 3); if (this.player) this.hud.note('バリア消失'); } }
    this.hp -= d; this.flashV = Math.min(1, this.flashV + 0.35 + d / 400); this.jolt = Math.min(1, this.jolt + 0.3 + d / 260); this.gain(d * (this.player ? 0.05 : 0.02)); this.lastHit = this.t; if (src && src !== this && src.no >= 0) this.tell('h', r1(d), o.crit ? 1 : 0, src.no);
    if (src && src.gain && src !== this) { src.gain(d * 0.045); if (sm && sm.leech && src.alive && !src.net) src.hp = Math.min(src.maxHp, src.hp + d * sm.leech); } if (src && src !== this && src.team !== this.team) { if (src.stat) { src.stat.dmg += d; src.stat.hit++; } if (src.player) { game.dealt += d; src.hud.damage(this.center, d, o.crit); } } if (this.player) { this.hud.hurt(d / this.maxHp, px, pz); game.taken += d; game.shake(0.2 + d / 260, this); }
    if (o.push) { const l = hyp(px, pz) || 1; this.vel.x -= (px / l) * o.push; this.vel.z -= (pz / l) * o.push; }
    if (this.minHp && this.hp < this.minHp) this.hp = this.minHp;
    if (this.hp <= 0 && this.mod.guts && !this.gutU) { this.gutU = true; this.hp = Math.max(1, this.maxHp * 0.06); this.inv = 1.3; if (this.player) this.hud.note('悪運'); }
    // 大きく当たったら、破片が飛び、画面が揺れる
    if (d > 35 && this.hp > 0) fx.chunk(this.center, Math.min(8, 2 + (d / 60 | 0)), 0.55, 30, ['#6a6a70', '#3a3a40', '#8a6a48']);
    if (src && src.player && src !== this) { game.shake(Math.min(0.42, 0.06 + d / 520), src); if (d > 70) { fx.sparks(this.center, 18, 62, C_FIRE, 3); game.hitstop(0.035); } }
    if (this.hp <= 0) { this.hp = 0; this.die(o); return d; } if (this.pl) { const k = this.hp / this.maxHp; if (k < 0.3 && !this.lowU) { this.lowU = true; bark(this, 'low'); } else if (k > 0.5) this.lowU = false; else if (d > this.maxHp * 0.06) bark(this, 'hurt'); }
    if (!this.guard || !front) { if (!(this.firm > 0)) this.poise += (o.st || d * 0.35) * (this.awake > 0 ? 0.4 : 1); if (o.launch) this.launch(o.launch, px, pz); else if (this.poise >= this.K.poise * this.mod.poise * this.pp && !['stagger', 'fly', 'down', 'rise'].includes(this.state)) this.stagger(this.player ? 0.55 : 0.95); }
    return d;
  }
  // 傷が深くなるにつれて、外側の部品がはがれ落ちる。直せば元に戻る
  wreck(dt) {
    const k = this.hp / this.maxHp, want = k < 0.22 ? 3 : k < 0.45 ? 2 : k < 0.68 ? 1 : 0, L = this.shed || (this.shed = []);
    while (L.length > want) { const n = L.pop(); this.rig.bone(n).scale.setScalar(1); }
    if (L.length < want) {
      if (!this.loose) this.loose = Object.keys(this.model.chunks).filter((n) => /skirt|shoulder|pauld|wing|fin|ant|pod|gux|back|vane|plate/i.test(n) && this.model.chunks[n].boundingSphere.radius > 0.6);
      const n = this.loose.find((q) => !L.includes(q)); if (n) {
        L.push(n); const b = this.rig.bone(n); b.updateWorldMatrix(true, false); const q = new THREE.Mesh(this.model.chunks[n], burntMat()); b.matrixWorld.decompose(q.position, q.quaternion, q.scale); const s = q.scale.x; b.scale.setScalar(0.0001);
        if (s > 0.05) { q.castShadow = true; scene.add(q); fx.parts.push({ m: q, s, r: this.model.chunks[n].boundingSphere.radius, life: rand(2.5, 4), v: V3(randS(18) + this.vel.x * 0.4, rand(14, 30), randS(18) + this.vel.z * 0.4), w: V3(randS(6), randS(6), randS(6)) }); fx.sparks(q.position, 20, 40, C_FIRE, 3); audio.sfx('hit', q.position); }
      }
    }
    // 壊れかけは、火花と煙を出し続ける
    if (k < 0.35 && !(this.smokeU > this.t)) { this.smokeU = this.t + 0.16 + k * 0.5; fx.sparks(this.center, 4, 24, C_FIRE, 2.4); fx.dust(this.center, 0.35, '#2a2626'); }
  }
  gain(v) { if (this.ace && !this.sub && this.awake <= 0) this.gauge = Math.min(100, this.gauge + v * this.mod.gauge * (this.pg || 1)); }
  stagger(t, from, push = 0) { if (this.net || this.K.fixed || !this.alive || this.state === 'ult') return; this.poise = 0; this.stun = t; if (this.vs) this.firm = t + 1.5; this.set('stagger'); this.boosting = false; if (from && push) { const a = Math.atan2(this.pos.x - from.x, this.pos.z - from.z); this.vel.x += Math.sin(a) * push; this.vel.z += Math.cos(a) * push; } }
  launch(p, px, pz) { if (this.net || this.K.fixed) return; if (this.kind === 'heavy' || this.K.heavy) return this.stagger(this.K.heavy ? 0.8 : 1.3, null); const l = hyp(px, pz) || 1; this.poise = 0; this.set('fly'); this.ground = false; this.pos.y += 1; this.vel.set((-px / l) * p, 22 + p * 0.12, (-pz / l) * p); }
  overheat() { this.en = 0; this.heat = true; this.boosting = false; this.guard = false; if (this.player) { audio.sfx('overheat'); this.hud.note('オーバーヒート'); } }
  die(o = {}) {
    if (!this.alive) return; this.tell('K', this.wire ? game.vs.round : 0, o.src && o.src.no >= 0 ? o.src.no : -1); this.alive = false; this.part.alive = false; this.set('dead'); this.boosting = false; this.deathT = o.quick ? 0.01 : this.player ? 1.3 : this.ace ? 2.2 : rand(0.15, 0.5); this.rig.setBlades(false, 1); game.onKill(this, o);
  }
  explode() {
    this.gone = true; const k = this.K.boom ? this.K.boom : this.kind === 'heavy' || this.kind === 'turret' ? 1.7 : this.ace ? 2.1 : 1.25, p = _v3.copy(this.center); fx.boom(p, k); audio.sfx(k > 1.5 ? 'bigboom' : 'boom', p, 1.2); game.quake(p, 1.4, 160, 0.1, 1); game.stage.blast(p, 16 * k, 160 * k);
    const names = Object.keys(this.model.chunks).filter((n) => this.model.chunks[n].boundingSphere.radius > 0.9); for (const n of names.slice(0, 15)) { const b = this.rig.bone(n), m = new THREE.Mesh(this.model.chunks[n], burntMat()); b.matrixWorld.decompose(m.position, m.quaternion, m.scale); const s = m.scale.x; if (s < 0.05) continue; m.castShadow = true; scene.add(m); _v0.subVectors(m.position, p).normalize(); fx.parts.push({ m, s, r: this.model.chunks[n].boundingSphere.radius, life: rand(3, 5.5), v: V3(_v0.x * rand(12, 34) + this.vel.x * 0.4, rand(10, 40), _v0.z * rand(12, 34) + this.vel.z * 0.4), w: V3(randS(5), randS(5), randS(5)) }); }
    this.dispose();
  }
  dispose() { if (this.ob) this.ob.alive = false; this.rig.dispose(); if (this.ribbon) { this.ribbon.dispose(); this.ribbon = null; } this.gone = true; }

  // ── 毎フレーム ──
  update(dt) {
    this.t += dt; this.st += dt; const c = this.ctrl, K = this.K, S = game.stage;
    for (const k of ['fireCd', 'ramCd', 'inv', 'enWait', 'evT', 'climbT']) if (this[k] > 0) this[k] = Math.max(0, this[k] - dt);
    this.flashV = damp(this.flashV, 0, 13, dt); this.recoil = damp(this.recoil, 0, 11, dt); this.landV = damp(this.landV, 0, 7, dt); this.jolt = damp(this.jolt, 0, 8, dt); this.shieldV = damp(this.shieldV || 0, 0, 6, dt); this.poise = Math.max(0, this.poise - dt * K.poise * 0.16); if (this.firm > 0) this.firm -= dt; this.gT += dt;
    if (this.state === 'dead') return this.updateDead(dt); if (this.state === 'leave') return this.updateLeave(dt); if (this.net) this.netPre();
    if (this.awake > 0) { this.awake -= dt; if (this.awake <= 0) { this.awake = 0; this.gauge = 0; if (this.player) this.hud.note('リミッター再起動'); } }
    const sp = (this.awake > 0 ? 1.25 : 1) * this.ps, M = this.mod; if (this.man) this.tickParts(dt);
    this.wreck(dt); this.tickArms(dt); if (!this.alive) return;
    let bst = false, pose = null; const gv = (this.K.fly ? 0 : 62) * S.grav, mv = hyp(c.mx, c.mz);
    switch (this.state) {
      case 'move': {
        const canB = !this.heat && this.en > 0 && !this.guard && this.snare <= 0; this.guard = c.guard && (this.ground || K.fly) && !this.heat && this.ace; if (this.guard && !this.wasG) { this.gT = 0; if (this.player) audio.sfx('reload'); } this.wasG = this.guard;
        if (c.dash && canB && this.en > 8) { this.dash(); break; } if (c.awaken) this.tryAwaken(); if (this.state !== 'move') break;
        if (c.melee && this.snare <= 0 && (this.slashy || this.ace && this.ramCd <= 0)) { this.startMelee(); break; }
        bst = c.boost && canB && mv > 0.1; const top = (bst ? K.boost * M.boost * (this.ground ? 1 : M.air) : K.walk * M.walk * (this.guard && !M.gwalk ? 0.45 : 1)) * sp * (admin.on && admin.holds(this) ? admin.fast : 1) * (this.snare > 0 ? 0.06 : 1), climb = K.climb && this.wall && mv > 0.1 && this.snare <= 0, k = K.hover || K.fly && this.ace ? (bst ? 3.4 : 4.2) : this.ground || this.climbT > 0 || M.vec ? (bst ? 4.6 : 7) : bst ? 3.6 : 2.2;
        this.vel.x = damp(this.vel.x, c.mx * top, k, dt); this.vel.z = damp(this.vel.z, c.mz * top, k, dt); if (bst) this.useEn(12 * dt);
        if (K.fly) { if (this.ace) { this.wantAlt = c.jump && canB ? Math.min(82, this.wantAlt + 46 * dt) : damp(this.wantAlt, 24, 1.1, dt); if (c.jump && canB) this.useEn(9 * dt); } this.vel.y = damp(this.vel.y, clamp((S.surf(this.pos.x, this.pos.z, this.pos.y - 3) + (this.snare > 0 ? 7 : this.wantAlt) - this.pos.y) * 1.6, -34, 38), 3, dt); }
        else if (climb) { this.climbT = 0.22; this.vel.y = damp(this.vel.y, 27, 12, dt); this.ground = false; } // 壁を登る
        else if (c.jump && canB) { if (this.ground) { this.vel.y = 26 * Math.sqrt(S.grav + 0.25) * Math.sqrt(M.jump); this.ground = false; audio.sfx('dash', this.pos, 0.8); fx.dust(this.pos, 1.3); } else this.vel.y = damp(this.vel.y, 31 * M.jump, 4, dt); this.useEn(20 * M.jumpC * dt); bst = true; } else if (!this.ground) { if (this.climbT > 0 && !this.wall) this.vel.y = Math.min(this.vel.y, 9); this.vel.y -= gv * dt * (bst ? 0.3 : 1); if (bst) this.vel.y = Math.max(this.vel.y, -9); if (M.glide) this.vel.y = Math.max(this.vel.y, -13); this.vel.y = Math.max(this.vel.y, -75); }
        this.face(dt, bst); if (!this.guard) this.triggers(dt); break;
      }
      case 'dash': { this.boosting = bst = true; if (M.vec && !this.net && mv > 0.2) { const a = turnTo(Math.atan2(this.dashDir.x, this.dashDir.z), Math.atan2(c.mx, c.mz), 9 * dt); this.dashDir.set(Math.sin(a), 0, Math.cos(a)); } const u = this.st / 0.3; const v = lerp((K.dash || 150) * M.dashV, K.boost * M.boost, u * u) * sp * (admin.on && admin.holds(this) ? admin.fast : 1); this.vel.x = this.dashDir.x * v; this.vel.z = this.dashDir.z * v; this.vel.y = damp(this.vel.y, 0, 8, dt); this.face(dt, true); this.triggers(dt); if (this.state !== 'dash') break; if (c.melee && this.st > 0.08 && (this.slashy || this.ace && this.ramCd <= 0)) { this.startMelee(); break; } if (this.st > 0.3) this.set('move'); break; }
      case 'lunge': pose = POSES.lunge; bst = true; if (!this.net) this.lunge(dt); break;
      case 'slash': pose = this.slash(dt, gv); break;
      case 'cannon': pose = POSES.cannon; this.brake(dt, 5, gv); this.face(dt, false, 1.4); { const w = this.cw.wind; if (!this.shot) { mount(this, this.ca); const u = clamp01(this.st / w); fx.quad(this.muz.x, this.muz.y, this.muz.z, u * this.cw.w * 4, u * this.cw.w * 4, 0, this.beamC.r * 2, this.beamC.g * 2, this.beamC.b * 2, 1, 1); fx.quad(this.muz.x, this.muz.y, this.muz.z, u * this.cw.w * 1.6, u * this.cw.w * 1.6, 1, 3, 3, 3, 1, 1); } if (this.st > w && !this.shot) { this.shot = true; this.cannonShot(); } if (this.st > w + 0.5) this.set('move'); } break;
      case 'stagger': pose = POSES.stagger; this.brake(dt, 3, gv); if (this.st > this.stun) this.set('move'); break;
      case 'fly': pose = POSES.fly; if (this.net) break; this.vel.y -= 55 * Math.max(0.6, S.grav) * dt; this.vel.x *= 1 - 0.5 * dt; this.vel.z *= 1 - 0.5 * dt; if (K.fly && (this.st > 0.9 || this.pos.y <= S.h(this.pos.x, this.pos.z) + 1)) { this.set('move'); this.vel.y = 12; this.inv = this.player ? 0.8 : 0.3; break; } if (this.ground && this.st > 0.15) { this.set('down'); audio.sfx('land', this.pos); fx.dust(this.pos, 1.7); if (this.player) game.shake(0.5, this); } break;
      case 'down': pose = POSES.down; if (this.net) break; this.brake(dt, 4, gv); if (this.st > (this.player ? 0.45 : 0.9)) { this.set('rise'); this.inv = this.player ? 1.3 : 0.5; } break;
      case 'rise': pose = POSES.rise; if (this.net) break; this.brake(dt, 6, gv); if (this.st > 0.5) this.set('move'); break;
      case 'awaken': pose = POSES.roar; this.brake(dt, 6, gv); this.inv = 0.2; if (this.st > 0.85 && !this.shot) { this.shot = true; this.burst(); } if (this.st > 1.15) this.set('move'); break;
      case 'ult': pose = this.ultG ? this.ultGun(dt) : this.ult(dt); break;
      case 'drop': pose = this.st < this.dropT - 0.25 ? POSES.fly : null; this.vel.set(0, 0, 0); { const u = clamp01(this.st / this.dropT), h = S.h(this.pos.x, this.pos.z); this.pos.y = h + (1 - u) * 190; bst = u > 0.6; if (K.fly) { this.pos.y += u * 24; } if (u >= 1) { this.set('move'); this.ground = !K.fly; this.landV = 1; audio.sfx('land', this.pos, 1.3); fx.dust(this.pos, 2.4); fx.add({ x: this.pos.x, y: this.pos.y + 0.6, z: this.pos.z, life: 0.7, s0: 8, s1: 70, cell: 3, c: C_DUST, a: 0.8, add: 0.3, flat: 1, ease: 1 }); if (this.player) game.shake(1, this); else game.shake(0.35); } } break;
    }
    if (!this.alive || this.gone) return;
    this.boosting = bst;
    // エネルギー回復
    if (!bst && this.enWait <= 0 && !this.guard) { this.en = Math.min(this.maxEn, this.en + (this.ground || K.fly ? 42 : 6) * M.regen * (this.pr || 1) * sp * dt); if (this.heat && this.en > this.maxEn * 0.45) this.heat = false; }
    // 移動と衝突
    if (this.net) this.netMove(dt); else if (this.state !== 'drop' && this.state !== 'ult') {
      const vy0 = this.vel.y; this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt; this.pos.y += this.vel.y * dt; const R = hyp(this.pos.x, this.pos.z); if (R > S.R) { this.pos.x *= S.R / R; this.pos.z *= S.R / R; if (this.player) this.hud.edge = 1; }
      const f = S.collide(this.pos, K.r * 0.85, this.ground ? 2.2 : 0.8), ob = S.lastHit; this.block = ob; this.wall = ob && !ob.stood ? ob : null; if (ob && ob.hp < 1e8) { const v = hyp(this.vel.x, this.vel.z); if (v > 48 && !ob.stood) { S.damageOb(ob, dt * v * 3.4 + (this.state === 'dash' ? dt * 700 : 0)); if (Math.random() < 0.3) fx.sparks(_v0.set(this.pos.x, this.pos.y + 7, this.pos.z), 2, 26, C_FIRE); } } if (ob) ob.stood = false;
      if (this.pos.y <= f) { if (!this.ground && vy0 < -6) { this.landV = clamp(-vy0 / 50, 0.25, 1); audio.sfx('land', this.pos, clamp(-vy0 / 60, 0.3, 1)); fx.dust(this.pos, 0.7 + this.landV); if (this.player) game.shake(0.15 + this.landV * 0.35, this); if (ob && ob.hp < 120) S.damageOb(ob, 999); } this.pos.y = f; if (this.vel.y < 0) this.vel.y = 0; this.ground = !K.fly; } else if (this.pos.y > f + 0.6) this.ground = false; else if (this.ground) this.pos.y = f;
      if (this.pos.y > f + 130) { this.pos.y = f + 130; this.vel.y = Math.min(0, this.vel.y); }
    }
    this.animate(dt, pose); this.syncPart(); if (this.drones.length) this.updateDrones(dt);
  }
  brake(dt, k, gv) { this.vel.x = damp(this.vel.x, 0, k, dt); this.vel.z = damp(this.vel.z, 0, k, dt); if (!this.ground) this.vel.y -= gv * dt; else this.vel.y = 0; }
  useEn(v) { if (this.awake > 0) v *= 0.25; if (!this.ace) return; this.en -= v; this.enWait = 0.3; if (this.en <= 0) this.overheat(); }
  face(dt, bst, k = 1) { const c = this.ctrl; let y = this.yaw; if (this.K.turret) { if (hyp(c.mx, c.mz) > 0.1) this.yaw = turnTo(this.yaw, Math.atan2(c.mx, c.mz), this.K.turn * k * dt); return; } if (this.tgt || this.faceAim || this.aimHold > 0) y = Math.atan2(this.aim.x - this.pos.x, this.aim.z - this.pos.z); else if (hyp(c.mx, c.mz) > 0.1) y = Math.atan2(c.mx, c.mz); this.yaw = turnTo(this.yaw, y, this.K.turn * k * dt); }
  dash() {
    const c = this.ctrl; let x = c.mx, z = c.mz; if (hyp(x, z) < 0.1) { x = Math.sin(this.yaw); z = Math.cos(this.yaw); } const l = hyp(x, z); this.dashDir.set(x / l, 0, z / l); this.set('dash'); this.tell('D', r2(x / l), r2(z / l)); this.guard = false; this.inv = 0.24; this.useEn((this.awake > 0 ? 6 : 15) * this.mod.dashC); audio.sfx('dash', this.pos); if (this.ground) fx.dust(this.pos, 1); if (this.player && !this.net) game.fovKick = 9;
    fx.add({ x: this.center.x - x * 3, y: this.center.y, z: this.center.z - z * 3, life: 0.22, s0: 6, s1: 20, cell: 3, c: this.beamC, k: 1.8, a: 0.8, ease: 1 });
  }
  // ── 射撃（武器の中身は 09b-arms.js） ──
  updateDrones(dt) {
    for (let i = this.drones.length - 1; i >= 0; i--) { const d = this.drones[i]; d.t += dt; const T = this.tgt && this.tgt.alive ? this.tgt : null, a = d.i * (PI / 2) + d.t * 1.5, home = d.n <= 0 || d.t > (d.T || 9), z = d.sz || 1; if (home) { _v0.copy(this.center); _v0.y += 4; } else if (T) _v0.set(T.pos.x + Math.sin(a) * 19, T.pos.y + 7 + Math.sin(d.t * 3 + d.i) * 5, T.pos.z + Math.cos(a) * 19); else _v0.set(this.center.x + Math.sin(a) * 8, this.center.y + 6, this.center.z + Math.cos(a) * 8);
      const l = d.p.distanceTo(_v0); d.p.lerp(_v0, 1 - Math.exp(-(home ? 7 : 5) * dt)); if (T && !home) d.d.subVectors(T.pos, d.p).normalize(); d.cd -= dt; fx.quad(d.p.x, d.p.y, d.p.z, 4.2 * z, 1.5 * z, 6, 0.3, 0.32, 0.35, 1, 0, 1, d.d.x, d.d.y, d.d.z); if (z > 1) for (const s of [-1, 1]) fx.quad(d.p.x + d.d.z * s * 3.4, d.p.y + 1.2, d.p.z - d.d.x * s * 3.4, 3.4, 3.4, 13, 0.5, 0.52, 0.55, 0.6, 0, 2, 0, 0, 0, d.t * 40); fx.streak(_v1.copy(d.p).addScaledVector(d.d, -2.4 * z), d.d, 3.4 * z, 1.1 * z, this.beamC, 2);
      if (T && d.cd <= 0 && !home && l < 14) { d.cd = 0.62; d.n--; shots.add({ p: d.p.clone(), d: d.d.clone(), spd: 330, dmg: d.dmg * power(this), st: 9 * z, r: 1.2, src: this, c: this.beamC, w: 0.8 * z, len: 10 * z, life: 0.6, mark: d.mk }); audio.sfx('spark', d.p); } if (home && l < 3) this.drones.splice(i, 1); }
  }
  // ── 格闘 ──
  startMelee(A) { this.guard = false; bark(this, 'mel'); if (this.man && this.pickMelee(A)) return; this.combo = 0; this.queued = false; this.mt = this.tgt && this.tgt.alive ? this.tgt : null; const d = this.mt ? this.gap(this.mt) : 99; audio.sfx('draw', this.center); if (!this.slashy) { if (this.mt && d < 100) { this.set('lunge'); this.tell('L'); } else { this.ramCd = 0.5; this.dash(); } return; } if (this.mt && d < 95 && d > 7) { this.set('lunge'); this.tell('L'); } else this.beginSlash(0); }
  gap(p) { return hyp(p.pos.x - this.pos.x, p.pos.z - this.pos.z) - p.r - this.K.r; }
  lunge(dt) {
    const T = this.mt; if (!T || !T.alive) { if (this.slashy) this.beginSlash(0); else this.set('move'); return; } const dx = T.pos.x - this.pos.x, dz = T.pos.z - this.pos.z, l = hyp(dx, dz) || 1, v = Math.min(this.K.ram || 999, this.player ? 145 : 105) * (this.mw && this.mw.dash || 1) * (this.awake > 0 ? 1.25 : 1), ty = T.pos.y - this.K.h * 0.6; this.yaw = turnTo(this.yaw, Math.atan2(dx, dz), 14 * dt); this.vel.set((dx / l) * v, clamp((ty - this.pos.y) * 6, -80, 80), (dz / l) * v); if (this.vel.y > 2) this.ground = false; this.useEn(9 * dt);
    if (this.gap(T) < 5.5 + (this.mw ? this.mw.reach * 0.5 : 0) || this.st > (this.K.heavy ? 1.2 : 0.8)) { if (this.slashy) this.beginSlash(0); else this.ramHit(); }
  }
  beginSlash(i) { this.set('slash'); this.tell('S', i, this.arms.findIndex((A) => A.W === this.mw), this.sneak ? 1 : 0); this.combo = i; this.queued = false; this.hitSet.clear(); this.swung = false; this.seqs = this.man ? this.mw ? (this.mwA === this.arms[1] && !this.mw.both ? MOVESL : MOVES)[this.mw.set] : PUNCH : SLASH; this.seq = this.seqs[i]; const T = this.mt; if (T && T.alive) this.yaw = Math.atan2(T.pos.x - this.pos.x, T.pos.z - this.pos.z); if (!this.ribbon) this.ribbon = new Ribbon(SIDE[this.side].blade); if (this.man) this.ribbon.mat.uniforms.c.value.set(this.mw && this.mw.rib || this.beamC); }
  slash(dt, gv) {
    const Q = this.seq, u = this.st * (this.player ? 1.08 : 0.86) * (this.awake > 0 ? 1.15 : 1) * (this.mw ? this.mw.sp : 1), T = this.mt; if ((this.ctrl.melee || this.mw && (this.ctrl.fire || this.ctrl.sub)) && this.st > 0.1) this.queued = true; const far = this.man ? (this.mw ? this.mw.reach : this.mod.reach - 2.5) : 0;
    const near = T && T.alive ? this.gap(T) : 99, fwd = u < Q.hit[1] ? (near < 2.5 ? 4 : near < 26 ? 58 : Q.step) : 0; this.vel.x = damp(this.vel.x, Math.sin(this.yaw) * fwd, 12, dt); this.vel.z = damp(this.vel.z, Math.cos(this.yaw) * fwd, 12, dt); if (!this.ground) this.vel.y = u < Q.hit[1] + 0.1 ? damp(this.vel.y, T && T.alive ? clamp((T.pos.y - this.K.h * 0.6 - this.pos.y) * 5, -50, 50) : 0, 14, dt) : this.vel.y - gv * dt; if (T && T.alive && u < Q.hit[0]) this.yaw = turnTo(this.yaw, Math.atan2(T.pos.x - this.pos.x, T.pos.z - this.pos.z), 10 * dt);
    if (u > Q.hit[0] - 0.03 && !this.swung) { this.swung = true; if (Q.heavy && this.mod.rfist && !this.mw) { this.aimHold = 0; FIRE.rail(this, RFIST, { id: 'under', i: 0 }); } audio.sfx('swing', this.center, Q.heavy ? 1.3 : 1); }
    if (u > Q.hit[0] && u < Q.hit[1]) for (const e of game.ents) { if (e.team === this.team || !e.alive || this.hitSet.has(e)) continue; for (const p of e.parts) { if (!p.alive) continue; const a = Math.abs(angDiff(this.yaw, Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z))), g = this.gap(p); if (g < 12.5 + far && (a < (Q.thin ? 0.6 : 1.35) || g < 2) && Math.abs(p.pos.y - this.center.y) < 13 + p.r) { this.hitSet.add(e); this.strike(e, p, Q); break; } } }
    if (u > Q.hit[0] && u < Q.hit[1] && !this.cut) { this.cut = true; _v0.set(this.pos.x + Math.sin(this.yaw) * 9, this.pos.y + 6, this.pos.z + Math.cos(this.yaw) * 9); const o = game.stage.hitPoint(_v0.x, _v0.y, _v0.z, 3); if (o) game.stage.damageOb(o, (this.mod.ram && !this.mw ? 420 : 190) * Q.dmg); if (Q.heavy && (Q.quake || this.mw && this.mw.shock)) this.quake(Q); } if (u > Q.hit[1]) this.cut = false;
    if (u > Q.hit[1] + 0.06 && this.queued && this.combo < this.seqs.length - 1) { this.beginSlash(this.combo + 1); return this.pose(this.seq, 0); }
    if (this.ctrl.dash && u > Q.hit[1] && !this.heat) { this.dash(); return null; } if (u > Q.len) { this.set('move'); return null; } return this.pose(Q, u);
  }
  strike(e, part, Q) {
    // 刃どうしがぶつかったらつばぜり合い
    if (e.state === 'slash' && e.seq && Math.abs(angDiff(e.yaw, this.yaw + PI)) < 1 && e.st < e.seq.hit[1] && (e.player || this.player)) { _v3.addVectors(this.center, e.center).multiplyScalar(0.5); audio.sfx('clash', _v3); fx.hit(_v3, C_WHITE, 2.4); fx.sparks(_v3, 40, 70, C_FIRE, 3); for (const [a, b] of [[this, e], [e, this]]) a.stagger(0.34, b.pos, 52); game.hitstop(0.13); game.shake(0.8); game.pop('激突', _v3, '#ffffff', 1.3); return; }
    const W = this.mw, base = this.man ? (W ? W.dmg * (W.back && this.sneak ? W.back : 1) : 105 * this.mod.melee) : this.ace ? 135 : this.kind === 'elite' ? 85 : 62, d = base * Q.dmg * (Q.heavy && !W ? this.mod.fin : 1) * this.bladeMul * this.dmgMul * (this.awake > 0 ? 1.35 : 1), r = e.damage(d, { src: this, from: this.pos, type: 'melee', st: (Q.heavy ? 200 : this.ace ? 75 : 45) * (W ? 1 : this.mod.mst), push: Q.push * 0.6 * (this.mod.ram && !W ? 2 : 1), launch: Q.heavy || this.mod.ram && !W && this.combo === 1 ? Math.max(38, Q.push) : 0, part, crit: Q.heavy || !!(W && W.back && this.sneak), pierce: W ? !!W.pm : !!this.mod.pm, mark: W ? 0 : this.mod.mmark }); this.sneak = false; if (r === -1 || r === 0) return; if (W && W.burn && e.ignite) e.ignite(this, W.burn); if (!W) { if (this.mod.vib) this.vibrate(e, d); if (this.mod.arc) this.arcTo(e, part, d); }
    _v3.lerpVectors(this.center, part.pos, 0.72); fx.hit(_v3, this.beamC, Q.heavy ? 1.8 : 1.2); fx.sparks(_v3, Q.heavy ? 34 : 20, 58, C_FIRE, 3); audio.sfx('slash', _v3); const a = Math.atan2(part.pos.x - this.pos.x, part.pos.z - this.pos.z); void a; if (this.player) { game.hitstop(Q.heavy ? 0.13 : 0.075); game.shake(Q.heavy ? 0.75 : 0.4, this); }
  }
  // ── リミッター解除と必殺技 ──
  tryAwaken() { if (!this.ace) return; if (this.awake > 0) { if (this.player || this.awake < 8) this.startUlt(); return; } if (this.gauge < 100) return; this.set('awaken'); this.tell('A'); this.shot = false; this.guard = false; audio.sfx('awaken', this.center); if (this.player) this.hud.cut('リミッター解除', vehEn(this.side, this.veh), this.pl); bark(this, 'awk'); }
  burst() { this.awake = 14 + this.pa; this.gauge = 100; this.en = this.maxEn; this.heat = false; for (const A of this.arms) { A.n = A.W.ammo; A.cd = 0; A.dry = false; } const p = this.center; fx.add({ x: p.x, y: p.y, z: p.z, life: 0.6, s0: 10, s1: 95, cell: 3, c: this.beamC, k: 2.4, ease: 1 }); fx.add({ x: p.x, y: p.y, z: p.z, life: 0.22, s0: 40, s1: 14, cell: 0, c: C_WHITE, k: 1.6 }); fx.flash(p, 6000, this.beamC); fx.dust(this.pos, 2.6); game.shake(1); for (const e of game.ents) if (e.team !== this.team && e.alive && e.pos.distanceTo(this.pos) < 38) e.damage(40, { src: this, from: this.pos, st: 200, push: 45 }); }
  startUlt() { if (this.player && game.focus && !this.net) return; const T = this.tgt && this.tgt.alive ? this.tgt : game.bestFoe(this); if (!T) return; this.mt = T; this.set('ult'); this.tell('U'); this.ultS = 0; this.guard = false; this.yaw = Math.atan2(T.pos.x - this.pos.x, T.pos.z - this.pos.z); audio.sfx('charge', this.center, 1.6); if (this.player) { if (!game.focus) game.focus = { by: this, t: 0 }; this.hud.cut('オーバードライブ', this.ultN, this.pl); } bark(this, 'ult'); this.ultA = this.pos.clone(); if (this.stat) this.stat.ult++; if (!this.ribbon) this.ribbon = new Ribbon(SIDE[this.side].blade); }
  ult(dt) {
    const T = this.mt; this.vel.set(0, 0, 0); this.inv = 0.3; if (this.ultS === 0) { if (Math.random() < 0.8) { _v0.copy(this.center).add(_v1.set(randS(9), randS(9), randS(9))); fx.arc(this.center, _v0, this.beamC, 3, 4); } if (this.st > 0.75) { this.ultS = 1; this.st = 0; this.ultA.copy(this.pos); const a = this.yaw, d = Math.min(230, hyp(T.pos.x - this.pos.x, T.pos.z - this.pos.z) + 42); this.ultB = V3(this.pos.x + Math.sin(a) * d, 0, this.pos.z + Math.cos(a) * d); const R = hyp(this.ultB.x, this.ultB.z); if (R > game.stage.R - 8) { this.ultB.x *= (game.stage.R - 8) / R; this.ultB.z *= (game.stage.R - 8) / R; } this.ultB.y = Math.max(game.stage.h(this.ultB.x, this.ultB.z), this.pos.y > 6 ? this.pos.y : -99); audio.sfx('dash', this.center, 2); audio.sfx('swing', this.center, 2); } return this.ultHand(POSES.ultra); }
    if (this.ultS === 1) { const u = easeOut(this.st / 0.16); this.pos.lerpVectors(this.ultA, this.ultB, u); const h = game.stage.h(this.pos.x, this.pos.z); if (this.pos.y < h) this.pos.y = h; if (this.st > 0.16) { this.ultS = 2; this.st = 0; const A = this.ultA.clone(), B = this.pos.clone(); A.y += 9; B.y += 9; this.ultL = [A, B]; } return this.ultHand(seqPose(SLASH[0].keys, 0.25)); }
    const [A, B] = this.ultL; _v0.subVectors(B, A); const L = _v0.length(); _v0.divideScalar(L); if (this.st < 0.95) fx.quad((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, L, 5 * (1 - this.st), 5, this.beamC.r * 4, this.beamC.g * 4, this.beamC.b * 4, 1, 1, 1, _v0.x, _v0.y, _v0.z);
    if (this.ultS === 2 && this.st > 0.5) { this.ultS = 3; audio.sfx('thunder'); game.shake(1.5); for (const e of game.ents) { if (e.team === this.team || !e.alive) continue; for (const p of e.parts) { if (!p.alive) continue; _v1.subVectors(p.pos, A); const t = clamp(_v1.dot(_v0), 0, L); _v1.addScaledVector(_v0, -t); if (_v1.length() < 34 + p.r) { fx.boom(p.pos, 1.5, { nochunk: true }); fx.add({ x: p.pos.x, y: p.pos.y, z: p.pos.z, life: 0.45, s0: 90, s1: 30, cell: 4, c: this.beamC, k: 3 }); e.damage((this.vs ? 420 : this.player ? 780 : 260) * this.dmgMul, { src: this, from: this.pos, st: 400, launch: 50, pierce: true, crit: true, part: p }); break; } } } game.stage.blast(_v1.lerpVectors(A, B, 0.5), 40, 500); this.awake = 0.01; }
    if (this.st > 1.15) { this.set('move'); this.ground = this.pos.y <= game.stage.h(this.pos.x, this.pos.z) + 0.5; this.inv = 0.6; } return this.ultHand(seqPose(SLASH[0].keys, 0.45));
  }
  // 剣を左手に持っているときは、左右を入れ替えて振る
  ultHand(p) { return this.ultA0 && this.ultA0 === this.arms[1] && !this.ultA0.W.both ? swapSide(p) : p; }
  updateDead(dt) {
    if (this.gone) return; this.vel.x = damp(this.vel.x, 0, 1.5, dt); this.vel.z = damp(this.vel.z, 0, 1.5, dt); if (!this.K.fixed) this.vel.y -= 34 * game.stage.grav * dt; this.pos.addScaledVector(this.vel, dt); const h = game.stage.h(this.pos.x, this.pos.z); if (this.pos.y < h) { this.pos.y = h; this.vel.y = 0; }
    this.flashV = Math.random() < 0.3 ? 0.35 : 0; if (Math.random() < dt * 16) { _v0.copy(this.center).add(_v1.set(randS(4), randS(5), randS(4))); fx.boom(_v0, 0.35, { nochunk: true }); audio.sfx('boom', _v0, 0.45); } if (this.ace && Math.random() < 0.6) fx.arc(this.center, _v0.copy(this.center).add(_v1.set(randS(9), randS(9), randS(9))), this.beamC, 2.4, 3);
    this.animate(dt, POSES.stagger); this.syncPart(); if (this.st > this.deathT) this.explode();
  }
  // 撤退：空へ離脱する
  leave() { this.alive = false; this.part.alive = false; this.set('leave'); this.vel.set(0, 10, 0); this.rig.setBlades(false, 1); audio.sfx('dash', this.center, 1.6); }
  updateLeave(dt) { this.boosting = true; this.ground = false; this.vel.y += 130 * dt; this.pos.addScaledVector(this.vel, dt); this.animate(dt, null); this.syncPart(); if (this.st > 2.4) this.dispose(); }
  // ── 見た目 ──
  animate(dt, pose) {
    const R = this.rig, g = R.group; g.position.copy(this.pos); g.rotation.y = this.yaw; const u = R.mat.userData.u, aw = this.awake > 0; u.uFlash.value = this.flashV; u.uTint.value.copy(this.beamC).multiplyScalar(aw ? 0.5 + 0.18 * Math.sin(this.t * 22) : 0); u.uGlow.value = aw ? 3.4 : 2.2; u.uBurn.value = clamp01(0.55 - (this.hp / this.maxHp) * 0.9) * 1.1;
    if (this.aimHold > 0) this.aimHold -= dt; if (this.K.prop) return this.animProp(dt); if (this.kind === 'turret') { this.animTurret(dt); return; }
    const v = hyp(this.vel.x, this.vel.z), s = Math.sin(this.yaw), c = Math.cos(this.yaw), f = v > 0.5 ? (this.vel.x * s + this.vel.z * c) / v : 1, l = v > 0.5 ? (this.vel.x * c - this.vel.z * s) / v : 0, ax = this.aim.x - this.pos.x, az = this.aim.z - this.pos.z, ay = this.aim.y - (this.pos.y + (this.K.eye || 11)), slash = this.state === 'slash' || this.state === 'lunge' || this.state === 'ult', [MA, SA] = this.arms, all = this.state === 'ult', two = this.man && this.arm.W.both, held = (A) => all || A.hold > 0 || two && this.arm.hold > 0;
    R.animate(dt, { st: this.state, sel: this.ace ? this.arm.id : '', both: this.K.both && this.ace && this.arm.id === 'quad', claw: this.ace && this.arms.some((A) => A.id === 'chain' && A.hold > 0), speed: v, dirX: l, dirZ: f, ground: this.ground || this.climbT > 0, boost: this.boosting && v > K_BOOST, dash: this.state === 'dash', vy: this.vel.y, aiming: (this.windup > 0 || (this.man ? held(MA) : this.aimHold > 0)) && !pose, aimL: this.man && !!SA && !pose && held(SA), recoilL: this.recoilL, aimYaw: angDiff(this.yaw, Math.atan2(ax, az)), aimPitch: Math.atan2(ay, hyp(ax, az)), recoil: this.recoil, land: this.landV, guard: this.guard, awaken: aw, jolt: this.jolt, pose });
    if (this.rig.blades.length) R.setBlades(slash, dt); if (this.man) { u.uCloak.value = damp(u.uCloak.value, this.hidden ? 1 : 0, 6, dt); if (u.uCloak.value < 0.02) u.uCloak.value = 0; const h = all && this.ultA0 ? this.ultA0.id : this.arm.id, fist = !this.mw && (this.state === 'slash' || this.state === 'lunge'); if (R.held !== h || R.fist !== fist) R.hold(h, fist); for (const A of this.arms) if (A.W.shell && /rotary/i.test(A.W.m[0])) { A.spinV = damp(A.spinV || 0, A.cd > 0 ? 26 : 0, 5, dt); R.spinGun(A.id, A.spinV * dt); } if (this.arms.length > 2) R.mounts(this.arms, clamp(Math.atan2(ay, hyp(ax, az)), -0.5, 0.7), dt); } g.updateMatrixWorld(true);
    if (R.stepped && this.ground && this.state === 'move') { const k = this.player ? 0.9 : 0.6; audio.sfx('step', this.pos, k * (this.K.heavy ? 1.6 : R.stepped === 3 ? 0.55 : K_STEP[this.kind])); if (R.stepped === 3) _v0.copy(R.stepP); else R.worldOf(R.stepped === 1 ? 'footL' : 'footR', 0, -1, 1, _v0); _v0.y = game.stage.h(_v0.x, _v0.z); fx.dust(_v0, 0.42); if (this.player) game.shake(this.K.heavy ? 0.2 : R.stepped === 3 ? 0 : 0.05, this); else if (this.kind === 'heavy') game.shake(clamp(0.25 - this.pos.distanceTo(camera.position) / 500, 0, 0.2)); }
    if (this.ribbon) { if (slash && this.man) { const T = this.edge(); if (T) { R.worldOf(T[0], ...T[1], _v0); R.worldOf(T[0], ...T[2], _v1); this.ribbon.push(_v0, _v1, true); } } else if (slash && R.blades.length && R.blades[0].on > 0.6) { R.bladeEnds(); this.ribbon.push(R.blades[0].root, R.blades[0].tip, true); } else this.ribbon.push(null, null, false); this.ribbon.update(dt); }
    // 噴射炎
    const pw = this.state === 'dash' ? 1.6 : this.boosting ? 1 : this.K.fly || this.K.hover ? 0.55 : aw ? 0.35 : 0; this.pw = damp(this.pw || 0, pw, 14, dt); if (this.pw > 0.06) for (const n of this.model.nozzles) { if (n.bone[0] === 's' && this.pw < 0.5) continue; const b = R.bone(n.bone); _v0.set(n.x, n.y, n.z).applyMatrix4(b.matrixWorld); _v1.copy(n.dir).transformDirection(b.matrixWorld); const L = n.r * this.K.scale * (5 + 11 * this.pw) * rand(0.8, 1.15), w = n.r * 2.6 * this.K.scale; fx.quad(_v0.x + _v1.x * L * 0.42, _v0.y + _v1.y * L * 0.42, _v0.z + _v1.z * L * 0.42, L, w, 5, this.beamC.r * 1.7 + 0.35, this.beamC.g * 1.7 + 0.35, this.beamC.b * 1.7 + 0.35, 0.9, 1, 1, -_v1.x, -_v1.y, -_v1.z); }
    if (this.boosting && this.ground && Math.random() < dt * 26) { const p = this.pos; fx.add({ x: p.x - this.vel.x * 0.03 + randS(3), y: p.y + 1, z: p.z - this.vel.z * 0.03 + randS(3), vx: -this.vel.x * 0.12 + randS(6), vz: -this.vel.z * 0.12 + randS(6), vy: rand(2, 7), drag: 1.6, life: rand(0.5, 1), s0: 3, s1: rand(8, 13), cell: 2, c: fx.dustC, a: 0.4, add: 0, ease: 1, spin: randS(1) }); }
    if (aw) { if (Math.random() < dt * 26) { _v0.copy(this.center).add(_v2.set(randS(6), randS(8), randS(6))); _v1.copy(this.center).add(_v2.set(randS(6), randS(8), randS(6))); fx.arc(_v0, _v1, this.beamC, 2.6, 2.6); } if (v > 30) this.ghost(dt); } if (this.state === 'dash') this.ghost(dt);
    if (this.barV > 0) { this.barV = Math.max(0, this.barV - dt * 4); const s1 = this.K.h * 1.3; fx.quad(this.center.x, this.center.y, this.center.z, s1, s1, 12, this.beamC.r * 1.8, this.beamC.g * 1.8, this.beamC.b * 1.8, this.barV * 0.8, 1); }
    if (this.guard) { const a = this.gT < Math.max(0.24, this.mod.jg) ? 1 : 0.42 + this.shieldV * 0.6; const gs = Math.max(19, this.K.h * 1.25, this.K.r * 3); _v0.set(this.pos.x + s * (this.K.r + 2.3), this.pos.y + this.K.h * 0.56, this.pos.z + c * (this.K.r + 2.3)); fx.quad(_v0.x, _v0.y, _v0.z, gs, gs, 12, this.beamC.r * 1.5, this.beamC.g * 1.5, this.beamC.b * 1.5, a, 1); fx.quad(_v0.x, _v0.y, _v0.z, gs * 1.1, gs * 1.1, 0, this.beamC.r, this.beamC.g, this.beamC.b, a * 0.25, 1); }
    if (this.hp < this.maxHp * 0.3 && this.alive && Math.random() < dt * 7) { const p = this.center; fx.add({ x: p.x + randS(2), y: p.y + 1, z: p.z + randS(2), vy: rand(7, 13), vx: randS(2), vz: randS(2), life: rand(0.8, 1.5), s0: 2, s1: 8, cell: 2, c: C_SOOT, a: 0.6, add: 0, spin: 1 }); if (Math.random() < 0.3) fx.sparks(p, 3, 16, this.beamC); }
  }
  ghost(dt) { this.gh = (this.gh || 0) - dt; if (this.gh > 0) return; this.gh = 0.028; for (const n of GHOST) { if (!this.rig.has(n)) continue; this.rig.worldOf(n, 0, 0.5, 0, _v0); fx.add({ x: _v0.x, y: _v0.y, z: _v0.z, life: 0.26, s0: n === 'chest' ? 8 : 4.4, s1: 1, cell: 0, c: this.beamC, k: 0.9, a: 0.5 }); } }
  animTurret(dt) { const R = this.rig, y = Math.atan2(this.aim.x - this.pos.x, this.aim.z - this.pos.z); this.tY = turnTo(this.tY || 0, y, 0.9 * dt); const d = hyp(this.aim.x - this.pos.x, this.aim.z - this.pos.z); R.group.rotation.y = 0; R.bone('chest').rotation.y = this.tY; R.bone('rifle').rotation.x = -clamp(Math.atan2(this.aim.y - this.pos.y - 13.6, d), -0.3, 0.9); R.bone('rifle').position.z = 3 - this.recoil * 1.6; R.group.updateMatrixWorld(true); }
}
const GHOST = ['chest', 'hips', 'footL', 'footR', 'binderL', 'binderR', 'wingL', 'wingR', 'armL', 'armR', 'knee0', 'knee1', 'pad2', 'pad3'], K_BOOST = 20, K_STEP = { ace: 1, grunt: 0.8, elite: 0.9, heavy: 1.5, flyer: 0.2, turret: 0 }, C_BRASS = col('#c8a04a');
const burntMat = () => { if (!burntMat.m) { burntMat.m = armorMaterial(); burntMat.m.userData.u.uBurn.value = 0.7; } return burntMat.m; };

// ───────── 弾 ─────────
// 電子妨害を受けた弾は、ほとんど曲がらない
const jammed = (o) => { const e = o.tgt && o.tgt.owner; return e && (e.mod && e.mod.ecm || e.ecmT > 0) ? 0.12 : 1; };
const shots = {
  list: [],
  clear() { this.list.length = 0; },
  add(o) { o.t = 0; o.team = o.src.team; o.hits = o.pierce ? new Set() : null; o.life = o.life || 2; this.list.push(o); return o; },
  missile(src, p, tgt, dmg, o = {}) { const d = _v0.set(Math.sin(src.yaw) * 0.6 + randS(0.5), rand(0.7, 1.2), Math.cos(src.yaw) * 0.6 + randS(0.5)).normalize(); audio.sfx('missile', p); return this.add({ p: p.clone(), d: d.clone(), spd: 60, v1: 165, dmg, st: 26, r: 1.4, src, c: src.beamC || C_FIRE, tgt, ms: true, life: 5, splash: 8, turn: 3.4, wob: rand(TAU), delay: 0.28, ...o }); },
  update(dt) {
    const L = this.list, S = game.stage; let w = 0;
    for (let n = 0; n < L.length; n++) { const o = L[n]; o.t += dt; if (o.f) { if (!o.f(o, dt)) L[w++] = o; continue; } let dead = o.t > o.life; if (dead && o.onEnd) o.onEnd(o); if (!dead && o.tick && o.tick(o, dt)) dead = true;
      if (!dead) {
        if (o.ms) { o.spd = damp(o.spd, o.v1, 2.4, dt); if (o.t > o.delay) { const T = o.tgt && o.tgt.alive ? o.tgt.pos : o.pt; if (T) { _v0.subVectors(T, o.p); const l = _v0.length(); _v0.divideScalar(l || 1); _v0.x += Math.sin(o.t * 7 + o.wob) * 0.22 * clamp01(l / 60); _v0.y += Math.cos(o.t * 6 + o.wob) * 0.2 * clamp01(l / 60) + (l > 60 ? 0.1 : 0); let q = 1; if (o.src.player && l < 130) { q = lerp(3, 1, l / 130); if (o.d.dot(_v0) < 0.6) o.spd = damp(o.spd, 62, 9, dt); } this.steer(o, _v0.normalize(), o.turn * q * dt * (o.t < 2.6 ? 1 : 0.35) * jammed(o)); } } }
        else if (o.tgt && o.turn && o.tgt.alive && o.t < (o.trk || 0.7)) { _v0.subVectors(o.tgt.pos, o.p).normalize(); if (_v0.dot(o.d) > 0.7) this.steer(o, _v0, o.turn * dt * jammed(o)); } if (o.g) { o.d.y -= o.g * dt; }
        let left = o.spd * dt; while (left > 0 && !dead) { const s = Math.min(left, 7); left -= s; o.p.addScaledVector(o.d, s); dead = this.test(o, S); }
      }
      if (dead) continue; this.draw(o, dt); L[w++] = o; }
    L.length = w;
  },
  steer(o, to, max) { const d = clamp(o.d.dot(to), -1, 1), a = Math.acos(d); if (a < 0.001) return; const t = Math.min(1, max / a); o.d.lerp(to, t).normalize(); },
  test(o, S) {
    for (const e of game.ents) { if (e.team === o.team || !e.alive) continue; if (o.hits && o.hits.has(e)) continue; const part = e.hitTest(o.p, o.r); if (!part) continue;
      const r = e.damage(o.dmg, { src: o.src, from: o.src.pos, st: o.st, push: o.push || (o.splash ? 18 : 3), type: 'shot', part, launch: o.launch, pierce: o.big || o.prc, mark: o.mark });
      if (r === -1) { // はね返す
        o.team = e.team; const old = o.src; o.src = e; o.tgt = old.parts ? old.parts[0] : null; if (o.tgt) o.d.subVectors(o.tgt.pos, o.p).normalize(); o.dmg *= 3; o.t = 0; o.c = e.beamC || o.c; if (o.hits) o.hits.clear(); return false; }
      if (r === 0 && !o.splash) { if (o.hits) { o.hits.add(e); return false; } return false; } if (r > 0) { fx.hit(o.p, o.c, clamp(0.45 + o.w * 0.3 || 0.7, 0.4, 2)); audio.sfx('hit', o.p, o.shell ? 0.5 : 1); if (o.onHit) o.onHit(o, e, part); } if (o.hits) { o.hits.add(e); return false; } this.end(o, e); return true; }
    const g = S.h(o.p.x, o.p.z); if (o.p.y < g) { o.p.y = g + 0.3; if (!o.splash) { fx.dust(o.p, 0.45); fx.sparks(o.p, 3, 22, o.c); } this.end(o); return true; } const b = S.hitPoint(o.p.x, o.p.y, o.p.z); if (b && !(b.round && b.h === 10)) { S.damageOb(b, o.dmg * 0.8); if (!o.splash) { fx.hit(o.p, o.c, 0.6); if (Math.random() < 0.5) fx.chunk(o.p, 2, 0.7, 16, '#77736c'); } if (o.big) return false; this.end(o); return true; } return false;
  },
  end(o, hit) {
    if (o.onEnd) o.onEnd(o, hit); if (!o.splash) return; const k = o.splash / 14; fx.boom(o.p, k, { colors: ['#4a4640', '#2e2c2a'] }); audio.sfx('boom', o.p, clamp(k, 0.35, 1.2)); game.stage.blast(o.p, o.splash, (o.sdmg || o.dmg) * 1.1); if (k > 0.8) game.quake(o.p, 0.7, 160, 0, 0.6);
    hitArea(o.src, o.team, o.p, o.splash, (o.sdmg || o.dmg) * 0.7, { st: o.st * 0.8, push: 16 }, hit);
  },
  draw(o, dt) {
    if (o.ms) { fx.quad(o.p.x, o.p.y, o.p.z, 3.4, 1.0, 6, 0.7, 0.7, 0.7, 1, 0, 1, o.d.x, o.d.y, o.d.z); fx.streak(_v0.copy(o.p).addScaledVector(o.d, -3), o.d, 6, 1.8, C_FIRE, 2.6); o.sm = (o.sm || 0) - dt; if (o.sm < 0) { o.sm = 0.028; fx.add({ x: o.p.x, y: o.p.y, z: o.p.z, life: 0.75, s0: 1.2, s1: 3.8, cell: 2, c: C_SMOKE, a: 0.5, add: 0, spin: 1 }); } return; }
    if (o.net) { const s = 7 + o.t * 14; fx.quad(o.p.x, o.p.y, o.p.z, s, s, 12, o.c.r * 2, o.c.g * 2, o.c.b * 2, 1, 1); return; }
    if (o.bomb || o.rkt) { const l = o.rkt ? 3.6 : 2.6 * o.w * 0.7, L = _v1.copy(o.d).normalize(); fx.quad(o.p.x, o.p.y, o.p.z, l, l * 0.42, 6, 0.55, 0.55, 0.58, 1, 0, 1, L.x, L.y, L.z); fx.streak(_v0.copy(o.p).addScaledVector(L, -l * 0.8), L, l * 1.7, o.w * 1.5, o.rkt ? C_FIRE : o.c, 2.6); o.sm = (o.sm || 0) - dt; if (o.sm < 0) { o.sm = 0.04; fx.add({ x: o.p.x, y: o.p.y, z: o.p.z, life: 0.5, s0: 1.2, s1: 3.6, cell: 2, c: C_SMOKE, a: 0.42, add: 0, spin: 1 }); } return; }
    _v0.copy(o.p).addScaledVector(o.d, -Math.min(o.len * 0.5, o.t * o.spd * 0.5)); const L = Math.min(o.len, o.t * o.spd + 3); if (o.orb) { fx.quad(o.p.x, o.p.y, o.p.z, o.w * 2.4, o.w * 2.4, 0, o.c.r * 2, o.c.g * 2, o.c.b * 2, 1, 1); fx.quad(o.p.x, o.p.y, o.p.z, o.w, o.w, 1, 2.2, 2.2, 2.2, 1, 1); return; }
    fx.streak(_v0, o.d, L * 1.12, o.w * 3.1, o.c, 1.5, 5, 0.85); fx.streak(_v0, o.d, L, o.w * 1.05, C_WHITE, 2.4);
  },
};
