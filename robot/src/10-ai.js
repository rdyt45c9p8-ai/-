// ───────── 敵と味方の頭脳 ─────────
// 撃つ前に必ず予兆を見せ、同時に攻めてくる数も制限する
const FOE = {
  grunt: { near: 34, far: 78, cd: [2.0, 3.6], dmg: 24, melee: 0.35 },
  elite: { near: 26, far: 70, cd: [1.3, 2.5], dmg: 30, melee: 0.55 },
  heavy: { near: 60, far: 125, cd: [2.8, 4.4], dmg: 62, melee: 0 },
  flyer: { near: 45, far: 95, cd: [2.0, 3.4], dmg: 20, melee: 0 },
  turret: { near: 0, far: 400, cd: [2.6, 4.2], dmg: 105, melee: 0 },
};
class Brain {
  constructor(m) { this.m = m; this.cd = rand(1.4, 3.4); this.sd = pick([-1, 1]); this.swT = rand(1, 3); this.re = 0; this.q = null; this.mode = 'strafe'; this.modeT = 0; this.seen = 0; this.lead = 0.5; }
  // この機体を動かす強さ。対戦では、席ごとに決まっている
  get lv() { return this.m.lv ?? game.lv; }
  // 狙う相手を選ぶ。対戦では、もう狙われている機体を後まわしにして、1台に集まりすぎないようにする
  find() {
    const m = this.m; let best = null, bs = 1e9; for (const d of game.decoys) if (d.team !== m.team && d.alive) return d.parts[0];
    for (const e of game.ents) { if (e.team === m.team || !e.alive || e.state === 'drop' || e.hidden && !(m.mod && m.mod.seek) && e.pos.distanceTo(m.pos) > 24) continue; let k = game.vs ? 1 : e.player ? 0.62 : e.lure || 1; if (game.vs) for (const q of game.vs.m) if (q !== m && q.alive && q.tgt && q.tgt.owner === e) k *= 1.3; for (const p of e.parts) { if (!p.alive || p.lock === false) continue; const s = p.pos.distanceTo(m.pos) * k * (p.weak ? 0.8 : 1); if (s < bs) { bs = s; best = p; } } }
    return best;
  }
  token() { let n = 0; for (const e of game.ents) if (e !== this.m && e.brain && e.brain.q && e.tgt && e.tgt.owner === game.player) n++; return n < [2, 3, 5, 6, 6][game.lv]; }
  // 向かってくる弾があるか
  threat() { const m = this.m; for (const o of shots.list) { if (o.team === m.team || o.ms) continue; _v0.subVectors(m.center, o.p); const l = _v0.length(); if (l < 70 && l > 6 && _v0.divideScalar(l).dot(o.d) > 0.975) return true; } return false; }
  update(dt) {
    const m = this.m, c = m.ctrl; m.resetCtrl(); m.windup = 0; if (!m.alive || m.state === 'drop') return;
    this.re -= dt; if (this.re < 0 || !m.tgt || !m.tgt.alive) { m.tgt = this.find(); this.re = rand(2, 4); }
    const T = m.tgt; if (!T || game.calm) { m.faceAim = false; if (this.home) this.go(this.home, 12); this.q = null; return; }
    const O = T.owner, dx = T.pos.x - m.pos.x, dz = T.pos.z - m.pos.z, d = hyp(dx, dz) || 1; m.faceAim = true;
    // とても強い相手は、弾が届くまでの時間だけ先を狙う
    const sharp = m.ace && this.lv > 2, sw = sharp && m.arms && m.arms[this.w || 0], ak = sharp ? (this.lv > 3 ? 15 : 11) : 7, tl = sw ? sw.W.spd ? d / sw.W.spd * (this.lv > 3 ? 1 : 0.8) : 0 : this.lead * clamp(d / 210, 0, 0.7), lost = O.hidden && d > 24 && !(m.mod && m.mod.seek), fog = lost ? 34 : O.ecmT > 0 ? 17 : 0; if (this.deaf > 0) { this.deaf -= dt; if (Math.random() < dt * 5) fx.arc(m.center, _v4.copy(m.center).add(_v0.set(randS(7), rand(4, 9), randS(7))), C_WHITE, 2, 3); } if (fog) { this.fg = (this.fg || 0) - dt; if (this.fg <= 0) { this.fg = rand(0.4, 0.9); this.fx = randS(fog); this.fz = randS(fog); } } const ox = fog ? this.fx || 0 : 0, oz = fog ? this.fz || 0 : 0, vq = O.vel || _v4.set(0, 0, 0); m.aim.x = damp(m.aim.x, T.pos.x + vq.x * tl + ox, ak, dt); m.aim.y = damp(m.aim.y, T.pos.y + vq.y * tl * 0.5, ak, dt); m.aim.z = damp(m.aim.z, T.pos.z + vq.z * tl + oz, ak, dt); if (lost) dt *= 0.45;
    this.cd -= dt * LEVEL[this.lv].atk; this.swT -= dt; if (this.swT < 0) { this.swT = rand(1.4, 3.6); this.sd = -this.sd; if (Math.random() < 0.3) this.sd = pick([-1, 1]); } if (m.block && this.swT > 0.4) { this.swT = 0.4; this.sd = -this.sd; }
    if (m.ace) return this.ace(dt, T, O, dx / d, dz / d, d);
    const F = FOE[m.kind];
    if (this.q) return this.run(dt, T, dx / d, dz / d, d, F);
    if (!m.K.fixed && !m.busy) { let fw = d > F.far ? 1 : d < F.near ? -1 : 0.12 * Math.sin(m.t * 0.7 + this.sd); const st = d > F.far * 1.5 ? 0.3 : 0.85; c.mx = (dx / d) * fw + (dz / d) * this.sd * st; c.mz = (dz / d) * fw - (dx / d) * this.sd * st; const l = hyp(c.mx, c.mz) || 1; if (l > 1) { c.mx /= l; c.mz /= l; } c.boost = d > F.far * 1.35 || (m.kind === 'elite' && this.swT > 1.2) || m.kind === 'flyer'; if (m.block && m.block.h > 6 && m.kind !== 'heavy') c.jump = true; if (m.K.fly) m.wantAlt = 26 + 9 * Math.sin(m.t * 0.5 + this.swT * 0.1); }
    if (m.kind === 'elite' && !m.busy && this.threat() && Math.random() < dt * 5) { c.mx = (dz / d) * this.sd; c.mz = (-dx / d) * this.sd; c.dash = true; }
    if (this.cd <= 0 && !m.busy && (O !== game.player || this.token())) {
      if (F.melee && d < 58 && Math.random() < F.melee) this.q = { n: 'melee', t: 0 }; else if (d < F.far * 1.9) this.q = { n: m.kind, t: 0, i: 0 }; else this.cd = 0.5; if (this.q) { this.lead = rand(0.1, 0.95); if (O === game.player && this.q.n !== 'melee') audio.sfx('lock', m.center, 0.7); } }
  }
  done(F) { this.q = null; this.cd = rand(F.cd[0], F.cd[1]); }
  glint(p, u, k = 1) { const s = (1 + u * 5) * k; fx.quad(p.x, p.y, p.z, s * 1.4, s * 1.4, 4, this.m.beamC.r * 3, this.m.beamC.g * 3, this.m.beamC.b * 3, 0.5 + u * 0.5, 1, 0, 0, 0, 0, this.m.t * 5); }
  shot(p, o) { const m = this.m, d = _v1.subVectors(m.aim, p).normalize(); if (o.sp) { d.x += randS(o.sp); d.y += randS(o.sp * 0.6); d.z += randS(o.sp); d.normalize(); } o.dmg *= m.dmgMul; shots.add({ p: p.clone(), d: d.clone(), src: m, c: m.beamC, r: 1, st: 14, w: 1.15, len: 13, life: 2.6, ...o }); fx.add({ x: p.x, y: p.y, z: p.z, life: 0.07, s0: 6 * (o.w || 1.1), s1: 2, cell: 4, c: m.beamC, k: 2.4 }); fx.flash(p, 700, m.beamC); m.recoil = 1; }
  run(dt, T, ux, uz, d, F) {
    const q = this.q, m = this.m, c = m.ctrl, P = m.muz; q.t += dt; m.aimHold = 0.5; m.windup = 1; if (['stagger', 'fly', 'down', 'rise'].includes(m.state)) return this.done(F);
    switch (q.n) {
      case 'melee': if (q.t < 0.45) { this.glint(_v2.copy(m.center), q.t / 0.45, 2); if (!q.w) { q.w = true; if (T.owner === game.player) { audio.sfx('alert'); hud.warn(m); } } } else if (!q.s) { q.s = true; c.melee = true; } else { if (m.kind === 'elite' && m.state === 'slash' && m.combo < 2) c.melee = true; if (m.state === 'move') this.done(F); } break;
      case 'grunt': case 'elite': { const n = m.kind === 'elite' ? 5 : 3, w = 0.5; m.rig.muzzle(P); if (q.t < w) this.glint(P, q.t / w); else { if (m.kind === 'elite') { c.mx = uz * this.sd; c.mz = -ux * this.sd; } if (q.t > w + q.i * 0.15) { q.i++; this.shot(P, { dmg: F.dmg, spd: 205, sp: 0.012 }); audio.sfx('beam', P, 0.55); } } if (q.i >= n) this.done(F); break; }
      case 'heavy': { const s = q.i % 2 ? -1 : 1; m.rig.worldOf('pack', 2 * s, 2.9, 8.7, P); if (q.v === undefined) q.v = d > 45 && Math.random() < 0.4; if (q.v) { if (q.t > 0.6 + q.i * 0.12 && q.i < 8) { q.i++; m.rig.worldOf('shoulderL', 0, 2, 0, P); if (q.i % 2) m.rig.worldOf('shoulderR', 0, 2, 0, P); shots.missile(m, P, T, 22 * m.dmgMul, { v1: 105, turn: 1.7, splash: 7, life: 4.4 }); } if (q.i >= 8) this.done(F); break; } if (q.t < 0.9 + q.i * 0.5) this.glint(P, clamp01((q.t - q.i * 0.5) / 0.9), 1.7); else { q.i++; this.shot(P, { dmg: F.dmg, spd: 150, splash: 13, w: 2.8, len: 9, st: 60 }); audio.sfx('bazooka', P); } if (q.i >= 2) this.done(F); break; }
      case 'flyer': { c.mx = ux * (d > 30 ? 0.8 : -0.4) + uz * this.sd * 0.7; c.mz = uz * (d > 30 ? 0.8 : -0.4) - ux * this.sd * 0.7; c.boost = true; m.wantAlt = 17; m.rig.worldOf('chest', q.i % 2 ? 0.5 : -0.5, 0.2, 6.4, P); if (q.t < 0.45) this.glint(P, q.t / 0.45, 0.8); else if (q.t > 0.45 + q.i * 0.1) { q.i++; this.shot(P, { dmg: F.dmg, spd: 215, w: 0.8, len: 10, st: 8, sp: 0.03 }); audio.sfx('gat', P, 0.7); } if (q.i >= 8) this.done(F); break; }
      case 'turret': { m.rig.worldOf('rifle', 0, 0, 11, P); const u = q.t / 1.5; if (u < 1) { _v2.subVectors(m.aim, P); const L = Math.min(500, _v2.length() * 1.05); _v2.normalize(); if (u < 0.86) q.d = _v2.clone(); fx.quad(P.x + q.d.x * L / 2, P.y + q.d.y * L / 2, P.z + q.d.z * L / 2, L, 0.5 + u * 0.9, 5, m.beamC.r * 2, m.beamC.g * 2, m.beamC.b * 2, 0.25 + u * 0.6, 1, 1, q.d.x, q.d.y, q.d.z); this.glint(P, u, 2.4); if (!q.w) { q.w = 1; audio.sfx('charge', P, 0.8); } } else { for (const s of [-1, 1]) { m.rig.worldOf('rifle', 1.35 * s, 0, 11, P); shots.add({ p: P.clone(), d: q.d.clone(), spd: 420, dmg: (F.dmg / 2) * m.dmgMul, st: 45, r: 1.6, src: m, c: m.beamC, w: 2.6, len: 34, life: 1.6, splash: 8 }); } fx.flash(P, 3000, m.beamC); audio.sfx('bigbeam', P, 0.7); m.recoil = 1; this.done(F); } break; }
      default: this.done(F);
    }
  }
  // エース機どうしの戦い方
  ace(dt, T, O, ux, uz, d) {
    const m = this.m, c = m.ctrl, foe = m.team === 1 || !!game.vs, lv = this.lv, rage = m.hp < m.maxHp * 0.5; this.modeT -= dt; if (this.gd > 0) { this.gd -= dt; c.guard = true; } if (this.bt === undefined) { this.bt = 1; this.ck = 0.6; }
    if (m.busy) { if (m.state === 'slash' && Math.random() < dt * 12) c.melee = true; return; }
    // 斬りかかられたら防ぐか、よける
    const att = O.mt && O.mt.owner === m && (O.state === 'lunge' || O.state === 'slash'); if (att && d < 42 && O.st !== this.last && !this.rx) { this.rx = 0.5; const r = Math.random(); if (r < [0.18, 0.32, 0.5, 0.52, 0.5][lv]) { this.gd = 0.55; c.guard = true; } else if (r < [0.4, 0.62, 0.8, 0.92, 0.98][lv]) { c.mx = -ux * 0.6 + uz * this.sd; c.mz = -uz * 0.6 - ux * this.sd; c.dash = true; } } if (this.rx > 0) this.rx -= dt; else this.rx = 0;
    if (!c.dash && !c.guard && this.threat() && Math.random() < dt * [3, 6, 10, 17, 26][lv]) { const l = hyp(uz * this.sd + ux * 0.2, -ux * this.sd + uz * 0.2); c.mx = (uz * this.sd + ux * 0.2) / l; c.mz = (-ux * this.sd + uz * 0.2) / l; c.dash = true; }
    if (m.gauge >= 100 && m.awake <= 0 && d > 22) c.awaken = true; else if (m.awake > 0 && m.awake < 7 && d < 110 && O.alive && !game.focus && foe) c.awaken = true; if (c.guard) return;
    if (this.modeT < 0) { this.modeT = rand(1.4, 3); const r = Math.random(); this.mode = r < 0.34 ? 'strafe' : r < 0.56 ? 'close' : r < 0.72 ? 'air' : 'melee'; if (O.kind === 'turret' || O.kind === 'boss') this.mode = r < 0.7 ? 'strafe' : 'air'; }
    let fw = 0, st = this.sd; if (this.mode === 'melee') { fw = 1; st *= 0.35; if (m.ramCd > 0) this.mode = 'strafe'; if (d < 62 && !m.heat && this.cd < 1.2) { const i = m.arms.findIndex((A) => A.W.k === 'melee' && A.cd <= 0); c[i < 0 ? 'melee' : TRIG[m.arms[i].g]] = true; this.modeT = 0; this.cd = rand(2, 3.4); return; } } else if (this.mode === 'close') fw = d > 38 ? 0.9 : 0; else fw = d > 85 ? 0.8 : d < 42 ? -0.7 : 0;
    const l = hyp(fw, st) || 1; c.mx = (ux * fw + uz * st) / l; c.mz = (uz * fw - ux * st) / l; c.boost = m.en > 30 && !m.heat; if (this.mode === 'air' && m.en > 25) c.jump = this.modeT > 0.9; if (m.block && m.block.h > 8) c.jump = true;
    if (m.podOk && m.pod.ai && d < 170 && !this.deaf && Math.random() < dt * 0.35) c.pod = true;
    // 距離と残りの弾に合う武器を選ぶ。同じ引き金の武器はいっしょに出る。強いほど、メインとサブも同時に撃つ
    this.wt = (this.wt || 0) - dt; const L = m.arms, ok = (A) => m.has(A) && d > A.W.rng[0] - 6 && d < A.W.rng[1]; if (this.w === undefined) this.w = 0;
    if (m.chg <= 0 && (this.wt < 0 || !m.has(L[this.w]))) { this.wt = rand(1.8, 4); let sum = 0; const V = L.map((A, i) => { const v = ok(A) ? A.W.ai * (i === this.w ? 0.6 : 1) : 0; sum += v; return v; }); if (sum > 0) { let r = rand(sum), i = 0; while (i < V.length - 1 && (r -= V[i]) > 0) i++; this.w = i; } this.two = !m.shared && Math.random() < [0, 0.3, 0.6, 0.85, 1][lv]; }
    this.bt -= dt; const A = L[this.w], W = A.W, key = TRIG[A.g]; if (W.k === 'melee') { if (this.bt < 0 && d < 70 && !m.heat) { c[key] = true; this.bt = rand(1, 2.2) / LEVEL[lv].atk; } return; }
    if (this.bt < 0 && m.has(A) && d < W.rng[1] + 25) { c[key] = W.k === 'charge' ? A.chg < this.ck : true; const B = this.two && L.find((q) => q.g !== A.g && q.g < 2 && !['melee', 'charge', 'cannon'].includes(q.W.k) && ok(q)); if (B) c[TRIG[B.g]] = true; if (!c[key]) { this.bt = rand(0.25, 0.7); this.ck = rand(0.3, 1); } if (this.bt < (W.auto ? -1.7 : -1.1) && W.k !== 'charge') this.bt = rand(0.5, 1.3) * (rage ? 0.6 : 1) / LEVEL[lv].atk; }
  }
  go(p, near) { const m = this.m, dx = p.x - m.pos.x, dz = p.z - m.pos.z, d = hyp(dx, dz); if (d > near) { m.ctrl.mx = dx / d; m.ctrl.mz = dz / d; m.ctrl.boost = d > 60; } }
}
