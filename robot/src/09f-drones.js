// ───────── 飛んでいるドローン：動き、撃ち方、出し入れ ─────────
const DC_RED = col('#ff3b26'), _d0 = new THREE.Vector3(), _d1 = new THREE.Vector3();
Object.assign(FIRE, {
  drone(m, W) {
    const e = W.dr || droneOf(m.veh, m.kit) || 1, N = W.N || 4, L = m.drones.filter((d) => !d.perm); for (let i = 0; i < L.length - N; i++) L[i].t = 99; mount(m, W.num !== undefined ? 'pod' : m.arm.id); for (let i = 0; i < N; i++) m.addDrone(e, { i, N, T: W.dT || 9, pow: (W.dmg || 28) / 28, mk: W.mk, wait: i * 0.18, p: m.muz.clone() }); audio.sfx('dash', m.center);
    if (W.tag) { pulse(m.center.clone(), 200, 0.8, m.beamC); for (const q of game.ents) if (q.team !== m.team && q.alive && q.pos.distanceTo(m.pos) < 260) q.markU = Math.max(q.markU || 0, game.time + W.tag); }
    if (W.hk) { pulse(m.center.clone(), 120, 0.7, m.beamC); for (const q of game.ents) if (q.team !== m.team && q.alive && q.pos.distanceTo(m.pos) < 130) { if (q.brain) { q.brain.q = null; q.brain.cd = Math.max(q.brain.cd, W.hk); q.brain.deaf = W.hk; } else if (q.player) { q.fireCd = Math.max(q.fireCd, W.hk * 0.6); q.hud.tag('武器が使えない', W.hk * 0.6); } } }
  },
});
Object.assign(Mech.prototype, {
  addDrone(e, o) { const K = DRN[e]; if (this.drones.length > 11) return; this.drones.push({ K, t: 0, cd: 0.5 + o.i * 0.13, v: V3(Math.sin(this.yaw) * 12, 26, Math.cos(this.yaw) * 12), f: V3(Math.sin(this.yaw), 0.25, Math.cos(this.yaw)), in: 1, ph: 0, ...o, c: K.c ? col(K.c) : this.beamC, o: null }); },
  cutDrones(boom) { for (const d of this.drones) { if (!d.o) continue; if (boom) { fx.sparks(d.p, 8, 26, C_FIRE, 2); fx.boom(d.p, 0.3, { nochunk: true }); } d.o.cut(); } this.drones = []; },
  updateDrones(dt) {
    const L = this.drones, e = this.kit && this.kit.e; if (this.state === 'drop') return;
    // 管理者だけの機は、いつも決まった数が飛んでいる
    if (e >= DR_ADM && this.man && this.alive && (this.drT = (this.drT || 0) - dt) < 0) { const N = DRN[e].num, on = L.filter((d) => d.perm).map((d) => d.i); for (let i = 0; i < N; i++) if (!on.includes(i)) { this.addDrone(e, { i, N, T: 1e9, pow: 1, perm: 1, wait: 0, p: this.center.clone().add(_d0.set(0, 8, 0)) }); this.drT = 0.28; break; } }
    for (let i = L.length - 1; i >= 0; i--) { const d = L[i]; if (d.wait > 0) { d.wait -= dt; if (this.podX) d.p.copy(mount(this, 'pod', d.i)); continue; } if (!d.o) d.o = new Drone3D(d.K.id, d.K.s, d.K.lamp); d.t += dt; if (this.flyDrone(d, dt)) { d.o.cut(); L.splice(i, 1); } }
  },
  // 1機を動かす。戻って消えるときに true
  flyDrone(d, dt) {
    const K = d.K, T = this.tgt && this.tgt.alive && !(this.tgt.owner && this.tgt.owner.hidden) ? this.tgt : null, C = this.center, home = d.t > d.T, S = game.stage, a = (d.i / d.N) * TAU + d.t * 0.55; d.cd -= dt; if (K.jam && !home) this.ecmT = Math.max(this.ecmT, 0.3);
    if (K.f === 'jet') { this.flyJet(d, dt, T); return false; }
    if (K.f === 'ram' && !home && d.t > 0.9 + d.i * 0.5 && T) return this.flyRam(d, dt, T);
    const near = K.f === 'guard' || K.f === 'mend' || K.f === 'holy' || K.f === 'ram'; let R = near ? 10 + this.K.r : K.f === 'snipe' ? 38 : K.f === 'bomb' ? 3 : K.f === 'arc' ? 12 : 18;
    if (home) _d0.set(C.x, C.y + 6, C.z); else if (T && !near) { R = K.f === 'bomb' ? 4 : R + T.r; _d0.set(T.pos.x + Math.sin(a) * R, T.pos.y + (K.f === 'bomb' ? 24 : K.f === 'snipe' ? 13 : 7) + Math.sin(d.t * 1.7 + d.i * 2) * (K.f === 'bomb' ? 1 : 3.4), T.pos.z + Math.cos(a) * R); } else _d0.set(C.x + Math.sin(a) * R, C.y + 6 + Math.sin(d.t * 1.5 + d.i * 2) * 1.6, C.z + Math.cos(a) * R);
    const l = d.p.distanceTo(_d0), mv = K.v || 72; _d1.subVectors(_d0, d.p).multiplyScalar(2.6).clampLength(0, home ? 110 : mv); if (near) _d1.x += this.vel.x * 0.8, _d1.z += this.vel.z * 0.8; d.v.lerp(_d1, 1 - Math.exp(-4.2 * dt)); d.p.addScaledVector(d.v, dt); const g = S.h(d.p.x, d.p.z) + 5; if (d.p.y < g) d.p.y = g;
    if (home && (l < 5 || d.t > d.T + 3)) { fx.sparks(d.p, 4, 12, d.c, 1.4); return true; }
    let at = T && !home ? T.pos : null; const P = d.pow * power(this), act = d.cd <= 0 && !home && this.state !== 'ult';
    if (K.c === '#6fe6ff' && Math.random() < dt * 9) { const b = d.t * 5 + d.i; fx.add({ x: d.p.x + Math.sin(b) * 3, y: d.p.y + randS(0.4), z: d.p.z + Math.cos(b) * 3, vx: Math.cos(b) * 6, vz: -Math.sin(b) * 6, life: 0.5, s0: 0.9, s1: 0.2, cell: 0, c: d.c, k: 1.8 }); }
    if (K.f === 'gun') {
      if (act && T && l < 24) { if (K.see && T.owner.camoT > 0) { T.owner.camoT = 0; T.owner.lastShot = T.owner.t; } d.cd = K.cd * rand(0.9, 1.1); this.droneShot(d, T, P); }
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
      if (K.dmg && d.cd <= 0 && !home && T && d.p.distanceTo(T.pos) < (K.f === 'holy' ? 150 : 62)) { d.cd = K.cd; if (K.blade) { const s = V3().subVectors(T.pos, d.p).normalize(); shots.add({ p: d.p.clone().addScaledVector(s, 2), d: s, spd: 300, dmg: K.dmg * P, st: 24, r: 2, src: this, c: d.c, w: 2.4, len: 6, tgt: T, turn: 2.4, life: 0.8, pierce: 1 }); audio.sfx('disc', d.p, 0.5); } else if (K.f === 'holy') { trace(d.p, T.pos, d.c, 1.1, 0.24); fx.hit(T.pos, d.c, 0.9); audio.sfx('beam', d.p, 0.5); T.owner.damage(K.dmg * P, { src: this, from: d.p, st: 20, type: 'beam', part: T }); } else this.droneShot(d, T, P); }
    }
    if (at) _d1.subVectors(at, d.p).normalize(); else if (near) _d1.set(Math.sin(a), 0, Math.cos(a)); else _d1.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); d.f.lerp(_d1, 1 - Math.exp(-8 * dt)).normalize(); d.o.fly(d.p, d.f, dt); return false;
  },
  // 爆弾を落とす
  droneBomb(d, P, T) { const K = d.K, v = T.owner.vel, w = d.p.distanceTo(T.pos) / 96, q = V3(T.pos.x + (v ? v.x * w : 0) + randS(1.5), T.pos.y - 1, T.pos.z + (v ? v.z * w : 0) + randS(1.5)).sub(d.p).normalize(); shots.add({ p: d.p.clone().addScaledVector(_d0.set(0, -1, 0), 1.6), d: q, tgt: T, turn: 0.5, spd: 96, dmg: K.dmg * P, st: K.st, r: 1.6, src: this, c: K.c ? d.c : C_FIRE, w: 2.4, len: 3.4, life: 2, splash: K.spl }); audio.sfx('thump', d.p, 0.5); },
  // 体当たり。爆発したら true
  flyRam(d, dt, T) {
    const K = d.K; d.go = (d.go || 0) + dt; _d1.subVectors(T.pos, d.p); const l = _d1.length(); d.v.lerp(_d1.multiplyScalar(Math.min(K.v, 40 + d.go * 120) / (l || 1)), 1 - Math.exp(-5.5 * dt)); d.p.addScaledVector(d.v, dt); const g = game.stage.h(d.p.x, d.p.z) + 1.5; if (d.p.y < g) d.p.y = g; d.f.copy(d.v).normalize(); d.o.fly(d.p, d.f, dt); fx.quad(d.p.x, d.p.y, d.p.z, 2.4, 2.4, 0, 2.4, 0.5, 0.2, d.go % 0.2 < 0.1 ? 0.9 : 0.2, 1);
    if (l > T.r + 2.6 && d.go < 3.5) return false; const k = clamp(d.T / 14, 0.6, 2); fx.boom(d.p, 0.7 + k * 0.2); audio.sfx('boom', d.p, 0.8); game.stage.blast(d.p, K.spl, 90); hitArea(this, this.team, d.p, K.spl, K.dmg * k * d.pow * power(this), { st: K.st, push: 16 }); return true;
  },
  droneMark(d, e) { const k = Math.max(d.K.mk || 0, d.mk || 0); if (k) e.markU = Math.max(e.markU || 0, game.time + k); },
  droneShot(d, T, P) {
    const K = d.K, p = d.p.clone().addScaledVector(d.f, 2.2), o = T.owner, v = o && o.vel, tt = p.distanceTo(T.pos) / 330, q = V3(T.pos.x + (v ? v.x : 0) * tt + randS(0.5), T.pos.y + randS(0.8), T.pos.z + (v ? v.z : 0) * tt + randS(0.5)).sub(p).normalize();
    if (K.ms) { const s = shots.missile(this, p, T, K.dmg * P, { c: d.c, splash: 7, v1: 190, turn: 4.4 }); s.d.copy(d.f).addScaledVector(_d0.set(0, -1, 0), 0.5).normalize(); return; }
    shots.add({ p, d: q, spd: 330, dmg: K.dmg * P, st: K.st || 8, r: 1.3, src: this, c: d.c, w: K.w || 0.8, len: K.len || 9, life: 0.7, splash: K.spl, mark: Math.max(K.mk || 0, d.mk || 0) || undefined, onHit: K.slow ? (s, e) => { if (e.alive && e.snareBy && !(e.snare > 0.1)) { e.snare = K.slow * (e.ace ? 0.7 : 1.2); e.snareC = d.c; } } : undefined });
    fx.add({ x: p.x, y: p.y, z: p.z, life: 0.07, s0: 3, s1: 1, cell: 4, c: d.c, k: 2 }); audio.sfx(K.sfx || 'spark', d.p, K.sfx ? 0.5 : 0.8);
  },
  // 戦闘機のように、敵へ飛びこんで撃ち、通りすぎて回りこむ
  flyJet(d, dt, T) {
    const K = d.K, C = this.center, S = game.stage; d.ph += dt; const a = (d.i / d.N) * TAU + d.t * 0.9;
    if (!T) { _d0.set(C.x + Math.sin(a) * 36, C.y + 17 + d.i * 2, C.z + Math.cos(a) * 36); d.in = 1; } else if (d.in) { _d0.set(T.pos.x, T.pos.y + (K.alt || 4), T.pos.z); if (d.p.distanceTo(_d0) < 24 + d.i * 3 || d.ph > 6) { d.in = 0; d.ph = 0; d.g = V3(T.pos.x + d.f.x * 90 - d.f.z * randS(50), 0, T.pos.z + d.f.z * 90 + d.f.x * randS(50)); d.g.y = T.pos.y + rand(18, 34); } } else { _d0.copy(d.g); if (d.p.distanceTo(_d0) < 30 || d.ph > 2.1 + d.i * 0.2) { d.in = 1; d.ph = 0; } }
    _d1.subVectors(_d0, d.p).normalize(); const g = S.h(d.p.x, d.p.z); if (d.p.y < g + 11) _d1.y = Math.max(_d1.y, 0.4); d.f.lerp(_d1, 1 - Math.exp(-(d.in ? 2.9 : 2.2) * dt)).normalize(); d.v.copy(d.f).multiplyScalar(K.v); d.p.addScaledVector(d.v, dt); if (d.p.y < g + 6) d.p.y = g + 6;
    const q = T ? d.p.distanceTo(T.pos) : 999; if (K.R && d.cd <= 0) { let b = null, s = K.R; for (const o of shots.list) if (o.team !== this.team && !o.f && o.life > 0) { const w = o.p.distanceTo(C); if (w < s && o.p.distanceTo(d.p) < 90) { s = w; b = o; } } if (b) { d.cd = 0.35; trace(d.p, b.p, d.c, 0.5, 0.1); b.life = 0; b.onEnd = null; b.splash = 0; } }
    if (K.bomb) { if (T && d.cd <= 0 && hyp(d.p.x - T.pos.x, d.p.z - T.pos.z) < 20 && this.state !== 'ult') { d.cd = K.cd; this.droneBomb(d, d.pow * power(this), T); } } else if (K.ray) { if (T && d.in && q < 100 && q > 12 && this.state !== 'ult') { _d0.subVectors(T.pos, d.p).divideScalar(q); if (_d0.dot(d.f) > 0.94) { beamLine(d.p, T.pos, d.c, 0.4); if (d.cd <= 0) { d.cd = K.cd; T.owner.damage(K.dmg * d.pow * power(this), { src: this, from: d.p, st: K.st, type: 'beam', part: T }); if (Math.random() < 0.5) fx.sparks(T.pos, 3, 30, d.c, 2.4); } } } } else if (T && d.in && d.cd <= 0 && q < 105 && q > 14 && this.state !== 'ult') { _d0.subVectors(T.pos, d.p).divideScalar(q); if (_d0.dot(d.f) > 0.93) { d.cd = K.cd; this.droneShot(d, T, d.pow * power(this)); } }
    fx.streak(_d0.copy(d.p).addScaledVector(d.f, -2.6 * K.s), d.f, 5, 0.9, d.c, 1.8); d.o.fly(d.p, d.f, dt, true);
  },
});
