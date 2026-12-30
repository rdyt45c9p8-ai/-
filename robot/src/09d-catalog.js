// ───────── カタログの武器と部品だけの攻撃 ─────────
const RFIST = { dmg: 130, st: 70, kick: 2, sfx: 'rail' };
// 線分 a-b にいちばん近い点までの距離
const segDist = (p, a, b) => { _v0.subVectors(b, a); const L = _v0.lengthSq() || 1, t = clamp01((_v1.subVectors(p, a).dot(_v0)) / L); return _v1.copy(a).addScaledVector(_v0, t).distanceTo(p); };
Object.assign(FIRE, {
  // 横に広い光の刃。敵の弾も、並んだ敵も切りながら進む
  slice(m, W, A) {
    mount(m, A.id); const P = power(m), d = V3().subVectors(m.aim, m.muz).normalize(), R = V3(d.z, 0, -d.x).normalize(), hit = new Set(), cut = new Set(), a = V3(), b = V3(), c = V3(); audio.sfx('swing', m.muz, 1.4); audio.sfx('beam', m.muz, 0.7); flashAt(m, m.muz, 12, 1800); m.kick(A, 1); if (m.player) game.shake(0.2, m);
    live(m, { p: m.muz.clone(), d, f(o, dt) {
      const S = game.stage, u = o.t / 1.05, w = lerp(4, 14, clamp01(o.t * 7)); if (u >= 1) return true; const n = Math.max(1, Math.ceil(W.spd * m.mod.spd * dt / 6)); for (let i = 0; i < n; i++) {
        o.p.addScaledVector(o.d, W.spd * m.mod.spd * dt / n); const g = S.h(o.p.x, o.p.z) + 2.5; if (o.p.y < g) o.p.y = g; a.copy(o.p).addScaledVector(R, -w); b.copy(o.p).addScaledVector(R, w);
        for (const e of game.ents) { if (e.team === o.team || !e.alive || hit.has(e)) continue; for (const q of e.parts) if (q.alive && segDist(q.pos, a, b) < q.r + 3.5) { hit.add(e); if (e.damage(W.dmg * P, { src: m, from: m.pos, st: W.st, push: 14, type: 'shot', part: q }) > 0) { fx.hit(q.pos, o.c, 1.5); audio.sfx('slash', q.pos, 0.8); if (m.player) game.hitstop(0.03); } break; } }
        for (const s of [-0.8, 0, 0.8]) { c.copy(o.p).addScaledVector(R, w * s); const q = S.hitPoint(c.x, c.y, c.z, 1); if (q && !cut.has(q)) { cut.add(q); S.damageOb(q, W.dmg * 2.2 * P); fx.sparks(c, 8, 36, C_FIRE, 2); } }
      }
      for (const q of shots.list) if (q.team !== o.team && !q.f && segDist(q.p, a, b) < 5) { q.life = 0; q.onEnd = null; fx.add({ x: q.p.x, y: q.p.y, z: q.p.z, life: 0.25, s0: 5, s1: 1, cell: 4, c: C_WHITE, k: 1.6 }); }
      const k = 1 - u * u, C = o.c; for (let i = 0; i < 4; i++) { const q = w * (1 - i * 0.13) * 2; fx.quad(o.p.x - o.d.x * i * 3.2, o.p.y - o.d.y * i * 3.2, o.p.z - o.d.z * i * 3.2, q, 5.5 - i, 5, C.r * 2.2, C.g * 2.2, C.b * 2.2, k * (0.95 - i * 0.24), 1, 1, R.x, R.y, R.z); } fx.quad(o.p.x, o.p.y, o.p.z, w * 2, 1.5, 5, 3, 3, 3, k, 1, 1, R.x, R.y, R.z); return false; } });
  },
  // 燃える玉をまき散らす。弾を消し、触れた敵を焼く
  flare(m, W) {
    const P = power(m), L = [], hit = new Map(); audio.sfx('scatter', m.center); audio.sfx('flame', m.center); eraseShots(m.team, m.center, 60); m.ecmT = Math.max(m.ecmT, W.T); if (m.player) m.hud.tag('フレア展開中', W.T);
    for (let i = 0; i < W.num; i++) { mount(m, 'pod', i); const a = i * TAU / W.num + randS(0.2), v = rand(16, 44); L.push({ p: m.muz.clone(), v: V3(Math.sin(a) * v, rand(18, 44), Math.cos(a) * v), s: 0 }); }
    let t = 0; game.procs.push((dt) => { t += dt; if (t > W.T) return false; const k = clamp01((W.T - t) * 2); for (const f of L) { f.v.y -= 34 * dt; f.v.multiplyScalar(1 - 0.9 * dt); f.p.addScaledVector(f.v, dt); const h = game.stage.h(f.p.x, f.p.z) + 1.4; if (f.p.y < h) { f.p.y = h; f.v.set(0, 0, 0); } const s = rand(4, 6.5) * k; fx.quad(f.p.x, f.p.y, f.p.z, s, s, 4, 3, 1.7, 0.7, 1, 1, 0, 0, 0, 0, t * 6 + f.s); fx.quad(f.p.x, f.p.y, f.p.z, s * 2, s * 2, 0, 1.6, 0.6, 0.15, 0.6, 1); f.s -= dt; if (f.s < 0) { f.s = rand(0.06, 0.16); fx.add({ x: f.p.x, y: f.p.y, z: f.p.z, vy: 5, life: 0.8, s0: 1, s1: 4, cell: 2, c: C_SMOKE, a: 0.35, add: 0, spin: 1 }); }
      for (const o of shots.list) if (o.team !== m.team && !o.f && (o.ms || o.bomb) && o.p.distanceTo(f.p) < 13) { o.life = 0; o.onEnd = null; fx.boom(o.p, 0.35, { nochunk: true }); }
      for (const e of game.ents) { if (e.team === m.team || !e.alive || t - (hit.get(e) ?? -9) < 0.6) continue; const q = nearPart(e, f.p); if (q && q.d < 7) { hit.set(e, t); e.damage(W.dmg * P, { src: m, from: f.p, st: 10, type: 'beam', part: q.part }); if (e.ignite) e.ignite(m, 3); } } } return true; });
  },
  // 光で照らした敵へ、空から砲弾を落とす
  raid(m, W) {
    const P = power(m), T = m.tgt && m.tgt.alive ? m.tgt : null, at = V3(), spot = () => { if (T && T.alive) at.copy(T.pos); else if (!spot.s) { spot.s = 1; at.copy(groundAim(m, 0.6)); } return at; }; spot(); audio.sfx('lock', m.center); audio.sfx('charge', m.center, 0.6); if (m.player) m.hud.tag('砲撃を要請した', 1.6); if (T && T.owner.player) audio.sfx('alert');
    let t = 0; game.procs.push((dt) => { t += dt; if (t > 0.9 + W.num * 0.17 || !m.alive) return false; mount(m, 'pod', 0); beamLine(m.muz, spot(), m.beamC, 0.22); const s = lerp(30, 13, clamp01(t / 0.9)), c = m.beamC; fx.quad(at.x, game.stage.h(at.x, at.z) + 1, at.z, s * 1.6, s * 1.6, 3, c.r * 2, c.g * 2, c.b * 2, 0.8, 1, 2); return true; });
    for (let i = 0; i < W.num; i++) game.later(0.9 + i * 0.17, () => { if (!m.alive) return; const p = spot().clone(), a = i * 2.4; p.x += Math.sin(a) * (i ? rand(3, 9) : 0); p.z += Math.cos(a) * (i ? rand(3, 9) : 0); if (!T || !T.alive || T.pos.y - game.stage.h(p.x, p.z) < 16) p.y = game.stage.h(p.x, p.z) + 1; const f = p.clone().add(_v0.set(-70, 210, -40)); trace(f, p, m.beamC, 2.6, 0.3); fx.boom(p, 1.1); fx.flash(p, 5000, m.beamC); audio.sfx('boom', p, 1.1); game.quake(p, 0.8, 150, 0, 0.6); game.stage.blast(p, W.splash, 260); hitArea(m, m.team, p, W.splash, W.dmg * P, { st: W.st, push: 12 }); });
  },
  // 自分と味方に、しばらく膜を張る
  relay(m, W) {
    const L = game.ents.filter((e) => e.team === m.team && e.alive && e.state !== 'drop' && (e === m || e.pos.distanceTo(m.pos) < 95)); audio.sfx('awaken', m.center, 0.5); pulse(m.center.clone(), 95, 0.7, m.beamC); if (m.player) m.hud.tag('膜を張った', 2);
    for (const e of L) { e.bar = Math.max(e.bar || 0, e.maxHp * W.v); e.barV = 1; e.barU = game.time + W.T; if (e !== m) trace(m.center, e.center, m.beamC, 0.9, 0.4); }
    let t = 0; game.procs.push((dt) => { t += dt; let n = 0; for (const e of L) { if (!e.alive || !(e.bar > (e.barMax || 0))) continue; if (game.time >= e.barU) { e.bar = e.barMax || 0; continue; } n++; if (!(e.barV > 0.16)) e.barV = 0.16 + 0.1 * Math.sin(t * 5) ** 2; } return n > 0; });
  },
});
Object.assign(Mech.prototype, {
  // 震える刃：斬ったあとも、続けて傷がつく
  vibrate(e, d) { for (let i = 1; i <= 3; i++) game.later(i * 0.13, () => { if (!e.alive || !this.alive) return; e.damage(d * 0.12, { src: this, from: this.pos, st: 8, type: 'beam', pierce: true }); fx.sparks(e.center, 8, 40, C_FIRE, 2); audio.sfx('hit', e.center, 0.6); }); },
  // 斬ると、近くの敵へ電撃が飛ぶ
  arcTo(e, part, d) {
    const L = []; for (const q of game.ents) { if (q === e || q.team === this.team || !q.alive || q.state === 'drop' || this.hitSet.has(q)) continue; const n = nearPart(q, part.pos); if (n && n.d < 55) L.push([n.d, n.part, q]); } L.sort((a, b) => a[0] - b[0]); audio.sfx('zap', part.pos);
    const P = L.slice(0, 2).map((q) => { q[2].damage(d * 0.35, { src: this, from: part.pos, st: 40, type: 'beam', part: q[1] }); return q[1]; }); let t = 0; const A = part.pos.clone(); game.procs.push((dt) => { t += dt; if (t > 0.22) return false; if (!P.length) fx.arc(A, _v3.copy(A).add(_v4.set(randS(9), randS(9), randS(9))), this.beamC, 3, 4); for (const q of P) fx.arc(A, q.pos, this.beamC, 3, 6); return true; });
  },
});
