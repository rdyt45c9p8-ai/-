// ───────── 共通アタッチメントだけの攻撃 ─────────
Object.assign(FIRE, {
  // 砲塔がひとりでに狙って、赤いレーザーを撃つ
  sentry(m, W) {
    let t = 0, cd = 0.3, i = 0; audio.sfx('lock', m.center); if (m.player) m.hud.tag('防衛砲が起動中', W.T); game.procs.push((dt) => {
      t += dt; cd -= dt; if (t > W.T || !m.alive) return false; if (cd > 0 || m.state === 'drop') return true; let e = null, s = W.r; for (const q of game.ents) if (q.team !== m.team && q.alive && q.state !== 'drop' && !(q.hid > 0.5)) { const n = nearPart(q, m.center); if (n && n.d < s) { s = n.d; e = n.part; } } if (!e) return true;
      cd = 0.34; mount(m, 'pod', i++); const a = m.muz.clone(), d = V3().subVectors(e.pos, a), L = d.length(); d.normalize(); let wall = null; for (let x = 4; x < L - 3; x += 5) { _v3.copy(a).addScaledVector(d, x); if (_v3.y < game.stage.h(_v3.x, _v3.z) || game.stage.hitPoint(_v3.x, _v3.y, _v3.z, 0.5)) { wall = _v3.clone(); break; } } const b = wall || e.pos.clone(); trace(a, b, C_RED, 1.1, 0.14); audio.sfx('pew', a, 0.8); flashAt(m, a, 4, 400); if (wall) fx.sparks(wall, 5, 20, C_FIRE, 1); else { e.owner.damage(W.dmg * power(m), { src: m, from: m.pos, st: 12, type: 'beam', part: e }); fx.sparks(b, 5, 26, C_RED, 1.4); } return true; });
  },
  // 前へ広がる音の波
  sonic(m, W) {
    mount(m, 'pod', 0); const P = power(m), a = m.muz.clone(), d = V3().subVectors(m.aim, a).normalize(), hit = new Set(); audio.sfx('wave', a, 1.2); audio.sfx('emp', a, 0.5); if (m.player) game.shake(0.45, m); let t = 0;
    game.procs.push((dt) => { t += dt; const u = t / 0.45, r = W.r * u; if (u >= 1) return false; for (let i = 0; i < 4; i++) { const k = r - i * 7; if (k < 2) continue; _v3.copy(a).addScaledVector(d, k); const s = 4 + k * 0.95, c = m.beamC; fx.quad(_v3.x, _v3.y, _v3.z, s * 1.9, s * 1.9, 3, c.r * 1.8, c.g * 1.8, c.b * 1.8, (1 - u) * (0.8 - i * 0.18), 1); }
      for (const o of shots.list) if (o.team !== m.team && !o.f) { _v3.subVectors(o.p, a); const L = _v3.length(); if (L < r + 5 && _v3.dot(d) > L * 0.72) { o.life = 0; o.onEnd = null; fx.sparks(o.p, 3, 16, m.beamC, 1); } }
      for (const e of game.ents) { if (e.team === m.team || !e.alive || hit.has(e)) continue; const n = nearPart(e, a); if (!n || n.d > r + 4) continue; _v3.subVectors(n.part.pos, a); if (_v3.dot(d) < _v3.length() * 0.7) continue; hit.add(e); e.damage(W.dmg * P, { src: m, from: a, st: 120, push: 70, type: 'blast', part: n.part }); if (e.zap) e.zap(e.ace ? 0.8 : 1.8); fx.hit(n.part.pos, m.beamC, 1.2); } return true; });
  },
});
