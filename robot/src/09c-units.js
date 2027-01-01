// ───────── 設計図の機体だけの動き：持った剣や左腕での格闘、部品の効果、肩の装備 ─────────
for (const v in MODS) { ARMS[v] = MODS[v].w.map((W, i) => { const id = v + 'w' + (i + 1); WPN[id] = W; return id; }); }
CATW.forEach((W, i) => { WPN['cw' + (i + 1)] = W; });

// ── 格闘の型 ──
const swapSide = (p) => { const o = {}; for (const k in p) { const q = p[k]; if (k === 'legs') o.legs = [q[2], q[3], q[0], q[1], q[4], q[6] || 0, q[5] || 0]; else if (Array.isArray(q)) { const e = k.slice(-1), n = e === 'L' ? k.slice(0, -1) + 'R' : e === 'R' ? k.slice(0, -1) + 'L' : k; o[n] = [q[0], -q[1], -q[2]]; } else o[k] = q; } return o; };
const THRUST = (heavy) => ({ len: heavy ? 0.8 : 0.5, hit: heavy ? [0.24, 0.38] : [0.12, 0.24], dmg: heavy ? 2 : 1, push: heavy ? 60 : 12, step: heavy ? 46 : 34, heavy, thin: 1, keys: [
  [0, { chest: [0, -0.7, 0], waist: [0, -0.45, 0], shoulderR: [0.1, 0, -0.1], armR: [0.3, -0.2, -0.2], foreR: [-1.7, 0.2, 0], legs: [1.2, 0, -1.8, 0, 0.18], drop: 1.2 }],
  [heavy ? 0.22 : 0.11, { chest: [-0.05, -0.95, 0], waist: [0, -0.55, 0], shoulderR: [0.15, 0, -0.1], armR: [0.55, -0.2, -0.2], foreR: [-1.95, 0.2, 0], legs: [1.4, 0.2, -2.0, 0, 0.18], drop: 1.5 }],
  [heavy ? 0.33 : 0.2, { chest: [0.28, 0.75, 0], waist: [0.18, 0.5, 0], shoulderR: [-0.3, 0.2, 0], armR: [-1.25, 0.05, 0], foreR: [-0.05, 0, 0], legs: [3.3, 0, -3.0, 0, 0.2, 0, 0.5], drop: 2.6 }],
  [heavy ? 0.8 : 0.5, { chest: [0.24, 0.7, 0], waist: [0.15, 0.45, 0], shoulderR: [-0.3, 0.2, 0], armR: [-1.2, 0.05, 0], foreR: [-0.15, 0, 0], legs: [3.0, 0, -2.8, 0, 0.2, 0, 0.5], drop: 2.4 }]] });
const JAB = [THRUST(false), { ...SLASH[1], dmg: 1.05 }, THRUST(true)].map((s, i) => ({ ...s, thin: 0, push: i === 2 ? 56 : 14, dmg: [1, 1.1, 1.8][i] }));
const PUNCH = JAB.map((s) => ({ ...s, keys: s.keys.map(([t, p]) => [t, swapSide(p)]) }));
const HAMMER = [{ ...SLASH[1], len: 0.62, dmg: 1, push: 40 }, { ...SLASH[2], dmg: 1.7, quake: 1 }];
const MOVES = { slash: SLASH, dual: [...DUAL.slice(0, 2), DUAL[0], DUAL[2]], thrust: [THRUST(false), { ...SLASH[1], thin: 0 }, THRUST(true)], hammer: HAMMER }, MOVESL = Object.fromEntries(Object.entries(MOVES).map(([k, L]) => [k, L.map((s) => ({ ...s, keys: s.keys.map(([t, p]) => [t, swapSide(p)]) }))]));

