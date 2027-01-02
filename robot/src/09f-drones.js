// ───────── 飛んでいるドローン：動き、撃ち方、出し入れ ─────────
const DC_RED = col('#ff3b26'), _d0 = new THREE.Vector3(), _d1 = new THREE.Vector3();
Object.assign(FIRE, {
  drone(m, W) {
    const e = W.dr || droneOf(m.veh, m.kit) || 1, N = W.N || 4, L = m.drones.filter((d) => !d.perm); for (let i = 0; i < L.length - (W.max ? W.max - N : N); i++) L[i].t = 99; mount(m, W.num !== undefined ? 'pod' : m.arm.id); for (let i = 0; i < N; i++) m.addDrone(e, { i, N, T: W.dT || 9, pow: (W.dmg || 28) / 28, mk: W.mk, wait: e.home ? 0.05 + (i >> 1) * 0.55 + (i % 2) * 0.16 : i * 0.18, p: m.muz.clone() }); audio.sfx('dash', m.center);
    if (W.tag) { pulse(m.center.clone(), 200, 0.8, m.beamC); for (const q of game.ents) if (q.team !== m.team && q.alive && q.pos.distanceTo(m.pos) < 260) q.markU = Math.max(q.markU || 0, game.time + W.tag); }
    if (W.hk) { pulse(m.center.clone(), 120, 0.7, m.beamC); for (const q of game.ents) if (q.team !== m.team && q.alive && q.pos.distanceTo(m.pos) < 130) { if (q.brain) { q.brain.q = null; q.brain.cd = Math.max(q.brain.cd, W.hk); q.brain.deaf = W.hk; } else if (q.player) { q.fireCd = Math.max(q.fireCd, W.hk * 0.6); q.hud.tag('武器が使えない', W.hk * 0.6); } } }
  },
});
Object.assign(FIRE, {
  // 基地 M01：12本の筒からミサイルを撃ち、10秒のあいだドローンを急がせる
  hive(m, W) {
    const P = power(m), T = m.player && !m.net ? game.foesInView(8) : m.tgt ? [m.tgt] : []; m.hiveT = 10; hiveSalvo(m.rig); if (m.player) m.hud.note('ドローン総攻撃');
    for (let i = 0; i < 12; i++) game.later(0.1 + i * 0.075, () => { if (!m.alive) return; mount(m, 'pod', 2 + i); shots.missile(m, m.muz, T.length ? T[i % T.length] : null, W.dmg * P, { v1: 210, turn: 4, splash: 9 }); flashAt(m, m.muz, 5, 600, C_FIRE); });
  },
});
Object.assign(Mech.prototype, {
  addDrone(e, o) { const K = e.id ? e : DRN[e]; if (this.drones.length > (this.pod && this.pod.k === 'hive' ? 23 : 11)) return; this.drones.push({ K, t: 0, cd: 0.5 + o.i * 0.13, v: V3(Math.sin(this.yaw) * 12, 26, Math.cos(this.yaw) * 12), f: V3(Math.sin(this.yaw), 0.25, Math.cos(this.yaw)), in: 1, ph: 0, ...o, c: K.c ? col(K.c) : this.beamC, o: null }); },
  cutDrones(boom) { for (const d of this.drones) { if (!d.o) continue; if (boom) { fx.sparks(d.p, 8, 26, C_FIRE, 2); fx.boom(d.p, 0.3, { nochunk: true }); } d.o.cut(); } this.drones = []; },
  // 空母の発艦。甲板の左右の滑走路を走り、艦首から飛び立つ
  deckRun(d, dt) {
    if (!d.o) { d.o = new Drone3D(d.K.id, d.K.s, d.K.lamp); d.p0 = d.pow; audio.sfx('dash', this.center, 0.8); } d.go = Math.min(1, (d.go || 0) + dt / 1.05); const u = d.go * d.go, sd = d.i % 2 ? -1 : 1, x = sd * lerp(5.6, 2.1, clamp01(u * 1.7)), z = -5 + u * 42, y = 10.3 + Math.max(0, u - 0.66) * 16, c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    d.p.set(this.pos.x + x * c + z * s, this.pos.y + y, this.pos.z - x * s + z * c); d.f.set(s, u > 0.66 ? 0.28 : 0, c).normalize(); d.v.copy(d.f).multiplyScalar(d.K.v); d.t = 0; d.in = 1; d.ph = 0; fx.streak(_d0.copy(d.p).addScaledVector(d.f, -4.6), d.f, 4 + u * 5, 0.9, d.c, 2.2); if (Math.random() < 0.4) fx.add({ x: d.p.x - s * 4, y: d.p.y - 0.4, z: d.p.z - c * 4, vx: -s * 12, vy: 2, vz: -c * 12, life: 0.55, s0: 1, s1: 4, cell: 2, c: C_DUST, a: 0.4, add: 0 }); d.o.fly(d.p, d.f, dt, true);
  },
  // 空母へ帰る艦載機。甲板の上まで飛んで、降りると甲板に戻る
  landJet(d, dt) {
    const C = this.center; d.hm = (d.hm || 0) + dt; _d0.set(C.x - Math.sin(this.yaw) * 8, C.y + 4, C.z - Math.cos(this.yaw) * 8); _d1.subVectors(_d0, d.p); const l = _d1.length(); if (l < 9 || d.hm > 7) { fx.sparks(d.p, 4, 12, d.c, 1.4); return true; }
    _d1.divideScalar(l || 1); d.f.lerp(_d1, 1 - Math.exp(-(2.6 + d.hm * 1.6) * dt)).normalize(); d.v.copy(d.f).multiplyScalar(Math.min(d.K.v, 30 + l * 1.4) + hyp(this.vel.x, this.vel.z) * 0.6); d.p.addScaledVector(d.v, dt); fx.streak(_d1.copy(d.p).addScaledVector(d.f, -4.6), d.f, 3.5, 0.7, d.c, 1.5); d.o.fly(d.p, d.f, dt, true); return false;
  },
  updateDrones(dt) {
    const L = this.drones, e = this.kit && this.kit.e; if (this.state === 'drop') return;
    // 管理者だけの機は、いつも決まった数が飛んでいる。M01 を付けていれば、4つの部屋の4種が2機ずつまで、基地から順に出る
    const hive = this.man && !!this.pod && this.pod.k === 'hive', Q = hive ? hiveQ(this.kit) : e >= DR_ADM ? [e] : null; if (this.hiveT > 0) this.hiveT -= dt;
    if (Q && this.man && this.alive && (this.drT = (this.drT || 0) - dt) < 0) { const num = (i) => (hive ? Math.min(DRN[i].num || 2, 2) : DRN[i].num); scan: for (let i = 0; i < 9; i++) for (let c = 0; c < Q.length; c++) { const q = Q[c], N = num(q); if (i >= N || L.some((d) => d.perm === q && d.i === i)) continue; if (hive) { const l = (this.hvL = 1 - (this.hvL || 0)); this.addDrone(q, { i, N, T: 1e9, pow: 0.75, perm: q, m: l, wait: HV_GO, p: this.center.clone() }); hiveGo(this.rig, l); this.drT = 0.75; } else { this.addDrone(q, { i, N, T: 1e9, pow: 1, perm: q, wait: 0, p: this.center.clone().add(_d0.set(0, 8, 0)) }); this.drT = 0.28; } break scan; } }
    const lead = L.some((d) => d.K.lead && d.o);
    for (let i = L.length - 1; i >= 0; i--) { const d = L[i]; if (d.K.home && !d.perm && d.wait <= 0 && (d.go || 0) < 1 && this.alive) { this.deckRun(d, dt); continue; } if (d.wait > 0) { d.wait -= dt; if (this.podX) d.p.copy(mount(this, 'pod', d.m ?? d.i)); continue; } if (!d.o) { d.o = new Drone3D(d.K.id, d.K.s, d.K.lamp); d.p0 = d.pow; } d.pow = d.p0 * (lead && !d.K.lead ? 1.3 : 1); if (this.hiveT > 0) { d.cd -= dt; if (d.b2 > 0) d.b2 -= dt; } d.t += dt; if (this.flyDrone(d, dt)) { d.o.cut(); L.splice(i, 1); } }
  },
  // 1機を動かす。戻って消えるときに true
  flyDrone(d, dt) {
    const K = d.K, T = this.tgt && this.tgt.alive && !(this.tgt.owner && this.tgt.owner.hidden) ? this.tgt : null, C = this.center, home = d.t > d.T, S = game.stage, a = (d.i / d.N) * TAU + d.t * 0.55; d.cd -= dt; if (K.jam && !home) this.ecmT = Math.max(this.ecmT, 0.3);
    if (K.f === 'box') return this.flyBox(d, dt); if (K.f === 'jet') { if (K.home && (home || !this.alive)) return this.landJet(d, dt); this.flyJet(d, dt, T); return false; } if (K.R0) { this.flyRing(d, dt, T); return false; }
    if (K.f === 'ram' && !home && d.t > 0.9 + d.i * 0.5 && T) return this.flyRam(d, dt, T);
    const near = K.f === 'guard' || K.f === 'mend' || K.f === 'holy' || K.f === 'ram'; let R = near ? 10 + this.K.r : K.f === 'snipe' ? 38 : K.f === 'bomb' ? 3 : K.f === 'arc' ? 12 : 18;
    if (home) _d0.set(C.x, C.y + 6, C.z); else if (T && !near) { R = K.f === 'bomb' ? 4 : R + T.r; _d0.set(T.pos.x + Math.sin(a) * R, T.pos.y + (K.f === 'bomb' ? 24 : K.f === 'snipe' ? 13 : 7) + Math.sin(d.t * 1.7 + d.i * 2) * (K.f === 'bomb' ? 1 : 3.4), T.pos.z + Math.cos(a) * R); } else _d0.set(C.x + Math.sin(a) * R, C.y + 6 + Math.sin(d.t * 1.5 + d.i * 2) * 1.6, C.z + Math.cos(a) * R);
    const l = d.p.distanceTo(_d0), mv = K.v || 72; _d1.subVectors(_d0, d.p).multiplyScalar(2.6).clampLength(0, home ? 110 : mv); if (near) _d1.x += this.vel.x * 0.8, _d1.z += this.vel.z * 0.8; d.v.lerp(_d1, 1 - Math.exp(-4.2 * dt)); d.p.addScaledVector(d.v, dt); const g = S.h(d.p.x, d.p.z) + 5; if (d.p.y < g) d.p.y = g;
    if (home && (l < 5 || d.t > d.T + 3)) { fx.sparks(d.p, 4, 12, d.c, 1.4); return true; }
    let at = T && !home ? T.pos : null; const P = d.pow * power(this), act = d.cd <= 0 && !home && this.state !== 'ult';
    if (K.c === '#6fe6ff' && Math.random() < dt * 9) { const b = d.t * 5 + d.i; fx.add({ x: d.p.x + Math.sin(b) * 3, y: d.p.y + randS(0.4), z: d.p.z + Math.cos(b) * 3, vx: Math.cos(b) * 6, vz: -Math.sin(b) * 6, life: 0.5, s0: 0.9, s1: 0.2, cell: 0, c: d.c, k: 1.8 }); }
    if (K.f === 'gun') {
      if (act && T && l < 24) { if (K.see && T.owner.camoT > 0) { T.owner.camoT = 0; T.owner.lastShot = T.owner.t; } d.cd = K.cd * rand(0.9, 1.1); this.droneShot(d, T, P); }
      // 重い攻城砲
      if (K.sg && T && !home && l < 30 && this.state !== 'ult' && (d.b2 = (d.b2 ?? 0.8 + d.i * 0.7) - dt) < 0) { d.b2 = K.sg; const p = d.p.clone().addScaledVector(d.f, 4); p.y -= 1; shots.add({ p, d: V3().subVectors(T.pos, p).normalize(), spd: 260, dmg: K.sd * P, st: 90, r: 2.2, src: this, c: C_FIRE, w: 2.8, len: 7, life: 1.4, splash: 15, tgt: T, turn: 0.8 }); flashAt(this, p, 9, 900, C_FIRE); audio.sfx('thump', d.p, 0.8); d.v.addScaledVector(d.f, -26); }
    } else if (K.f === 'bomb') {
      if (act && T && hyp(d.p.x - T.pos.x, d.p.z - T.pos.z) < 9) { d.cd = K.cd; this.droneBomb(d, P, T); }
    } else if (K.f === 'arc') {
      if (act && T && d.p.distanceTo(T.pos) < 30 + T.r) { d.cd = K.cd * rand(0.8, 1.2); for (let i = 0; i < 2; i++) fx.arc(d.p, T.pos, d.c, 3, 5); T.owner.damage(K.dmg * P, { src: this, from: d.p, st: K.st, type: 'beam', part: T }); if (Math.random() < 0.3) { fx.sparks(T.pos, 3, 24, d.c, 2); audio.sfx('zap', d.p, 0.4); } }
    } else if (K.f === 'pulse') {
      if (act && T && l < 30) { d.cd = K.cd; pulse(d.p.clone(), K.r, 0.55, d.c, 0); audio.sfx('zap', d.p, 0.7); eraseShots(this.team, d.p, K.r * 0.8); for (const q of game.ents) { if (q.team === this.team || !q.alive || q.state === 'drop') continue; const n = nearPart(q, d.p); if (!n || n.d > K.r) continue; q.damage(K.dmg * P, { src: this, from: d.p, st: 10, type: 'beam', part: n.part }); if ((q.hushU || 0) > game.time) continue; q.hushU = game.time + 4.5; if (q.brain) { q.brain.q = null; q.brain.cd = Math.max(q.brain.cd, 0.9); } else if (q.player) { q.fireCd = Math.max(q.fireCd, 0.7); q.hud.tag('妨害された', 0.7); } } }
    } else if (K.f === 'snipe') {
      if (T && !home && l < 40) { d.ch = (d.ch || 0) + dt; _d0.copy(d.p).addScaledVector(d.f, 1.8); _d0.y -= 0.5; if (d.ch > 0.8) beamLine(_d0, T.pos, DC_RED, 0.05 + (d.ch - 0.8) * 0.05); if (d.ch > K.cd) { d.ch = 0; trace(_d0, T.pos, DC_RED, 1.3, 0.28); flashAt(this, _d0, 5, 500, DC_RED); fx.hit(T.pos, DC_RED, 1); audio.sfx('rail', d.p, 0.4); T.owner.damage(K.dmg * P, { src: this, from: d.p, st: K.st, type: 'beam', part: T, pierce: true }); } } else d.ch = 0;
    } else if (K.f === 'laser') {
      if (T && !home && d.p.distanceTo(T.pos) < 52) { _d0.copy(d.p).addScaledVector(d.f, 1.6); _d0.y -= 0.5; beamLine(_d0, T.pos, DC_RED, 0.13); if (act) { d.cd = K.cd; T.owner.damage(K.dmg * P, { src: this, from: d.p, st: 2, type: 'beam', part: T }); this.droneMark(d, T.owner); if (Math.random() < 0.5) fx.sparks(T.pos, 2, 20, DC_RED, 2); } }
    } else {
      if (act && K.R) { let b = null, s = K.R; for (const o of shots.list) if (o.team !== this.team && !o.f && o.life > 0) { const q = o.p.distanceTo(C); if (q < s) { s = q; b = o; } } if (b) { d.cd = K.cd; at = b.p; trace(d.p, b.p, K.c ? d.c : C_FIRE, 0.45, 0.09); fx.add({ x: b.p.x, y: b.p.y, z: b.p.z, life: 0.2, s0: 5, s1: 1, cell: 11, c: C_FIRE, k: 2 }); b.life = 0; b.onEnd = null; b.splash = 0; audio.sfx('gat', d.p, 0.4); d.f.subVectors(at, d.p).normalize(); } }
      if (K.heal && !home && this.alive && !this.net && this.hp < this.maxHp * 0.7) { this.hp = Math.min(this.maxHp * 0.7, this.hp + this.maxHp * K.heal * d.pow * dt); d.h = (d.h || 0) - dt; if (d.h < 0) d.h = 1.5; if (d.h > 1.05) { _d0.set(C.x, C.y + Math.sin(d.t * 3) * 3, C.z); beamLine(d.p, _d0, d.c, 0.08); if (Math.random() < dt * 14) fx.sparks(_d0.add(_d1.set(randS(3), randS(4), randS(3))), 2, 10, d.c, 1.4); } if (K.f === 'mend') at = C; }
      if (K.ward && !home && this.alive && !this.net) { const top = this.maxHp * Math.max(this.mod.barrier || 0, K.top); if (this.bar < top) { this.bar = Math.min(top, this.bar + this.maxHp * K.ward * d.pow * dt); this.barV = Math.max(this.barV || 0, 0.18); } }
      if (K.dmg && d.cd <= 0 && !home && T && d.p.distanceTo(T.pos) < (K.far || (K.f === 'holy' ? 150 : 62))) { d.cd = K.cd; if (K.blade) { const s = V3().subVectors(T.pos, d.p).normalize(); shots.add({ p: d.p.clone().addScaledVector(s, 2), d: s, spd: 300, dmg: K.dmg * P, st: 24, r: 2, src: this, c: d.c, w: 2.4, len: 6, tgt: T, turn: 2.4, life: 0.8, pierce: 1 }); audio.sfx('disc', d.p, 0.5); } else if (K.f === 'holy') { trace(d.p, T.pos, d.c, 1.1, 0.24); fx.hit(T.pos, d.c, 0.9); audio.sfx('beam', d.p, 0.5); T.owner.damage(K.dmg * P, { src: this, from: d.p, st: 20, type: 'beam', part: T }); } else this.droneShot(d, T, P); }
    }
    if (at) _d1.subVectors(at, d.p).normalize(); else if (near) _d1.set(Math.sin(a), 0, Math.cos(a)); else _d1.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); d.f.lerp(_d1, 1 - Math.exp(-8 * dt)).normalize(); d.o.fly(d.p, d.f, dt); return false;
  },
  // 爆弾を落とす
  droneBomb(d, P, T, side = 0) { const K = d.K, v = T.owner.vel, w = d.p.distanceTo(T.pos) / 96, q = V3(T.pos.x + (v ? v.x * w : 0) + randS(1.5), T.pos.y - 1, T.pos.z + (v ? v.z * w : 0) + randS(1.5)); q.x += d.f.z * side; q.z -= d.f.x * side; q.sub(d.p).normalize(); shots.add({ p: d.p.clone().addScaledVector(_d0.set(0, -1, 0), 1.6), d: q, tgt: side ? undefined : T, turn: 0.5, prc: K.pen, spd: 96, dmg: K.dmg * P, st: K.st, r: 1.6, src: this, c: K.c ? d.c : C_FIRE, w: K.pen ? 4.4 : 2.4, len: K.pen ? 7 : 3.4, life: 2, splash: K.spl }); if (!side) audio.sfx('thump', d.p, K.pen ? 0.9 : 0.5); },
  // 体当たり。爆発したら true
  flyRam(d, dt, T) {
    const K = d.K; d.go = (d.go || 0) + dt; _d1.subVectors(T.pos, d.p); const l = _d1.length(); d.v.lerp(_d1.multiplyScalar(Math.min(K.v, 40 + d.go * 120) / (l || 1)), 1 - Math.exp(-5.5 * dt)); d.p.addScaledVector(d.v, dt); const g = game.stage.h(d.p.x, d.p.z) + 1.5; if (d.p.y < g) d.p.y = g; d.f.copy(d.v).normalize(); d.o.fly(d.p, d.f, dt); fx.quad(d.p.x, d.p.y, d.p.z, 2.4, 2.4, 0, 2.4, 0.5, 0.2, d.go % 0.2 < 0.1 ? 0.9 : 0.2, 1);
    if (l > T.r + 2.6 && d.go < 3.5) return false; const k = clamp(d.T / 14, 0.6, 2); fx.boom(d.p, 0.7 + k * 0.2); audio.sfx('boom', d.p, 0.8); game.stage.blast(d.p, K.spl, 90); hitArea(this, this.team, d.p, K.spl, K.dmg * k * d.pow * power(this), { st: K.st, push: 16 }); return true;
  },
  droneMark(d, e) { const k = Math.max(d.K.mk || 0, d.mk || 0); if (k) e.markU = Math.max(e.markU || 0, game.time + k); },
  droneShot(d, T, P, quiet) {
    const K = d.K, p = d.p.clone().addScaledVector(d.f, 2.2), o = T.owner, v = o && o.vel, tt = p.distanceTo(T.pos) / 330, q = V3(T.pos.x + (v ? v.x : 0) * tt + randS(0.5), T.pos.y + randS(0.8), T.pos.z + (v ? v.z : 0) * tt + randS(0.5)).sub(p).normalize();
    if (K.ms) { const s = shots.missile(this, p, T, K.dmg * P, { c: d.c, splash: 7, v1: K.far ? 260 : 190, turn: K.far ? 6 : 4.4 }); s.d.copy(d.f).addScaledVector(_d0.set(0, -1, 0), 0.5).normalize(); return; }
    if (K.spr) { q.x += randS(K.spr / 90); q.y += randS(K.spr / 90); q.z += randS(K.spr / 90); q.normalize(); } shots.add({ p, d: q, spd: K.turn ? 250 : 330, tgt: K.turn ? T : undefined, turn: K.turn, prc: K.prc, dmg: K.dmg * P, st: K.st || 8, r: 1.3, src: this, c: d.c, w: K.w || 0.8, len: K.len || 9, life: 0.7, splash: K.spl, mark: Math.max(K.mk || 0, d.mk || 0) || undefined, onHit: K.mute ? (s, e) => this.droneMute(e, K.mute) : K.slow ? (s, e) => { if (e.alive && e.snareBy && !(e.snare > 0.1)) { e.snare = K.slow * (e.ace ? 0.7 : 1.2); e.snareC = d.c; } } : undefined });
    fx.add({ x: p.x, y: p.y, z: p.z, life: 0.07, s0: 3, s1: 1, cell: 4, c: d.c, k: 2 }); if (!quiet) audio.sfx(K.sfx || 'spark', d.p, K.sfx ? 0.5 : 0.8);
  },
  // 当たった敵の武器を少し止める。続けては効かない
  droneMute(q, s) { if (!q || !q.alive || (q.hushU || 0) > game.time) return; q.hushU = game.time + s + 3.4; fx.arc(q.center, _d1.copy(q.center).add(_d0.set(randS(8), randS(8), randS(8))), C_WHITE, 2, 4); if (q.brain) { q.brain.q = null; q.brain.cd = Math.max(q.brain.cd, s); } else if (q.player) { q.fireCd = Math.max(q.fireCd, s * 0.75); q.hud.tag('妨害された', s * 0.75); } },
  // 追いかけるロケット
  droneRocket(d, T, P) { const K = d.K; d.sd = -(d.sd || 1); const s = shots.missile(this, d.p.clone().add(_d0.set(d.f.z * 2.4 * d.sd, -0.8, -d.f.x * 2.4 * d.sd)), T, K.rd * P, { c: d.c, splash: 8, v1: 200, turn: 4.2 }); s.d.copy(d.f).addScaledVector(_d0.set(0, -1, 0), 0.5).normalize(); },
  // 電磁の弾。線の上の敵をすべて貫く
  droneRail(d, T, u, P) {
    const K = d.K, S = K.s, e = d.p.clone().addScaledVector(u, 190); for (const s of [-1, 1]) { const p = V3(d.p.x + d.f.z * s * S, d.p.y - 0.3 * S, d.p.z - d.f.x * s * S); trace(p, _d1.copy(e).addScaledVector(_d0.set(d.f.z, 0, -d.f.x), s * S), d.c, 1, 0.3); } fx.add({ x: d.p.x + d.f.x * 4, y: d.p.y, z: d.p.z + d.f.z * 4, life: 0.12, s0: 9, s1: 3, cell: 4, c: d.c, k: 2.4 }); fx.hit(T.pos, d.c, 1.4); audio.sfx('rail', d.p, 0.6);
    for (const q of game.ents) { if (q.team === this.team || !q.alive || q.state === 'drop') continue; let n = q === T.owner ? { part: T, d: 0 } : null; if (!n) { const l = _d0.subVectors(q.pos, d.p).dot(u); if (l < 0 || l > 190) continue; n = nearPart(q, _d1.copy(d.p).addScaledVector(u, l)); if (!n || n.d > 5) continue; } q.damage(K.dmg * P, { src: this, from: d.p, st: K.st, type: 'beam', part: n.part, pierce: true }); }
  },
  // 円をえがいて回る機。ship=敵の上で撃つ, watch=見はりと妨害, carrier=小型機を放つ
  flyRing(d, dt, T) {
    const K = d.K, C = this.center, O = T && (K.f === 'ship' || K.at) ? T.pos : C, P = d.pow * power(this), act = this.state !== 'ult' && this.alive, g = game.stage.h(d.p.x, d.p.z), l = hyp(d.p.x - O.x, d.p.z - O.z), a = Math.atan2(d.p.x - O.x, d.p.z - O.z) + (l > K.R0 * 2 ? 0 : 0.7);
    _d0.set(O.x + Math.sin(a) * K.R0, Math.max(g + 12, O.y + K.alt + d.i * 5), O.z + Math.cos(a) * K.R0); _d1.subVectors(_d0, d.p).normalize(); _d1.y = clamp(_d1.y, -0.5, 0.5); d.f.lerp(_d1, 1 - Math.exp(-2.2 * dt)).normalize(); if (d.N > 1) for (const q of this.drones) if (q !== d && q.K === K && q.p && q.p.distanceTo(d.p) < 20) d.f.addScaledVector(_d1.subVectors(d.p, q.p).normalize(), dt * 1.2).normalize();
    d.v.copy(d.f).multiplyScalar(K.v * (l > K.R0 * 2 ? 1.8 : 1)); d.p.addScaledVector(d.v, dt); if (d.p.y < g + 8) d.p.y = g + 8; const q = T ? d.p.distanceTo(T.pos) : 999;
    if (K.f === 'carrier') { if (act && T && d.cd <= 0 && this.drones.reduce((n, e) => n + (e.K === (K.kid ? DR_GUN : DR_PUP)), 0) < K.pup) { d.cd = K.cd; d.sd = -(d.sd || 1); d.kn = ((d.kn ?? -1) + 1) % K.pup; this.addDrone(K.kid ? DR_GUN : DR_PUP, { i: K.kid ? d.kn : 0, N: K.kid ? K.pup : 1, T: 14, pow: d.p0, wait: 0, t: 0.5, p: d.p.clone().add(_d0.set(d.f.z * d.sd * 3.5, -1.5, -d.f.x * d.sd * 3.5)) }); audio.sfx('dash', d.p, 0.4); } }
    else if (K.f === 'fort') this.droneFort(d, dt, T, P, act);
    else if (K.f === 'ship') { if (act && T && q < 92) { if (d.cd <= 0) { d.cd = K.cd; this.droneShot(d, T, P); } d.b2 = (d.b2 ?? 2) - dt; if (d.b2 < 0) { d.n = (d.n || 0) + 1; d.b2 = d.n % K.rn ? 0.11 : K.rk; this.droneRocket(d, T, P); } } }
    else {
      if (act && K.mk && (d.b2 = (d.b2 || 0) - dt) < 0) { d.b2 = 1; for (const e of game.ents) if (e.team !== this.team && e.alive && e.state !== 'drop') { e.markU = Math.max(e.markU || 0, game.time + K.mk); if (K.see && e.camoT > 0) { e.camoT = 0; e.lastShot = e.t; } } if ((d.n = (d.n || 0) + 1) % 5 === 1) pulse(d.p.clone(), 90, 1, d.c, 0); }
      if (act && T && q < (K.far || 170) && d.cd <= 0) { d.cd = K.cd; if (K.ms) this.droneShot(d, T, P); else { trace(d.p, T.pos, d.c, 0.6, 0.16); fx.arc(d.p, T.pos, d.c, 3, 6); T.owner.damage(K.dmg * P, { src: this, from: d.p, st: 12, type: 'beam', part: T }); const e = T.owner; if (K.slow && e.alive && e.snareBy && !(e.snare > 0.1)) { e.snare = K.slow * (e.ace ? 0.7 : 1.2); e.snareC = d.c; } } }
      if (act && K.hush && T && q < 80 && (d.b2 = (d.b2 ?? d.i * 1.3) - dt) < 0) { d.b2 = K.hush; pulse(d.p.clone(), K.r, 0.6, d.c, 0); audio.sfx('zap', d.p, 0.6); eraseShots(this.team, d.p, K.r); for (const e of game.ents) { if (e.team === this.team || !e.alive || e.state === 'drop') continue; const n = nearPart(e, d.p); if (n && n.d < K.r) this.droneMute(e, 0.9); } }
    }
    fx.streak(_d0.copy(d.p).addScaledVector(d.f, -2.5 * K.s), d.f, 3.4, 0.7, d.c, 1.3); d.o.fly(d.p, d.f, dt, true);
  },
  // 大きな機。multi=何体も同時に撃つ砲塔 vls=真上へ撃つミサイル er=弾を消す box=補給の箱
  droneFort(d, dt, T, P, act) {
    const K = d.K; if (!act) return; if ((d.lk = (d.lk || 0) - dt) < 0) { d.lk = 0.4; const L = []; for (const e of game.ents) { if (e.team === this.team || !e.alive || e.state === 'drop' || e.hidden) continue; const n = nearPart(e, d.p); if (n && n.d < K.far) L.push(n); } L.sort((a, b) => a.d - b.d); d.L = L.map((n) => n.part); if (T && d.L.includes(T)) { d.L.splice(d.L.indexOf(T), 1); d.L.unshift(T); } }
    const L = d.L.filter((q) => q.owner.alive);
    if (L.length && K.multi && d.cd <= 0) { d.cd = K.cd; for (let i = 0; i < K.multi; i++) { const q = L[i % L.length], f = d.f.clone(); d.f.set(d.f.z, 0, -d.f.x).multiplyScalar(i & 1 ? 1 : -1); this.droneShot(d, q, P, i); d.f.copy(f); } }
    if (L.length && K.vls && (d.b2 = (d.b2 ?? 0.6 + d.i * 1.6) - dt) < 0) { d.b2 = K.vt; for (let i = 0; i < K.vls; i++) { const s = (i & 1 ? 1 : -1) * 1.1, u = 2.4 - ((i / 2) | 0) * 1.1; const m = shots.missile(this, V3(d.p.x + d.f.z * s + d.f.x * u, d.p.y + 1.4, d.p.z - d.f.x * s + d.f.z * u), L[i % L.length], K.rd * P, { c: d.c, splash: 8, v1: 190, turn: 3.8, delay: 0.25 + i * 0.05 }); m.d.set(randS(0.25) + d.f.x * 0.3, 1, randS(0.25) + d.f.z * 0.3).normalize(); } }
    if (K.er && (d.b3 = (d.b3 || 0) - dt) < 0) { d.b3 = 1.9; if (shots.list.some((o) => o.team !== this.team && !o.f && o.life > 0 && o.p.distanceTo(this.center) < K.er)) { pulse(this.center.clone(), K.er, 0.5, d.c, 0); eraseShots(this.team, this.center, K.er); audio.sfx('zap', this.center, 0.4); } }
    if (K.mk && (d.b4 = (d.b4 || 0) - dt) < 0) { d.b4 = 1; for (const e of game.ents) if (e.team !== this.team && e.alive && e.state !== 'drop') { e.markU = Math.max(e.markU || 0, game.time + K.mk); if (K.see && e.camoT > 0) { e.camoT = 0; e.lastShot = e.t; } } }
    if (K.box && (d.b5 = (d.b5 ?? 2.5) - dt) < 0) { d.b5 = K.box * (this.hiveT > 0 ? 0.5 : 1); this.addDrone(DR_BOX, { i: 0, N: 1, T: 9, pow: 1, wait: 0, p: d.p.clone().add(_d0.set(0, -4, 0)) }); audio.sfx('dash', d.p, 0.3); }
  },
  // 補給の箱。落下傘で自分の機体へおりてくる
  flyBox(d, dt) {
    const C = this.center; _d0.set(C.x, C.y + this.K.h * 0.7, C.z); const k = 1 - Math.exp(-2.6 * dt); d.p.x += (_d0.x - d.p.x) * k; d.p.z += (_d0.z - d.p.z) * k; d.p.y += clamp(_d0.y - d.p.y, -17 * dt, 30 * dt); d.f.set(Math.sin(d.t), 0, Math.cos(d.t)); d.o.fly(d.p, d.f, dt);
    if (!this.alive || d.t > d.T) return true; if (d.p.distanceTo(_d0) > 4) return false;
    for (const A of this.arms) if (A.W.k !== 'melee' && A.n < A.W.ammo) { A.n = Math.min(A.W.ammo, A.n + Math.ceil(A.W.ammo * 0.34)); if (A.n >= A.W.ammo * 0.5) A.dry = false; } if (this.podT > 0) this.podT = Math.max(0.01, this.podT - 4); if (!this.net) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.015); if (this.player) { audio.sfx('reload'); this.hud.tag('補給を受け取った', 1); } fx.sparks(d.p, 9, 18, d.c, 1.8); return true;
  },
  // 戦闘機のように、敵へ飛びこんで撃ち、通りすぎて回りこむ
  flyJet(d, dt, T) {
    const K = d.K, C = this.center, S = game.stage; d.ph += dt; const a = (d.i / d.N) * TAU + d.t * 0.9;
    if (!T) { _d0.set(C.x + Math.sin(a) * 36, C.y + 17 + d.i * 2, C.z + Math.cos(a) * 36); d.in = 1; } else if (d.in) { _d0.set(T.pos.x, T.pos.y + (K.alt || 4), T.pos.z); if (d.p.distanceTo(_d0) < 24 + d.i * 3 || d.ph > 6) { d.in = 0; d.ph = 0; d.g = V3(T.pos.x + d.f.x * 90 - d.f.z * randS(50), 0, T.pos.z + d.f.z * 90 + d.f.x * randS(50)); d.g.y = T.pos.y + rand(18, 34); } } else { _d0.copy(d.g); if (d.p.distanceTo(_d0) < 30 || d.ph > 2.1 + d.i * 0.2) { d.in = 1; d.ph = 0; } }
    _d1.subVectors(_d0, d.p).normalize(); const g = S.h(d.p.x, d.p.z); if (d.p.y < g + 11) _d1.y = Math.max(_d1.y, 0.4); d.f.lerp(_d1, 1 - Math.exp(-(d.in ? 2.9 : 2.2) * (K.tn || 1) * dt)).normalize(); if (K.fold) { d.fo = damp(d.fo || 0, T && d.in && d.p.distanceTo(T.pos) > 34 ? 1 : 0, 4, dt); for (const [w, r] of d.o.wings) w.rotation.y = r * d.fo; } d.v.copy(d.f).multiplyScalar(K.v * (1 + (d.fo || 0) * 0.6)); d.p.addScaledVector(d.v, dt); if (d.p.y < g + 6) d.p.y = g + 6;
    const q = T ? d.p.distanceTo(T.pos) : 999; if (K.R && d.cd <= 0) { let b = null, s = K.R; for (const o of shots.list) if (o.team !== this.team && !o.f && o.life > 0) { const w = o.p.distanceTo(C); if (w < s && o.p.distanceTo(d.p) < 90) { s = w; b = o; } } if (b) { d.cd = 0.35; trace(d.p, b.p, d.c, 0.5, 0.1); b.life = 0; b.onEnd = null; b.splash = 0; } }
    if (K.hide) { const v = !T || q < 66 || !d.in; if (v !== d.o.g.visible) { d.o.g.visible = v; fx.add({ x: d.p.x, y: d.p.y, z: d.p.z, life: 0.3, s0: 2, s1: 9, cell: 11, c: d.c, k: 1.4 }); } }
    if (K.boom && T && (d.b2 = (d.b2 || 0) - dt) < 0 && hyp(d.p.x - T.pos.x, d.p.z - T.pos.z) < 15 && Math.abs(d.p.y - T.pos.y) < 20 && this.state !== 'ult') { d.b2 = 1.1; pulse(d.p.clone(), K.boom, 0.4, d.c, 0); fx.boom(_d1.copy(d.p).lerp(T.pos, 0.6), 0.5, { nochunk: true }); audio.sfx('boom', d.p, 0.6); hitArea(this, this.team, T.pos, K.boom * 0.7, K.bd * d.pow * power(this), { st: K.st, push: 26 }); }
    if (K.rm && T && d.in && q < 120 && q > 24 && (d.b2 = (d.b2 || 0) - dt) < 0 && this.state !== 'ult') { d.b2 = K.rm; this.droneRocket(d, T, d.pow * power(this)); }
    if (K.rail) { if (T && d.in && d.cd <= 0 && q < 135 && q > 14 && this.state !== 'ult' && _d0.subVectors(T.pos, d.p).divideScalar(q).dot(d.f) > 0.95) { d.cd = K.cd; this.droneRail(d, T, _d0.clone(), d.pow * power(this)); } }
    else if (K.bomb) { if (T && d.cd <= 0 && hyp(d.p.x - T.pos.x, d.p.z - T.pos.z) < (K.br || 20) && this.state !== 'ult') { d.cd = K.cd; const n = K.row || 1; for (let i = 0; i < n; i++) this.droneBomb(d, d.pow * power(this), T, (i - (n - 1) / 2) * 9); } } else if (K.ray) { if (T && d.in && q < 100 && q > 12 && this.state !== 'ult') { _d0.subVectors(T.pos, d.p).divideScalar(q); if (_d0.dot(d.f) > 0.94) { beamLine(d.p, T.pos, d.c, 0.4); if (d.cd <= 0) { d.cd = K.cd; T.owner.damage(K.dmg * d.pow * power(this), { src: this, from: d.p, st: K.st, type: 'beam', part: T }); if (Math.random() < 0.5) fx.sparks(T.pos, 3, 30, d.c, 2.4); } } } } else if (T && d.in && d.cd <= 0 && q < (K.far || 105) && q > 14 && this.state !== 'ult') { _d0.subVectors(T.pos, d.p).divideScalar(q); if (_d0.dot(d.f) > 0.93) { d.cd = K.cd; this.droneShot(d, T, d.pow * power(this)); } }
    fx.streak(_d0.copy(d.p).addScaledVector(d.f, K.home ? -4.6 : -2.6 * K.s), d.f, 5, 0.9, d.c, 1.8); d.o.fly(d.p, d.f, dt, true);
  },
});