Object.assign(Mech.prototype, {
  pose(Q, u) { return seqPose(Q.keys, u); },
  // 格闘武器の引き金ならその武器で、「格闘」なら左腕の装備で戦う
  pickMelee(A) {
    this.swordOf(A); this.sneak = this.hidden; this.lastShot = this.t; const T = this.tgt && this.tgt.alive ? this.tgt : null;
    if (!A && this.mod.winch && T && (this.winT || 0) <= 0) { const d = this.gap(T); if (d > 22 && d < 112) { this.winT = 3; this.tgt = T; this.tell('W'); FIRE.anchor(this, WINCH, { id: 'under', sub: 1 }); this.ramCd = 0.4; return true; } } return false;
  },
  swordOf(A) { this.mwA = A || null; this.mw = A ? A.W : null; },
  // 刃の根元と先（残光に使う）
  edge() { const T = this.model.tips; if (this.state === 'ult') return this.ultA0 ? T[this.ultA0.id] : null; if (this.mw) return T[this.mwA.id]; return T.shield || LEFT; },
  // 地面を割る一撃
  quake(Q) {
    const p = V3(this.pos.x + Math.sin(this.yaw) * 13, 0, this.pos.z + Math.cos(this.yaw) * 13); p.y = game.stage.h(p.x, p.z); if (this.pos.y - p.y > 9) return; audio.sfx('land', p, 1.6); fx.dust(p, 3); fx.boom(_v0.copy(p).setY(p.y + 2), 0.8); fx.add({ x: p.x, y: p.y + 0.8, z: p.z, life: 0.5, s0: 10, s1: 66, cell: 3, c: this.beamC, k: 2, flat: 1, ease: 1 }); game.stage.blast(p, 18, 420); if (this.player) game.shake(1, this); void Q;
    hitArea(this, this.team, _v1.copy(p).setY(p.y + 4).clone(), 23, (this.mw ? this.mw.dmg : 120) * 0.7 * this.bladeMul * this.dmgMul, { st: 180, push: 40 });
  },
  // ── 部品の効果を毎フレーム進める ──
  tickParts(dt) {
    const M = this.mod, c = this.ctrl; for (const k of ['podT', 'podG', 'underT', 'ecmT', 'camoT', 'winT']) if (this[k] > 0) { this[k] = Math.max(0, this[k] - dt); if (k !== 'podT' || this[k]) continue; if (++this.podN < this.podX) this.podT = this.pod.cd * this.mod.pod; if (this.player) audio.sfx('ready'); }
    this.hidden = this.alive && this.state !== 'drop' && this.state !== 'ult' && (this.camoT > 0 || !!M.cloak && this.t - this.lastShot > (M.cloak > 1 ? 1.6 : 2.5) && this.t - (this.lastHit || -9) > 1.5); if (this.hidden !== this.wasH) { this.wasH = this.hidden; if (this.player && this.t > 1) { audio.sfx(this.hidden ? 'swap' : 'zap', this.center, 0.6); this.hud.tag(this.hidden ? '姿を隠している' : ''); } }
    if (this.mod.mend && this.hp < this.maxHp * 0.5 && this.t - (this.lastHit || -9) > 5) { this.hp = Math.min(this.maxHp * 0.5, this.hp + this.maxHp * this.mod.mend * dt); if (Math.random() < dt * 5) { _v0.copy(this.center).add(_v1.set(randS(5), randS(7), randS(5))); fx.sparks(_v0, 3, 14, this.beamC, 1.2); } }
    if (this.barMax && this.bar < this.barMax && this.t - (this.lastHit || -9) > 4) { if (this.bar <= 0 && this.player) this.hud.note('バリア再展開'); this.bar = Math.min(this.barMax, this.bar + this.barMax * dt * 0.6); this.barV = Math.max(this.barV || 0, 0.25); }
    const U = this.under; if (U && this.underT <= 0 && !this.busy && !this.guard && this.arms.some((A) => c[TRIG[A.g]] && A.W.k !== 'melee')) { const T = this.tgt && this.tgt.alive ? this.tgt : null; if (!U.near || T && this.gap(T) < U.near) { this.underT = U.cd; this.tell('u'); FIRE[U.k](this, U, { id: 'under', sub: 1 }); } }
    if (c.pod && this.podOk && !['drop', 'ult', 'awaken', 'fly', 'down'].includes(this.state)) this.usePod();
  },
  usePod() {
    const S = this.pod; if (S.k === 'drone' && this.player && !droneOf(this.veh, this.kit)) { this.podG = 1; this.hud.note('飛ばすドローンがない。格納庫の「ドローン」で買う'); audio.sfx('no'); return; } this.podN = Math.max(0, this.podN - 1); this.podG = 0.7; if (!(this.podT > 0)) this.podT = S.cd * this.mod.pod; if (!this.net) this.sideD = pick([-1, 1]); this.tell('p', this.sideD); if (S.k !== 'camo' && S.k !== 'jam' && S.k !== 'mark') this.lastShot = this.t; if (this.player) this.gain(3); FIRE[S.k](this, { ...S, n: S.num, cd: 0 }, { id: 'pod', sub: S.burst ? 0 : 1 });
  },
});
const WINCH = { spd: 270, dmg: 70, st: 50 }, LEFT = ['foreL', [0, -2.4, 0.3], [0, -5.2, 0.3]];
Object.defineProperties(Mech.prototype, { podOk: { get() { return !!this.pod && this.podN > 0 && !(this.podG > 0); } }, slashy: { get() { return this.rig.blades.length > 0 || this.man; } } });

// 広がる輪
const pulse = (p, r, T, c, flat = 1) => { let t = 0; game.procs.push((dt) => { t += dt; const u = t / T; if (u >= 1) return false; const s = easeOut(u) * r * 2.7; fx.quad(p.x, p.y, p.z, s, s, 3, c.r * 2, c.g * 2, c.b * 2, 1 - u, 1, flat ? 2 : 0); return true; }); };
// ── 肩の装備のうち、弾を撃つだけではないもの ──
Object.assign(FIRE, {
  // 敵の弾を撃ち落とす
  ciws(m, W) {
    let t = 0, cd = 0, i = 0; if (m.player) m.hud.tag('迎撃中', W.T); game.procs.push((dt) => {
      t += dt; cd -= dt; if (t > W.T || !m.alive) return false; if (cd > 0 || m.state === 'drop') return true; let b = null, s = 58; for (const o of shots.list) if (o.team !== m.team && !o.f) { const d = o.p.distanceTo(m.center); if (d < s) { s = d; b = o; } }
      if (b) { cd = 0.055; mount(m, 'pod', i++); trace(m.muz, b.p, C_FIRE, 0.5, 0.08); fx.add({ x: b.p.x, y: b.p.y, z: b.p.z, life: 0.2, s0: 6, s1: 2, cell: 11, c: C_FIRE, k: 2 }); b.life = 0; b.onEnd = null; b.splash = 0; audio.sfx('gat', m.muz, 0.6); return true; }
      let e = null; s = 62; for (const q of game.ents) if (q.team !== m.team && q.alive && q.state !== 'drop') { const n = nearPart(q, m.center); if (n && n.d < s) { s = n.d; e = n.part; } } if (e) { cd = 0.1; mount(m, 'pod', i++); trace(m.muz, _v3.copy(e.pos).add(_v4.set(randS(2), randS(2), randS(2))), C_FIRE, 0.4, 0.08); audio.sfx('gat', m.muz, 0.45); e.owner.damage(W.dmg * power(m), { src: m, from: m.pos, st: 5, type: 'shot', part: e }); } return true; });
  },
  // 空中で炸裂する弾
  flak(m, W) { const P = power(m); for (let i = 0; i < W.n; i++) game.later(i * 0.085, () => { if (!m.alive) return; mount(m, 'pod', i); const T = m.tgt && m.tgt.alive ? m.tgt : null, p = T ? T.pos.clone() : m.aim.clone(); p.x += randS(7); p.y += randS(5); p.z += randS(7); const v = T && T.owner.vel; if (v) p.addScaledVector(v, 0.1); trace(m.muz, p, C_FIRE, 0.7, 0.14); flashAt(m, m.muz, 5, 700, C_FIRE); audio.sfx('gat', m.muz); game.later(0.1, () => { fx.boom(p, 0.55, { nochunk: true }); audio.sfx('boom', p, 0.5); game.stage.blast(p, 8, 40); hitArea(m, m.team, p, 11, W.dmg * P, { st: W.st }); }); }); },
  // 敵に印をつける
  mark(m, W) { const p = m.center.clone(); audio.sfx('lock', p); pulse(p, 230, 0.9, m.beamC); let n = 0; for (const e of game.ents) if (e.team !== m.team && e.alive && e.pos.distanceTo(m.pos) < 300) { n++; e.markU = game.time + W.T; if (W.see) { e.camoT = 0; e.lastShot = e.t; } } if (m.player) m.hud.tag(n ? `${n} 機に印をつけた` : '近くに敵はいない', 2); },
  // 敵の攻撃をやめさせる
  hack(m, W) { const p = m.center.clone(); audio.sfx('emp', p, 0.7); pulse(p, 230, 0.9, m.beamC); let n = 0; for (const e of game.ents) { if (e.team === m.team || !e.alive || !e.brain && !e.player || e.pos.distanceTo(m.pos) > 260) continue; n++; if (!e.brain) { const t = Math.min(2.4, W.T * 0.6); e.fireCd = Math.max(e.fireCd, t); for (const A of e.arms) A.chg = 0; e.hud.tag('武器が使えない', t); continue; } e.brain.q = null; e.brain.cd = Math.max(e.brain.cd, W.T); e.brain.bt = Math.max(e.brain.bt || 0, W.T); e.brain.deaf = W.T; } if (m.player) m.hud.tag(n ? `${n} 機の通信に割りこんだ` : '近くに敵はいない', 2); },
  jam(m, W) { m.ecmT = Math.max(m.ecmT, W.T); if (W.all) for (const e of game.ents) if (e !== m && e.team === m.team && e.alive && e.pos.distanceTo(m.pos) < 90) e.ecmT = Math.max(e.ecmT || 0, W.T); audio.sfx('zap', m.center, 1.2); pulse(m.center.clone(), 60, 0.7, m.beamC, 0); if (m.player) m.hud.tag('妨害中', W.T); let t = 0; game.procs.push((dt) => { t += dt; if (t > W.T || !m.alive) return false; if (Math.random() < dt * 5) pulse(m.center.clone(), 26, 0.5, m.beamC, 0); return true; }); },
  chaff(m, W) { const p = m.center.clone(); audio.sfx('scatter', p); eraseShots(m.team, p, 70); m.ecmT = Math.max(m.ecmT, W.T); if (m.player) m.hud.tag('妨害中', W.T); for (let i = 0; i < 70; i++) { const a = rand(TAU), v = rand(10, 34); fx.add({ x: p.x, y: p.y + 5, z: p.z, vx: Math.sin(a) * v, vy: rand(4, 26), vz: Math.cos(a) * v, g: 14, drag: 1.4, life: rand(1.2, 3), s0: rand(0.7, 1.4), cell: 7, c: C_WHITE, k: rand(0.8, 1.6), add: 0.3, spin: randS(9) }); } },
  camo(m, W) { m.camoT = W.T; audio.sfx('swap', m.center, 1.3); pulse(m.center.clone(), 16, 0.5, m.beamC, 0); },
  // 敵が狙うおとり
  decoy(m, W) {
    const a = m.yaw + PI / 2 * m.sideD, p = V3(m.pos.x + Math.sin(a) * 34, 0, m.pos.z + Math.cos(a) * 34); p.y = game.stage.h(p.x, p.z); const o = { team: m.team, no: m.no, tag: m.tag, alive: true, kind: 'decoy', pos: p, vel: V3(), state: 'move', decoy: true, K: m.K, name: m.name, hp: m.hp, maxHp: m.maxHp }, q = { owner: o, pos: V3(p.x, p.y + 9, p.z), r: 4, alive: true, main: true }; o.parts = [q]; o.center = q.pos; game.decoys.push(o); audio.sfx('dash', p); if (m.player) m.hud.tag('おとり展開中', W.T); for (const e of game.ents) if (e.brain && e.team !== m.team) { e.tgt = q; e.brain.re = W.T * rand(0.7, 1); } else if (e.player && e.team !== m.team) e.tgt = q;
    let t = 0; game.procs.push((dt) => { t += dt; if (t > W.T || !m.alive) { o.alive = q.alive = false; game.decoys = game.decoys.filter((d) => d !== o); fx.sparks(q.pos, 30, 30, m.beamC); return false; } const f = Math.random() < 0.1 ? 0.3 : 0.85, c = m.beamC; for (const [y, w, h] of [[14, 3, 3], [10.5, 7, 6], [5, 5, 9]]) fx.quad(p.x, p.y + y, p.z, w * 1.7, h * 1.5, 12, c.r * 1.8, c.g * 1.8, c.b * 1.8, f, 1); fx.quad(p.x, p.y + 0.8, p.z, 17, 17, 3, c.r * 2, c.g * 2, c.b * 2, f, 1, 2); return true; });
  },
  leap(m, W) { m.set('move'); m.vel.y = 66 * Math.sqrt(game.stage.grav + 0.2); m.vel.x += Math.sin(m.yaw) * 26; m.vel.z += Math.cos(m.yaw) * 26; m.ground = false; m.pos.y += 1; m.inv = Math.max(m.inv, 0.4); const p = m.pos.clone(); p.y += 3; audio.sfx('dash', p, 1.8); audio.sfx('boom', p, 0.7); fx.dust(m.pos, 3); fx.boom(p, 0.9, { nochunk: true }); hitArea(m, m.team, p, 22, W.dmg * power(m), { st: 160, push: 40 }); if (m.player) game.shake(0.7, m); },
});
